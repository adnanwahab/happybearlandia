import { getLaw } from '../laws/catalog.js';
import { pairedLawFrames } from '../laws/behavior-playback.js';
import { validateResidentRules } from '../resident-rules.js';

export const BEHAVIOR_BRIDGE_VERSION = 'hbl-helios-behavior-bridge.1.1.0';
export const BEHAVIOR_RECEIPT_VERSION = 'hbl-helios-behavior-receipt.v2';
export const BEHAVIOR_RUN_VERSION = 'hbl-helios-behavior-run.1.0.0';
export const BEHAVIOR_POPULATION_MINUTES = 7 * 24 * 60;
const API_RECEIPT_VERSION = 'hbl-law-behavior-receipt.v1';
const WORLD_CONTEXT = Object.freeze({
  id: 'helios-law-behavior-world.v1',
  synthetic: true,
  source: 'Two-district geometry used by test/laws.test.js; authored synthetic inputs.',
  disclosure: 'Two synthetic district anchors 4 km apart. No real geography, buildings or residents are supplied; other parameters retain existing model defaults.',
  districts: Object.freeze([
    Object.freeze({ id: 'west', name: 'Synthetic west', label: 'Synthetic west', x: 0, z: 0, locationSource: 'synthetic' }),
    Object.freeze({ id: 'east', name: 'Synthetic east', label: 'Synthetic east', x: 4000, z: 0, locationSource: 'synthetic' }),
  ]),
});

// Explicit cross-catalog associations. Equal numeric suffixes have no meaning.
// Every association is a narrower executable proxy, not a legal-text compiler.
const BRIDGES = {
  'HGA-013': {
    sourceProposalId: 'HFL-013', sourceProposalTitle: '30-Day Permit Decision Act',
    metric: 'Median permit processing days',
    option: 'Set service deadlines for routine, complete residential permit applications without waiving safety review.',
    lawId: 23, targetTitle: 'Fast-track permits: approve “by right” if a project meets code.',
    engine: 'city', mechanism: 'permit-queue-capacity', factors: { permits: 2 },
    label: 'Permit processing capacity', editableStrength: true,
    scope: 'Double the existing monthly permit-processing capacity and record 12 months in the synthetic City model.',
    limits: [
      'This throughput proxy does not implement a 30-day deadline, legal by-right approval, safety review, or appeals.',
      'Financing, utilities, staff and construction constraints remain active; additional capacity can produce no completed homes.',
      'The receipt does not report median permit-processing days. Its available City outcomes are separate recorded measures.',
    ],
  },
  'HGA-031': {
    sourceProposalId: 'HFL-031', sourceProposalTitle: 'Affordable Childcare for Every Family Act',
    metric: 'Childcare costs as share of income',
    option: 'Scale quality childcare capacity and offer means-sensitive affordability assistance.',
    lawId: 47, targetTitle: 'Make child care affordable: subsidies, a cap at a share of income, or more providers.',
    engine: 'population', mechanism: 'childcare-subsidy-and-capacity',
    patch: { childcareSubsidyFraction: 0.75, childcareCapacity: 500 },
    label: 'Childcare subsidy and available seats', editableStrength: false,
    scope: 'Use the existing 75% care-fee subsidy and 500-seat scenario, then record seven days of synthetic household behavior in two districts.',
    limits: [
      'The proxy does not implement means testing, an income-share cap, quality regulation or provider staffing and financing.',
      'The shared subsidy also discounts enrolled camp fees. Actual care attendance still depends on age, schedules and guardian constraints.',
      'The local receipt reports actual childcare fees paid and subsidy exposure, not childcare costs as a share of income or a financed public-program budget.',
    ],
  },
  'HGA-042': {
    sourceProposalId: 'HFL-042', sourceProposalTitle: 'Paid Sick Days Act',
    metric: 'Paid sick leave coverage',
    option: 'Guarantee a modest accrual of paid sick time with anti-retaliation protections.',
    lawId: 11, targetTitle: 'Guarantee paid sick days nationwide.',
    engine: 'population', mechanism: 'paid-sick-workday-allowance', patch: { workPaidSickDays: 7 },
    label: 'Paid sick-workday allowance', editableStrength: false,
    scope: 'Set the existing annual allowance to seven paid scheduled workdays and record seven days of synthetic worker behavior in two districts.',
    limits: [
      'Seven days is a synthetic allowance, not the proposed law’s specified accrual or an implementation of anti-retaliation protection.',
      'Illness and absence requests retain the existing model rules. A seven-day sample may contain no eligible sick-leave event.',
      'The bounded receipt omits leave payment and coverage ledgers; general activity cannot establish paid-leave uptake or health benefits.',
    ],
  },
  'HGA-095': {
    sourceProposalId: 'HFL-095', sourceProposalTitle: 'Reliable Public Transit Act',
    metric: 'Transit wait time',
    option: 'Improve bus and rail reliability and suitable demand-responsive services where needed.',
    lawId: 83, targetTitle: 'Run more frequent buses: shorter waits matter more than new lines.',
    engine: 'population', mechanism: 'transit-service-frequency', factors: { transitService: 1.5 },
    label: 'Transit service frequency', editableStrength: true,
    scope: 'Raise the existing transit-service index by 50% and record seven days of synthetic mode choice and travel between two districts.',
    limits: [
      'The service index changes modeled wait, availability and capacity, including rail and housing-choice utility; it is not a reliability or timetable model.',
      'No demand-responsive service, route construction, operating budget or walking/in-vehicle speed change is introduced.',
      'The receipt reports actual planned and experienced travel where available, not a direct transit-wait-time series or a guaranteed reduction.',
    ],
  },
};

