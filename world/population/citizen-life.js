import {householdMembers} from './household-members.js';
/**
 * Citizen life is a submodel of World Population, on its existing minute clock.
 * Goals and learning coefficients are declared game assumptions, not measured
 * psychology. Only committed activity intervals and actual care allocations
 * create memories. The inspector is a projection; it never advances state.
 */
export const CITIZEN_LIFE_VERSION = 'citizen-life.v1';
export const CITIZEN_MEMORY_CAPACITY = 8;
export const CITIZEN_WANT_CAPACITY = 3;
const NONE = 4294967295;
const ACTIVITIES = [0, 5, 6, 3];
const ACTIVITY_LABELS = ['time at home', 'a meal out', 'recreation', 'shopping'];
const ACTIVITY_IDS = ['HOME', 'DINING', 'RECREATION', 'SHOPPING'];
const WANT = Object.freeze({ BUFFER: 1, CONNECTION: 2, REST: 3, CARE: 4, PLAY: 5 });
const MEMORY = Object.freeze({ ACTIVITY: 1, CARE_ACCEPTED: 2, CARE_REJECTED: 3 });
const CARE_REASON = Object.freeze({ accepted: 0, capacity: 1, affordability: 2, service: 3 });
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const pid = (model, i) => `${model.prefix}-p${i}`;

// Columns avoid allocating objects or prose per citizen. Slot columns are flat
// arrays, with a fixed stride of three wants, eight memories or four activities.
const COLUMNS = Object.freeze({
  fromMinute: [Float64Array, 1, 0],
  wants: [Uint8Array, CITIZEN_WANT_CAPACITY, 0],
  wantTarget: [Float32Array, CITIZEN_WANT_CAPACITY, 0],
  memoryKind: [Uint8Array, CITIZEN_MEMORY_CAPACITY, 0],
  memoryMinute: [Float64Array, CITIZEN_MEMORY_CAPACITY, 0],
  memoryRelated: [Uint32Array, CITIZEN_MEMORY_CAPACITY, NONE],
  memoryValue: [Float32Array, CITIZEN_MEMORY_CAPACITY, 0],
  memoryReason: [Uint8Array, CITIZEN_MEMORY_CAPACITY, 0],
  memoryHead: [Uint8Array, 1, 0],
  memoryCount: [Uint8Array, 1, 0],
  memoryTotal: [Uint32Array, 1, 0],
  careReliability: [Float32Array, 1, .5],
  careObservations: [Uint32Array, 1, 0],
  careLastDay: [Int32Array, 1, -1],
  careLastStatus: [Uint8Array, 1, 0],
  careLastReason: [Uint8Array, 1, 0],
  activityDay: [Int32Array, 4, -1],
  activityMinutes: [Float32Array, 4, 0],
  activityGain: [Float32Array, 4, 0],
  activityLearned: [Float32Array, 4, 0],
  activityRecorded: [Uint8Array, 4, 0],
  lastChoiceActivity: [Uint8Array, 1, 255],
  lastChoiceMinute: [Float64Array, 1, -1],
  lastChoiceWant: [Float32Array, 1, 0],
  lastChoiceMemory: [Float32Array, 1, 0],
});

function initialWants(model, i) {
  const state = model.citizenLife, p = model.people, h = p.household[i], offset = i * 3;
  const adult = p.age[i] !== 0;
  const hasCare = adult && !!model.children?.hasChildrenHousehold[h];
  state.fromMinute[i] = model.minute;
  state.wants.set([adult ? WANT.BUFFER : WANT.PLAY, WANT.CONNECTION, hasCare ? WANT.CARE : WANT.REST], offset);
  state.wantTarget[offset] = adult ? Math.max(1, model.households.rent[h] + 330 + model.households.size[h] * 140) : 75;
  state.wantTarget[offset + 1] = 70;
  state.wantTarget[offset + 2] = hasCare ? 1 : 75;
}

export function initializeCitizenLife(model) {
  if (model.citizenLife) return model.citizenLife;
  const count = model.people.age.length;
  const state = { schemaVersion: CITIZEN_LIFE_VERSION, count };
  for (const [key, [Type, stride, fill]] of Object.entries(COLUMNS)) {
    state[key] = new Type(count * stride);
    if (fill) state[key].fill(fill);
  }
  model.citizenLife = state;
  for (let i = 0; i < count; i++) initialWants(model, i);
  return state;
}

