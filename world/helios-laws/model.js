import { LAW_DEFINITIONS } from './definitions.js';

export const MODEL_VERSION = 'hbl-helios-rollout.1.0.0';
export const DEFAULT_ASSUMPTIONS = Object.freeze({
  years: 10,
  reach: 60,
  capacity: 70,
  effect: 20,
  rolloutYears: 4,
  delayYears: 0,
  sensitivity: 10,
});

const BOUNDS = Object.freeze({
  years: [1, 30, true],
  reach: [0, 100],
  capacity: [0, 100],
  effect: [-50, 50],
  rolloutYears: [0.5, 15],
  delayYears: [0, 15],
  sensitivity: [0, 30],
});

/** Validate a scenario recipe without coercing, dropping, or clipping inputs. */
export function normalizeAssumptions(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) {
    throw new TypeError('Scenario assumptions must be an object.');
  }
  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(BOUNDS, key)) throw new TypeError(`Unknown scenario assumption: ${key}.`);
  }
  const result = {};
  for (const [key, [minimum, maximum, integer]] of Object.entries(BOUNDS)) {
    const value = Object.hasOwn(input, key) ? input[key] : DEFAULT_ASSUMPTIONS[key];
    if (typeof value !== 'number' || !Number.isFinite(value)
      || value < minimum || value > maximum || (integer && !Number.isInteger(value))) {
      throw new RangeError(`${key} must be ${integer ? 'an integer' : 'a number'} from ${minimum} to ${maximum}.`);
    }
    result[key] = value;
  }
  return result;
}

/** Preserve the pinned catalog's measure and implementation text verbatim. */
export function describeLaw(law) {
  if (!law || typeof law !== 'object' || typeof law.id !== 'string'
    || !Object.hasOwn(LAW_DEFINITIONS, law.id)) {
    throw new RangeError('Choose a supported catalog proposal, HGA-001 through HGA-100.');
  }
  const definition = LAW_DEFINITIONS[law.id];
  if (!Array.isArray(law.suggestedMeasures) || law.suggestedMeasures[0] !== definition.metric) {
    throw new Error(`The first measure for ${law.id} is missing or differs from the versioned definition.`);
  }
  if (typeof law.illustrativeLocalOption !== 'string' || !law.illustrativeLocalOption.trim()) {
    throw new Error(`The implementation option for ${law.id} is missing.`);
  }
  return {
    id: law.id,
    metric: definition.metric,
    direction: definition.direction,
    lever: law.illustrativeLocalOption,
    version: MODEL_VERSION,
  };
}

// This is an authored rollout assumption, not a fitted adoption mechanism.
// The cubic starts and finishes with zero slope and is fixed after rollout.
function rolloutAt(year, assumptions) {
  const elapsed = (year - assumptions.delayYears) / assumptions.rolloutYears;
  const progress = Math.max(0, Math.min(1, elapsed));
  return progress * progress * (3 - 2 * progress);
}

/**
 * Compare one illustrative implementation with a fixed index-100 baseline.
 * This aggregate model has no agents, RNG, city entities or observed outcomes.
 */
export function simulateLaw(law, inputs = {}) {
  const spec = describeLaw(law);
  const assumptions = normalizeAssumptions(inputs);
  const attainableShare = assumptions.reach / 100 * (assumptions.capacity / 100);
  // Sensitivity changes only the assumed effectiveness, within its valid domain.
  // These two corners are not a probability distribution or confidence interval.
  const effectLow = Math.max(-50, assumptions.effect - assumptions.sensitivity);
  const effectHigh = Math.min(50, assumptions.effect + assumptions.sensitivity);
  const points = [];
  for (let year = 0; year <= assumptions.years; year += 1) {
    const adoptionShare = attainableShare * rolloutAt(year, assumptions);
    const indexedOutcome = effect => 100 * (1 + spec.direction * effect / 100 * adoptionShare);
    const scenario = indexedOutcome(assumptions.effect);
    const corners = [indexedOutcome(effectLow), indexedOutcome(effectHigh)];
    points.push({
      year,
      baseline: 100,
      scenario,
      delta: scenario - 100,
      adoption: adoptionShare * 100,
      low: Math.min(...corners),
      high: Math.max(...corners),
    });
  }
  return {
    schemaVersion: 'hbl-helios-law-scenario.v1',
    modelVersion: MODEL_VERSION,
    lawId: spec.id,
    spec,
    assumptions,
    points,
    final: points.at(-1),
  };
}
