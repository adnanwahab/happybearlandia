import { afterAll, describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import catalog from '../world/helios-laws/catalog.json';
import source from '../world/helios-laws/provenance.json';
import { simulateLaw } from '../world/helios-laws/model.js';
import { makeReport } from '../world/helios-laws/recipe.js';
import { behaviorMapping, behaviorRunOptions, behaviorReceipt } from '../world/helios-laws/behavior-bridge.js';
import { compareLaw } from '../world/laws/comparison.js';
import { canonicalSerialize, canonicalDigest, explainIndexComputation, verifyIndexRun, verifyBehaviorReplay, VERIFICATION_SCHEMA_VERSION, VERIFICATION_CAVEAT } from '../world/helios-laws/computation-proof.js';
import { verifyReportFile } from '../scripts/verify-helios-law-report.js';

const lawAt = id => catalog.goals.find(law => law.id === id);
const copy = value => structuredClone(value);
let temporary;
async function saveReport(report, name = 'report.json') {
  temporary ||= await mkdtemp(join(tmpdir(), 'helios-computation-proof-'));
  const path = join(temporary, name);
  await Bun.write(path, JSON.stringify(report));
  return path;
}
afterAll(async () => { if (temporary) await rm(temporary, { recursive: true, force: true }); });

describe('canonical computation evidence', () => {
  test('canonical serialization preserves unrounded JSON values and order-independent object identity', async () => {
    const a = { z: ['é', 1e-8, { x: -0, a: true }], a: 12.3456789012345 };
    const b = { a: 12.3456789012345, z: ['é', 1e-8, { a: true, x: 0 }] };
    expect(canonicalSerialize(a)).toBe(canonicalSerialize(b));
    expect(await canonicalDigest(a)).toBe(createHash('sha256').update(canonicalSerialize(a)).digest('hex'));
    expect(await canonicalDigest(a)).toMatch(/^[a-f0-9]{64}$/);
    expect(await canonicalDigest([1, 2])).not.toBe(await canonicalDigest([2, 1]));
    expect(await canonicalDigest({ a: 1 })).not.toBe(await canonicalDigest({ a: 1.0000000000001 }));
  });

  test('non-JSON and silently lossy values cannot acquire a digest', async () => {
    const cyclic = {}; cyclic.self = cyclic;
    const getter = {}; Object.defineProperty(getter, 'x', { enumerable: true, get() { throw new Error('Do not execute'); } });
    for (const value of [undefined, NaN, Infinity, 1n, () => 1, Symbol('x'), new Date(), new Map(), cyclic, getter, [1, , 2], { x: undefined }, { [Symbol('x')]: 1 }]) {
      expect(() => canonicalSerialize(value)).toThrow();
      await expect(canonicalDigest(value)).rejects.toThrow();
    }
  });

  test('unavailable crypto fails explicitly instead of reporting a skipped pass', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
    try {
      Object.defineProperty(globalThis, 'crypto', { configurable: true, value: undefined });
      await expect(canonicalDigest({ result: 100 })).rejects.toThrow('requires Web Crypto');
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'crypto', descriptor);
      else delete globalThis.crypto;
    }
  });
});