/** Called by the append-only population growth owner after installing a child. */
export function resizeCitizenLife(model) {
  const state = model.citizenLife;
  if (!state) return; // Existing saved populations keep their recorded rules.
  const count = model.people.age.length, previous = state.count;
  if (count < previous) throw new Error('Citizen life cannot remove persistent residents');
  if (count === previous) return;
  for (const [key, [Type, stride, fill]] of Object.entries(COLUMNS)) {
    const next = new Type(count * stride);
    if (fill) next.fill(fill);
    next.set(state[key]);
    state[key] = next;
  }
  state.count = count;
  for (let i = previous; i < count; i++) {
    initialWants(model, i);
    for (const adult of householdMembers(model, model.people.household[i])) if (model.people.age[adult] !== 0) {
      state.wants[adult * 3 + 2] = WANT.CARE;
      state.wantTarget[adult * 3 + 2] = 1;
    }
  }
}

export function citizenLifeByteLength(state) {
  return state ? Object.keys(COLUMNS).reduce((sum, key) => sum + state[key].byteLength, 0) : 0;
}

function remember(model, i, kind, minute, related, value, reason = 0) {
  const state = model.citizenLife;
  if (!state || i < 0 || i >= state.count) return;
  if (state.memoryTotal[i] === NONE) throw new Error('Citizen memory sequence exhausted');
  const slot = i * CITIZEN_MEMORY_CAPACITY + state.memoryHead[i];
  state.memoryKind[slot] = kind;
  state.memoryMinute[slot] = minute;
  state.memoryRelated[slot] = related;
  state.memoryValue[slot] = value;
  state.memoryReason[slot] = reason;
  state.memoryHead[i] = (state.memoryHead[i] + 1) % CITIZEN_MEMORY_CAPACITY;
  state.memoryCount[i] = Math.min(CITIZEN_MEMORY_CAPACITY, state.memoryCount[i] + 1);
  state.memoryTotal[i]++;
}

/** Record only a completed care-allocation attempt, retaining capacity/budget authority. */
export function recordCitizenCare(model, child, guardian, { minute, accepted, reason = 'accepted', dailyCost = 0 }) {
  const state = model.citizenLife;
  if (!state || minute > model.minute) return;
  const day = Math.floor(minute / 1440), status = accepted ? 2 : 1, reasonCode = CARE_REASON[reason];
  if (!Number.isInteger(child) || child < 0 || child >= state.count || !Number.isInteger(guardian) || guardian < 0 || guardian >= state.count ||
      !Number.isFinite(minute) || minute < state.fromMinute[child] || minute > model.minute || !Number.isFinite(dailyCost) || dailyCost < 0 || reasonCode === undefined) {
    throw new Error('Invalid committed citizen care outcome');
  }
  // Recomputing the same allocation after an unrelated parameter change does not
  // create an additional experience. A changed outcome on the same day is retained.
  if (state.careLastDay[child] === day && state.careLastStatus[child] === status && state.careLastReason[child] === reasonCode) return;
  state.careLastDay[child] = day;
  state.careLastStatus[child] = status;
  state.careLastReason[child] = reasonCode;
  state.careReliability[guardian] = .75 * state.careReliability[guardian] + .25 * (accepted ? 1 : 0);
  state.careObservations[guardian]++;
  const kind = accepted ? MEMORY.CARE_ACCEPTED : MEMORY.CARE_REJECTED;
  remember(model, guardian, kind, minute, child, dailyCost, reasonCode);
  remember(model, child, kind, minute, guardian, dailyCost, reasonCode);
}

