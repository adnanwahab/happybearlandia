import { describe, expect, test } from 'bun:test';
import {
  createCitizenLab, stepCitizenLab, snapshotCitizenLab, exportCitizenLab, restoreCitizenLab,
  citizenLabRecipe, validateCitizenLabOptions, CITIZEN_LAB_LIMITS,
} from '../world/population/citizen-lab.js';
import { serializePopulation } from '../world/population/model.js';
import { encodeCheckpointGraph, decodeCheckpointGraph } from '../world/population/checkpoint.js';

const make = options => createCitizenLab({ population: 40, ...options });
const metric = (snapshot, id) => snapshot.metrics.find(row => row.id === id);
const state = lab => encodeCheckpointGraph({ baseline: serializePopulation(lab.baseline), policy: serializePopulation(lab.policy) });
function checksum(value) {
  const text = JSON.stringify(value); let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return `fnv1a32:${(hash >>> 0).toString(16).padStart(8, '0')}:${text.length}`;
}
function editCheckpoint(checkpoint, edit) {
  const changed = structuredClone(checkpoint), decoded = decodeCheckpointGraph(changed.state);
  edit(decoded); changed.state = encodeCheckpointGraph(decoded); changed.stateChecksum = checksum(changed.state);
  return changed;
}

describe('Citizen Lives paired Population comparison', () => {
  test('both arms clone one immutable initial state with the same people and only allowed policy differences', () => {
    const lab = make(), snapshot = snapshotCitizenLab(lab);
    expect(lab.baseline.prefix).toBe(lab.policy.prefix);
    expect(lab.baseline.people).toEqual(lab.policy.people);
    expect(lab.baseline.households).toEqual(lab.policy.households);
    const different = Object.keys(lab.baseline.config).filter(key => JSON.stringify(lab.baseline.config[key]) !== JSON.stringify(lab.policy.config[key]));
    expect(different.sort()).toEqual(['childcareCapacity', 'childcareSubsidyFraction']);
    expect(snapshot.metrics.every(row => row.delta === 0)).toBe(true);
    expect(snapshot.pairing.sameInitialState).toBe(true);
    expect(snapshot.counts.people).toBe(40);
    expect(snapshot.representedPopulation).toBe(40);
    expect(snapshot.recipe.residentRules).toEqual(lab.baseline.residentRules);
    lab.policy.people.energy[0] = 0;
    expect(decodeCheckpointGraph(lab.initialState).people.energy[0]).toBe(lab.baseline.people.energy[0]);
  });

  test('a no-change policy has identical full state, individual outcomes and every recorded day', () => {
    const lab = make({ policy: {} });
    stepCitizenLab(lab, { days: 2 });
    expect(serializePopulation(lab.baseline)).toEqual(serializePopulation(lab.policy));
    for (const day of lab.timeline) expect(day.baseline).toEqual(day.policy);
    const snapshot = snapshotCitizenLab(lab, { personId: 39 });
    expect(snapshot.selected.baseline).toEqual(snapshot.selected.policy);
    expect(snapshot.metrics.every(row => row.delta === 0)).toBe(true);
    expect(snapshot.distribution.householdSavings).toMatchObject({ higher: 0, lower: 0, unchanged: snapshot.counts.households });
  });

  test('real care attendance creates household fees and subsidy exposure with a consistent ledger', () => {
    const lab = make({ population: 50, baseline: { childcareCapacity: 20 }, policy: { childcareCapacity: 20, childcareSubsidyFraction: .75 } });
    stepCitizenLab(lab, { days: 1 });
    const snapshot = snapshotCitizenLab(lab);
    expect(metric(snapshot, 'careHours').baseline).toBeGreaterThan(0);
    expect(metric(snapshot, 'childcarePaid').policy).toBeLessThan(metric(snapshot, 'childcarePaid').baseline);
    expect(metric(snapshot, 'subsidyExposure').baseline).toBe(0);
    expect(metric(snapshot, 'subsidyExposure').policy).toBeGreaterThan(0);
    for (const arm of ['baseline', 'policy']) {
      const fees = metric(snapshot, 'childcarePaid')[arm], exposure = metric(snapshot, 'subsidyExposure')[arm];
      expect(fees + exposure).toBeCloseTo(metric(snapshot, 'careHours')[arm] * 8, 7);
    }
    expect(snapshot.assumptions.some(text => text.includes('no public subsidy funding ledger'))).toBe(true);
  });

  test('zero childcare capacity really denies access; policy capacity stays bounded', () => {
    const lab = make({ population: 80, baseline: { childcareCapacity: 0 }, policy: { childcareCapacity: 5, childcareSubsidyFraction: 1 } });
    stepCitizenLab(lab, { days: 1 });
    const snapshot = snapshotCitizenLab(lab);
    expect(metric(snapshot, 'careEnrollment').baseline).toBe(0);
    expect(metric(snapshot, 'careHours').baseline).toBe(0);
    expect(metric(snapshot, 'careEnrollment').policy).toBeGreaterThan(0);
    expect(metric(snapshot, 'careEnrollment').policy).toBeLessThanOrEqual(5);
    expect(metric(snapshot, 'careHours').policy).toBeGreaterThan(0);
    expect(metric(snapshot, 'childcarePaid').policy).toBe(0);
    expect(metric(snapshot, 'parentWorkLostHours').policy).toBeLessThanOrEqual(metric(snapshot, 'parentWorkLostHours').baseline);
    const counts = snapshot.distribution.householdSavings;
    expect(counts.higher + counts.lower + counts.unchanged).toBe(snapshot.counts.households);
  });

  test('inspection, pagination and export do not mutate either simulation or consume a random draw', () => {
    const lab = make(); stepCitizenLab(lab, { days: 1 });
    const before = state(lab), startingState = JSON.stringify(lab.initialState);
    const a = snapshotCitizenLab(lab, { personId: 39, offset: 30, limit: 10 });
    const b = snapshotCitizenLab(lab, { personId: a.selected.id });
    expect(a.selected.id).toBe(b.selected.id);
    expect(a.citizens).toHaveLength(10);
    expect(a.citizenPage).toEqual({ offset: 30, limit: 10, total: 40, nextOffset: null });
    exportCitizenLab(lab);
    expect(state(lab)).toEqual(before);
    expect(JSON.stringify(lab.initialState)).toBe(startingState);
    expect(() => snapshotCitizenLab(lab, { personId: 'foreign-p1' })).toThrow();
    expect(() => snapshotCitizenLab(lab, { personId: 40 })).toThrow();
    expect(() => snapshotCitizenLab(lab, { offset: -1 })).toThrow();
    expect(() => snapshotCitizenLab(lab, { limit: 5000 })).toThrow();
  });

  test('JSON file checkpoints restore typed memory and continue to the same complete state', () => {
    const lab = make(); stepCitizenLab(lab, { days: 1 });
    const original = exportCitizenLab(lab, { personId: 39 });
    const restored = restoreCitizenLab(JSON.parse(JSON.stringify(original)));
    expect(restored.baseline.people.energy).toBeInstanceOf(Float32Array);
    expect(snapshotCitizenLab(restored)).toEqual(snapshotCitizenLab(lab, { personId: 39 }));
    stepCitizenLab(restored, { days: 1 }); stepCitizenLab(lab, { days: 1 });
    expect(state(restored)).toEqual(state(lab));
    expect(restored.timeline).toEqual(lab.timeline);
    expect(original.day).toBe(1);
  });

  test('same recipe and fixed step schedule reproduce both futures', () => {
    const a = make({ seed: 19 }), b = createCitizenLab(citizenLabRecipe(a).options);
    stepCitizenLab(a, { days: 2 });
    stepCitizenLab(b, { days: 1 }); stepCitizenLab(b, { days: 1 });
    expect(state(a)).toEqual(state(b));
    expect(snapshotCitizenLab(a)).toEqual(snapshotCitizenLab(b));
  });

  test('corrupt checkpoints, wrong rules, mixed people, invalid clocks and fabricated latest metrics are rejected', () => {
    const lab = make(); stepCitizenLab(lab, { days: 1 });
    const checkpoint = exportCitizenLab(lab);
    expect(() => restoreCitizenLab({ ...checkpoint, stateChecksum: 'bad' })).toThrow('integrity');
    expect(() => restoreCitizenLab({ ...checkpoint, recipe: { ...checkpoint.recipe, modelVersion: 'future' } })).toThrow('version');
    expect(() => restoreCitizenLab({ ...checkpoint, recipe: { ...checkpoint.recipe, residentRules: null } })).toThrow('rules');
    expect(() => restoreCitizenLab(editCheckpoint(checkpoint, state => { state.policy.prefix = 'someone-else'; }))).toThrow('identity');
    expect(() => restoreCitizenLab(editCheckpoint(checkpoint, state => { state.policy.minute++; }))).toThrow('clock');
    expect(() => restoreCitizenLab(editCheckpoint(checkpoint, state => { state.policy.people.energy = new Float32Array(2); }))).toThrow('column');
    expect(() => restoreCitizenLab(editCheckpoint(checkpoint, state => { state.policy.people.energy[0] = NaN; }))).toThrow('Nonfinite');
    expect(() => restoreCitizenLab(editCheckpoint(checkpoint, state => { state.timeline[1].policy.meanEnergy++; }))).toThrow('timeline');
    expect(() => restoreCitizenLab(editCheckpoint(checkpoint, state => { state.policy.config.childcareCapacity++; }))).toThrow('configuration');
  });

  test('work limits and unknown options are validated before any advancement', () => {
    for (const options of [null, { population: 3000000 }, { population: 1.5 }, { seed: -1 }, { policy: { wageMultiplier: 2 } }, { policy: { childcareSubsidyFraction: 2 } }, { policy: { childcareCapacity: -1 } }, { representedPopulation: 3000000 }]) {
      expect(() => validateCitizenLabOptions(options)).toThrow();
    }
    const lab = make(); const before = state(lab);
    for (const days of [0, -1, 8, 1.5, Infinity]) expect(() => stepCitizenLab(lab, { days })).toThrow();
    expect(state(lab)).toEqual(before);
    expect(snapshotCitizenLab(lab).limits.maxAgentSteps).toBe(CITIZEN_LAB_LIMITS.maxAgentSteps);
  });

  test('checkpoint import validates every child and employment column shape and rejects nonfinite counters or bad child indices', () => {
    const lab = make(); stepCitizenLab(lab, { days: 1 });
    const checkpoint = exportCitizenLab(lab);
    const invalid = [
      state => { state.policy.children.careMinutes = new Float64Array(1); },
      state => { state.policy.children.schoolBoundTransitTripsByHour = new Uint32Array(40); },
      state => { state.policy.children.guardianByHousehold = new Int32Array(40); },
      state => { state.policy.employment.expectedPaidMinutes = new Float64Array(1); },
      state => { state.policy.employment.householdLastWages = new Float64Array(40); },
      state => { state.policy.employment.headcount = new Uint32Array(40); },
      state => { state.policy.children.careMinutes = new Float32Array(40); },
      state => { state.policy.employment.payRate = new Float32Array(40); },
      state => { state.policy.children.careMinutes[0] = NaN; },
      state => { state.policy.employment.expectedPaidMinutes[0] = Infinity; },
    ];
    for (const edit of invalid) expect(() => restoreCitizenLab(editCheckpoint(checkpoint, edit))).toThrow('column');
    expect(() => restoreCitizenLab(editCheckpoint(checkpoint, state => { state.policy.children.indices[0] = 40; }))).toThrow('child indices');
    expect(() => restoreCitizenLab(editCheckpoint(checkpoint, state => { state.policy.children.guardianByHousehold[0] = 40; }))).toThrow('guardian indices');
    expect(() => restoreCitizenLab(editCheckpoint(checkpoint, state => { state.policy.children.friends[state.policy.children.indices[0]] = [40]; }))).toThrow('friend indices');
  });
});

