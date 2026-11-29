import { createPopulationModel, stepPopulation, inspectPerson, serializePopulation, restorePopulation } from './model.js';
import { normalizePopulationConfig, POPULATION_VERSION } from './contracts.js';
import { encodeCheckpointGraph, decodeCheckpointGraph } from './checkpoint.js';
import { COMPLETE_SAVE_MAX_BYTES } from '../save-limits.js';
import { auditPopulation } from './invariants.js';

export const CITIZEN_LAB_VERSION = 'citizen-lab.v1';
export const CITIZEN_LAB_SCENARIO_VERSION = 'citizen-lab-city.v1';
export const CITIZEN_LAB_LIMITS = Object.freeze({
  maxPopulation: 5000, maxDays: 30, maxAgentSteps: 3000000,
  stepMinutes: 30, maxAdvanceDays: 7, maxCheckpointBytes: COMPLETE_SAVE_MAX_BYTES,
});
const POLICY_KEYS = ['childcareSubsidyFraction', 'childcareHourlyCost', 'childcareCapacity'];
const NEEDS = ['hunger', 'energy', 'fun', 'social', 'hygiene', 'bladder', 'comfort'];
const ARMS = ['baseline', 'policy'];
const copy = value => structuredClone(value);
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const requireCondition = (condition, message) => { if (!condition) throw new TypeError(message); };
const boundedInteger = (value, min, max, label) => requireCondition(Number.isSafeInteger(value) && value >= min && value <= max, `${label} must be an integer from ${min} to ${max}.`);
const mean = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
const sum = values => values.reduce((total, value) => total + value, 0);

export const DEFAULT_CITIZEN_LAB_OPTIONS = Object.freeze({
  population: 250, seed: 42,
  baseline: Object.freeze({ childcareSubsidyFraction: 0, childcareHourlyCost: 8, childcareCapacity: 12 }),
  policy: Object.freeze({ childcareSubsidyFraction: .75, childcareHourlyCost: 8, childcareCapacity: 24 }),
});

export const CITIZEN_LAB_METRICS = Object.freeze([
  { id: 'meanHouseholdSavings', label: 'Mean household savings', unit: 'USD / household', description: 'Current household savings, averaged over actual households.' },
  { id: 'childcarePaid', label: 'Childcare fees paid', unit: 'USD', description: 'Cumulative care costs settled by the existing household ledger.' },
  { id: 'subsidyExposure', label: 'Subsidy exposure', unit: 'USD exposure', description: 'Cumulative modeled subsidy exposure. A public funding ledger is not modeled.' },
  { id: 'careHours', label: 'Childcare attended', unit: 'child-hours', description: 'Cumulative actual care attendance, measured in the Population model.' },
  { id: 'parentWorkLostHours', label: 'Work time lost to care', unit: 'adult-hours', description: 'Cumulative scheduled parental work time lost to care constraints.' },
  { id: 'careEnrollment', label: 'Children enrolled in care', unit: 'children', description: 'Latest daily allocation of care places; enrollment is distinct from attendance.' },
  { id: 'unmetNeeds', label: 'Citizens with a need below 35', unit: 'people', description: 'Current actual residents with any of the seven modeled needs below 35/100.' },
  { id: 'meanEnergy', label: 'Mean energy', unit: 'points / 100', description: 'Current mean modeled energy; an illustrative game need, not measured health.' },
  { id: 'meanConnection', label: 'Mean connection', unit: 'points / 100', description: 'Current mean modeled social need.' },
].map(Object.freeze));

const ASSUMPTIONS = Object.freeze([
  'Both futures use the same synthetic Population citizens, households, initial state, seed and fixed 30-minute outer steps.',
  'Only childcare subsidy fraction, hourly fee and care capacity may differ. Capacity changes are available immediately; construction, staffing expansion and eligibility reform are not modeled here.',
  'Childcare allocation, actual attendance, household spending and employment use the existing Population rules. Capacity and household resources can prevent access.',
  'Subsidy exposure is an accrued modeled obligation, not funded government expenditure. There is no public subsidy funding ledger in this model.',
  'Needs, wants, memories and household differences are synthetic model outputs. They are not observations of real people, human votes or calibrated forecasts.',
  'This bounded CPU comparison uses one worker and two Population arms. Three-million-person simulation, resident sharding and WebGPU execution are not implemented by this page.',
]);

