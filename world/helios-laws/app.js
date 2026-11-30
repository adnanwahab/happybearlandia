import { MODEL_VERSION, DEFAULT_ASSUMPTIONS, simulateLaw, normalizeAssumptions } from './model.js';
import { readRecipe, writeRecipe, makeReport } from './recipe.js';
import { mountBehaviorPanel, mappingForLaw } from './behavior-ui.js';
import { mountBenefitsPanel } from './benefits-ui.js';
import { mountComputationPanel } from './proof-ui.js';

const $ = id => document.getElementById(id);
const number = (value, digits = 1) => Number(value).toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits });
const signed = value => `${value > .000001 ? '+' : value < -.000001 ? '−' : ''}${number(Math.abs(value))}`;
const inputNumber = value => value !== 0 && Math.abs(value) < .0001 ? value.toExponential(2) : value.toLocaleString('en-US', { maximumFractionDigits: 4 });
const fields = Object.keys(DEFAULT_ASSUMPTIONS);
const categoryNames = ['Economic security', 'Housing & cities', 'Health & care', 'Education & development', 'Work & time', 'Community & belonging', 'Justice & dignity', 'Democracy & government', 'Technology & freedom', 'Nature & resilience'];
const state = { laws: [], source: null, categories: [], selected: null, settings: new Map(), results: new Map(), year: 10, playing: null };
const svgNS = 'http://www.w3.org/2000/svg';
let behaviorPanel = null, benefitsPanel = null, computationPanel = null;

function text(id, value) { $(id).textContent = value; }
function announce(message) { text('status', message); }
function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}
function svgElement(tag, attrs, content) {
  const node = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attrs || {})) node.setAttribute(key, String(value));
  if (content !== undefined) node.textContent = content;
  return node;
}
function currentLaw() { return state.laws.find(law => law.id === state.selected); }
function currentResult() { return state.results.get(state.selected); }
function categoryLabel(law) { return categoryNames[state.categories.indexOf(law.category)] || law.category; }
function recompute(law) {
  const result = simulateLaw(law, state.settings.get(law.id) || DEFAULT_ASSUMPTIONS);
  state.results.set(law.id, result);
  return result;
}
function currentRecipe() { return { lawId: state.selected, assumptions: currentResult().assumptions, year: state.year }; }
function scenarioURL() {
  const url = new URL(location.href);
  url.pathname = '/world/helios-laws/';
  url.search = writeRecipe(currentRecipe(), state.source);
  url.hash = '';
  return url;
}
function updateURL(push = false) {
  const url = scenarioURL();
  // Keep aliases on the canonical route so a copied URL refreshes consistently.
  history[push ? 'pushState' : 'replaceState'](null, '', url);
}
function showError(error) {
  stopPlayback();
  behaviorPanel?.cancel();
  computationPanel?.cancel();
  text('error-message', `Unable to open this scenario: ${error.message}`);
  $('error').hidden = false;
  $('workspace').hidden = true;
  $('share').disabled = true;
  $('export').disabled = true;
  announce('No result is shown for this invalid or unavailable scenario.');
}

function renderCatalog() {
  const search = $('search').value.trim().toLocaleLowerCase();
  const category = $('category').value;
  const visible = state.laws.filter(law => (!category || law.category === category) && (!$('supported-only').checked || mappingForLaw(law)) && [law.id, law.sourceProposalId, law.sourceProposalTitle, law.title, law.category, law.sharedGoal].join(' ').toLocaleLowerCase().includes(search));
  const fragment = document.createDocumentFragment();
  for (const law of visible) {
    const button = element('button', 'law-card');
    button.type = 'button';
    button.dataset.law = law.id;
    button.setAttribute('aria-current', String(law.id === state.selected));
    const top = element('span', 'law-card-top');
    top.append(element('span', '', law.sourceProposalId));
    const result = state.results.get(law.id);
    if (result) {
      const delta = result.final.delta;
      const badge = element('span', `card-result${result.assumptions.effect < 0 ? ' adverse' : ''}`, `Assumed ${signed(delta)}`);
      badge.title = `Year ${result.assumptions.years}; ${result.spec.metric}. Indices are not comparable across different measures.`;
      top.append(badge);
    }
    button.append(top, element('span', 'law-card-title', law.sourceProposalTitle));
    const mapping = mappingForLaw(law);
    if (mapping) button.append(element('span', 'card-behavior', mapping.engine === 'city' ? 'Recorded City mechanism' : 'Recorded resident mechanism'));
    fragment.append(button);
  }
  $('law-list').replaceChildren(fragment);
  text('filter-count', `${visible.length} of 100 proposals`);
  $('empty-search').hidden = visible.length !== 0;
}

