import { personNeedsMarkup } from './person-needs.js';
import { citizenLifeMarkup, escapeCitizenText } from './population/citizen-life-view.js';

const escape = escapeCitizenText;
const MAX_CHECKPOINT_BYTES = 64 * 1024 * 1024;
const SNAPSHOT_VERSION = 'citizen-lab.snapshot.v1';
const headlineIds = ['meanHouseholdSavings', 'parentWorkLostHours', 'careEnrollment'];
const ageLabel = value => Number.isFinite(value) ? `${value} ${value === 1 ? 'year' : 'years'}` : 'Age unavailable';

export function formatCitizenMeasure(value, unit = '', { signed = false, compact = false } = {}) {
  if (!Number.isFinite(value)) return 'Unavailable';
  const options = { maximumFractionDigits: compact ? 1 : 2, signDisplay: signed ? 'exceptZero' : 'auto' };
  if (String(unit).startsWith('USD')) Object.assign(options, { style: 'currency', currency: 'USD' });
  if (compact && Math.abs(value) >= 100000) options.notation = 'compact';
  return new Intl.NumberFormat(undefined, options).format(Math.abs(value) < 1e-10 ? 0 : value);
}

export function citizenMetricRows(metrics = []) {
  return metrics.map(metric => `<tr><th scope="row">${escape(metric.label)}<small>${escape(metric.unit)}</small></th><td>${escape(formatCitizenMeasure(metric.baseline, metric.unit))}</td><td>${escape(formatCitizenMeasure(metric.policy, metric.unit))}</td><td>${escape(formatCitizenMeasure(metric.delta, metric.unit, { signed: true }))}</td></tr>`).join('');
}

/** Draw only recorded values. Missing values break a path instead of becoming zero. */
export function citizenTrendSvg(timeline, metric, selectedIndex = 0) {
  if (!Array.isArray(timeline) || !timeline.length || !metric?.id) return '<p class="chart-empty">Recorded results will appear here.</p>';
  timeline = timeline.filter(row => Number.isFinite(row?.day));
  if (!timeline.length) return '<p class="chart-empty">Recorded dates are unavailable.</p>';
  const values = timeline.flatMap(row => [row.baseline?.[metric.id], row.policy?.[metric.id]]).filter(Number.isFinite);
  if (!values.length) return '<p class="chart-empty">This measure is unavailable in the recorded results.</p>';
  const width = 720, height = 220, left = 72, right = 16, top = 18, bottom = 35;
  let low = Math.min(...values), high = Math.max(...values);
  const padding = Math.max((high - low) * .15, Math.abs(high) * .015, .1);
  low -= padding; high += padding;
  const days = timeline.map(row => row.day).filter(Number.isFinite);
  const firstDay = Math.min(...days), lastDay = Math.max(...days);
  const x = day => left + (day - firstDay) / Math.max(1, lastDay - firstDay) * (width - left - right);
  const y = value => top + (high - value) / (high - low) * (height - top - bottom);
  const path = arm => {
    let started = false;
    return timeline.map(row => {
      const value = row[arm]?.[metric.id];
      if (!Number.isFinite(value) || !Number.isFinite(row.day)) { started = false; return ''; }
      const segment = `${started ? 'L' : 'M'}${x(row.day).toFixed(2)},${y(value).toFixed(2)}`;
      started = true; return segment;
    }).join(' ');
  };
  const selected = timeline[Math.max(0, Math.min(timeline.length - 1, selectedIndex))];
  const grid = Array.from({ length: 4 }, (_, index) => {
    const value = low + (high - low) * index / 3, ordinate = y(value);
    return `<line x1="${left}" x2="${width - right}" y1="${ordinate.toFixed(2)}" y2="${ordinate.toFixed(2)}" stroke="#e8ecf4"/><text x="${left - 10}" y="${(ordinate + 4).toFixed(2)}" text-anchor="end">${escape(formatCitizenMeasure(value, metric.unit, { compact: true }))}</text>`;
  }).join('');
  const markers = ['baseline', 'policy'].map(arm => Number.isFinite(selected?.[arm]?.[metric.id])
    ? `<circle cx="${x(selected.day).toFixed(2)}" cy="${y(selected[arm][metric.id]).toFixed(2)}" r="5" fill="${arm === 'baseline' ? '#6276a8' : '#7652d7'}" stroke="white" stroke-width="2"/>` : '').join('');
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escape(metric.label)} in the baseline and proposal across recorded days"><title>${escape(metric.label)} · ${escape(metric.unit)} · recorded days ${firstDay} to ${lastDay}</title>${grid}<path d="${path('baseline')}" fill="none" stroke="#6276a8" stroke-width="2.5" stroke-dasharray="6 5"/><path d="${path('policy')}" fill="none" stroke="#7652d7" stroke-width="3"/>${Number.isFinite(selected?.day) ? `<line x1="${x(selected.day).toFixed(2)}" x2="${x(selected.day).toFixed(2)}" y1="${top}" y2="${height - bottom}" stroke="#b7abc9" stroke-dasharray="3 5"/>` : ''}${markers}<text x="${left}" y="${height - 9}">Day ${firstDay}</text><text x="${width - right}" y="${height - 9}" text-anchor="end">Day ${lastDay}</text></svg>`;
}