function validatePolicy(input, defaults) {
  requireCondition(plain(input), 'Childcare parameters must be an object.');
  requireCondition(Object.keys(input).every(key => POLICY_KEYS.includes(key)), 'Only childcare subsidy, hourly cost and capacity can be changed.');
  const values = { ...defaults, ...input };
  requireCondition(Number.isFinite(values.childcareSubsidyFraction) && values.childcareSubsidyFraction >= 0 && values.childcareSubsidyFraction <= 1, 'Childcare subsidy fraction must be between 0 and 1.');
  requireCondition(Number.isFinite(values.childcareHourlyCost) && values.childcareHourlyCost >= 0 && values.childcareHourlyCost <= 100, 'Childcare hourly cost must be between 0 and 100 USD.');
  boundedInteger(values.childcareCapacity, 0, 10000000, 'Childcare capacity');
  return values;
}

export function validateCitizenLabOptions(options = {}) {
  requireCondition(plain(options), 'Comparison options must be an object.');
  requireCondition(Object.keys(options).every(key => ['population', 'seed', 'baseline', 'policy'].includes(key)), 'Unknown citizen comparison option.');
  const population = options.population ?? DEFAULT_CITIZEN_LAB_OPTIONS.population;
  const seed = options.seed ?? DEFAULT_CITIZEN_LAB_OPTIONS.seed;
  boundedInteger(population, 10, CITIZEN_LAB_LIMITS.maxPopulation, 'Actual citizen count');
  boundedInteger(seed, 0, 4294967295, 'Seed');
  const baseline = validatePolicy(options.baseline ?? {}, DEFAULT_CITIZEN_LAB_OPTIONS.baseline);
  const policy = validatePolicy(options.policy === undefined ? DEFAULT_CITIZEN_LAB_OPTIONS.policy : options.policy, baseline);
  return { population, seed, baseline, policy };
}

/** Shared synthetic geography and service assumptions, not a map of real parcels. */
function scenarioContext(population) {
  return {
    journalsEnabled: false,
    districts: [
      { id: 'garden', label: 'Garden neighborhood', x: 0, z: 0, rent: 1400, housingUnits: population, jobs: population, transit: .75, services: 1, environment: .7, locationSource: 'synthetic' },
      { id: 'riverside', label: 'Riverside neighborhood', x: 1000, z: 0, rent: 1100, housingUnits: population, jobs: population, transit: .75, services: 1, environment: .6, locationSource: 'synthetic' },
    ],
    buildings: [
      { id: 'garden-homes', kind: 'home', center: [0, 0] },
      { id: 'garden-work', kind: 'work', center: [150, 100] },
      { id: 'garden-care', kind: 'childcare', center: [100, 0] },
      { id: 'garden-school', kind: 'school', center: [50, 100] },
      { id: 'garden-park', kind: 'park', center: [-100, 50] },
      { id: 'riverside-homes', kind: 'home', center: [1000, 0] },
      { id: 'riverside-work', kind: 'work', center: [1150, 100] },
      { id: 'riverside-care', kind: 'childcare', center: [1100, 0] },
      { id: 'riverside-school', kind: 'school', center: [1050, 100] },
      { id: 'riverside-park', kind: 'park', center: [900, 50] },
    ],
  };
}

function baseConfig(options) {
  return normalizePopulationConfig({
    population: options.population, representedPopulation: 0, seed: options.seed,
    snapshotId: CITIZEN_LAB_SCENARIO_VERSION,
    medianIncome: 48000, initialBufferMonths: .5,
    ...options.baseline,
  });
}

/** A deterministic integrity checksum, not a security signature or empirical validation. */
function checksum(value) {
  const text = JSON.stringify(value);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return `fnv1a32:${(hash >>> 0).toString(16).padStart(8, '0')}:${text.length}`;
}

function effectiveMaxDays(population) {
  return Math.min(CITIZEN_LAB_LIMITS.maxDays, Math.floor(CITIZEN_LAB_LIMITS.maxAgentSteps / (population * 2 * (1440 / CITIZEN_LAB_LIMITS.stepMinutes))));
}