const METRICS = {
  population: {
    trips: ['Planned trips', 'trips'], completedTrips: ['Completed trips', 'trips'],
    meanCommuteMinutes: ['Planned travel', 'minutes/trip'],
    meanExperiencedTravelMinutes: ['Experienced travel', 'minutes/trip'],
    deniedBoardings: ['Denied boardings', 'boardings'],
    employmentRate: ['Employed workers', 'fraction'], meanHousingBurden: ['Housing burden', 'fraction'],
    modeledUtility: ['Modeled utility', 'model units'], activeTrips: ['Active trips', 'trips'],
    moves: ['Moves', 'moves'], businessRevenue: ['Business revenue', 'synthetic USD'],
    transitCrowding: ['Transit crowding', 'model index'],
  },
  city: {
    entitledCapacity: ['Permitted capacity, not built homes', 'capacity units'],
    housingUnits: ['Built housing units', 'units'], availableUnits: ['Available units', 'units'],
    meanRent: ['Mean rent', 'synthetic USD/month'], meanRentBurden: ['Rent burden', 'fraction'],
    meanSavings: ['Household savings', 'synthetic USD'], jobs: ['Job positions', 'jobs'],
    employmentRate: ['Employed workers', 'fraction'], completedProjects: ['Completed projects', 'projects'],
    balance: ['Treasury balance', 'synthetic USD'], debt: ['Debt', 'synthetic USD'],
    meanTripMinutes: ['Recorded trip time', 'minutes/trip'],
  },
};
const ACTOR_FIELDS = {
  population: ['activity', 'mode', 'commuteMinutes', 'employmentStatus', 'homeDistrictId', 'workDistrictId', 'x', 'z'],
  city: ['districtId', 'unitId', 'monthlyIncome', 'monthlyRent', 'savings', 'unhoused'],
};
const LOCAL_POPULATION_METRICS = {
  ...METRICS.population,
  childcareAccruedCost: ['Childcare fees accrued', 'synthetic USD'],
  childcarePaidCost: ['Childcare fees paid by households', 'synthetic USD'],
  childcareSubsidyExposure: ['Childcare subsidy exposure, not a public budget', 'synthetic USD exposure'],
  childCareMinutes: ['Childcare attended', 'child-minutes'],
  parentCareLostWorkMinutes: ['Work time lost to care constraints', 'adult-minutes'],
};
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const finite = value => typeof value === 'number' && Number.isFinite(value);
const own = (value, key) => Object.hasOwn(value, key);
const numericFieldsEqual = (actual = {}, expected = {}) => Object.keys(actual).length === Object.keys(expected).length
  && Object.entries(expected).every(([key, value]) => actual[key] === value);