export function mountCitizenLab(doc = document, win = window) {
  const $ = id => doc.getElementById(id);
  const form = $('comparison-form');
  let worker = null, requestId = 0, generation = 0, operation = 0, importSequence = 0;
  let snapshot = null, checkpoint = null, ready = false, busy = false, destroyed = false;
  let selectedArm = 'policy', chartMetric = 'meanHouseholdSavings', chartIndex = 0;
  const pending = new Map();

  function status(text) { $('run-status').textContent = text; }
  function clearError() { $('run-error').hidden = true; $('run-error').textContent = ''; }
  function showError(error) { $('run-error').hidden = false; $('run-error').textContent = error?.message ?? String(error); }
  function effectiveMaxDays() {
    return snapshot?.limits?.effectiveMaxDays ?? Math.min(30, Math.floor(3000000 / ((snapshot?.population ?? 250) * 96)));
  }
  function updateControls() {
    doc.body.setAttribute('aria-busy', String(busy));
    for (const element of form.elements) element.disabled = busy;
    for (const id of ['citizen-query', 'citizen-select', 'checkpoint-file', 'download-checkpoint']) if ($(id)) $(id).disabled = busy || (id === 'download-checkpoint' && !checkpoint);
    const day = snapshot?.day ?? 0, max = effectiveMaxDays();
    $('advance-day').disabled = busy || !ready || day + 1 > max;
    $('advance-week').disabled = busy || !ready || day + 7 > max;
    $('advance-day').title = `This run supports up to ${max} modeled days.`;
    $('advance-week').title = `This run supports up to ${max} modeled days.`;
    $('cancel-run').hidden = !busy;
    $('run-progress').hidden = !busy;
    if (!busy) $('run-progress').removeAttribute('value');
    const page = snapshot?.citizenPage;
    $('previous-citizens').disabled = busy || !ready || !(page?.offset > 0);
    $('next-citizens').disabled = busy || !ready || !Number.isInteger(page?.nextOffset);
    for (const button of $('citizen-list').querySelectorAll('button')) button.disabled = busy;
    $('citizen-search-form').querySelector('button').disabled = busy || !ready;
  }
  function setBusy(value) { busy = value; updateControls(); }
  function terminate(reason = 'The previous worker was closed.') {
    ready = false;
    generation++;
    worker?.terminate(); worker = null;
    for (const task of pending.values()) { win.clearTimeout(task.timeout); task.reject(new Error(reason)); }
    pending.clear();
  }
  function startWorker() {
    if (worker) return;
    if (typeof win.Worker !== 'function') throw new Error('This browser does not support the worker required by Citizen Lives.');
    const activeGeneration = generation;
    worker = new win.Worker(new URL('./population/citizen-lab.worker.js', import.meta.url), { type: 'module' });
    worker.addEventListener('message', event => {
      if (activeGeneration !== generation) return;
      const message = event.data, task = pending.get(message?.requestId);
      if (!task) return;
      if (message.type === 'progress') {
        if (Number.isFinite(message.day)) status(`Simulating day ${message.day}${Number.isFinite(message.maxDays) ? ` of ${message.maxDays}` : ''}…`);
        if (Number.isFinite(message.requestedDays) && message.requestedDays > 0 && Number.isFinite(message.completedDays)) {
          $('run-progress').max = message.requestedDays; $('run-progress').value = message.completedDays;
        }
        return;
      }
      if (message.type !== 'result' && message.type !== 'error') return;
      pending.delete(message.requestId); win.clearTimeout(task.timeout);
      if (message.type === 'error') task.reject(new Error(message.error || 'The comparison worker could not complete this request.'));
      else task.resolve(message.result);
    });
    worker.addEventListener('error', event => {
      event.preventDefault();
      if (activeGeneration !== generation) return;
      terminate(event.message || 'The comparison worker could not load.'); ready = false;
    });
    worker.addEventListener('messageerror', () => {
      if (activeGeneration !== generation) return;
      terminate('The browser could not read the worker response.'); ready = false;
    });
  }
  function request(type, payload = {}) {
    startWorker();
    const id = ++requestId;
    return new Promise((resolve, reject) => {
      const timeout = win.setTimeout(() => {
        if (!pending.has(id)) return;
        terminate('The experiment exceeded its response time. Try fewer citizens or a shorter advance.');
      }, 180000);
      pending.set(id, { resolve, reject, timeout });
      try { worker.postMessage({ requestId: id, type, ...payload }); }
      catch (error) { win.clearTimeout(timeout); pending.delete(id); reject(error); }
    });
  }
  function accepted(value) {
    if (value?.schemaVersion !== SNAPSHOT_VERSION || !Array.isArray(value.metrics) || !Array.isArray(value.timeline)) throw new Error('The worker returned an unsupported comparison snapshot.');
    return value;
  }
  function readOptions() {
    return {
      population: Number(form.elements.population.value), seed: Number(form.elements.seed.value),
      baseline: { childcareSubsidyFraction: Number(form.elements.baselineSubsidy.value) / 100, childcareHourlyCost: Number(form.elements.baselineCost.value), childcareCapacity: Number(form.elements.baselineCapacity.value) },
      policy: { childcareSubsidyFraction: Number(form.elements.policySubsidy.value) / 100, childcareHourlyCost: Number(form.elements.policyCost.value), childcareCapacity: Number(form.elements.policyCapacity.value) }
    };
  }
  function reflectRecipe(recipe) {
    if (!recipe) return;
    if (Number.isInteger(recipe.population)) {
      if (![...form.elements.population.options].some(option => Number(option.value) === recipe.population)) {
        const option = doc.createElement('option'); option.value = recipe.population; option.textContent = `${recipe.population.toLocaleString()} citizens`; form.elements.population.append(option);
      }
      form.elements.population.value = recipe.population;
    }
    if (Number.isInteger(recipe.seed)) form.elements.seed.value = recipe.seed;
    for (const arm of ['baseline', 'policy']) {
      if (!recipe[arm]) continue;
      for (const [field, parameter, multiplier] of [['Subsidy', 'childcareSubsidyFraction', 100], ['Cost', 'childcareHourlyCost', 1], ['Capacity', 'childcareCapacity', 1]]) {
        if (Number.isFinite(recipe[arm][parameter])) form.elements[arm + field].value = recipe[arm][parameter] * multiplier;
      }
    }
    updateRanges();
    $('settings-note').textContent = 'These settings created this comparison. Editing them prepares a fresh run.';
  }
  function updateRanges() {
    $('baseline-subsidy-value').value = `${form.elements.baselineSubsidy.value}%`;
    $('policy-subsidy-value').value = `${form.elements.policySubsidy.value}%`;
  }
  function renderMetrics() {
    const metrics = snapshot.metrics;
    $('headline-metrics').innerHTML = headlineIds.map(id => metrics.find(metric => metric.id === id)).filter(Boolean).map(metric =>
      `<article class="metric-card"><h3>${escape(metric.label)}</h3><strong class="metric-number">${escape(formatCitizenMeasure(metric.delta, metric.unit, { signed: true, compact: true }))}</strong><span class="metric-unit">${escape(metric.unit)}</span><div class="metric-comparison"><span>A ${escape(formatCitizenMeasure(metric.baseline, metric.unit, { compact: true }))}</span><span>B ${escape(formatCitizenMeasure(metric.policy, metric.unit, { compact: true }))}</span></div></article>`).join('');
    $('metric-rows').innerHTML = citizenMetricRows(metrics);
    if (!metrics.some(metric => metric.id === chartMetric)) chartMetric = metrics[0]?.id;
    $('chart-metric').innerHTML = metrics.map(metric => `<option value="${escape(metric.id)}">${escape(metric.label)}</option>`).join('');
    $('chart-metric').value = chartMetric;
    const distribution = snapshot.distribution?.householdSavings;
    if (distribution && ['higher', 'lower', 'unchanged', 'total'].every(key => Number.isFinite(distribution[key]))) {
      $('distribution-summary').textContent = `${distribution.higher.toLocaleString()} households have higher savings, ${distribution.lower.toLocaleString()} have lower savings, and ${distribution.unchanged.toLocaleString()} are unchanged within ${formatCitizenMeasure(distribution.threshold, 'USD')}.`;
      $('distribution-bar').innerHTML = ['higher', 'unchanged', 'lower'].map(key => `<span class="distribution-${key === 'unchanged' ? 'same' : key}" style="width:${distribution.total > 0 ? Math.max(0, Math.min(100, distribution[key] / distribution.total * 100)) : 0}%"></span>`).join('');
    } else {
      $('distribution-summary').textContent = 'A household savings distribution is unavailable for this result.'; $('distribution-bar').replaceChildren();
    }
    renderChart();
  }
  function renderChart() {
    if (!snapshot) return;
    const metric = snapshot.metrics.find(row => row.id === chartMetric), timeline = snapshot.timeline;
    chartIndex = Math.max(0, Math.min(timeline.length - 1, chartIndex));
    $('trend-chart').innerHTML = citizenTrendSvg(timeline, metric, chartIndex);
    $('chart-unit').textContent = metric?.unit ?? '';
    $('chart-day').max = Math.max(0, timeline.length - 1); $('chart-day').value = chartIndex;
    $('chart-day').disabled = timeline.length < 2;
    const row = timeline[chartIndex];
    $('chart-day-label').value = row?.day ?? 'Unavailable';
    $('chart-reading').textContent = row && metric ? `Day ${row.day}: baseline ${formatCitizenMeasure(row.baseline?.[metric.id], metric.unit)}, proposal ${formatCitizenMeasure(row.policy?.[metric.id], metric.unit)}. ${metric.unit}. Citizen details below remain at day ${snapshot.day}.` : 'No historical result is available.';
  }
  function renderCitizens() {
    const selectedId = snapshot.selected?.id;
    $('citizen-list').innerHTML = (snapshot.citizens ?? []).map(person => `<button type="button" data-person-id="${escape(person.id)}" aria-pressed="${person.id === selectedId}"><span class="list-avatar" aria-hidden="true">🐻</span><span class="list-person"><strong>${escape(person.name ?? `Citizen ${person.index}`)}</strong><small>#${escape(person.index)} · ${escape(ageLabel(person.ageYears))}${person.careParent ? ' · guardian' : ''}</small></span></button>`).join('');
    const page = snapshot.citizenPage ?? { offset: 0, limit: snapshot.citizens?.length ?? 0, total: snapshot.population };
    const length = snapshot.citizens?.length ?? 0;
    $('citizen-page-label').textContent = length ? `${page.offset + 1}–${page.offset + length} / ${page.total}` : 'No citizens';
    $('citizen-query').placeholder = `0–${snapshot.population - 1}`;
    $('citizen-time').textContent = `Current day ${snapshot.day}`;
    renderPerson();
  }
  function renderPerson() {
    if (!snapshot) return;
    const selected = snapshot.selected, person = selected?.[selectedArm];
    $('show-baseline').setAttribute('aria-pressed', String(selectedArm === 'baseline'));
    $('show-policy').setAttribute('aria-pressed', String(selectedArm === 'policy'));
    if (!person) {
      $('citizen-name').textContent = 'Citizen unavailable'; $('citizen-description').textContent = 'Choose an actual citizen number or ID.';
      for (const id of ['citizen-id', 'citizen-activity']) $(id).textContent = '';
      for (const id of ['citizen-differences', 'citizen-needs']) $(id).replaceChildren();
      $('citizen-life').innerHTML = citizenLifeMarkup(null); return;
    }
    $('citizen-name').textContent = person.name ?? `Citizen ${person.index}`;
    $('citizen-description').textContent = `${ageLabel(person.ageYears)} · ${person.employmentStatus ?? person.ageBand ?? 'Synthetic resident'}`;
    $('citizen-id').textContent = selected.id;
    $('citizen-activity').textContent = `Now: ${person.needActivity ?? person.currentActivity ?? person.activity ?? 'Activity unavailable'}`;
    const difference = selected.delta ?? {};
    $('citizen-differences').innerHTML = [
      [difference.householdSavings, 'USD', 'Household savings'],
      [difference.childcarePaid, 'USD', 'Care fees paid'],
      [difference.childcareSubsidyExposure, 'USD', 'Subsidy exposure']
    ].map(([value, unit, label]) => `<div class="citizen-difference"><strong>${escape(formatCitizenMeasure(value, unit, { signed: true }))}</strong><span>${escape(label)}</span></div>`).join('');
    $('citizen-differences').setAttribute('aria-label', 'Proposal minus baseline for this citizen’s household');
    $('citizen-needs').innerHTML = personNeedsMarkup(person, { paused: true });
    $('citizen-life').innerHTML = citizenLifeMarkup(person);
  }
  function renderProvenance() {
    const rows = [['Model', snapshot.modelVersion], ['Experiment', snapshot.schemaVersion], ['Seed', snapshot.recipe?.options?.seed], ['Individual citizens', snapshot.population], ['Represented population', snapshot.representedPopulation], ['Households', snapshot.counts?.households], ['Recorded time', `${snapshot.minute} modeled minutes`], ['Run limit', `${effectiveMaxDays()} days at this population`]];
    $('run-provenance').innerHTML = `<dl>${rows.map(([label, value]) => `<dt>${escape(label)}</dt><dd>${escape(value ?? 'Unavailable')}</dd>`).join('')}</dl>`;
    $('run-assumptions').innerHTML = (snapshot.assumptions ?? []).map(item => `<li>${escape(typeof item === 'string' ? item : JSON.stringify(item))}</li>`).join('');
  }
  function render(next, { reflect = false } = {}) {
    const previousDay = snapshot?.day;
    snapshot = accepted(next);
    if (previousDay !== snapshot.day || chartIndex >= snapshot.timeline.length) chartIndex = snapshot.timeline.length - 1;
    $('run-output').hidden = false;
    $('run-heading').textContent = `Day ${snapshot.day}. A city of possibilities.`;
    $('population-summary').textContent = `${snapshot.population.toLocaleString()} individual citizens · ${(snapshot.counts?.households ?? 0).toLocaleString()} households · ${snapshot.representedPopulation.toLocaleString()} people represented`;
    if (reflect) reflectRecipe(snapshot.recipe?.options);
    renderMetrics(); renderCitizens(); renderProvenance(); updateControls();
  }
  async function recoverPrevious(op) {
    terminate(); ready = false;
    if (!checkpoint) return false;
    const previous = accepted(await request('restore', { checkpoint, personId: snapshot?.selected?.id }));
    if (op !== operation || destroyed) return false;
    ready = true; render(previous);
    return true;
  }
  async function mutate(type, payload = {}, { initialDay = false, message = 'Running comparison…' } = {}) {
    if (busy || destroyed) return;
    const op = ++operation; clearError(); setBusy(true); status(message);
    try {
      let result = accepted(await request(type, payload));
      if (op !== operation || destroyed) return;
      if (initialDay) result = accepted(await request('advance', { days: 1, personId: result.selected?.id }));
      if (op !== operation || destroyed) return;
      status('Retaining the completed checkpoint…');
      const nextCheckpoint = await request('export');
      if (op !== operation || destroyed) return;
      checkpoint = nextCheckpoint; ready = true; render(result, { reflect: type === 'create' || type === 'restore' });
      status(`Day ${snapshot.day} complete. Both futures and their memories are retained in this page. Download a checkpoint to keep them after closing it.`);
    } catch (error) {
      if (op !== operation || destroyed) return;
      showError(error);
      try {
        const restored = await recoverPrevious(op);
        if (op === operation) status(restored ? 'The previous completed checkpoint is restored. You can continue or try different settings.' : 'The comparison did not start. Adjust the settings or open a saved checkpoint.');
      } catch (recoveryError) {
        if (op === operation) { ready = false; showError(`${error.message} Previous checkpoint could not be reopened: ${recoveryError.message}`); status('You can download the retained checkpoint and start a fresh comparison.'); }
      }
    } finally { if (op === operation && !destroyed) setBusy(false); }
  }
  async function inspect(personId, pagination = {}) {
    if (busy || !ready || destroyed) return;
    const op = ++operation; clearError(); setBusy(true); status('Reading this citizen’s recorded life…');
    try {
      const result = accepted(await request('inspect', { personId, ...pagination }));
      if (op === operation && !destroyed) { render(result); status('Citizen details read from the current checkpoint. Simulation time has not advanced.'); }
    } catch (error) { if (op === operation && !destroyed) { showError(error); status('Choose a citizen from this run, or enter a number within its population.'); } }
    finally { if (op === operation && !destroyed) setBusy(false); }
  }
  async function cancel() {
    if (!busy || destroyed) return;
    const op = ++operation; terminate('Canceled.'); ready = false; clearError(); status('Canceling and reopening the previous completed checkpoint…');
    $('cancel-run').disabled = true;
    try {
      const restored = await recoverPrevious(op);
      if (op === operation) status(restored ? `Canceled. The completed day ${snapshot.day} checkpoint is restored.` : 'Canceled before a complete checkpoint was ready. Start a fresh comparison.');
    } catch (error) { if (op === operation) { showError(error); status('The retained checkpoint can still be downloaded. Start fresh or reopen it to continue.'); } }
    finally { if (op === operation && !destroyed) { $('cancel-run').disabled = false; setBusy(false); } }
  }
  async function resumeFromPageCache() {
    if (!destroyed) return;
    destroyed = false;
    $('cancel-run').disabled = false;
    if (!checkpoint) {
      setBusy(false);
      await mutate('create', { options: readOptions() }, { initialDay: true, message: 'Reopening the citizen laboratory and comparing its first day…' });
      return;
    }
    const op = ++operation;
    clearError(); setBusy(true); status('Reopening the last completed checkpoint…');
    try {
      const restored = await recoverPrevious(op);
      if (op === operation && !destroyed) status(restored
        ? `Day ${snapshot.day} reopened with the selected citizen. Both futures are ready to continue.`
        : 'No completed checkpoint is available. Start a fresh comparison.');
    } catch (error) {
      if (op === operation && !destroyed) {
        showError(error);
        status('The retained checkpoint can still be downloaded. Start fresh or reopen it to continue.');
      }
    } finally { if (op === operation && !destroyed) setBusy(false); }
  }
  async function download() {
    if (!checkpoint || busy) return;
    const op = ++operation; clearError(); setBusy(true); status('Preparing the current checkpoint and selected citizen…');
    try {
      if (ready) {
        const current = await request('export', { personId: snapshot?.selected?.id });
        if (op !== operation || destroyed) return;
        checkpoint = current;
      }
      const text = JSON.stringify(checkpoint), blob = new Blob([text], { type: 'application/json' });
      if (blob.size > MAX_CHECKPOINT_BYTES) throw new Error('This checkpoint exceeds the 64 MiB file limit. Use a smaller population for a downloadable experiment.');
      const url = win.URL.createObjectURL(blob), link = doc.createElement('a');
      link.href = url; link.download = `citizen-lives-seed-${snapshot.recipe?.options?.seed ?? 'saved'}-day-${snapshot.day}.json`;
      doc.body.append(link); link.click(); link.remove(); win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
      status(`Checkpoint downloaded for day ${snapshot.day}. Reopen this file to continue both futures.`);
    } catch (error) { if (op === operation && !destroyed) showError(error); }
    finally { if (op === operation && !destroyed) setBusy(false); }
  }

  const listeners = [];
  const listen = (element, type, handler) => { element.addEventListener(type, handler); listeners.push(() => element.removeEventListener(type, handler)); };
  listen(form, 'input', () => { updateRanges(); if (snapshot) $('settings-note').textContent = 'Draft changes. Compare 1 day starts two fresh futures with these settings.'; });
  listen(form, 'submit', event => { event.preventDefault(); if (form.reportValidity()) void mutate('create', { options: readOptions() }, { initialDay: true, message: 'Creating identical citizens, then comparing their first day…' }); });
  listen($('advance-day'), 'click', () => void mutate('advance', { days: 1, personId: snapshot?.selected?.id }, { message: 'Advancing both futures by one modeled day…' }));
  listen($('advance-week'), 'click', () => void mutate('advance', { days: 7, personId: snapshot?.selected?.id }, { message: 'Advancing both futures by seven modeled days…' }));
  listen($('cancel-run'), 'click', () => void cancel());
  listen($('citizen-search-form'), 'submit', event => {
    event.preventDefault(); const query = $('citizen-query').value.trim();
    if (query) void inspect(/^\d+$/.test(query) ? Number(query) : query);
  });
  listen($('citizen-list'), 'click', event => { const button = event.target.closest('button[data-person-id]'); if (button) void inspect(button.dataset.personId); });
  listen($('previous-citizens'), 'click', () => void inspect(snapshot?.selected?.id, { offset: Math.max(0, snapshot.citizenPage.offset - snapshot.citizenPage.limit), limit: snapshot.citizenPage.limit }));
  listen($('next-citizens'), 'click', () => void inspect(snapshot?.selected?.id, { offset: snapshot.citizenPage.nextOffset, limit: snapshot.citizenPage.limit }));
  listen($('show-baseline'), 'click', () => { selectedArm = 'baseline'; renderPerson(); });
  listen($('show-policy'), 'click', () => { selectedArm = 'policy'; renderPerson(); });
  listen($('chart-metric'), 'change', () => { chartMetric = $('chart-metric').value; renderChart(); });
  listen($('chart-day'), 'input', () => { chartIndex = Number($('chart-day').value); renderChart(); });
  listen($('download-checkpoint'), 'click', download);
  listen($('checkpoint-file'), 'change', async () => {
    const sequence = ++importSequence;
    const file = $('checkpoint-file').files?.[0];
    if (!file || busy) return;
    const readingOperation = operation, readingGeneration = generation;
    const currentRead = () => sequence === importSequence && readingOperation === operation && readingGeneration === generation && !destroyed;
    let value;
    clearError();
    try {
      if (file.size > MAX_CHECKPOINT_BYTES) throw new Error('Checkpoint files must be 64 MiB or smaller.');
      const text = await file.text();
      if (!currentRead() || busy) return;
      value = JSON.parse(text);
    } catch (error) {
      if (currentRead()) showError(error instanceof SyntaxError ? new Error('This file is not valid checkpoint JSON.') : error);
      return;
    } finally { if (currentRead()) $('checkpoint-file').value = ''; }
    if (!currentRead() || busy) return;
    await mutate('restore', { checkpoint: value }, { message: 'Validating and reopening both saved futures…' });
  });
  listen(win, 'pagehide', () => { destroyed = true; operation++; importSequence++; terminate(); });
  listen(win, 'pageshow', event => { if (event.persisted) void resumeFromPageCache(); });
  updateRanges(); updateControls();
  void mutate('create', { options: readOptions() }, { initialDay: true, message: 'Creating identical citizens, then comparing their first day…' });
  return { destroy() { destroyed = true; operation++; importSequence++; terminate(); listeners.forEach(remove => remove()); }, getSnapshot: () => snapshot };
}

if (typeof document !== 'undefined' && document.querySelector('[data-citizen-lab]')) mountCitizenLab();