describe('index trace and actual fresh computation', () => {
  test('the shared 8.4 magnitude follows 60% × 70% × 20% under full rollout for all 100', async () => {
    for (const law of catalog.goals) {
      const result = simulateLaw(law);
      const trace = explainIndexComputation(law, result, 10);
      expect(trace.inputs.reach).toBe(60);
      expect(trace.inputs.capacity).toBe(70);
      expect(trace.inputs.effect).toBe(20);
      expect(trace.intermediates.smoothstep).toBe(1);
      expect(trace.intermediates.adoptionShare).toBe(.42);
      expect(trace.calculated.delta).toBeCloseTo(8.4 * result.spec.direction, 12);
      expect(trace.match).toBe(true);
      const proof = await verifyIndexRun(law, result, source);
      expect(proof.schemaVersion).toBe(VERIFICATION_SCHEMA_VERSION);
      expect(proof.passed).toBe(true);
      expect(proof.checkpointCount).toBe(11);
      expect(proof.checks.fullHistory).toEqual({ passed: true, checkpointCount: 11, firstMismatch: null });
      expect(proof.checks.independentFormula.passed).toBe(true);
      expect(proof.checks.zeroEffect.maxAbsoluteDelta).toBe(0);
      expect(proof.checks.reachPerturbation.toReach).toBe(30);
      expect(proof.checks.reachPerturbation.finalAfter.delta).toBeCloseTo(proof.checks.reachPerturbation.finalBefore.delta / 2, 12);
      expect(proof.checks.reachPerturbation.expectedChange).toBe(true);
      expect(proof.checks.reachPerturbation.observedChange).toBe(true);
      expect(proof.hashes.recorded).toBe(proof.hashes.recomputed);
      expect(proof.hashes.recorded).toBe(await canonicalDigest({ authority: proof.authority, input: proof.input, result }));
      expect(proof.caveat).toContain('not a signature or remote attestation');
      expect(proof.caveat).toContain('does not establish empirical validity');
    }
  });

  test('trace exposes delay, bounded progress, smoothstep, adverse direction and sensitivity', () => {
    const law = lawAt('HGA-031');
    const result = simulateLaw(law, { effect: -20, delayYears: 2, rolloutYears: 4 });
    const start = explainIndexComputation(law, result, 1);
    expect(start.intermediates.rawProgress).toBe(-.25);
    expect(start.intermediates.progress).toBe(0);
    expect(start.calculated.delta).toBe(0);
    const halfway = explainIndexComputation(law, result, 4);
    expect(halfway.intermediates.progress).toBe(.5);
    expect(halfway.intermediates.smoothstep).toBe(.5);
    expect(halfway.intermediates.adoptionShare).toBe(.21);
    expect(halfway.inputs.direction).toBe(-1);
    expect(halfway.calculated.delta).toBeCloseTo(4.2, 12);
    expect(halfway.calculated.adoption).toBe(21);
    expect(halfway.calculated.low).toBeLessThan(halfway.calculated.scenario);
    expect(halfway.calculated.high).toBeGreaterThan(halfway.calculated.scenario);
    expect(halfway.match).toBe(true);
    const end = explainIndexComputation(law, result, 10);
    expect(end.intermediates.rawProgress).toBe(2);
    expect(end.intermediates.progress).toBe(1);
    for (const year of [-1, .5, 11, NaN]) expect(() => explainIndexComputation(law, result, year)).toThrow();
  });

  test('fresh full history catches altered middle points, terminal records, and valid-but-changed inputs', async () => {
    const law = lawAt('HGA-012');
    for (const mutate of [
      result => { result.points[3].scenario += 1; },
      result => { result.points[3].delta += .01; },
      result => { result.final = { ...result.final, delta: result.final.delta + .01 }; },
      result => { result.assumptions.reach = 50; },
    ]) {
      const result = simulateLaw(law); mutate(result);
      const proof = await verifyIndexRun(law, result, source);
      expect(proof.passed).toBe(false);
      expect(proof.status).toBe('failed');
      expect(proof.checks.fullHistory.passed).toBe(false);
      expect(proof.checks.fullHistory.firstMismatch.path).toStartWith('$');
      expect(proof.hashes.recorded).not.toBe(proof.hashes.recomputed);
    }
  });

  test('a tiny alteration within formula tolerance still fails exact history equality', async () => {
    const law = catalog.goals[0], result = simulateLaw(law);
    result.points[5].delta += 1e-12;
    const proof = await verifyIndexRun(law, result, source);
    expect(proof.checks.independentFormula.passed).toBe(true);
    expect(proof.checks.fullHistory.passed).toBe(false);
    expect(proof.passed).toBe(false);
  });

  test('stale authorities and absent or nonfinite recipe/history fields reject without verification', async () => {
    const law = catalog.goals[0];
    for (const mutate of [
      result => { result.modelVersion = 'old-model'; },
      result => { result.lawId = 'HGA-099'; },
      result => { result.spec.direction *= -1; },
      result => { delete result.assumptions.capacity; },
      result => { result.points.pop(); },
      result => { result.points[2].scenario = Infinity; },
      result => { delete result.final; },
    ]) {
      const result = simulateLaw(law); mutate(result);
      await expect(verifyIndexRun(law, result, source)).rejects.toThrow();
    }
    await expect(verifyIndexRun(law, simulateLaw(law), { ...source, commit: '0'.repeat(40) })).rejects.toThrow('catalog revision');
    await expect(verifyIndexRun(law, simulateLaw(law), { ...source, sha256: '0'.repeat(64) })).rejects.toThrow();
    const renamed = { ...law, sourceProposalTitle: 'Changed law' };
    await expect(verifyIndexRun(renamed, simulateLaw(renamed), source)).rejects.toThrow('pinned catalog record');
    const changedOption = { ...law, illustrativeLocalOption: 'Something else' };
    await expect(verifyIndexRun(changedOption, simulateLaw(changedOption), source)).rejects.toThrow('pinned catalog record');
  });

  test('negative and null outcomes remain valid, with perturbation controls stating when no change is expected', async () => {
    const law = lawAt('HGA-095');
    for (const assumptions of [{ effect: 0 }, { capacity: 0 }, { years: 1, delayYears: 3 }, { reach: 0 }, { reach: 100, effect: -50, capacity: 100, sensitivity: 30, years: 30, rolloutYears: .5 }]) {
      const result = simulateLaw(law, assumptions);
      const proof = await verifyIndexRun(law, result, source);
      expect(proof.passed).toBe(true);
      expect(proof.checks.reachPerturbation.observedChange).toBe(proof.checks.reachPerturbation.expectedChange);
      if (assumptions.effect === 0 || assumptions.capacity === 0 || assumptions.delayYears > assumptions.years) {
        expect(proof.checks.reachPerturbation.expectedChange).toBe(false);
      }
      if (assumptions.reach === 0) expect(proof.checks.reachPerturbation.toReach).toBe(50);
    }
  });

  test('verification manifests are deterministic, serializable and detached from the run', async () => {
    const law = lawAt('HGA-012'), result = simulateLaw(law, { reach: 1e-8, rolloutYears: 2.25 });
    const before = canonicalSerialize({ law, result, source });
    const first = await verifyIndexRun(law, result, source), second = await verifyIndexRun(law, copy(result), copy(source));
    expect(first).toEqual(second);
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);
    first.input.law.sourceProposalTitle = 'Mutated proof';
    first.input.assumptions.reach = 90;
    expect(canonicalSerialize({ law, result, source })).toBe(before);
  });
});