function targetUnchanged(entry) {
  const target = getLaw(entry.lawId);
  return target?.supported === true && target.id === `law-${entry.lawId}`
    && target.title === entry.targetTitle && target.mapping?.engine === entry.engine
    && target.mapping.mechanism === entry.mechanism && !target.mapping.intervention
    && numericFieldsEqual(target.mapping.parameterFactors, entry.factors)
    && numericFieldsEqual(target.mapping.parameterPatch, entry.patch);
}

function publicMapping(heliosId, entry) {
  return {
    lawId: entry.lawId, label: entry.label, scope: entry.scope, limits: [...entry.limits],
    editableStrength: entry.editableStrength, engine: entry.engine,
    unit: entry.engine === 'city' ? 'month' : 'minute', heliosId,
    targetTitle: entry.targetTitle, bridgeVersion: BEHAVIOR_BRIDGE_VERSION,
  };
}

/** A fresh copy of common synthetic inputs; never selected for a desired outcome. */
export function behaviorWorldContext(mapping) {
  checkedMapping(mapping);
  return structuredClone(WORLD_CONTEXT);
}

/** A missing or changed source/target association stays explicitly unavailable. */
export function behaviorMapping(law) {
  if (!object(law) || typeof law.id !== 'string' || !own(BRIDGES, law.id)) return null;
  const entry = BRIDGES[law.id];
  if (law.sourceProposalId !== entry.sourceProposalId || law.sourceProposalTitle !== entry.sourceProposalTitle
    || law.suggestedMeasures?.[0] !== entry.metric || law.illustrativeLocalOption !== entry.option
    || !targetUnchanged(entry)) return null;
  return publicMapping(law.id, entry);
}

function checkedMapping(mapping) {
  const entry = object(mapping) && typeof mapping.heliosId === 'string' && own(BRIDGES, mapping.heliosId)
    ? BRIDGES[mapping.heliosId] : null;
  if (!entry || mapping.lawId !== entry.lawId || mapping.engine !== entry.engine
    || mapping.targetTitle !== entry.targetTitle || mapping.bridgeVersion !== BEHAVIOR_BRIDGE_VERSION
    || !targetUnchanged(entry)) throw new Error('The source-bound behavior mapping is unavailable or changed.');
  return publicMapping(mapping.heliosId, entry);
}

function validateRequest(input, mapping) {
  if (!object(input)) throw new TypeError('Behavior settings must be an object.');
  if (Object.keys(input).some(key => !['seed', 'population', 'implementationStrength'].includes(key))) {
    throw new TypeError('Only seed, population and implementationStrength may configure this bounded behavior run.');
  }
  const seed = own(input, 'seed') ? input.seed : 42;
  const population = own(input, 'population') ? input.population : 30;
  const implementationStrength = own(input, 'implementationStrength') ? input.implementationStrength : 1;
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('Behavior seed must be a uint32 integer.');
  if (!Number.isInteger(population) || population < 1 || population > 60) throw new RangeError('Use 1–60 synthetic people.');
  if (!finite(implementationStrength) || implementationStrength < 0 || implementationStrength > 1) {
    throw new RangeError('Implementation strength must be a number from 0 to 1.');
  }
  if (!mapping.editableStrength && implementationStrength !== 1) throw new RangeError('This mechanism has a fixed setting; its implementation strength must be 1.');
  return { lawId: mapping.lawId, seed, population, implementationStrength };
}

/** Same bounded body accepted by the existing API and the local comparison worker. */
export function behaviorRequest(law, settings = {}) {
  const mapping = behaviorMapping(law);
  if (!mapping) throw new Error('No checked behavior proxy is available for this Helios proposal.');
  return validateRequest(settings, mapping);
}

/** Local worker recipe. The existing server API keeps its separate 720-minute limit. */
export function behaviorRunOptions(law, settings = {}) {
  const mapping = behaviorMapping(law);
  if (!mapping) throw new Error('No checked behavior proxy is available for this Helios proposal.');
  return {
    ...validateRequest(settings, mapping),
    worldContext: behaviorWorldContext(mapping),
    ...(mapping.engine === 'city' ? { months: 12 } : { minutes: BEHAVIOR_POPULATION_MINUTES }),
  };
}