/** Called after the existing need integration commits actual elapsed activity. */
export function recordCitizenActivity(model, i, activity, start, duration, positiveNeedGain) {
  const state = model.citizenLife, index = ACTIVITIES.indexOf(activity);
  if (!state || index < 0 || !(duration > 0)) return;
  const slot = i * 4 + index, day = Math.floor(start / 1440);
  if (state.activityDay[slot] !== day) {
    state.activityDay[slot] = day;
    state.activityMinutes[slot] = 0;
    state.activityGain[slot] = 0;
    state.activityRecorded[slot] = 0;
  }
  if (state.activityRecorded[slot]) return;
  state.activityMinutes[slot] += duration;
  state.activityGain[slot] += Math.max(0, positiveNeedGain);
  if (state.activityMinutes[slot] < 30 || state.activityGain[slot] <= 0) return;
  // One experience per activity per day. Learning uses actual positive need gains
  // per committed minute, clamped to a 0–1 illustrative benefit index.
  const benefit = clamp(state.activityGain[slot] / state.activityMinutes[slot]);
  state.activityLearned[slot] = .75 * state.activityLearned[slot] + .25 * benefit;
  state.activityRecorded[slot] = 1;
  remember(model, i, MEMORY.ACTIVITY, start + duration, NONE, state.activityGain[slot], index);
}

function careProgress(model, i) {
  const p = model.people, h = p.household[i];
  let needed = 0, enrolled = 0;
  // Membership is bounded; supports appended children as well as initial ranges.
  const indices = householdMembers(model, h);
  for (const child of indices) if (p.age[child] === 0 && p.ageYears[child] < model.config.childSupervisionAge) {
    needed++;
    enrolled += Number(!!(model.children?.careEnrollment[child] || model.children?.campEnrollment[child]));
  }
  return needed ? enrolled / needed : 1;
}

function wantRows(model, i) {
  const state = model.citizenLife, p = model.people, h = p.household[i], rows = [];
  for (let k = 0; k < CITIZEN_WANT_CAPACITY; k++) {
    const slot = i * 3 + k, code = state.wants[slot], target = state.wantTarget[slot];
    let id, label, progress, reason, priority;
    if (code === WANT.BUFFER) {
      id = 'savings-buffer'; label = 'Build a month of essential savings';
      progress = clamp(model.households.savings[h] / target);
      priority = Math.round(35 + 55 * (1 - progress));
      reason = `Household savings toward an initial $${target.toFixed(0)} essential-expense target. Money stays in the household ledger.`;
    } else if (code === WANT.CONNECTION) {
      id = 'connection'; label = 'Make time for connection'; progress = clamp(p.social[i] / target);
      priority = Math.round(25 + 60 * (1 - progress)); reason = 'Prioritizes feasible recreation and social meals when connection is below the goal.';
    } else if (code === WANT.CARE) {
      id = 'reliable-care'; label = 'Find reliable childcare'; progress = careProgress(model, i);
      priority = Math.round(45 + 50 * (1 - progress)); reason = 'Progress is the share of supervised-age household children enrolled in care or camp; time, affordability and capacity still apply.';
    } else if (code === WANT.PLAY) {
      id = 'play'; label = 'Make time to play'; progress = clamp(p.fun[i] / target);
      priority = Math.round(25 + 55 * (1 - progress)); reason = 'A synthetic leisure goal, subject to the existing child schedule and permissions.';
    } else {
      id = 'rest'; label = 'Keep enough energy for tomorrow'; progress = clamp(p.energy[i] / target);
      priority = Math.round(25 + 60 * (1 - progress)); reason = 'Prioritizes available time at home when energy is below the goal.';
    }
    rows.push({ id, label, priority, progress, status: progress >= 1 ? 'satisfied' : code === WANT.CARE ? 'blocked' : 'active', reason });
  }
  return rows;
}

/** Bounded additive utility only. Feasibility/mandatory obligations stay elsewhere. */
export function citizenActivityInfluence(model, i, activity) {
  const state = model.citizenLife, index = ACTIVITIES.indexOf(activity);
  if (!state || index < 0) return { wants: 0, memory: 0 };
  const p = model.people, h = p.household[i];
  let wants = 0;
  for (let k = 0; k < CITIZEN_WANT_CAPACITY; k++) {
    const slot = i * 3 + k, code = state.wants[slot], target = state.wantTarget[slot];
    if (code === WANT.BUFFER && (activity === 5 || activity === 3)) wants -= .16 * (1 - clamp(model.households.savings[h] / target));
    if (code === WANT.CONNECTION && (activity === 6 || activity === 5)) wants += .12 * (1 - clamp(p.social[i] / target));
    if (code === WANT.REST && activity === 0) wants += .12 * (1 - clamp(p.energy[i] / target));
    if (code === WANT.PLAY && activity === 6) wants += .12 * (1 - clamp(p.fun[i] / target));
  }
  const care = activity === 0 && state.careObservations[i] > 0 ? .12 * (1 - state.careReliability[i]) : 0;
  return { wants, memory: .3 * state.activityLearned[i * 4 + index] + care };
}