function observe(model) {
  let unmetNeeds = 0;
  for (let i = 0; i < model.people.age.length; i++) if (NEEDS.some(key => model.people[key][i] < 35)) unmetNeeds++;
  return {
    meanHouseholdSavings: mean(model.households.savings),
    childcarePaid: sum(model.households.childcarePaidTotal ?? []),
    subsidyExposure: model.children.totals.subsidyExposure,
    careHours: model.children.totals.paidCareMinutes / 60,
    parentWorkLostHours: model.children.totals.parentCareLostWorkMinutes / 60,
    careEnrollment: sum(model.children.careEnrollment),
    unmetNeeds,
    meanEnergy: mean(model.people.energy),
    meanConnection: mean(model.people.social),
  };
}

function recordDay(lab) {
  lab.timeline.push({ day: lab.day, minute: lab.day * 1440, baseline: observe(lab.baseline), policy: observe(lab.policy) });
}

export function createCitizenLab(input = {}) {
  const options = validateCitizenLabOptions(input);
  const initial = createPopulationModel(baseConfig(options), scenarioContext(options.population));
  const initialState = encodeCheckpointGraph(serializePopulation(initial));
  const baseline = restorePopulation(decodeCheckpointGraph(initialState));
  const policy = restorePopulation(decodeCheckpointGraph(initialState));
  // Initial state is cloned before the intervention. Neither branch is regenerated.
  policy.config = normalizePopulationConfig({ ...policy.config, ...options.policy });
  const lab = {
    schemaVersion: CITIZEN_LAB_VERSION, options, day: 0, initialState,
    initialChecksum: checksum(initialState), baseline, policy, timeline: [],
  };
  recordDay(lab);
  return lab;
}

export function citizenLabRecipe(lab) {
  return {
    schemaVersion: 'citizen-lab.recipe.v1', modelVersion: POPULATION_VERSION,
    scenarioVersion: CITIZEN_LAB_SCENARIO_VERSION,
    citizenLifeVersion: lab.baseline.citizenLife?.schemaVersion ?? null,
    residentRules: copy(lab.baseline.residentRules),
    stepMinutes: CITIZEN_LAB_LIMITS.stepMinutes, options: copy(lab.options),
  };
}

export function validateCitizenLabAdvance(lab, days = 1) {
  requireCondition(lab?.schemaVersion === CITIZEN_LAB_VERSION, 'Create or restore a comparison first.');
  boundedInteger(days, 1, CITIZEN_LAB_LIMITS.maxAdvanceDays, 'Days to advance');
  requireCondition(lab.day + days <= effectiveMaxDays(lab.options.population), `This population is limited to ${effectiveMaxDays(lab.options.population)} modeled days per comparison.`);
  return days;
}

export function stepCitizenLab(lab, { days = 1 } = {}) {
  validateCitizenLabAdvance(lab, days);
  for (let day = 0; day < days; day++) {
    for (let step = 0; step < 1440 / CITIZEN_LAB_LIMITS.stepMinutes; step++) {
      for (const arm of ARMS) stepPopulation(lab[arm], { tick: lab[arm].tick + 1, minutes: CITIZEN_LAB_LIMITS.stepMinutes });
    }
    lab.day++;
    recordDay(lab);
  }
  return lab;
}

function defaultPersonIndex(model) {
  for (const child of model.children.indices) {
    if (model.people.ageYears[child] < model.config.childSupervisionAge && model.people.parent1[child] >= 0) return model.people.parent1[child];
  }
  return 0;
}

function personIndex(model, value) {
  if (value === undefined || value === null) return defaultPersonIndex(model);
  const prefix = `${model.prefix}-p`;
  const index = typeof value === 'number' ? value : typeof value === 'string' && value.startsWith(prefix) ? Number(value.slice(prefix.length)) : NaN;
  boundedInteger(index, 0, model.people.age.length - 1, 'Citizen index');
  requireCondition(typeof value !== 'string' || value === `${prefix}${index}`, 'Choose a citizen from this comparison.');
  return index;
}

function householdValues(model, index) {
  const h = model.people.household[index];
  let subsidyExposure = 0, careMinutes = 0;
  for (const child of model.children.indices) if (model.people.household[child] === h) {
    subsidyExposure += model.children.subsidyExposure[child];
    careMinutes += model.children.careMinutes[child];
  }
  return {
    savings: model.households.savings[h], annualIncome: model.households.income[h],
    monthlyRent: model.households.rent[h], childcarePaid: model.households.childcarePaidTotal?.[h] ?? 0,
    subsidyExposure, careHours: careMinutes / 60,
  };
}