function metricDefinitions(engine, local) {
  return local && engine === 'population' ? LOCAL_POPULATION_METRICS : METRICS[engine];
}
function projectMetrics(metrics, engine) {
  return Object.fromEntries(Object.keys(metricDefinitions(engine, true)).filter(key => finite(metrics?.[key])).map(key => [key, metrics[key]]));
}
function projectActors(actors, engine) {
  return actors.slice(0, 12).filter(row => typeof row?.id === 'string' && row.id.length > 0 && row.id.length <= 90)
    .map(row => Object.fromEntries(['id', 'label', ...ACTOR_FIELDS[engine]].filter(key => {
      const value = row[key];
      return value === null || finite(value) || typeof value === 'boolean' || typeof value === 'string' && value.length <= 120;
    }).map(key => [key, row[key]])));
}

/** Pure, bounded projection of actual worker output; no server-only imports. */
export function behaviorReceipt(result, suppliedMapping) {
  const mapping = checkedMapping(suppliedMapping);
  if (result?.law?.number !== mapping.lawId || result.law.id !== `law-${mapping.lawId}`
    || result.law.title !== mapping.targetTitle) throw new Error('Behavior result belongs to a different HBL mechanism.');
  if (result.status === 'mechanism-unavailable') return {
    schemaVersion: BEHAVIOR_RECEIPT_VERSION, status: 'mechanism-unavailable', law: { id: result.law.id, number: result.law.number, title: result.law.title },
    frames: [], manifest: null, reason: String(result.reason || 'The model mechanism is unavailable.'), limitations: [...mapping.limits],
  };
  if (result.status !== 'completed' || result.engine !== mapping.engine) throw new Error('No completed matching behavior run is available.');
  const pairs = pairedLawFrames(result);
  const receipt = {
    schemaVersion: BEHAVIOR_RECEIPT_VERSION, status: 'completed',
    law: { id: result.law.id, number: result.law.number, title: result.law.title },
    engine: result.engine, unit: mapping.unit,
    manifest: {
      modelVersion: result.manifest?.modelVersion, seed: result.manifest?.seed,
      ...(result.engine === 'population' && own(result.manifest ?? {}, 'residentRules')
        ? { residentRules: structuredClone(result.manifest.residentRules) } : {}),
      population: result.manifest?.population, implementationStrength: result.manifest?.implementationStrength,
      pairedInitialState: result.manifest?.pairedInitialState === true,
      start: pairs[0]?.time, end: pairs.at(-1)?.time, recordedCheckpoints: pairs.length,
      recipeVersion: BEHAVIOR_RUN_VERSION,
      worldContext: structuredClone(result.manifest?.worldContext),
      scope: 'Versioned two-district synthetic world; the associated Helios wording is not compiled into the model.',
    },
    frames: pairs.map(frame => ({ time: frame.time,
      baseline: { metrics: projectMetrics(frame.baseline, result.engine), actors: projectActors(frame.baselineActors, result.engine) },
      edited: { metrics: projectMetrics(frame.treatment, result.engine), actors: projectActors(frame.treatmentActors, result.engine) },
    })),
    limitations: [
      'One paired run from the same synthetic initial state and seed; not calibrated real-world evidence.',
      WORLD_CONTEXT.disclosure,
      'Local Population runs cover seven model days; the separate server API retains its 12-hour window.',
      'At most 12 fixed-index synthetic actors per checkpoint, not a representative population sample.',
      ...(result.limitations || []).filter(value => typeof value === 'string'),
    ],
  };
  validateReceipt(receipt, mapping);
  return receipt;
}