const fixtures = new Map();
async function realPair(id) {
  if (!fixtures.has(id)) fixtures.set(id, (async () => {
    const law = lawAt(id), mapping = behaviorMapping(law), request = behaviorRunOptions(law);
    const original = behaviorReceipt(await compareLaw(request), mapping);
    const replayed = behaviorReceipt(await compareLaw(copy(request)), mapping);
    return { law, mapping, request, original, replayed };
  })());
  return fixtures.get(id);
}

describe('actual bounded behavior replay', () => {
  test('two fresh Population runs reproduce every recorded metric and actor field', async () => {
    const pair = await realPair('HGA-095');
    const proof = await verifyBehaviorReplay(pair.original, pair.replayed, pair.mapping);
    expect(proof.passed).toBe(true);
    expect(proof.checkpointCount).toBe(97);
    expect(proof.metricValueCount).toBeGreaterThan(1000);
    expect(proof.actorRecordCount).toBe(97 * 2 * 12);
    expect(proof.hashes.recorded).toBe(proof.hashes.recomputed);
    expect(proof.input).toEqual(pair.request);
    expect(pair.original.frames.at(-1).baseline.metrics.completedTrips).toBeGreaterThan(0);
    expect(pair.original.frames.at(-1).baseline.metrics.meanExperiencedTravelMinutes).not.toBe(pair.original.frames.at(-1).edited.metrics.meanExperiencedTravelMinutes);
  }, 15000);

  test('two fresh City runs reproduce their distinct monthly receipt', async () => {
    const pair = await realPair('HGA-013');
    const proof = await verifyBehaviorReplay(pair.original, pair.replayed, pair.mapping);
    expect(proof.passed).toBe(true);
    expect(proof.checkpointCount).toBe(13);
    expect(proof.actorRecordCount).toBe(13 * 2 * 10);
    expect(proof.input.months).toBe(12);
    expect(proof.input).not.toHaveProperty('minutes');
    expect(proof.hashes.recorded).toBe(proof.hashes.recomputed);
  });

  test('tampered aggregate and sampled-actor values fail even when the last checkpoint is unchanged', async () => {
    const pair = await realPair('HGA-095');
    for (const mutate of [
      receipt => { receipt.frames[5].baseline.metrics.meanCommuteMinutes += .01; },
      receipt => { receipt.frames[7].edited.actors[0].x += 1; },
      receipt => { receipt.limitations[0] = 'Changed interpretation'; },
    ]) {
      const original = copy(pair.original); mutate(original);
      const proof = await verifyBehaviorReplay(original, pair.replayed, pair.mapping);
      expect(proof.passed).toBe(false);
      expect(proof.checks.fullReceipt.firstMismatch).not.toBeNull();
      expect(proof.hashes.recorded).not.toBe(proof.hashes.recomputed);
    }
  });

  test('invalid or stale receipts, shortened histories and different requests cannot report replay success', async () => {
    const pair = await realPair('HGA-095');
    for (const mutate of [
      receipt => { receipt.schemaVersion = 'hbl-law-behavior-receipt.v1'; },
      receipt => { receipt.manifest.modelVersion = 'old-model'; },
      receipt => { receipt.manifest.recipeVersion = 'old-recipe'; },
      receipt => { receipt.manifest.seed = 43; },
      receipt => { receipt.manifest.worldContext.districts[1].x = 5000; },
      receipt => { receipt.manifest.pairedInitialState = false; },
      receipt => { receipt.frames.splice(2, 1); receipt.manifest.recordedCheckpoints -= 1; },
      receipt => { receipt.frames[1].baseline.metrics.trips = '0'; },
      receipt => { delete receipt.frames[2].edited.actors[0].activity; },
      receipt => { delete receipt.manifest.scope; },
    ]) {
      const original = copy(pair.original); mutate(original);
      await expect(verifyBehaviorReplay(original, pair.replayed, pair.mapping)).rejects.toThrow();
    }
    const invalid = copy(pair.original);
    invalid.frames.splice(2, 1); invalid.manifest.recordedCheckpoints -= 1;
    await expect(verifyBehaviorReplay(invalid, copy(invalid), pair.mapping)).rejects.toThrow('every checkpoint');
    await expect(verifyBehaviorReplay(pair.original, pair.replayed, { ...pair.mapping, label: 'Unreviewed mapping' })).rejects.toThrow('source-bound');
  });
});

