import {test, expect} from 'bun:test';
import {createPopulationModel, stepPopulation, inspectPerson, serializePopulation, restorePopulation, snapshotPopulation} from '../world/population/model.js';
import {createPopulationCheckpoint, readPopulationCheckpoint, encodeCheckpointGraph, decodeCheckpointGraph} from '../world/population/checkpoint.js';
import {prepareChildrenInterval} from '../world/population/children.js';
import {appendFamilyChild} from '../world/population/population-growth.js';
import {CITIZEN_LIFE_VERSION, citizenLifeByteLength, inspectCitizenLife, citizenActivityInfluence, validateCitizenLife} from '../world/population/citizen-life.js';

const context = {districts: [{id: 'home', x: 0, z: 0, housingUnits: 2000, jobs: 2000, transit: 1}], buildings: [{id: 'home-a', kind: 'home', center: [0, 0]}, {id: 'care-a', kind: 'childcare', center: [20, 0]}]};
const make = (config = {}, options = {}) => createPopulationModel({population: 80, seed: 42, ...config}, context, options);
const clone = model => restorePopulation(decodeCheckpointGraph(encodeCheckpointGraph(serializePopulation(model))));
const frame = (model, id) => snapshotPopulation(model, {visibleLimit: 2, selectedPersonId: id, trackSelected: false});

function family(config = {}) {
  const model = make({childcareHourlyCost: 0, summerCampEnabled: 0, ...config});
  for (const i of model.children.indices) model.people.ageYears[i] = 3;
  return model;
}

test('every actual resident has three persistent wants, empty initial memory and a fixed typed budget', () => {
  const model = make(), state = model.citizenLife;
  expect(state.schemaVersion).toBe(CITIZEN_LIFE_VERSION);
  expect(state.wants).toBeInstanceOf(Uint8Array);
  expect(state.memoryMinute).toBeInstanceOf(Float64Array);
  expect(state.memoryKind.length).toBe(80 * 8);
  for (let i = 0; i < 80; i++) {
    const row = inspectCitizenLife(model, i);
    expect(row.wants).toHaveLength(3);
    expect(row.wants.every(want => want.progress >= 0 && want.progress <= 1)).toBe(true);
    expect(row.memories).toHaveLength(0);
    expect(row.learned.careReliability).toBeNull();
  }
  expect(citizenLifeByteLength(make({population: 160}).citizenLife)).toBe(2 * citizenLifeByteLength(state));
  validateCitizenLife(model);
});

test('executed activities create bounded memories and selected snapshots update without observer mutation', () => {
  const model = make(), id = `${model.prefix}-p0`;
  expect(frame(model, id).selectedCitizenLife.life.coverage.totalMemories).toBe(0);
  for (let day = 0; day < 5; day++) stepPopulation(model, {minutes: 1440});
  const saved = serializePopulation(model), life = inspectPerson(model, id, {track: false}).citizenLife;
  expect(life.coverage.totalMemories).toBeGreaterThan(8);
  expect(life.memories).toHaveLength(8);
  expect(life.memories.every(memory => memory.minute > 0 && memory.minute <= model.minute)).toBe(true);
  expect(frame(model, id).selectedCitizenLife).toEqual({personId: id, life});
  expect(frame(model, id).visibleAgents.every(row => row.citizenLife === undefined)).toBe(true);
  expect(frame(model, 'missing').selectedCitizenLife).toBeNull();
  expect(snapshotPopulation(model, {visibleLimit: 0}).selectedCitizenLife).toBeNull();
  expect(serializePopulation(model)).toEqual(saved);
  validateCitizenLife(model);
});

test('journal-enabled read-only inspection does not materialize an unobserved diary', () => {
  const model = createPopulationModel({population: 40}, {...context, journalsEnabled: true});
  const before = serializePopulation(model);
  expect(inspectPerson(model, 0, {track: false}).journal).toBeNull();
  expect(serializePopulation(model)).toEqual(before);
});

test('seeded runs and byte-preserving checkpoint continuation retain identical wants, memories and decisions', () => {
  const a = make(), b = make();
  stepPopulation(a, {minutes: 1440}); stepPopulation(b, {minutes: 1440});
  expect(serializePopulation(a)).toEqual(serializePopulation(b));
  const restored = clone(a);
  for (let day = 0; day < 2; day++) {stepPopulation(a, {minutes: 1440}); stepPopulation(restored, {minutes: 1440});}
  expect(serializePopulation(restored)).toEqual(serializePopulation(a));
  expect(inspectCitizenLife(restored, 0)).toEqual(inspectCitizenLife(a, 0));
});