function inspect(model, index) {
  const person = inspectPerson(model, index, { track: false });
  // Keep a full city's neighbors out of a one-person UI response.
  if (person.social?.nearby) {
    person.social.nearbyTotal = person.social.nearby.length;
    person.social.nearby = person.social.nearby.slice(0, 20);
  }
  return { ...person, household: householdValues(model, index) };
}

function distribution(lab) {
  let higher = 0, lower = 0, unchanged = 0;
  for (let i = 0; i < lab.baseline.households.size.length; i++) {
    const delta = lab.policy.households.savings[i] - lab.baseline.households.savings[i];
    if (delta > .01) higher++; else if (delta < -.01) lower++; else unchanged++;
  }
  return { householdSavings: { higher, lower, unchanged, total: higher + lower + unchanged, threshold: .01, unit: 'actual households', interpretation: 'Savings differences only; these counts do not classify overall welfare.' } };
}

export function snapshotCitizenLab(lab, { personId, offset = 0, limit = 100 } = {}) {
  requireCondition(lab?.schemaVersion === CITIZEN_LAB_VERSION, 'Create or restore a comparison first.');
  boundedInteger(offset, 0, lab.options.population - 1, 'Citizen page offset');
  boundedInteger(limit, 1, 100, 'Citizen page size');
  const model = lab.baseline, index = personIndex(model, personId ?? lab.selectedPersonId);
  const baseline = inspect(lab.baseline, index), policy = inspect(lab.policy, index);
  const latest = lab.timeline.at(-1);
  const parents = new Set(), householdsWithChildren = new Set();
  for (const child of model.children.indices) {
    householdsWithChildren.add(model.people.household[child]);
    for (const key of ['parent1', 'parent2']) if (model.people[key][child] >= 0) parents.add(model.people[key][child]);
  }
  const citizens = [];
  for (let i = offset; i < Math.min(model.people.age.length, offset + limit); i++) citizens.push({
    id: `${model.prefix}-p${i}`, name: model.houseProfiles?.people?.[`${model.prefix}-p${i}`]?.name ?? `Resident ${i + 1}`,
    index: i, ageYears: model.people.ageYears[i], householdId: `${model.prefix}-h${model.people.household[i]}`,
    hasChildren: householdsWithChildren.has(model.people.household[i]), careParent: parents.has(i),
  });
  return {
    schemaVersion: 'citizen-lab.snapshot.v1', modelVersion: POPULATION_VERSION,
    citizenLifeVersion: model.citizenLife?.schemaVersion ?? null,
    day: lab.day, minute: model.minute,
    population: model.people.age.length, representedPopulation: model.people.age.length * model.weight,
    counts: { people: model.people.age.length, households: model.households.size.length, children: model.children.indices.length },
    recipe: citizenLabRecipe(lab),
    pairing: { initialStateChecksum: lab.initialChecksum, checksumMethod: 'FNV-1a 32-bit over the typed graph; integrity diagnostic, not a signature', sameInitialState: true, interventionMinute: 0, sharedPersonIds: true, arms: ['baseline', 'policy'] },
    metrics: CITIZEN_LAB_METRICS.map(definition => ({ ...definition, baseline: latest.baseline[definition.id], policy: latest.policy[definition.id], delta: latest.policy[definition.id] - latest.baseline[definition.id] })),
    timeline: copy(lab.timeline), citizens,
    citizenPage: { offset, limit, total: model.people.age.length, nextOffset: offset + limit < model.people.age.length ? offset + limit : null },
    selected: {
      id: baseline.id, index, baseline, policy,
      delta: {
        householdSavings: policy.household.savings - baseline.household.savings,
        childcarePaid: policy.household.childcarePaid - baseline.household.childcarePaid,
        childcareSubsidyExposure: policy.household.subsidyExposure - baseline.household.subsidyExposure,
        careHours: policy.household.careHours - baseline.household.careHours,
        needs: Object.fromEntries(NEEDS.map(key => [key, policy.needs[key] - baseline.needs[key]])),
      },
    },
    distribution: distribution(lab),
    limits: { ...CITIZEN_LAB_LIMITS, effectiveMaxDays: effectiveMaxDays(lab.options.population) },
    assumptions: [...ASSUMPTIONS],
  };
}

