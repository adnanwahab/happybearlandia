import { MODEL_VERSION, DEFAULT_ASSUMPTIONS, describeLaw, normalizeAssumptions, simulateLaw } from './model.js';
import { BEHAVIOR_RECEIPT_VERSION, BEHAVIOR_RUN_VERSION, behaviorMapping, behaviorRunOptions, summarizeBehavior } from './behavior-bridge.js';
import { POPULATION_VERSION } from '../population/contracts.js';
import { VERSION as CITY_VERSION } from '../city/contracts.js';

export const VERIFICATION_SCHEMA_VERSION = 'hbl-helios-computation-verification.v1';
export const CANONICALIZATION_VERSION = 'hbl-canonical-json.v1';
export const VERIFICATION_CAVEAT = 'Verification establishes that recorded data match the stated computation or replay. It does not establish empirical validity, policy efficacy or causal benefit in the real world. A SHA-256 digest identifies these canonical data; it is not a signature or remote attestation that a trusted simulator executed them.';
export const NUMERIC_TOLERANCE = Object.freeze({ absolute: 1e-10, relative: 1e-12 });
const POINT_FIELDS = ['year', 'baseline', 'scenario', 'delta', 'adoption', 'low', 'high'];
const ASSUMPTION_FIELDS = Object.keys(DEFAULT_ASSUMPTIONS);
const own = (value, key) => Object.hasOwn(value, key);
const finite = value => typeof value === 'number' && Number.isFinite(value);
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const copy = value => structuredClone(value);
const near = (a, b) => Math.abs(a - b) <= NUMERIC_TOLERANCE.absolute
  + NUMERIC_TOLERANCE.relative * Math.max(Math.abs(a), Math.abs(b));

/** Versioned JSON-data serialization: sorted object keys, original array order,
 * finite ECMAScript numbers, and JSON's -0 => 0 convention. No rounding, Unicode
 * normalization, toJSON hooks, omitted values, or executable accessors. */
export function canonicalSerialize(value) {
  const ancestors = new Set();
  function encode(item) {
    if (item === null || typeof item === 'string' || typeof item === 'boolean') return JSON.stringify(item);
    if (typeof item === 'number') {
      if (!Number.isFinite(item)) throw new TypeError('Canonical data require finite numbers.');
      return JSON.stringify(item);
    }
    if (!Array.isArray(item) && !plain(item)) throw new TypeError('Canonical data must contain only JSON values and plain objects.');
    if (ancestors.has(item)) throw new TypeError('Canonical data cannot contain a cycle.');
    if (Object.getOwnPropertySymbols(item).length) throw new TypeError('Canonical data cannot contain symbol keys.');
    const descriptors = Object.getOwnPropertyDescriptors(item);
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (Array.isArray(item) && key === 'length') continue;
      if (!descriptor.enumerable || !own(descriptor, 'value')) throw new TypeError('Canonical data require enumerable data properties.');
    }
    ancestors.add(item);
    let encoded;
    if (Array.isArray(item)) {
      if (Object.keys(item).length !== item.length || Array.from({ length: item.length }, (_, i) => own(item, i)).some(found => !found)) {
        throw new TypeError('Canonical arrays cannot contain holes or extra properties.');
      }
      encoded = `[${item.map(encode).join(',')}]`;
    } else {
      encoded = `{${Object.keys(item).sort().map(key => `${JSON.stringify(key)}:${encode(item[key])}`).join(',')}}`;
    }
    ancestors.delete(item);
    return encoded;
  }
  return encode(value);
}