export function recordCitizenChoice(model, i, activity, minute, influence) {
  const state = model.citizenLife;
  if (!state) return;
  state.lastChoiceActivity[i] = activity;
  state.lastChoiceMinute[i] = minute;
  state.lastChoiceWant[i] = influence.wants;
  state.lastChoiceMemory[i] = influence.memory;
}

export function inspectCitizenLife(model, i) {
  const state = model.citizenLife;
  if (!state) return { schemaVersion: CITIZEN_LIFE_VERSION, available: false, wants: [], memories: [], learned: null, explanation: 'This saved run predates citizen wants and memory. Its original behavior is preserved; start a new population to use these rules.', coverage: null };
  if (!Number.isInteger(i) || i < 0 || i >= state.count) return null;
  const memories = [];
  for (let offset = 0; offset < state.memoryCount[i]; offset++) {
    const slot = i * CITIZEN_MEMORY_CAPACITY + (state.memoryHead[i] - 1 - offset + CITIZEN_MEMORY_CAPACITY) % CITIZEN_MEMORY_CAPACITY;
    const code = state.memoryKind[slot], reason = state.memoryReason[slot], value = state.memoryValue[slot], related = state.memoryRelated[slot];
    const activity = code === MEMORY.ACTIVITY;
    const accepted = code === MEMORY.CARE_ACCEPTED;
    const label = activity ? `Benefited from ${ACTIVITY_LABELS[reason]}` : accepted ? 'A childcare place was allocated' : 'A childcare application was unsuccessful';
    const detail = activity ? `Actual committed activity restored ${value.toFixed(1)} total need points during the observed interval. This updates the activity's learned benefit.` :
      accepted ? `The existing allocator reserved a place. The assumed daily household fee is $${value.toFixed(2)}; actual charges accrue only for attended care.` :
      `No place was allocated because of ${reason === 2 ? 'household affordability' : reason === 3 ? 'service unavailability' : 'capacity'}. The required daily household fee was $${value.toFixed(2)}.`;
    memories.push({ id: `${pid(model, i)}:memory:${state.memoryTotal[i] - offset}`, minute: state.memoryMinute[slot], kind: activity ? 'activity-benefit' : accepted ? 'care-accepted' : 'care-rejected', label, detail, relatedEntityId: related === NONE ? null : pid(model, related), value });
  }
  const chosen = ACTIVITIES.indexOf(state.lastChoiceActivity[i]), last = state.lastChoiceMinute[i];
  const explanation = last < 0 ? 'No flexible activity choice has been recorded yet. Existing work, school, care and player commitments still control the schedule.' :
    `The last flexible choice at minute ${last.toFixed(0)} was ${ACTIVITY_LABELS[chosen]}. Wants contributed ${state.lastChoiceWant[i].toFixed(3)} utility and remembered outcomes contributed ${state.lastChoiceMemory[i].toFixed(3)}. The choice also used current needs, seeded variation and existing affordability, travel and schedule constraints.`;
  return {
    schemaVersion: CITIZEN_LIFE_VERSION, available: true, wants: wantRows(model, i), memories,
    learned: { careReliability: state.careObservations[i] ? state.careReliability[i] : null, careObservations: state.careObservations[i], activityPreferences: ACTIVITIES.map((_, a) => ({ id: ACTIVITY_IDS[a], label: ACTIVITY_LABELS[a], value: state.activityLearned[i * 4 + a] })) },
    explanation,
    coverage: { fromMinute: state.fromMinute[i], toMinute: model.minute, retainedMemories: state.memoryCount[i], totalMemories: state.memoryTotal[i], capacity: CITIZEN_MEMORY_CAPACITY },
  };
}

