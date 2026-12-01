import { createDefinition } from './models/business-v1/content.js';
import { approveDefinition } from './models/business-v1/schema.js';
import { businessModel, createBusinessState, defaultPlan, simulatePeriod } from './models/business-v1/index.js';

export const CASE_ID = 'lantern-market-01';
export const SEED = 187;
export const MODEL_VERSION = 'courtroom-case.v1';
const BASE_HOURS = 8;
const FULL_EXTENSION_HOURS = 2;
const STAFF = 2;
export const PLANS = Object.freeze([
  Object.freeze({ id: 'standard', title: 'Keep 9 p.m.', hours: 0, factor: 0, note: 'Existing fictional close. No additional late operating exposure modeled.' }),
  Object.freeze({ id: 'trial', title: 'Trial until 10 p.m.', hours: 1, factor: 0.35, note: 'Assume indoor pickup and a steward reduce the outdoor exposure proxy. Their costs and effectiveness have not been verified.' }),
  Object.freeze({ id: 'extended', title: 'Extend until 11 p.m.', hours: 2, factor: 1, note: 'Assume two extra hours and no additional mitigation.' }),
]);

// The businesses are identical except for disclosed hours and customer-demand assumptions.
const definition = approveDefinition(createDefinition('local-retail', {
  id: 'lantern-market-bakery', name: 'Lantern Bakery', unit: 'order', price: 5, baseTraffic: 460, capacity: 240, startingAwareness: .29,
  referencePrice: { min: 2.5, typical: 5, max: 10 },
}));
const baseState = createBusinessState(definition, SEED);
const retailPlan = { ...defaultPlan(definition), production: 180, staff: STAFF };

function run(plan, demandLift) {
  const workerHours = STAFF * (BASE_HOURS + plan.hours);
  const multiplier = 1 + demandLift / 100 * plan.hours / FULL_EXTENSION_HOURS;
  // business-v1 clamps worker hours to the definition's schedule. Override only the
  // duration and normalized wage to preserve the baseline hourly rate across plans.
  const def = approveDefinition({
    ...definition,
    production: { ...definition.production, hours: BASE_HOURS + plan.hours },
    wage: definition.wage * (BASE_HOURS + plan.hours) / BASE_HOURS,
  });
  const { report } = simulatePeriod({ ...baseState, def }, retailPlan, {
    trace: false, externalInputs: { availableWorkerHours: workerHours, customerDemandMultiplier: multiplier },
  });
  return {
    id: plan.id, profit: report.profit, revenue: report.revenue, sales: report.outcomes.bought,
    workerHours: report.employment.workerHours,
    exposure: Math.round(plan.hours * 60 * plan.factor),
    multiplier,
  };
}

export function compareCase(planId, demandLift) {
  const plan = PLANS.find(item => item.id === planId);
  if (!plan || !Number.isInteger(demandLift) || demandLift < 0 || demandLift > 70) {
    throw new RangeError('Choose a known option and an integer demand lift from 0% to 70%.');
  }
  const baseline = run(PLANS[0], demandLift);
  const scenario = run(plan, demandLift);
  return { baseline, scenario, seed: SEED, model: `${MODEL_VERSION} / ${businessModel.id}@${businessModel.version}` };
}

function mount(doc) {
  const form = doc.querySelector('[data-case-controls]');
  if (!form) return;
  const demand = form.elements.namedItem('demand');
  const demandLabel = doc.getElementById('demand-value');
  const choices = Array.from(form.querySelectorAll('[name="plan"]'));
  const receipt = doc.getElementById('receipt');
  const status = doc.getElementById('run-status');
  const selected = doc.getElementById('selected-option');
  const scenarioName = doc.getElementById('scenario-name');
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
  const number = new Intl.NumberFormat('en-US');
  const print = (key, value) => key === 'profit' || key === 'revenue' ? money.format(value) : number.format(value);
  const metrics = ['revenue', 'profit', 'sales', 'workerHours', 'exposure'];
  const query = new URLSearchParams(doc.location.search);
  const fromUrl = query.get('plan');
  if (PLANS.some(p => p.id === fromUrl)) choices.find(input => input.value === fromUrl).checked = true;
  const fromDemand = query.get('demand');
  if (/^(?:[0-9]|[1-6][0-9]|70)$/.test(fromDemand ?? '')) demand.value = fromDemand;

  function compare(announce = false) {
    const chosen = choices.find(input => input.checked).value;
    const plan = PLANS.find(p => p.id === chosen);
    const { baseline, scenario, seed, model } = compareCase(chosen, Number(demand.value));
    selected.textContent = plan.note;
    scenarioName.textContent = plan.title;
    for (const key of metrics) {
      doc.querySelector(`[data-base="${key}"]`).textContent = print(key, baseline[key]);
      doc.querySelector(`[data-scenario="${key}"]`).textContent = print(key, scenario[key]);
      const diff = scenario[key] - baseline[key];
      doc.querySelector(`[data-delta="${key}"]`).textContent = Math.abs(diff) < .005 ? '0' : `${diff > 0 ? '+' : '−'}${print(key, Math.abs(diff))}`;
    }
    receipt.textContent = `${CASE_ID} · ${model} · seed ${seed} · 1 operating day per option · demand multiplier ${scenario.multiplier.toFixed(2)}×`;
    doc.getElementById('comparison').hidden = false;
    if (announce) {
      const url = new URL(doc.location.href);
      url.searchParams.set('plan', chosen);
      url.searchParams.set('demand', demand.value);
      history.replaceState(null, '', url);
      status.textContent = `Comparison updated: ${plan.title} against the 9 p.m. baseline.`;
    }
  }
  demandLabel.textContent = `${demand.value}%`;
  demand.addEventListener('input', () => { demandLabel.textContent = `${demand.value}%`; });
  form.addEventListener('submit', event => { event.preventDefault(); compare(true); });
  compare();
}
if (typeof document !== 'undefined') mount(document);
