import { createCitizenLab, stepCitizenLab, snapshotCitizenLab, exportCitizenLab, restoreCitizenLab, validateCitizenLabAdvance } from './citizen-lab.js';

let lab = null;
let selectedPersonId;
let queue = Promise.resolve();
const emit = message => self.postMessage(message);
const yieldTask = () => new Promise(resolve => setTimeout(resolve, 0));

/** One owner for both arms. Requests cannot race a day commit or a restore. */
self.onmessage = ({ data }) => {
  queue = queue.then(async () => {
    const requestId = data?.requestId;
    let advancing = false;
    try {
      if ((!Number.isSafeInteger(requestId) && typeof requestId !== 'string') || String(requestId).length > 100) throw new TypeError('A bounded request ID is required.');
      if (!data || typeof data !== 'object') throw new TypeError('A comparison request is required.');
      let result;
      if (data.type === 'create') {
        const next = createCitizenLab(data.options);
        result = snapshotCitizenLab(next, { personId: data.personId });
        lab = next;
      } else if (data.type === 'restore') {
        const next = restoreCitizenLab(data.checkpoint);
        result = snapshotCitizenLab(next, { personId: data.personId });
        lab = next;
      } else {
        if (!lab) throw new Error('Create or restore a comparison first.');
        if (data.type === 'advance') {
          const days = validateCitizenLabAdvance(lab, data.days ?? 1);
          // Validate selection before starting an expensive mutating request.
          snapshotCitizenLab(lab, { personId: data.personId ?? selectedPersonId });
          advancing = true;
          for (let day = 0; day < days; day++) {
            stepCitizenLab(lab, { days: 1 });
            emit({ type: 'progress', requestId, day: lab.day, completedDays: day + 1, requestedDays: days });
            await yieldTask();
          }
          result = snapshotCitizenLab(lab, { personId: data.personId ?? selectedPersonId });
          advancing = false;
        } else if (data.type === 'inspect') {
          result = snapshotCitizenLab(lab, { personId: data.personId ?? selectedPersonId, offset: data.offset, limit: data.limit });
        } else if (data.type === 'export') {
          result = exportCitizenLab(lab, { personId: data.personId ?? selectedPersonId });
        } else throw new TypeError('Unknown comparison request.');
      }
      if (result?.selected?.id) selectedPersonId = result.selected.id;
      emit({ type: 'result', requestId, result });
    } catch (error) {
      // A model exception may leave one arm partway through a step. Never expose
      // that partial pair as a completed checkpoint; the UI retains its last save.
      if (advancing) { lab = null; selectedPersonId = undefined; }
      emit({ type: 'error', requestId, error: `${error?.message ?? 'Comparison request failed.'}${advancing ? ' Reopen the last completed checkpoint before continuing.' : ''}` });
    }
  });
};