function metricValue(id, value, unit, adverse = false) {
  const node = $(id);
  node.replaceChildren(document.createTextNode(value), element('span', '', unit));
  node.classList.toggle('adverse', adverse);
}

function renderChart(result, point) {
  const width = 620, height = 288, margin = { left: 47, right: 24, top: 28, bottom: 35 };
  // A stable full model-domain y axis avoids exaggerating small changes or rescaling between laws.
  const x = year => margin.left + year / result.assumptions.years * (width - margin.left - margin.right);
  const y = value => margin.top + (150 - value) / 100 * (height - margin.top - margin.bottom);
  const svg = svgElement('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-labelledby': 'chart-title chart-description' });
  svg.append(svgElement('title', { id: 'chart-title' }, `${result.spec.metric}: with and without the law`));
  svg.append(svgElement('desc', { id: 'chart-description' }, `Both begin at index 100. In year ${point.year}, the implementation scenario is ${number(point.scenario)} and the reference is 100. The shaded area varies the assumed effect, not statistical confidence. The table below contains every year.`));
  for (const value of [50, 75, 100, 125, 150]) {
    svg.append(svgElement('line', { x1: margin.left, x2: width - margin.right, y1: y(value), y2: y(value), stroke: '#2b3b40', 'stroke-width': 1 }));
    svg.append(svgElement('text', { x: margin.left - 12, y: y(value) + 4, fill: '#a2b5b8', 'font-size': 13, 'text-anchor': 'end' }, value));
  }
  const ticks = [...new Set([0, Math.round(result.assumptions.years / 4), Math.round(result.assumptions.years / 2), Math.round(result.assumptions.years * .75), result.assumptions.years])];
  for (const year of ticks) svg.append(svgElement('text', { x: x(year), y: height - 12, fill: '#a2b5b8', 'font-size': 13, 'text-anchor': 'middle' }, `Y${year}`));
  const path = key => result.points.map((p, i) => `${i ? 'L' : 'M'}${x(p.year)},${y(p[key])}`).join(' ');
  const band = `${path('high')} ${[...result.points].reverse().map(p => `L${x(p.year)},${y(p.low)}`).join(' ')} Z`;
  svg.append(svgElement('path', { d: band, fill: '#b6a4ef', 'fill-opacity': .16 }));
  svg.append(svgElement('path', { d: path('baseline'), stroke: '#8da2ac', 'stroke-width': 2, 'stroke-dasharray': '6 6', fill: 'none' }));
  svg.append(svgElement('path', { d: path('scenario'), stroke: '#c7f5aa', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  svg.append(svgElement('line', { x1: x(point.year), x2: x(point.year), y1: margin.top, y2: height - margin.bottom, stroke: '#c7f5aa', 'stroke-opacity': .45, 'stroke-dasharray': '3 5' }));
  svg.append(svgElement('circle', { cx: x(point.year), cy: y(point.scenario), r: 5, fill: '#c7f5aa', stroke: '#131b1f', 'stroke-width': 2 }));
  svg.append(svgElement('text', { x: Math.max(85, Math.min(width - 61, x(point.year))), y: Math.max(17, y(point.scenario) - 16), fill: '#d7f8c4', 'font-size': 15, 'text-anchor': 'middle', 'font-weight': 600 }, number(point.scenario)));
  $('timeline-chart').replaceChildren(svg);
}

function renderTiles(id, adoption) {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < 100; i += 1) {
    const tile = element('span', 'tile');
    const fill = Math.max(0, Math.min(1, adoption - i));
    if (fill > 0) {
      const color = element('span', 'tile-fill');
      color.style.height = `${fill * 100}%`;
      tile.append(color);
    }
    fragment.append(tile);
  }
  $(id).replaceChildren(fragment);
}

function renderDetail({ syncForm = true } = {}) {
  const law = currentLaw(), result = currentResult();
  const a = result.assumptions;
  state.year = Math.min(state.year, a.years);
  const point = result.points[state.year];
  document.title = `${law.sourceProposalTitle} · Helios Law Lab`;
  text('law-code', `${law.sourceProposalId} · ${law.id}`);
  text('law-category', categoryLabel(law));
  text('law-title', law.sourceProposalTitle);
  text('law-goal', law.sharedGoal);
  text('law-implementation', law.illustrativeLocalOption);
  text('law-safeguards', law.risksAndSafeguards);
  text('shared-goal-title', `Shared goal: “${law.title}”`);
  const movement = Math.abs(point.delta) < .000001 ? 'stays at 100' : `${point.delta > 0 ? 'rises' : 'falls'} from 100 to ${number(point.scenario)}`;
  text('change-story', `At year ${point.year}, the index for “${result.spec.metric}” ${movement} under the selected assumptions. The calculated change is ${signed(point.delta)} index points, using ${number(point.adoption)}% assumed coverage. This is not a measured effect on residents.`);
  metricValue('metric-scenario', number(point.scenario), 'index');
  metricValue('metric-delta', signed(point.delta), 'points', a.effect < 0 && point.adoption > 0);
  metricValue('metric-adoption', number(point.adoption), '%');
  text('metric-name', result.spec.metric);
  text('delta-direction', `${result.spec.direction > 0 ? 'Higher' : 'Lower'} is the assumed intended direction`);
  for (const node of document.querySelectorAll('.year-label')) node.textContent = `Year ${point.year}`;
  text('horizon-label', `${a.years}-year horizon`);
  text('effect-explanation', `Positive values assume a ${result.spec.direction > 0 ? 'higher' : 'lower'} index. Negative values reverse that direction.`);
  for (const field of fields) if (syncForm) $(field).value = a[field];
  for (const field of ['reach', 'capacity', 'effect']) text(`${field}-value`, `${inputNumber(a[field])}%`);
  $('year').max = a.years;
  $('year').value = point.year;
  text('year-value', point.year);
  text('range-description', `At year ${point.year}, varying the assumed effect by ±${inputNumber(a.sensitivity)} percentage points gives indices ${number(point.low)}–${number(point.high)}. Effects are bounded to −50%…50%. This is parameter sensitivity, not forecast confidence.`);
  renderChart(result, point);
  const rows = document.createDocumentFragment();
  for (const p of result.points) {
    const row = element('tr', p.year === point.year ? 'selected' : '');
    for (const value of [p.year, number(p.baseline), number(p.scenario), signed(p.delta), `${number(p.adoption)}%`]) row.append(element('td', '', value));
    rows.append(row);
  }
  $('year-table').replaceChildren(rows);
  renderTiles('scenario-tiles', point.adoption);
  text('coverage-label', `${number(point.adoption)}% coverage`);
  const fullCoverage = a.reach * a.capacity / 100;
  text('mechanism-story', `${inputNumber(a.reach)}% target reach × ${inputNumber(a.capacity)}% delivery capacity makes ${inputNumber(fullCoverage)}% the eventual coverage. Rollout begins after ${inputNumber(a.delayYears)} years and takes ${inputNumber(a.rolloutYears)} years. At year ${point.year}, coverage is ${inputNumber(point.adoption)}%.`);
  text('source-identity', `${law.sourceProposalId} / ${law.id}, editorial version ${law.initialVersion}. The source describes a draft goal, not an enacted law or verified agreement.`);
  const measures = law.suggestedMeasures.map((measure, i) => element('li', '', `${measure} — ${i === 0 ? 'explored as an index' : 'not modeled'}`));
  $('other-measures').replaceChildren(...measures);
  $('law-source').href = state.source.sourceUrl;
  text('model-version', MODEL_VERSION);
  text('catalog-revision', `${state.source.commit.slice(0, 12)} · ${state.source.retrievedAt}`);
  benefitsPanel?.select(law);
  computationPanel?.select({ law, result, source: state.source, year: point.year });
}

function exportCurrentReport() {
  const report = makeReport(currentLaw(), currentResult(), state.source, state.year);
  const behavior = behaviorPanel?.report();
  const benefitEvidence = benefitsPanel?.report();
  const verification = computationPanel?.report();
  if (behavior) report.recordedBehavior = behavior;
  if (benefitEvidence) report.benefitEvidence = benefitEvidence;
  if (verification) report.computationVerification = verification;
  report.scenarioUrl = scenarioURL().href;
  const blob = new Blob([`${JSON.stringify(report, null, 2)}\n`], { type: 'application/json' });
  const url = URL.createObjectURL(blob), link = element('a');
  link.href = url; link.download = `${currentLaw().sourceProposalId}-year-${state.year}-scenario.json`;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce('Exported the selected law, intended benefits, research sources, inputs, complete results and available verification records.');
}

function stopPlayback() {
  if (state.playing !== null) clearInterval(state.playing);
  state.playing = null;
  text('play', 'Play');
  $('play').setAttribute('aria-label', 'Play the timeline');
}
function selectLaw(id, { push = true } = {}) {
  stopPlayback();
  state.selected = id;
  if (!state.results.has(id)) recompute(currentLaw());
  state.year = Math.min(state.year, currentResult().assumptions.years);
  renderCatalog();
  renderDetail();
  behaviorPanel?.select(currentLaw());
  updateURL(push);
  announce(`${currentLaw().sourceProposalId} selected. Its assumptions and results are independent of the other laws.`);
}
function applyInputs() {
  stopPlayback();
  if (!$('assumptions').checkValidity()) { announce('Complete the highlighted assumption before recalculating. The previous valid result remains visible.'); return; }
  try {
    const assumptions = normalizeAssumptions(Object.fromEntries(fields.map(field => [field, $(field).valueAsNumber])));
    state.settings.set(state.selected, assumptions);
    recompute(currentLaw());
    renderDetail({ syncForm: false });
    renderCatalog();
    updateURL();
    announce(`${currentLaw().sourceProposalId} recalculated with your assumptions. Other laws keep their own settings.`);
  } catch (error) { announce(error.message); }
}

function bindEvents() {
  $('search').addEventListener('input', renderCatalog);
  $('category').addEventListener('change', renderCatalog);
  $('supported-only').addEventListener('change', renderCatalog);
  $('law-list').addEventListener('click', event => {
    const button = event.target.closest('button[data-law]');
    if (!button) return;
    selectLaw(button.dataset.law);
    if (matchMedia('(max-width: 900px)').matches) {
      $('catalog-disclosure').open = false;
      $('dashboard').focus({ preventScroll: true });
      $('dashboard').scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  });
  $('assumptions').addEventListener('submit', event => event.preventDefault());
  $('assumptions').addEventListener('input', applyInputs);
  $('reset-assumptions').addEventListener('click', () => {
    stopPlayback();
    state.settings.delete(state.selected);
    recompute(currentLaw());
    renderDetail(); renderCatalog(); updateURL();
    announce('This law now uses the shared illustrative defaults.');
  });
  for (const button of document.querySelectorAll('[data-preset]')) button.addEventListener('click', () => {
    const overrides = { zero: { reach: 0 }, slow: { rolloutYears: 10, delayYears: 2 }, adverse: { effect: -20 } }[button.dataset.preset];
    state.settings.set(state.selected, { ...currentResult().assumptions, ...overrides });
    stopPlayback(); recompute(currentLaw()); renderDetail(); renderCatalog(); updateURL();
    announce(`${button.textContent} applied to ${currentLaw().sourceProposalId} only.`);
  });
  $('year').addEventListener('input', () => { stopPlayback(); state.year = $('year').valueAsNumber; renderDetail({ syncForm: false }); updateURL(); });
  $('play').addEventListener('click', () => {
    if (state.playing !== null) { stopPlayback(); return; }
    if (state.year >= currentResult().assumptions.years) state.year = 0;
    renderDetail({ syncForm: false }); updateURL();
    text('play', 'Pause'); $('play').setAttribute('aria-label', 'Pause the timeline');
    state.playing = setInterval(() => {
      state.year += 1;
      renderDetail({ syncForm: false }); updateURL();
      if (state.year >= currentResult().assumptions.years) stopPlayback();
    }, 850);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayback(); });
  $('run-all').addEventListener('click', () => {
    for (const law of state.laws) recompute(law);
    renderCatalog(); renderDetail();
    announce('All 100 independent proposal scenarios recalculated. This does not combine their effects or model interactions.');
  });
  $('share').addEventListener('click', () => {
    stopPlayback(); $('share-url').value = scenarioURL().href; text('share-feedback', ''); $('share-dialog').showModal(); $('share-url').select();
  });
  $('copy-link').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('share-url').value); text('share-feedback', 'Copied. This link reopens this exact scenario.'); }
    catch { $('share-url').focus(); $('share-url').select(); text('share-feedback', 'Select and copy the URL above; clipboard access is unavailable.'); }
  });
  $('export').addEventListener('click', exportCurrentReport);
  $('reset-link').addEventListener('click', () => { location.href = '/world/helios-laws/'; });
  window.addEventListener('popstate', () => {
    try {
      stopPlayback();
      const recipe = readRecipe(location.search, state.laws, state.source);
      state.selected = recipe.lawId; state.year = recipe.year; state.settings.set(recipe.lawId, recipe.assumptions);
      recompute(currentLaw()); renderCatalog(); renderDetail();
      behaviorPanel?.select(currentLaw());
      $('error').hidden = true; $('workspace').hidden = false; $('share').disabled = false; $('export').disabled = false;
      announce('Reopened the scenario from browser history.');
    } catch (error) { showError(error); }
  });
}