export function validateCitizenLife(model) {
  const state = model.citizenLife;
  if (state === undefined) {
    if (model.residentRules?.citizenLife === CITIZEN_LIFE_VERSION) throw new Error('Citizen life rules require their saved state');
    return;
  }
  const fail = () => { throw new Error('Invalid citizen life state'); };
  const n = model.people?.age?.length;
  if (!state || model.residentRules?.citizenLife !== CITIZEN_LIFE_VERSION || state.schemaVersion !== CITIZEN_LIFE_VERSION || !Number.isInteger(n) || state.count !== n || !Number.isFinite(model.minute)) fail();
  for (const [key, [Type, stride]] of Object.entries(COLUMNS)) if (!(state[key] instanceof Type) || state[key].length !== n * stride) fail();
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(state.fromMinute[i]) || state.fromMinute[i] < 0 || state.fromMinute[i] > model.minute || state.memoryHead[i] >= 8 || state.memoryCount[i] > 8 ||
        state.memoryCount[i] !== Math.min(8, state.memoryTotal[i]) || state.memoryHead[i] !== state.memoryTotal[i] % 8 ||
        !Number.isFinite(state.careReliability[i]) || state.careReliability[i] < 0 || state.careReliability[i] > 1 || state.careLastStatus[i] > 2 || state.careLastReason[i] > 3 ||
        state.careLastDay[i] < -1 || state.careLastDay[i] > Math.floor(model.minute / 1440) ||
        !Number.isFinite(state.lastChoiceMinute[i]) || state.lastChoiceMinute[i] < -1 || state.lastChoiceMinute[i] > model.minute ||
        (state.lastChoiceMinute[i] === -1 ? state.lastChoiceActivity[i] !== 255 : !ACTIVITIES.includes(state.lastChoiceActivity[i])) ||
        !Number.isFinite(state.lastChoiceWant[i]) || Math.abs(state.lastChoiceWant[i]) > 1 || !Number.isFinite(state.lastChoiceMemory[i]) || state.lastChoiceMemory[i] < 0 || state.lastChoiceMemory[i] > 1) fail();
    const unique = new Set();
    for (let k = 0; k < 3; k++) {
      const slot = i * 3 + k, code = state.wants[slot];
      if (code < 1 || code > 5 || unique.has(code) || !Number.isFinite(state.wantTarget[slot]) || state.wantTarget[slot] <= 0) fail();
      unique.add(code);
    }
    for (let k = 0; k < 4; k++) {
      const slot = i * 4 + k;
      if (state.activityDay[slot] < -1 || state.activityDay[slot] > Math.floor(model.minute / 1440) || state.activityRecorded[slot] > 1 ||
          !Number.isFinite(state.activityMinutes[slot]) || state.activityMinutes[slot] < 0 || state.activityMinutes[slot] > 1440 ||
          !Number.isFinite(state.activityGain[slot]) || state.activityGain[slot] < 0 || state.activityGain[slot] > 10000 ||
          !Number.isFinite(state.activityLearned[slot]) || state.activityLearned[slot] < 0 || state.activityLearned[slot] > 1) fail();
    }
    let lastMinute = Infinity;
    for (let k = 0; k < state.memoryCount[i]; k++) {
      const slot = i * 8 + (state.memoryHead[i] - 1 - k + 8) % 8, code = state.memoryKind[slot], minute = state.memoryMinute[slot], related = state.memoryRelated[slot];
      if (code < 1 || code > 3 || !Number.isFinite(minute) || minute < state.fromMinute[i] || minute > model.minute || minute > lastMinute ||
          !Number.isFinite(state.memoryValue[slot]) || state.memoryValue[slot] < 0 || state.memoryReason[slot] > 3 ||
          (code === MEMORY.ACTIVITY ? related !== NONE : related >= n) || (code === MEMORY.CARE_ACCEPTED && state.memoryReason[slot] !== 0) || (code === MEMORY.CARE_REJECTED && state.memoryReason[slot] === 0)) fail();
      lastMinute = minute;
    }
  }
}