test('the worker serializes queued advance/export requests and returns clear errors', async () => {
  const worker = new Worker(new URL('../world/population/citizen-lab.worker.js', import.meta.url), { type: 'module' });
  let nextId = 0; const pending = new Map(), progress = [];
  worker.onmessage = ({ data }) => {
    if (data.type === 'progress') { progress.push(data); return; }
    const promise = pending.get(data.requestId); if (!promise) return;
    pending.delete(data.requestId);
    clearTimeout(promise.timer);
    if (data.type === 'error') promise.reject(new Error(data.error)); else promise.resolve(data.result);
  };
  worker.onerror = event => { for (const entry of pending.values()) { clearTimeout(entry.timer); entry.reject(new Error(event.message ?? 'Worker failed')); } pending.clear(); };
  const send = data => new Promise((resolve, reject) => {
    const requestId = ++nextId;
    const timer = setTimeout(() => { pending.delete(requestId); reject(new Error(`Worker request ${data.type} timed out`)); }, 8000);
    pending.set(requestId, { resolve, reject, timer }); worker.postMessage({ requestId, ...data });
  });
  try {
    const missing = await send({ type: 'inspect', personId: 0 }).then(() => null, error => error);
    expect(missing?.message).toContain('first');
    const initial = await send({ type: 'create', options: { population: 20, policy: {} } });
    expect(initial.day).toBe(0);
    const advance = send({ type: 'advance', days: 1, personId: 19 });
    const exportPending = send({ type: 'export' });
    expect((await advance).day).toBe(1);
    const checkpoint = await exportPending;
    expect(checkpoint.day).toBe(1);
    expect(checkpoint.selectedPersonId).toBe(`${initial.selected.id.split('-p')[0]}-p19`);
    expect(progress.some(row => row.day === 1)).toBe(true);
    const reopened = await send({ type: 'restore', checkpoint });
    expect(reopened.day).toBe(1);
    expect(reopened.selected.index).toBe(19);
    const invalid = await send({ type: 'advance', days: 99 }).then(() => null, error => error);
    expect(invalid?.message).toContain('Days to advance');
    expect((await send({ type: 'inspect', personId: initial.selected.id })).day).toBe(1);
  } finally { worker.terminate(); }
}, 20000);