function validateReceipt(receipt, mapping) {
  const local = receipt?.schemaVersion === BEHAVIOR_RECEIPT_VERSION;
  if ((!local && receipt?.schemaVersion !== API_RECEIPT_VERSION) || receipt.status !== 'completed'
    || receipt.law?.number !== mapping.lawId || receipt.law.id !== `law-${mapping.lawId}`
    || receipt.law.title !== mapping.targetTitle || receipt.engine !== mapping.engine || receipt.unit !== mapping.unit) {
    throw new Error('A completed receipt for the exact mapped HBL mechanism is required.');
  }
  const manifest = receipt.manifest;
  if (!object(manifest) || manifest.pairedInitialState !== true || typeof manifest.modelVersion !== 'string' || !manifest.modelVersion.trim()) {
    throw new Error('The receipt is missing a paired, versioned model manifest.');
  }
  validateRequest({ seed: manifest.seed, population: manifest.population, implementationStrength: manifest.implementationStrength }, mapping);
  // Older receipts contain recorded observations without a rule manifest.
  // Preserve their playback; validate explicitly recorded rules when available.
  if (mapping.engine === 'population' && own(manifest, 'residentRules')) validateResidentRules(manifest.residentRules);
  if (local && (manifest.recipeVersion !== BEHAVIOR_RUN_VERSION
    || JSON.stringify(manifest.worldContext) !== JSON.stringify(WORLD_CONTEXT))) {
    throw new Error('The local receipt requires the exact versioned two-district recipe.');
  }
  if (!Array.isArray(receipt.frames) || receipt.frames.length < 2 || receipt.frames.length > 100
    || manifest.recordedCheckpoints !== receipt.frames.length || manifest.start !== 0
    || manifest.end !== (mapping.engine === 'city' ? 12 : local ? BEHAVIOR_POPULATION_MINUTES : 720)
    || receipt.frames[0]?.time !== manifest.start || receipt.frames.at(-1)?.time !== manifest.end) {
    throw new Error('The receipt does not contain the bounded recorded horizon.');
  }
  let priorTime = -1;
  for (const frame of receipt.frames) {
    if (!finite(frame?.time) || frame.time <= priorTime || frame.time > manifest.end) throw new Error('Recorded checkpoint times must be finite and strictly ordered.');
    if (mapping.engine === 'city' && !Number.isInteger(frame.time)) throw new Error('City checkpoints require whole months.');
    priorTime = frame.time;
    for (const arm of ['baseline', 'edited']) {
      const value = frame[arm];
      if (!object(value?.metrics) || !Array.isArray(value.actors) || value.actors.length > 12) throw new Error('A bounded recorded metrics/actor pair is required.');
      const ids = new Set();
      for (const actor of value.actors) {
        if (typeof actor?.id !== 'string' || !actor.id || actor.id.length > 90 || ids.has(actor.id)) throw new Error('Recorded actor IDs must be unique within each arm.');
        ids.add(actor.id);
      }
    }
  }
}

/** Read one recorded pair; missing values remain unavailable, never zero-filled. */
export function summarizeBehavior(receipt, suppliedMapping, frameIndex = receipt?.frames?.length - 1) {
  const mapping = checkedMapping(suppliedMapping);
  validateReceipt(receipt, mapping);
  if (!Number.isInteger(frameIndex) || frameIndex < 0 || frameIndex >= receipt.frames.length) throw new RangeError('Choose an existing recorded checkpoint.');
  const frame = receipt.frames[frameIndex];
  const metrics = Object.entries(metricDefinitions(mapping.engine, receipt.schemaVersion === BEHAVIOR_RECEIPT_VERSION)).map(([id, [label, unit]]) => {
    const baseline = finite(frame.baseline.metrics[id]) ? frame.baseline.metrics[id] : null;
    const edited = finite(frame.edited.metrics[id]) ? frame.edited.metrics[id] : null;
    const available = baseline !== null && edited !== null;
    return { id, label, unit, status: available ? 'available' : 'unavailable', baseline, edited, delta: available ? edited - baseline : null };
  });
  const editedActors = new Map(frame.edited.actors.map(actor => [actor.id, actor]));
  const changedActors = [];
  let sampleCount = 0;
  for (const before of frame.baseline.actors) {
    const after = editedActors.get(before.id);
    if (!after) continue;
    sampleCount += 1;
    const changes = ACTOR_FIELDS[mapping.engine].filter(field => own(before, field) && own(after, field)
      && !Object.is(before[field], after[field])).map(field => ({ field, baseline: before[field], edited: after[field] }));
    if (changes.length) changedActors.push({ id: before.id, label: before.label || before.id, changes });
  }
  return {
    metrics, changedActors, time: frame.time, unit: mapping.unit, manifest: { ...receipt.manifest },
    limitations: [...mapping.limits, ...(receipt.limitations || []).filter(value => typeof value === 'string'),
      'Unchanged tracked actors do not establish zero effect outside this bounded sample. Missing outcome fields are not inferred.'],
    sampleCount, changedCount: changedActors.length, unchangedCount: sampleCount - changedActors.length,
    unmatchedCount: frame.baseline.actors.length + frame.edited.actors.length - sampleCount * 2,
    frameIndex, checkpointCount: receipt.frames.length,
  };
}