test('actual care allocation outcomes become memories while capacity and household ledgers remain authoritative', () => {
  const blocked = family({childcareCapacity: 0}), served = family({childcareCapacity: 2});
  const savings = Array.from(served.households.savings);
  prepareChildrenInterval(blocked, 0, 15, [{services: 1}]);
  prepareChildrenInterval(served, 0, 15, [{services: 1}]);
  expect(served.children.careEnrollment.reduce((sum, n) => sum + n, 0)).toBeLessThanOrEqual(2);
  expect(Array.from(served.households.savings)).toEqual(savings);
  const child = Array.from(served.children.indices).find(i => served.children.careEnrollment[i]);
  expect(child).toBeDefined();
  const accepted = inspectCitizenLife(served, child).memories.find(memory => memory.kind === 'care-accepted');
  const rejected = inspectCitizenLife(blocked, child).memories.find(memory => memory.kind === 'care-rejected');
  expect(accepted.relatedEntityId).toBe(rejected.relatedEntityId);
  const guardian = Number(accepted.relatedEntityId.split('-p').at(-1));
  expect(inspectCitizenLife(served, guardian).learned.careReliability).toBeGreaterThan(inspectCitizenLife(blocked, guardian).learned.careReliability);
  expect(citizenActivityInfluence(blocked, guardian, 0).memory).toBeGreaterThan(citizenActivityInfluence(served, guardian, 0).memory);
  const total = served.citizenLife.memoryTotal[guardian];
  served.children.enrollmentKey = null;
  prepareChildrenInterval(served, 0, 15, [{services: 1}]);
  expect(served.citizenLife.memoryTotal[guardian]).toBe(total);
});

test('remembered activity benefit is consumed by actual subsequent flexible-choice traces', () => {
  const model = make({population: 200});
  stepPopulation(model, {minutes: 1440});
  const decisions = [...model.traces.values()].flat().filter(row => row.type === 'ACTIVITY_CHOICE');
  expect(decisions.some(row => row.alternatives.some(choice => (choice.components?.citizenMemory ?? 0) > 0))).toBe(true);
  expect(model.citizenLife.lastChoiceMemory.some(value => value > 0)).toBe(true);
  for (const row of decisions) expect(row.alternatives.find(choice => choice.id === row.chosen).available).toBe(true);
  expect(inspectCitizenLife(model, 0).explanation).toContain('remembered outcomes contributed');
});

test('prior two-field rule manifests preserve absent citizen state through continuation', () => {
  const oldRules = {pedestrian: 'sidewalks.v1', encounters: 'resident-encounters.v1'};
  const model = make({}, {residentRules: oldRules});
  expect(model.citizenLife).toBeUndefined();
  stepPopulation(model, {minutes: 1440});
  const restored = clone(model);
  expect(inspectCitizenLife(restored, 0).available).toBe(false);
  expect(inspectCitizenLife(restored, 0).memories).toEqual([]);
  stepPopulation(restored, {minutes: 1440});
  expect(restored.citizenLife).toBeUndefined();
  expect(citizenActivityInfluence(restored, 0, 6)).toEqual({wants: 0, memory: 0});
  expect([...restored.traces.values()].flat().filter(row => row.type === 'ACTIVITY_CHOICE').every(row => row.alternatives.every(choice => !Object.hasOwn(choice.components, 'citizenMemory')))).toBe(true);
});

test('malformed or mismatched citizen state rejects at model restore and checkpoint ingestion', () => {
  const model = make(); stepPopulation(model, {minutes: 1440});
  for (const mutate of [
    state => {state.citizenLife.schemaVersion = 'citizen-life.unknown';},
    state => {state.citizenLife.wants = new Uint8Array(1);},
    state => {state.citizenLife.wantTarget[0] = NaN;},
    state => {state.citizenLife.memoryCount[0] = 9;},
    state => {state.citizenLife.memoryMinute[0] = state.minute + 1;},
    state => {state.citizenLife.careReliability[0] = 2;},
    state => {delete state.citizenLife;},
    state => {delete state.residentRules.citizenLife;},
  ]) {
    const state = serializePopulation(model); mutate(state);
    expect(() => restorePopulation(state)).toThrow();
    const checkpoint = createPopulationCheckpoint({model: state, runtime: {initialMinute: 0, tick: state.tick, stepMinutes: 1440, clockMode: 'ticks-per-poll', paused: true, speed: 1, series: [], socialTimeline: [], weatherTimeline: []}, weatherOwner: {}});
    expect(() => readPopulationCheckpoint(checkpoint)).toThrow();
  }
});

test('append-only family growth installs empty aligned life state and survives checkpoint restoration', () => {
  const model = make(), n = model.people.age.length;
  const parent = Array.from(model.people.age).findIndex(age => age !== 0), h = model.people.household[parent];
  const child = appendFamilyChild(model, {id: 'test-child', household: h, parentIndices: [parent], name: 'New resident'});
  expect(child).toBe(n);
  expect(model.citizenLife.count).toBe(n + 1);
  expect(model.citizenLife.memoryKind.length).toBe((n + 1) * 8);
  expect(inspectCitizenLife(model, child).memories).toEqual([]);
  expect(inspectCitizenLife(model, parent).wants.some(want => want.id === 'reliable-care')).toBe(true);
  validateCitizenLife(model);
  expect(inspectCitizenLife(clone(model), child)).toEqual(inspectCitizenLife(model, child));
  stepPopulation(model, {minutes: 60});
  validateCitizenLife(model);
});
