import { behaviorMapping, behaviorRunOptions, behaviorReceipt, summarizeBehavior } from './behavior-bridge.js';
import { compareLawInWorker } from '../laws/comparison-client.js';
import { verifyBehaviorReplay } from './computation-proof.js';

export const mappingForLaw = behaviorMapping;
const $ = id => document.getElementById(id);
const text = (id, value) => { $(id).textContent = value; };
const node = (tag, value, className) => {
  const el = document.createElement(tag);
  if (value !== undefined) el.textContent = value;
  if (className) el.className = className;
  return el;
};
const format = value => value === null || value === undefined ? 'Unavailable' : typeof value === 'number' ? value.toLocaleString('en-US', { maximumFractionDigits: 4 }) : String(value);
const deltaText = value => value === null ? 'Unavailable' : `${value > 0 ? '+' : ''}${format(value)}`;

/** Independent actual-engine runs. Index sliders never rewrite these reviewed mechanisms. */
export function mountBehaviorPanel({ laws, source, onSelect }) {
  const runs = new Map();
  let selectedLaw = null, selectedMapping = null, frameIndex = 0, controller = null, generation = 0, activeAction = null;

  function cancel(message = '') {
    const wasVerifying = activeAction === 'verify';
    generation += 1;
    controller?.abort(); controller = null; activeAction = null;
    $('run-behavior').disabled = false; $('cancel-behavior').hidden = true;
    $('verify-behavior').disabled = false;
    if (wasVerifying) renderRun();
    if (message) text('behavior-status', message);
  }

  function currentReport() {
    const run = runs.get(selectedLaw?.id);
    if (!run) return null;
    return {
      schemaVersion: 'hbl-helios-recorded-behavior.v1',
      heliosLawId: selectedLaw.id,
      source: structuredClone(source),
      mapping: structuredClone(selectedMapping),
      recipe: structuredClone(run.request),
      selectedFrameIndex: frameIndex,
      receipt: structuredClone(run.receipt),
      ...(run.verification ? { verification: structuredClone(run.verification) } : {}),
      interpretation: 'A separate, narrower HBL mechanism comparison; the Helios rollout-index assumptions are not applied to this run.',
    };
  }

  function renderRun() {
    const run = runs.get(selectedLaw?.id);
    $('behavior-results').hidden = !run;
    if (!run) return;
    frameIndex = Math.max(0, Math.min(frameIndex, run.receipt.frames.length - 1));
    const summary = summarizeBehavior(run.receipt, selectedMapping, frameIndex);
    const measureChanges = summary.metrics.filter(metric => metric.delta !== null && Math.abs(metric.delta) > 1e-10);
    const sampleName = selectedMapping.engine === 'city' ? 'households' : 'residents';
    const priorities = ['meanExperiencedTravelMinutes', 'childcarePaidCost', 'childcareSubsidyExposure', 'housingUnits', 'completedProjects'];
    const highlights = [...measureChanges].sort((a, b) => {
      const rank = id => priorities.includes(id) ? priorities.indexOf(id) : priorities.length;
      return rank(a.id) - rank(b.id);
    }).slice(0, 2).map(metric => `${metric.label}: ${format(metric.baseline)} without the mechanism; ${format(metric.edited)} with it (${metric.unit}).`).join(' ');
    text('behavior-story', `At ${summary.unit} ${format(summary.time)}, ${measureChanges.length} recorded aggregate ${measureChanges.length === 1 ? 'metric differs' : 'metrics differ'} between the matched worlds. ${highlights} ${summary.changedCount} of ${summary.sampleCount} tracked ${sampleName} have a recorded field difference at this checkpoint. These are outputs of this synthetic mechanism experiment.`);
    text('behavior-time', `${summary.unit === 'month' ? 'Month' : 'Minute'} ${format(summary.time)} · ${frameIndex + 1} of ${summary.checkpointCount}`);
    $('behavior-frame').max = run.receipt.frames.length - 1; $('behavior-frame').value = frameIndex;
    const rows = document.createDocumentFragment();
    for (const metric of summary.metrics) {
      const row = node('tr');
      row.append(node('td', `${metric.label}${metric.unit ? ` (${metric.unit})` : ''}`), node('td', format(metric.baseline)), node('td', format(metric.edited)), node('td', deltaText(metric.delta), metric.delta > 0 ? 'positive' : metric.delta < 0 ? 'negative' : ''));
      rows.append(row);
    }
    $('behavior-metrics').replaceChildren(rows);
    text('actor-summary', `Inspect ${summary.changedCount} changed sampled ${sampleName} (${summary.sampleCount} tracked)`);
    const actors = document.createDocumentFragment();
    if (!summary.changedActors.length) actors.append(node('p', 'No tracked actor has a recorded field difference at this checkpoint. Untracked actors and unrecorded fields may differ.', 'micro'));
    for (const actor of summary.changedActors) {
      const section = node('section', undefined, 'actor-record');
      section.append(node('h4', `${actor.label || actor.id} · ${actor.id}`));
      const list = node('ul');
      for (const change of actor.changes) list.append(node('li', `${change.field}: ${format(change.baseline)} without; ${format(change.edited)} with the mechanism.`));
      section.append(list); actors.append(section);
    }
    $('behavior-actors').replaceChildren(actors);
    const manifest = summary.manifest;
    text('behavior-provenance', `${manifest.modelVersion} · seed ${manifest.seed} · ${manifest.population} modeled people · same initial state · ${summary.checkpointCount} recorded checkpoints. At most 12 fixed-index actors are shown; they are not a representative population sample. No values are interpolated between checkpoints.`);
    if (activeAction !== 'verify') {
      const verification = run.verification;
      text('behavior-verification-state', verification ? (verification.passed ? 'Exact replay matched' : 'Replay differs') : 'Replay not checked');
      $('behavior-verification-state').dataset.verified = String(Boolean(verification?.passed));
      text('behavior-verification-status', verification
        ? verification.passed
          ? `A fresh worker reproduced all ${verification.checkpointCount} checkpoints, including ${verification.metricValueCount} recorded metric values and ${verification.actorRecordCount} actor records. The complete receipts have matching SHA-256 digests. This proves reproducibility of this synthetic run, not a real-world policy benefit.`
          : 'The second run differs from the original receipt. No successful replay is claimed; inspect the verification record.'
        : 'Re-run the same seed, initial world and mechanism in a fresh worker, then compare every recorded field. Reproducibility does not establish real-world effectiveness.');
      text('behavior-verification-record', verification ? JSON.stringify(verification, null, 2) : 'No replay verification has been run for this comparison.');
    }
  }

  function select(law) {
    if (selectedLaw?.id === law.id) return;
    cancel(); selectedLaw = law; selectedMapping = behaviorMapping(law); frameIndex = 0;
    text('behavior-status', '');
    $('behavior-results').hidden = true;
    $('behavior-options').replaceChildren();
    $('behavior-controls').hidden = !selectedMapping;
    if (!selectedMapping) {
      text('behavior-engine', 'No mapped mechanism');
      text('behavior-description', 'This proposal has an adjustable index scenario below. A recorded population or City mechanism has not yet been mapped to it. Explore one of the four supported mechanism experiments:');
      for (const supported of laws.filter(item => behaviorMapping(item))) {
        const button = node('button', `${supported.sourceProposalId} · ${behaviorMapping(supported).label}`);
        button.type = 'button'; button.addEventListener('click', () => onSelect(supported.id)); $('behavior-options').append(button);
      }
      $('behavior-limit-list').replaceChildren(node('li', 'A missing mechanism is not a zero effect. No physical world or resident outcome is generated for this proposal.'), node('li', 'The index scenario below uses declared assumptions; it is a separate model.'));
      return;
    }
    text('behavior-engine', selectedMapping.engine === 'city' ? 'Monthly City model' : 'World Population model');
    text('behavior-description', `${selectedMapping.label}. ${selectedMapping.scope} This tests a narrower existing HBL mechanism associated with the proposal, rather than executing the entire proposed law.`);
    text('behavior-recipe', `Seed 42 · 30 modeled people · ${selectedMapping.engine === 'city' ? '12 months' : '7 days'} · two synthetic districts 4 km apart. The index assumptions below do not change this run.`);
    $('behavior-limit-list').replaceChildren(...selectedMapping.limits.map(limit => node('li', limit)));
    if (runs.has(law.id)) {
      frameIndex = runs.get(law.id).receipt.frames.length - 1; renderRun();
      text('behavior-status', 'Showing the completed comparison retained in this tab.');
    }
  }

  $('run-behavior').addEventListener('click', async () => {
    if (!selectedMapping || controller) return;
    const law = selectedLaw, mapping = selectedMapping;
    const request = behaviorRunOptions(law, { seed: 42, population: 30, implementationStrength: 1 });
    cancel(); const attempt = generation; controller = new AbortController();
    activeAction = 'run';
    $('run-behavior').disabled = true; $('cancel-behavior').hidden = false;
    $('verify-behavior').disabled = true;
    $('behavior-results').hidden = true;
    runs.delete(law.id);
    text('behavior-status', 'Running two worlds from the same initial state. The worker keeps the page responsive…');
    try {
      const result = await compareLawInWorker({ ...request, signal: controller.signal });
      if (attempt !== generation || selectedLaw.id !== law.id) return;
      if (result.status !== 'completed') throw new Error(result.reason || 'The model returned no completed comparison.');
      const receipt = behaviorReceipt(result, mapping);
      runs.set(law.id, { request, receipt }); frameIndex = receipt.frames.length - 1;
      renderRun();
      text('behavior-status', 'Comparison complete. Scrub the recorded checkpoints and inspect the measured differences.');
    } catch (error) {
      if (attempt !== generation) return;
      text('behavior-status', error.name === 'AbortError' ? 'Run cancelled.' : `The mechanism run is unavailable: ${error.message}. You can retry; no substitute outcome is shown.`);
    } finally {
      if (attempt === generation) { controller = null; activeAction = null; $('run-behavior').disabled = false; $('verify-behavior').disabled = false; $('cancel-behavior').hidden = true; }
    }
  });
  $('verify-behavior').addEventListener('click', async () => {
    const run = runs.get(selectedLaw?.id);
    if (!run || !selectedMapping || controller) return;
    const law = selectedLaw, mapping = selectedMapping;
    cancel(); const attempt = generation; controller = new AbortController(); activeAction = 'verify';
    delete run.verification;
    $('run-behavior').disabled = true; $('verify-behavior').disabled = true; $('cancel-behavior').hidden = false;
    text('behavior-verification-state', 'Replaying in a fresh worker');
    $('behavior-verification-state').dataset.verified = 'false';
    text('behavior-verification-status', 'Recomputing both worlds from the exact original recipe, then comparing all checkpoint, metric and sampled-actor fields…');
    text('behavior-verification-record', 'Verification is in progress.');
    try {
      const result = await compareLawInWorker({ ...structuredClone(run.request), signal: controller.signal });
      if (attempt !== generation || selectedLaw.id !== law.id) return;
      const replayed = behaviorReceipt(result, mapping);
      const verification = await verifyBehaviorReplay(run.receipt, replayed, mapping);
      if (attempt !== generation || selectedLaw.id !== law.id) return;
      run.verification = verification; activeAction = null; renderRun();
      text('behavior-status', verification.passed ? 'Fresh-worker replay matched the original recorded comparison.' : 'The replay did not match. Inspect the verification record.');
    } catch (error) {
      if (attempt !== generation) return;
      activeAction = null; renderRun();
      text('behavior-verification-state', 'Verification unavailable');
      text('behavior-verification-status', `No replay verification is claimed: ${error.message}`);
    } finally {
      if (attempt === generation) { controller = null; activeAction = null; $('run-behavior').disabled = false; $('verify-behavior').disabled = false; $('cancel-behavior').hidden = true; }
    }
  });
  $('cancel-behavior').addEventListener('click', () => cancel(activeAction === 'verify' ? 'Replay verification cancelled. The original comparison is still available.' : 'Run cancelled. No partial result is presented.'));
  $('behavior-frame').addEventListener('input', () => { frameIndex = $('behavior-frame').valueAsNumber; renderRun(); });
  $('export-behavior').addEventListener('click', () => {
    const report = currentReport(); if (!report) return;
    const url = URL.createObjectURL(new Blob([`${JSON.stringify(report, null, 2)}\n`], { type: 'application/json' }));
    const link = node('a'); link.href = url; link.download = `${selectedLaw.sourceProposalId}-recorded-behavior.json`;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    text('behavior-status', 'Exported the exact source mapping, bounded run recipe, model version, recorded checkpoints and limitations.');
  });
  window.addEventListener('pagehide', () => cancel());
  return { select, report: currentReport, cancel };
}
