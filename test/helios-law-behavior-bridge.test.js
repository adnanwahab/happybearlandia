import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { getLaw } from '../world/laws/catalog.js';
import { compareLaw } from '../world/laws/comparison.js';
import { createLawBehaviorHandler } from '../world/laws/behavior-api.js';
import { POPULATION_RESIDENT_RULES } from '../world/resident-rules.js';
import {
  behaviorMapping, behaviorRequest, behaviorRunOptions, behaviorWorldContext,
  behaviorReceipt, summarizeBehavior, BEHAVIOR_RECEIPT_VERSION, BEHAVIOR_POPULATION_MINUTES,
} from '../world/helios-laws/behavior-bridge.js';

const catalog = JSON.parse(readFileSync(new URL('../world/helios-laws/catalog.json', import.meta.url)));
const law = id => catalog.goals.find(row => row.id === id);
const mappings = { 'HGA-013': 23, 'HGA-031': 47, 'HGA-042': 11, 'HGA-095': 83 };

async function run(id, settings = {}) {
  const source = law(id), mapping = behaviorMapping(source), request = behaviorRequest(source, settings);
  const result = await compareLaw(behaviorRunOptions(source, settings));
  return { mapping, request, result, receipt: behaviorReceipt(result, mapping) };
}

describe('source-bound Helios behavior bridge', () => {
  test('only four explicitly associated proposals map to the reviewed HBL namespace', () => {
    expect(catalog.goals.filter(row => behaviorMapping(row)).map(row => row.id).sort()).toEqual(Object.keys(mappings));
    for (const [id, target] of Object.entries(mappings)) {
      const mapping = behaviorMapping(law(id));
      expect(mapping.lawId).toBe(target);
      expect(mapping.heliosId).toBe(id);
      expect(mapping.targetTitle).toBe(getLaw(target).title);
      expect(mapping.engine).toBe(getLaw(target).mapping.engine);
      expect(mapping.scope.length).toBeGreaterThan(30);
      expect(mapping.limits.length).toBeGreaterThan(1);
      expect(mapping.lawId).not.toBe(Number(id.slice(4)));
    }
    expect(behaviorMapping(law('HGA-047'))).toBeNull();
    expect(behaviorMapping(law('HGA-083'))).toBeNull();
    expect(behaviorMapping(law('HGA-011'))).toBeNull();
    expect(behaviorMapping(law('HGA-023'))).toBeNull();
  });

  test('identity, title, first measure and exact implementation text all bind the association', () => {
    const source = law('HGA-031');
    for (const changed of [null, {}, { ...source, id: 'law-47' }, { ...source, id: 'HFL-031' },
      { ...source, sourceProposalId: 'HFL-047' }, { ...source, sourceProposalTitle: source.sourceProposalTitle + ' revised' },
      { ...source, suggestedMeasures: ['Another outcome'] }, { ...source, suggestedMeasures: [] },
      { ...source, illustrativeLocalOption: 'An unrelated replacement mechanism' }]) {
      expect(behaviorMapping(changed)).toBeNull();
      expect(() => behaviorRequest(changed)).toThrow();
    }
  });

  test('request defaults and numeric-factor strength preserve the bounded existing API contract', () => {
    expect(behaviorRequest(law('HGA-031'))).toEqual({ lawId: 47, seed: 42, population: 30, implementationStrength: 1 });
    for (const id of ['HGA-013', 'HGA-095']) {
      expect(behaviorMapping(law(id)).editableStrength).toBe(true);
      expect(behaviorRequest(law(id), { seed: 0xffffffff, population: 60, implementationStrength: 0 }).implementationStrength).toBe(0);
      expect(behaviorRequest(law(id), { seed: 0, population: 1, implementationStrength: 0.5 }).population).toBe(1);
    }
    for (const id of ['HGA-031', 'HGA-042']) {
      expect(behaviorMapping(law(id)).editableStrength).toBe(false);
      expect(() => behaviorRequest(law(id), { implementationStrength: 0.5 })).toThrow();
      expect(() => behaviorRequest(law(id), { implementationStrength: 0 })).toThrow();
    }
  });

  test('malformed inputs, workload expansion and arbitrary engine injections are refused', () => {
    const source = law('HGA-095');
    for (const settings of [null, [], '42', { seed: -1 }, { seed: 1.1 }, { seed: 0x100000000 },
      { seed: '42' }, { population: 0 }, { population: 61 }, { population: 2.5 },
      { population: NaN }, { implementationStrength: Infinity }, { implementationStrength: -0.1 },
      { implementationStrength: 1.1 }, { implementationStrength: '1' }, { seed: undefined },
      { lawId: 47 }, { years: 30 }, { minutes: 10000 }, { initialState: {} }, { worldContext: {} }, { effect: 20 }]) {
      expect(() => behaviorRequest(source, settings)).toThrow();
    }
  });

  test('returned mappings are detached and cannot redirect a source-bound result', () => {
    const mapping = behaviorMapping(law('HGA-031'));
    mapping.lawId = 83;
    mapping.limits.push('mutated');
    expect(behaviorMapping(law('HGA-031')).lawId).toBe(47);
    expect(behaviorMapping(law('HGA-031')).limits).not.toContain('mutated');
    expect(() => behaviorReceipt({}, mapping)).toThrow();
  });

  test('local worker recipes pin two common synthetic districts and engine-specific bounded clocks', () => {
    const population = behaviorRunOptions(law('HGA-095'));
    expect(population.minutes).toBe(10080);
    expect(population).not.toHaveProperty('months');
    expect(population.worldContext.synthetic).toBe(true);
    expect(population.worldContext.districts.map(row => [row.id, row.x, row.z])).toEqual([['west', 0, 0], ['east', 4000, 0]]);
    const city = behaviorRunOptions(law('HGA-013'));
    expect(city.months).toBe(12);
    expect(city).not.toHaveProperty('minutes');
    expect(city.worldContext).toEqual(population.worldContext);
    population.worldContext.districts[0].x = 999;
    expect(behaviorWorldContext(behaviorMapping(law('HGA-095'))).districts[0].x).toBe(0);
    expect(behaviorRequest(law('HGA-095'))).not.toHaveProperty('worldContext');
  });

  test('actual City permit pair projects into the API receipt and exact recorded summary', async () => {
    const { mapping, request, result, receipt } = await run('HGA-013', { population: 9, implementationStrength: 0.5 });
    expect(receipt.engine).toBe('city');
    expect(receipt.unit).toBe('month');
    expect(receipt.schemaVersion).toBe(BEHAVIOR_RECEIPT_VERSION);
    expect(receipt.manifest.worldContext).toEqual(result.manifest.worldContext);
    expect(receipt.frames[0].time).toBe(0);
    expect(receipt.frames.at(-1).time).toBe(12);
    expect(receipt.manifest).toMatchObject({ seed: 42, population: 9, implementationStrength: 0.5, pairedInitialState: true });
    expect(result.manifest.selectedParameters.permits).toBe(Math.round(result.manifest.initialParameters.permits * 1.5));
    const summary = summarizeBehavior(receipt, mapping);
    const housing = summary.metrics.find(row => row.id === 'housingUnits');
    expect(housing.baseline).toBe(result.baseline.metrics.housingUnits);
    expect(housing.edited).toBe(result.selected.metrics.housingUnits);
    expect(housing.delta).toBe(result.selected.metrics.housingUnits - result.baseline.metrics.housingUnits);
    expect(summary.sampleCount).toBeGreaterThan(0);
    expect(summary.sampleCount).toBeLessThanOrEqual(12);
    expect(summary.changedCount + summary.unchangedCount).toBe(summary.sampleCount);
    const zero = summarizeBehavior(receipt, mapping, 0);
    expect(zero.time).toBe(0);
    expect(zero.metrics.filter(row => row.status === 'available').every(row => row.delta === 0)).toBe(true);
    const handler = createLawBehaviorHandler({ compare: async input => {
      expect(input).toMatchObject({ ...request, months: 12 });
      return result;
    } });
    const response = await handler(new Request('http://localhost:3000/api/law-behavior', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(request),
    }));
    expect(response.status).toBe(200);
    const api = await response.json();
    expect(receipt.frames).toEqual(api.frames);
    expect(receipt.law).toEqual(api.law);
  }, 60000);

  test('actual Population transit pair preserves actor observations and zero-strength control', async () => {
    const { mapping, result, receipt } = await run('HGA-095', { population: 8 });
    expect(receipt.engine).toBe('population');
    expect(receipt.frames[0].time).toBe(0);
    expect(receipt.frames.at(-1).time).toBe(BEHAVIOR_POPULATION_MINUTES);
    expect(result.manifest.selectedConfig.transitService).toBe(result.manifest.initialConfig.transitService * 1.5);
    expect(receipt.frames[0].baseline.actors.map(row => row.id)).toEqual(receipt.frames[0].edited.actors.map(row => row.id));
    const summary = summarizeBehavior(receipt, mapping);
    expect(summary.time).toBe(BEHAVIOR_POPULATION_MINUTES);
    for (const row of summary.metrics.filter(row => row.status === 'available')) {
      expect(row.baseline).toBe(result.baseline.metrics[row.id]);
      expect(row.edited).toBe(result.selected.metrics[row.id]);
    }
    const control = await run('HGA-095', { population: 8, implementationStrength: 0 });
    expect(summarizeBehavior(control.receipt, mapping).metrics.filter(row => row.status === 'available').every(row => row.delta === 0)).toBe(true);
    expect(summarizeBehavior(control.receipt, mapping).changedCount).toBe(0);
  }, 60000);

  test('the default weekly transit fixture records travel and actual checkpoint differences', async () => {
    const { mapping, result, receipt } = await run('HGA-095');
    expect(result.baseline.metrics.completedTrips).toBeGreaterThan(0);
    expect(result.selected.metrics.completedTrips).toBeGreaterThan(0);
    const travel = summarizeBehavior(receipt, mapping).metrics.find(row => row.id === 'meanExperiencedTravelMinutes');
    expect(travel.delta).toBe(result.selected.metrics.meanExperiencedTravelMinutes - result.baseline.metrics.meanExperiencedTravelMinutes);
    expect(travel.delta).not.toBe(0);
    expect(receipt.frames.some((_, index) => summarizeBehavior(receipt, mapping, index).changedCount > 0)).toBe(true);
  }, 60000);

  test('Population receipts retain actual resident rules while older recorded receipts still play back', async () => {
    const { mapping, result, receipt } = await run('HGA-095', { population: 3 });
    expect(result.manifest.residentRules).toEqual(POPULATION_RESIDENT_RULES);
    expect(result.manifest.residentRules).toEqual(result.baseline.snapshot.residentRules);
    expect(result.manifest.residentRules).not.toBe(result.baseline.snapshot.residentRules);
    expect(receipt.manifest.residentRules).toEqual(result.manifest.residentRules);
    expect(receipt.manifest.residentRules).not.toBe(result.manifest.residentRules);
    const older = structuredClone(receipt);
    delete older.manifest.residentRules;
    expect(summarizeBehavior(older, mapping).metrics).toEqual(summarizeBehavior(receipt, mapping).metrics);
    expect(summarizeBehavior(older, mapping).manifest).not.toHaveProperty('residentRules');
    const legacy = structuredClone(receipt);
    legacy.manifest.residentRules = { pedestrian: 'sidewalks.v1', encounters: 'resident-encounters.v1' };
    expect(summarizeBehavior(legacy, mapping).manifest.residentRules).toEqual(legacy.manifest.residentRules);
    const invalid = structuredClone(receipt);
    invalid.manifest.residentRules.citizenLife = 'unsupported-version';
    expect(() => summarizeBehavior(invalid, mapping)).toThrow('resident rules');
    result.manifest.residentRules.citizenLife = 'unsupported-version';
    expect(() => behaviorReceipt(result, mapping)).toThrow('resident rules');
    expect(receipt.manifest.residentRules).toEqual(POPULATION_RESIDENT_RULES);
  }, 60000);

  test('local childcare ledger values are observed outputs while paid-leave outcomes remain unavailable', async () => {
    const childcare = await run('HGA-031');
    const summary = summarizeBehavior(childcare.receipt, childcare.mapping);
    for (const id of ['childcareAccruedCost', 'childcarePaidCost', 'childcareSubsidyExposure']) {
      const row = summary.metrics.find(metric => metric.id === id);
      expect(row.baseline).toBe(childcare.result.baseline.metrics[id]);
      expect(row.edited).toBe(childcare.result.selected.metrics[id]);
      expect(row.delta).toBe(childcare.result.selected.metrics[id] - childcare.result.baseline.metrics[id]);
    }
    expect(summary.metrics.find(row => row.id === 'childcarePaidCost').delta).toBeLessThan(0);
    expect(summary.metrics.find(row => row.id === 'childcareSubsidyExposure').unit).toBe('synthetic USD exposure');
    expect(summary.changedCount).toBe(0);
    const sick = await run('HGA-042');
    expect(sick.result.baseline.metrics.employmentPaidSickMinutes).toBe(0);
    expect(sick.result.selected.metrics.employmentPaidSickMinutes).toBe(0);
    const sickSummary = summarizeBehavior(sick.receipt, sick.mapping);
    expect(sickSummary.metrics.some(row => row.id === 'employmentPaidSickMinutes')).toBe(false);
    expect(sickSummary.metrics.filter(row => row.status === 'available').every(row => row.delta === 0)).toBe(true);
  }, 60000);

  test('the unchanged server API keeps its 720-minute, geometry-free v1 receipt', async () => {
    const source = law('HGA-095'), mapping = behaviorMapping(source), body = behaviorRequest(source, { population: 8 });
    const handler = createLawBehaviorHandler();
    const response = await handler(new Request('http://localhost:3000/api/law-behavior', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    }));
    expect(response.status).toBe(200);
    const receipt = await response.json();
    expect(receipt.schemaVersion).toBe('hbl-law-behavior-receipt.v1');
    expect(receipt.manifest.end).toBe(720);
    expect(receipt.manifest).not.toHaveProperty('worldContext');
    expect(summarizeBehavior(receipt, mapping).time).toBe(720);
    expect(summarizeBehavior(receipt, mapping).metrics.some(row => row.id === 'childcarePaidCost')).toBe(false);
  }, 60000);

  test('missing metrics remain unavailable and changed actors are joined only by exact ID', async () => {
    const { mapping, receipt } = await run('HGA-013', { population: 6 });
    const changed = structuredClone(receipt), last = changed.frames.at(-1);
    delete last.edited.metrics.meanRent;
    last.baseline.actors = [{ id: 'household-a', label: 'A', savings: 30 }, { id: 'only-baseline', savings: 12 }];
    last.edited.actors = [{ id: 'household-a', label: 'A', savings: 35 }, { id: 'only-edited', savings: 12 }];
    const summary = summarizeBehavior(changed, mapping);
    expect(summary.metrics.find(row => row.id === 'meanRent')).toMatchObject({ status: 'unavailable', edited: null, delta: null });
    expect(summary.changedActors).toEqual([{ id: 'household-a', label: 'A', changes: [{ field: 'savings', baseline: 30, edited: 35 }] }]);
    expect(summary.sampleCount).toBe(1);
    expect(summary.unmatchedCount).toBe(2);
  }, 60000);

  test('wrong law, missing pairing, truncated clocks and fabricated checkpoint requests fail explicitly', async () => {
    const { mapping, result, receipt } = await run('HGA-013', { population: 3 });
    expect(() => behaviorReceipt(result, behaviorMapping(law('HGA-031')))).toThrow();
    expect(() => behaviorReceipt({ ...result, manifest: { ...result.manifest, pairedInitialState: false } }, mapping)).toThrow();
    for (const invalid of [
      { ...receipt, law: { ...receipt.law, number: 47 } },
      { ...receipt, engine: 'population' },
      { ...receipt, schemaVersion: 'unknown' },
      { ...receipt, manifest: { ...receipt.manifest, modelVersion: null } },
      { ...receipt, manifest: { ...receipt.manifest, worldContext: {} } },
      { ...receipt, manifest: { ...receipt.manifest, end: 13 } },
      { ...receipt, frames: receipt.frames.slice(1) },
      { ...receipt, frames: [receipt.frames[0], receipt.frames[0], ...receipt.frames.slice(1)] },
    ]) expect(() => summarizeBehavior(invalid, mapping)).toThrow();
    for (const index of [-1, 0.5, receipt.frames.length, NaN]) expect(() => summarizeBehavior(receipt, mapping, index)).toThrow();
  }, 60000);

  test('pure receipt exposes only bounded observation fields', async () => {
    const { mapping, result } = await run('HGA-013', { population: 3 });
    const altered = structuredClone(result);
    altered.baseline.timeline[0].metrics.privateMetric = 999;
    altered.baseline.timeline[0].actors[0].privateJournal = 'private-only';
    altered.manifest.privateToken = 'private-only';
    const receipt = behaviorReceipt(altered, mapping);
    expect(JSON.stringify(receipt)).not.toContain('private-only');
    expect(JSON.stringify(receipt)).not.toContain('privateMetric');
    expect(receipt.frames.every(frame => frame.baseline.actors.length <= 12 && frame.edited.actors.length <= 12)).toBe(true);
  }, 60000);
});