async function digestText(text) {
  if (!globalThis.crypto?.subtle || typeof TextEncoder !== 'function') {
    throw new Error('SHA-256 verification requires Web Crypto; verification was not performed.');
  }
  const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

/** Hash canonical JSON, not display text or rounded table cells. */
export async function canonicalDigest(value) {
  return digestText(canonicalSerialize(value));
}

async function readBundled(relative) {
  const url = new URL(relative, import.meta.url);
  if (url.protocol === 'file:' && globalThis.Bun?.file) return globalThis.Bun.file(url).text();
  if (typeof fetch !== 'function') throw new Error('The bundled source authority cannot be read in this runtime.');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The bundled source authority is unavailable (${response.status}).`);
  return response.text();
}

let authorityPromise;
async function bundledAuthority() {
  if (!authorityPromise) {
    authorityPromise = (async () => {
      const [catalogText, sourceText] = await Promise.all([readBundled('./catalog.json'), readBundled('./provenance.json')]);
      const catalog = JSON.parse(catalogText), source = JSON.parse(sourceText);
      if (source.schemaVersion !== 'hbl-helios-catalog-source.v1' || !/^[a-f0-9]{40}$/.test(source.commit)
        || !/^[a-f0-9]{64}$/.test(source.sha256) || source.lawCount !== 100
        || catalog.metadata?.schema !== source.catalogSchema || catalog.metadata?.version !== source.catalogVersion
        || !Array.isArray(catalog.goals) || catalog.goals.length !== 100
        || new Set(catalog.goals.map(law => law.id)).size !== 100) {
        throw new Error('The bundled Helios catalog authority is malformed.');
      }
      if (await digestText(catalogText) !== source.sha256) throw new Error('The bundled Helios catalog does not match its pinned SHA-256.');
      canonicalSerialize(source);
      catalog.goals.forEach(describeLaw);
      return { source, laws: new Map(catalog.goals.map(law => [law.id, law])) };
    })().catch(error => { authorityPromise = undefined; throw error; });
  }
  return authorityPromise;
}

async function checkedSource(law, source) {
  const bundled = await bundledAuthority();
  if (canonicalSerialize(source) !== canonicalSerialize(bundled.source)) {
    throw new Error('The report source is missing, changed or from a different catalog revision.');
  }
  if (!bundled.laws.has(law?.id) || canonicalSerialize(law) !== canonicalSerialize(bundled.laws.get(law.id))) {
    throw new Error('The law is missing or differs from its exact pinned catalog record.');
  }
  return bundled;
}

function checkedIndex(law, result) {
  const spec = describeLaw(law);
  if (!plain(result) || result.schemaVersion !== 'hbl-helios-law-scenario.v1'
    || result.modelVersion !== MODEL_VERSION || result.lawId !== law.id
    || canonicalSerialize(result.spec) !== canonicalSerialize(spec)) {
    throw new Error('The index result has a missing, changed or stale law/model identity.');
  }
  if (!plain(result.assumptions) || ASSUMPTION_FIELDS.some(field => !own(result.assumptions, field))) {
    throw new Error('The index result must retain every normalized assumption.');
  }
  const assumptions = normalizeAssumptions(result.assumptions);
  if (!Array.isArray(result.points) || result.points.length !== assumptions.years + 1) {
    throw new Error('The index result must retain its complete annual timeline.');
  }
  for (const [year, point] of result.points.entries()) {
    if (!plain(point) || point.year !== year || POINT_FIELDS.some(field => !finite(point[field]))) {
      throw new Error('Each recorded annual point must have its exact year and complete finite quantities.');
    }
  }
  if (!plain(result.final) || POINT_FIELDS.some(field => !finite(result.final[field]))) {
    throw new Error('The index result is missing its complete terminal record.');
  }
  canonicalSerialize(result);
  return { spec, assumptions };
}

function traceAt(spec, assumptions, point, year) {
  const reachFraction = assumptions.reach / 100;
  const capacityFraction = assumptions.capacity / 100;
  const effectFraction = assumptions.effect / 100;
  const elapsedYears = year - assumptions.delayYears;
  const rawProgress = elapsedYears / assumptions.rolloutYears;
  const progress = Math.min(1, Math.max(0, rawProgress));
  // Deliberately derive the direct delta separately from simulateLaw's
  // scenario-minus-baseline arithmetic. Tolerance covers floating-point order.
  const smoothstep = 3 * progress ** 2 - 2 * progress ** 3;
  const attainableShare = reachFraction * capacityFraction;
  const adoptionShare = attainableShare * smoothstep;
  const baseline = 100;
  const delta = baseline * spec.direction * effectFraction * adoptionShare;
  const scenario = baseline + delta;
  const outcome = effect => baseline + baseline * spec.direction * (effect / 100) * adoptionShare;
  const corners = [outcome(Math.max(-50, assumptions.effect - assumptions.sensitivity)), outcome(Math.min(50, assumptions.effect + assumptions.sensitivity))];
  const calculated = { year, baseline, scenario, delta, adoption: 100 * adoptionShare, low: Math.min(...corners), high: Math.max(...corners) };
  const matches = Object.fromEntries(POINT_FIELDS.map(field => [field, near(calculated[field], point[field])]));
  return {
    schemaVersion: 'hbl-helios-index-trace.v1', modelVersion: MODEL_VERSION, lawId: spec.id, year,
    inputs: { ...assumptions, direction: spec.direction, baseline },
    intermediates: { reachFraction, capacityFraction, effectFraction, elapsedYears, rawProgress, progress, smoothstep, attainableShare, adoptionShare },
    calculated, recorded: copy(point), matches, match: Object.values(matches).every(Boolean), tolerance: { ...NUMERIC_TOLERANCE },
  };
}

/** Numeric derivation for one selected year. This is an arithmetic explanation,
 * not a claim that the inputs were fitted to evidence or that the law works. */
export function explainIndexComputation(law, result, selectedYear) {
  const { spec, assumptions } = checkedIndex(law, result);
  if (!Number.isInteger(selectedYear) || selectedYear < 0 || selectedYear > assumptions.years) {
    throw new RangeError('Choose a recorded whole year within the index horizon.');
  }
  return traceAt(spec, assumptions, result.points[selectedYear], selectedYear);
}

function formulaCheck(spec, assumptions, points) {
  let maxAbsoluteError = 0;
  let passed = true;
  for (const [year, point] of points.entries()) {
    const trace = traceAt(spec, assumptions, point, year);
    passed &&= trace.match;
    for (const field of POINT_FIELDS) maxAbsoluteError = Math.max(maxAbsoluteError, Math.abs(trace.calculated[field] - point[field]));
  }
  return { passed, checkpointCount: points.length, maxAbsoluteError, tolerance: { ...NUMERIC_TOLERANCE } };
}

function firstMismatch(recorded, recomputed, path = '$') {
  if (canonicalSerialize(recorded) === canonicalSerialize(recomputed)) return null;
  if ((plain(recorded) && plain(recomputed)) || (Array.isArray(recorded) && Array.isArray(recomputed))) {
    const keys = [...new Set([...Object.keys(recorded), ...Object.keys(recomputed)])].sort();
    for (const key of keys) {
      const next = `${path}[${JSON.stringify(key)}]`;
      if (!own(recorded, key) || !own(recomputed, key)) return { path: next, reason: 'missing field', recorded: own(recorded, key) ? recorded[key] : null, recomputed: own(recomputed, key) ? recomputed[key] : null };
      const mismatch = firstMismatch(recorded[key], recomputed[key], next);
      if (mismatch) return mismatch;
    }
  }
  return { path, reason: 'different value', recorded, recomputed };
}

async function comparisonHashes(authority, input, recorded, recomputed) {
  const [recordedDigest, recomputedDigest] = await Promise.all([
    canonicalDigest({ authority, input, result: recorded }),
    canonicalDigest({ authority, input, result: recomputed }),
  ]);
  return { algorithm: 'SHA-256', canonicalization: CANONICALIZATION_VERSION, recorded: recordedDigest, recomputed: recomputedDigest };
}

/** Execute a fresh model run, then compare every unrounded field. Formula and
 * controls are separate checks, not substitutes for exact recorded equality. */
export async function verifyIndexRun(law, result, source) {
  await checkedSource(law, source);
  const { spec, assumptions } = checkedIndex(law, result);
  const fresh = simulateLaw(law, assumptions);
  const mismatch = firstMismatch(result, fresh);
  const fullHistory = { passed: mismatch === null, checkpointCount: fresh.points.length, firstMismatch: mismatch };
  const independentFormula = formulaCheck(spec, assumptions, result.points);
  const zero = simulateLaw(law, { ...assumptions, effect: 0 });
  const maxAbsoluteDelta = Math.max(...zero.points.map(point => Math.abs(point.delta)));
  const zeroEffect = { passed: zero.points.every(point => point.baseline === 100 && point.scenario === 100 && point.delta === 0), maxAbsoluteDelta };
  const toReach = assumptions.reach > 0 ? assumptions.reach / 2 : 50;
  const probe = simulateLaw(law, { ...assumptions, reach: toReach });
  const expectedChange = fresh.points.some((point, year) => {
    const before = traceAt(spec, assumptions, point, year).calculated.delta;
    const after = traceAt(spec, probe.assumptions, probe.points[year], year).calculated.delta;
    return !near(before, after);
  });
  const observedChange = fresh.points.some((point, year) => !near(point.delta, probe.points[year].delta));
  const reachPerturbation = {
    passed: formulaCheck(spec, probe.assumptions, probe.points).passed && expectedChange === observedChange,
    fromReach: assumptions.reach, toReach, expectedChange, observedChange,
    finalBefore: copy(fresh.final), finalAfter: copy(probe.final),
  };
  const authority = { modelVersion: MODEL_VERSION, source: copy(source), lawId: law.id };
  const input = { law: copy(law), assumptions: { ...assumptions } };
  const hashes = await comparisonHashes(authority, input, result, fresh);
  const passed = fullHistory.passed && independentFormula.passed && zeroEffect.passed && reachPerturbation.passed;
  return {
    schemaVersion: VERIFICATION_SCHEMA_VERSION, kind: 'index', status: passed ? 'passed' : 'failed', passed,
    authority, input, checks: { fullHistory, independentFormula, zeroEffect, reachPerturbation }, hashes,
    checkpointCount: fresh.points.length, caveat: VERIFICATION_CAVEAT,
  };
}

async function checkedBehavior(originalReceipt, replayedReceipt, suppliedMapping) {
  const bundled = await bundledAuthority();
  const law = bundled.laws.get(suppliedMapping?.heliosId);
  const mapping = law && behaviorMapping(law);
  if (!mapping || canonicalSerialize(suppliedMapping) !== canonicalSerialize(mapping)) {
    throw new Error('A complete, current source-bound behavior mapping is required.');
  }
  const modelVersion = mapping.engine === 'city' ? CITY_VERSION : POPULATION_VERSION;
  for (const receipt of [originalReceipt, replayedReceipt]) {
    if (receipt?.schemaVersion !== BEHAVIOR_RECEIPT_VERSION || receipt?.manifest?.modelVersion !== modelVersion
      || receipt?.manifest?.recipeVersion !== BEHAVIOR_RUN_VERSION) {
      throw new Error('Behavior replay requires a current local v2 receipt and current engine/recipe versions.');
    }
    const summary = summarizeBehavior(receipt, mapping); // Preserve every existing bridge validation.
    canonicalSerialize(receipt);
    if (!Array.isArray(receipt.limitations) || !receipt.limitations.every(value => typeof value === 'string')
      || typeof receipt.manifest.scope !== 'string') throw new Error('The behavior receipt is missing its scope or limitations.');
    // Current v2 recipes produce 13 monthly or 97 weekly checkpoints. An
    // abbreviated receipt is not complete replay evidence even if its end matches.
    const checkpointCount = mapping.engine === 'city' ? 13 : 97;
    const stride = mapping.engine === 'city' ? 1 : 105;
    const allowedMetrics = new Set(summary.metrics.map(metric => metric.id));
    const actorFields = mapping.engine === 'city'
      ? ['id', 'label', 'districtId', 'unitId', 'monthlyIncome', 'monthlyRent', 'savings', 'unhoused']
      : ['id', 'label', 'activity', 'mode', 'commuteMinutes', 'employmentStatus', 'homeDistrictId', 'workDistrictId', 'x', 'z'];
    const actorCount = Math.min(12, mapping.engine === 'city' ? Math.max(1, Math.round(receipt.manifest.population / 3)) : receipt.manifest.population);
    if (receipt.frames.length !== checkpointCount) throw new Error('Complete behavior replay requires every checkpoint of the current recipe.');
    for (const [index, frame] of receipt.frames.entries()) {
      if (frame.time !== index * stride) throw new Error('Behavior checkpoint times differ from the current bounded sampling recipe.');
      for (const arm of ['baseline', 'edited']) {
        const { metrics, actors } = frame[arm];
        if (!plain(metrics) || Object.entries(metrics).some(([key, value]) => !allowedMetrics.has(key) || !finite(value))) {
          throw new Error('Behavior metrics must retain only finite, recorded, supported measurements.');
        }
        if (actors.length !== actorCount || actors.some(actor => !plain(actor)
          || Object.keys(actor).length !== actorFields.length || actorFields.some(field => !own(actor, field))
          || Object.values(actor).some(value => value !== null && !finite(value) && typeof value !== 'string' && typeof value !== 'boolean'))) {
          throw new Error('Complete behavior replay requires every field of the bounded recorded actor sample.');
        }
      }
    }
  }
  const settings = ({ manifest }) => ({ seed: manifest.seed, population: manifest.population, implementationStrength: manifest.implementationStrength });
  const input = behaviorRunOptions(law, settings(originalReceipt));
  const replayInput = behaviorRunOptions(law, settings(replayedReceipt));
  if (canonicalSerialize(input) !== canonicalSerialize(replayInput)) {
    throw new Error('A behavior replay must use the exact original seed, population, strength, world and horizon.');
  }
  return { law, mapping, modelVersion, input, source: bundled.source };
}

/** Compare full receipts from two separately executed runs. This function does
 * not itself execute a worker or attest that its caller used a fresh worker. */
export async function verifyBehaviorReplay(originalReceipt, replayedReceipt, mapping) {
  const checked = await checkedBehavior(originalReceipt, replayedReceipt, mapping);
  const authority = {
    modelVersion: checked.modelVersion, source: copy(checked.source), heliosLawId: checked.law.id,
    lawId: checked.mapping.lawId, bridgeVersion: checked.mapping.bridgeVersion,
    receiptVersion: BEHAVIOR_RECEIPT_VERSION, recipeVersion: BEHAVIOR_RUN_VERSION,
  };
  const mismatch = firstMismatch(originalReceipt, replayedReceipt);
  const passed = mismatch === null;
  let metricValueCount = 0, actorRecordCount = 0;
  for (const frame of originalReceipt.frames) for (const arm of ['baseline', 'edited']) {
    metricValueCount += Object.keys(frame[arm].metrics).length;
    actorRecordCount += frame[arm].actors.length;
  }
  const hashes = await comparisonHashes(authority, checked.input, originalReceipt, replayedReceipt);
  return {
    schemaVersion: VERIFICATION_SCHEMA_VERSION, kind: 'behavior', status: passed ? 'passed' : 'failed', passed,
    authority, input: checked.input,
    checks: { fullReceipt: { passed, checkpointCount: originalReceipt.frames.length, firstMismatch: mismatch } },
    hashes, checkpointCount: originalReceipt.frames.length, metricValueCount, actorRecordCount,
    caveat: VERIFICATION_CAVEAT,
  };
}