async function load() {
  // Same-origin, pinned public files. No account, live vote or private journal data is requested.
  const responses = await Promise.all([fetch('/world/helios-laws/catalog.json'), fetch('/world/helios-laws/provenance.json')]);
  for (const response of responses) if (!response.ok) throw new Error('The catalog snapshot could not be loaded. Please retry.');
  const [catalogText, source] = await Promise.all([responses[0].text(), responses[1].json()]);
  const catalog = JSON.parse(catalogText);
  if (catalog.metadata?.schema !== source.catalogSchema || catalog.metadata?.version !== source.catalogVersion || !Array.isArray(catalog.goals) || catalog.goals.length !== 100 || new Set(catalog.goals.map(law => law.id)).size !== 100) throw new Error('The catalog does not match the expected 100-proposal snapshot.');
  if (globalThis.crypto?.subtle) {
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(catalogText)))].map(value => value.toString(16).padStart(2, '0')).join('');
    if (hash !== source.sha256) throw new Error('The catalog content differs from its pinned source hash.');
  }
  state.laws = catalog.goals; state.categories = catalog.categories; state.source = source;
  benefitsPanel = mountBenefitsPanel();
  computationPanel = mountComputationPanel({ onExport: exportCurrentReport });
  behaviorPanel = mountBehaviorPanel({ laws: state.laws, source, onSelect: id => { selectLaw(id); } });
  for (const law of state.laws) recompute(law);
  for (const [index, category] of catalog.categories.entries()) {
    const option = element('option', '', categoryNames[index] || category); option.value = category; $('category').append(option);
  }
  const recipe = readRecipe(location.search, state.laws, source);
  state.selected = recipe.lawId; state.year = recipe.year; state.settings.set(recipe.lawId, recipe.assumptions);
  recompute(currentLaw());
  $('catalog-source').href = source.sourceUrl;
  text('catalog-source-label', `Catalog snapshot · ${source.retrievedAt}`);
  if (matchMedia('(max-width: 900px)').matches) $('catalog-disclosure').open = false;
  renderTiles('baseline-tiles', 0); renderCatalog(); renderDetail();
  behaviorPanel.select(currentLaw());
  $('workspace').hidden = false; $('share').disabled = false; $('export').disabled = false;
  announce('100 proposals loaded · 100 independent scenarios · calculations run in your browser.');
  updateURL();
}

bindEvents();
load().catch(showError);