export function exportCitizenLab(lab, { personId = lab.selectedPersonId } = {}) {
  const index = personIndex(lab.baseline, personId);
  const checkpoint = {
    schemaVersion: 'citizen-lab.checkpoint.v1', recipe: citizenLabRecipe(lab),
    day: lab.day, initialChecksum: lab.initialChecksum,
    selectedPersonId: `${lab.baseline.prefix}-p${index}`,
    state: encodeCheckpointGraph({ initialState: lab.initialState, baseline: serializePopulation(lab.baseline), policy: serializePopulation(lab.policy), timeline: lab.timeline }),
  };
  checkpoint.stateChecksum = checksum(checkpoint.state);
  requireCondition(new TextEncoder().encode(JSON.stringify(checkpoint)).length <= CITIZEN_LAB_LIMITS.maxCheckpointBytes, 'Comparison checkpoint exceeds the supported size.');
  return checkpoint;
}

function validateTypedColumns(state, expected, label) {
  for (const [key, initial] of Object.entries(expected)) if (ArrayBuffer.isView(initial)) {
    const column = state?.[key];
    requireCondition(column?.constructor === initial.constructor && column.length === initial.length, `Invalid ${label} column: ${key}.`);
    requireCondition(column.every(Number.isFinite), `Nonfinite ${label} column: ${key}.`);
  }
}

function validateRestoredModel(state, expected, day, label) {
  requireCondition(plain(state) && state.schemaVersion === 'population-state.v1' && state.modelVersion === POPULATION_VERSION, `Unsupported ${label} model.`);
  requireCondition(state.prefix === expected.prefix && state.seed === expected.seed, `The ${label} citizen identity does not match the initial state.`);
  requireCondition(state.minute === day * 1440 && state.tick === day * (1440 / CITIZEN_LAB_LIMITS.stepMinutes) && state.lastDay === day, `The ${label} clock does not match the comparison.`);
  requireCondition(JSON.stringify(normalizePopulationConfig(state.config)) === JSON.stringify(expected.config), `The ${label} configuration does not match the recipe.`);
  validateTypedColumns(state.people, expected.people, `${label} citizen`);
  validateTypedColumns(state.households, expected.households, `${label} household`);
  for (const group of ['children', 'employment']) {
    requireCondition(plain(state[group]) && state[group].schemaVersion === expected[group].schemaVersion, `Unsupported ${label} ${group} model.`);
    // These groups mix person, household, employer and hour-of-day columns;
    // validate against each original column, not a shared population length.
    validateTypedColumns(state[group], expected[group], `${label} ${group}`);
  }
  requireCondition(state.weight === 1 && state.people.household.every((h, i) => h === expected.people.household[i]) && state.people.age.every((age, i) => age === expected.people.age[i]), `The ${label} population membership changed.`);
  for (const key of NEEDS) requireCondition(state.people[key].every(value => value >= 0 && value <= 100), `Invalid ${label} need: ${key}.`);
  for (const key of ['income', 'rent', 'savings']) requireCondition(state.households[key].every(value => value >= 0), `Invalid ${label} household resources.`);
  if (state.households.childcarePaidTotal !== undefined) requireCondition(state.households.childcarePaidTotal instanceof Float64Array && state.households.childcarePaidTotal.length === expected.households.size.length && state.households.childcarePaidTotal.every(value => Number.isFinite(value) && value >= 0), `Invalid ${label} childcare ledger.`);
  requireCondition(Array.isArray(state.districts) && state.districts.length === expected.districts.length && state.districts.every((d, i) => d.id === expected.districts[i].id), `The ${label} districts changed.`);
  requireCondition(state.children.indices.every((index, i) => index < state.people.age.length && state.people.age[index] === 0 && index === expected.children.indices[i]), `Invalid ${label} child indices.`);
  requireCondition(state.children.guardianByHousehold.every((index, household) => index === -1 || (index >= 0 && index < state.people.age.length && state.people.household[index] === household && state.people.age[index] !== 0)), `Invalid ${label} guardian indices.`);
  requireCondition(Array.isArray(state.children.friends) && state.children.friends.length === state.people.age.length && state.children.friends.every((friends, index) => Array.isArray(friends) && friends.length <= 4 && new Set(friends).size === friends.length && friends.every(friend => Number.isInteger(friend) && friend >= 0 && friend < state.people.age.length && friend !== index && state.people.age[index] === 0 && state.people.age[friend] === 0)), `Invalid ${label} child friend indices.`);
  requireCondition(state.children?.careEnrollment instanceof Uint8Array && state.children.careEnrollment.length === expected.people.age.length && state.children.careEnrollment.every(value => value <= 1), `Invalid ${label} childcare enrollment.`);
  requireCondition(sum(state.children.careEnrollment) <= state.config.childcareCapacity, `The ${label} care allocation exceeds capacity.`);
  requireCondition((state.citizenLife?.schemaVersion ?? null) === (expected.citizenLife?.schemaVersion ?? null), `The ${label} citizen memory version changed.`);
  const restored = restorePopulation(state);
  requireCondition(auditPopulation(restored).passed, `The ${label} saved state violates Population invariants.`);
  return restored;
}