function recordedExport(pair) {
  return {
    schemaVersion: 'hbl-helios-recorded-behavior.v1', heliosLawId: pair.law.id,
    source: copy(source), mapping: copy(pair.mapping), recipe: copy(pair.request),
    selectedFrameIndex: pair.original.frames.length - 1, receipt: copy(pair.original),
    interpretation: 'A separate, narrower HBL mechanism comparison; the Helios rollout-index assumptions are not applied to this run.',
  };
}

describe('downloaded report CLI', () => {
  test('a normal export and an exact optional verification recompute independently', async () => {
    const law = lawAt('HGA-031'), result = simulateLaw(law), report = makeReport(law, result, source, 5);
    report.benefits = { editorial: 'Not evaluated by this checker' };
    report.researchEvidence = [];
    const path = await saveReport(report);
    const output = await verifyReportFile(path);
    expect(output.scope).toEqual(['index']);
    expect(output.index.passed).toBe(true);
    expect(output.behavior.status).toBe('not-requested');
    report.computationVerification = output.index;
    expect((await verifyReportFile(await saveReport(report))).index).toEqual(output.index);
  });

  test('CLI rejects tampered points, missing normalized inputs, stale source and altered verification metadata', async () => {
    const law = lawAt('HGA-031'), report = makeReport(law, simulateLaw(law), source, 10);
    for (const mutate of [
      candidate => { candidate.result.points[2].scenario += 1; },
      candidate => { candidate.result.assumptions.reach = 40; },
      candidate => { delete candidate.result.assumptions.capacity; },
      candidate => { candidate.source.commit = '0'.repeat(40); },
      candidate => { candidate.units.delta = 'people'; },
      candidate => { candidate.selectedYear = 11; },
      candidate => { candidate.computationVerification = { passed: true }; },
    ]) {
      const candidate = copy(report); mutate(candidate);
      await expect(verifyReportFile(await saveReport(candidate))).rejects.toThrow();
    }
    await expect(verifyReportFile(await saveReport(report), { behavior: true })).rejects.toThrow('completed recordedBehavior');
  });

  test('--behavior executes the real engine from the complete retained request in either argument order', async () => {
    const pair = await realPair('HGA-013');
    const report = makeReport(pair.law, simulateLaw(pair.law), source, 10);
    report.recordedBehavior = recordedExport(pair);
    const path = await saveReport(report, 'with-behavior.json');
    const script = fileURLToPath(new URL('../scripts/verify-helios-law-report.js', import.meta.url));
    for (const args of [[path, '--behavior'], ['--behavior', path]]) {
      const process = Bun.spawnSync([Bun.which('bun') || globalThis.process.execPath, script, ...args]);
      expect(new TextDecoder().decode(process.stderr)).toBe('');
      expect(process.exitCode).toBe(0);
      const output = JSON.parse(new TextDecoder().decode(process.stdout));
      expect(output.scope).toEqual(['index', 'recorded-behavior']);
      expect(output.behavior.passed).toBe(true);
      expect(output.behavior.checkpointCount).toBe(13);
    }
    report.recordedBehavior.verification = await verifyBehaviorReplay(pair.original, pair.replayed, pair.mapping);
    expect((await verifyReportFile(await saveReport(report), { behavior: true })).behavior.passed).toBe(true);
    const standalone = await verifyReportFile(await saveReport(recordedExport(pair)), { behavior: true });
    expect(standalone.scope).toEqual(['recorded-behavior']);
    expect(standalone.index).toBeNull();
  });

  test('CLI refuses injected world/horizon or a receipt inconsistent with its retained request', async () => {
    const pair = await realPair('HGA-013');
    for (const mutate of [
      recorded => { delete recorded.recipe.worldContext; },
      recorded => { recorded.recipe.months = 24; },
      recorded => { recorded.recipe.initialState = {}; },
      recorded => { recorded.recipe.seed = 43; },
      recorded => { recorded.receipt.frames[5].edited.metrics.meanRent += 1; },
      recorded => { recorded.verification = { passed: true }; },
    ]) {
      const recorded = recordedExport(pair); mutate(recorded);
      await expect(verifyReportFile(await saveReport(recorded), { behavior: true })).rejects.toThrow();
    }
  });

  test('an invalid download causes a nonzero CLI exit without a success manifest', async () => {
    const script = fileURLToPath(new URL('../scripts/verify-helios-law-report.js', import.meta.url));
    const path = await saveReport({ schemaVersion: 'hbl-helios-law-report.v1' }, 'invalid.json');
    const child = Bun.spawnSync([process.execPath, script, path]);
    expect(child.exitCode).toBe(1);
    expect(new TextDecoder().decode(child.stdout)).toBe('');
    const error = JSON.parse(new TextDecoder().decode(child.stderr));
    expect(error.status).toBe('failed');
    expect(error.caveat).toBe(VERIFICATION_CAVEAT);
  });
});