export function restoreCitizenLab(checkpoint) {
  requireCondition(plain(checkpoint), 'Choose a citizen comparison checkpoint.');
  requireCondition(new TextEncoder().encode(JSON.stringify(checkpoint)).length <= CITIZEN_LAB_LIMITS.maxCheckpointBytes, 'Comparison checkpoint exceeds the supported size.');
  const recipe = checkpoint.recipe;
  requireCondition(checkpoint.schemaVersion === 'citizen-lab.checkpoint.v1' && recipe?.schemaVersion === 'citizen-lab.recipe.v1' && recipe.modelVersion === POPULATION_VERSION && recipe.scenarioVersion === CITIZEN_LAB_SCENARIO_VERSION && recipe.stepMinutes === CITIZEN_LAB_LIMITS.stepMinutes, 'Unsupported citizen comparison checkpoint version.');
  const expected = createCitizenLab(recipe.options);
  requireCondition(JSON.stringify(recipe.residentRules) === JSON.stringify(expected.baseline.residentRules), 'Unsupported resident rules in comparison recipe.');
  requireCondition(recipe.citizenLifeVersion === (expected.baseline.citizenLife?.schemaVersion ?? null), 'Unsupported citizen memory version.');
  boundedInteger(checkpoint.day, 0, effectiveMaxDays(expected.options.population), 'Saved comparison day');
  requireCondition(checkpoint.stateChecksum === checksum(checkpoint.state), 'The comparison checkpoint integrity check failed.');
  const decoded = decodeCheckpointGraph(checkpoint.state);
  requireCondition(plain(decoded) && checksum(decoded.initialState) === checkpoint.initialChecksum && checkpoint.initialChecksum === expected.initialChecksum, 'The saved comparison has a different initial state.');
  const baseline = validateRestoredModel(decoded.baseline, expected.baseline, checkpoint.day, 'baseline');
  const policy = validateRestoredModel(decoded.policy, expected.policy, checkpoint.day, 'policy');
  requireCondition(Array.isArray(decoded.timeline) && decoded.timeline.length === checkpoint.day + 1, 'Invalid recorded comparison timeline.');
  for (let day = 0; day <= checkpoint.day; day++) {
    const row = decoded.timeline[day];
    requireCondition(row?.day === day && row.minute === day * 1440, 'Invalid timeline clock.');
    for (const arm of ARMS) for (const metric of CITIZEN_LAB_METRICS) requireCondition(Number.isFinite(row[arm]?.[metric.id]), 'Invalid recorded comparison metric.');
  }
  requireCondition(JSON.stringify(decoded.timeline[0]) === JSON.stringify(expected.timeline[0]), 'Initial timeline does not match the shared starting state.');
  for (const arm of ARMS) requireCondition(JSON.stringify(decoded.timeline.at(-1)[arm]) === JSON.stringify(observe(arm === 'baseline' ? baseline : policy)), 'Latest timeline does not match the saved model state.');
  const selectedIndex = personIndex(baseline, checkpoint.selectedPersonId);
  return { ...expected, day: checkpoint.day, baseline, policy, timeline: copy(decoded.timeline), selectedPersonId: `${baseline.prefix}-p${selectedIndex}` };
}
