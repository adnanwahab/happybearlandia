import { MODEL_VERSION, DEFAULT_ASSUMPTIONS, normalizeAssumptions } from './model.js';

export const RECIPE_VERSION = '1';
export const DEFAULT_LAW_ID = 'HGA-012';
const fields = Object.keys(DEFAULT_ASSUMPTIONS);
const recipeKeys = ['v', 'model', 'catalog', 'law', 'year', ...fields];

export function readRecipe(search, laws, source) {
  const params = new URLSearchParams(search);
  for (const key of recipeKeys) {
    if (params.getAll(key).length > 1) throw new Error(`The scenario link repeats ${key}.`);
  }
  if (params.has('v') && params.get('v') !== RECIPE_VERSION) throw new Error('This scenario link uses a different recipe version.');
  if (params.has('model') && params.get('model') !== MODEL_VERSION) throw new Error('This scenario was made with a different model version. It cannot be replayed by this page.');
  if (params.has('catalog') && params.get('catalog') !== source.commit) throw new Error('This scenario uses a different Helios catalog revision. It cannot be replayed with the current snapshot.');
  // A versioned link must identify both authorities; a plain ?law= is a current-catalog entry link.
  if (params.has('v') && (!params.has('model') || !params.has('catalog'))) throw new Error('This versioned scenario link is missing its model or catalog revision.');
  const lawId = params.has('law') ? params.get('law') : DEFAULT_LAW_ID;
  if (!laws.some(law => law.id === lawId)) throw new Error('The scenario link does not identify one of the 100 Helios proposals.');
  const numeric = key => {
    const raw = params.get(key);
    if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw || '')) throw new Error(`The scenario link has an invalid ${key}.`);
    return Number(raw);
  };
  const assumptions = normalizeAssumptions(Object.fromEntries(fields.filter(key => params.has(key)).map(key => [key, numeric(key)])));
  const year = params.has('year') ? numeric('year') : assumptions.years;
  if (!Number.isInteger(year) || year < 0 || year > assumptions.years) throw new Error('The selected year must be a whole year within the scenario horizon.');
  return { lawId, assumptions, year };
}

export function writeRecipe({ lawId, assumptions, year }, source) {
  const normalized = normalizeAssumptions(assumptions);
  if (!/^HGA-(?:00[1-9]|0[1-9]\d|100)$/.test(lawId)) throw new Error('A canonical law ID is required.');
  if (!Number.isInteger(year) || year < 0 || year > normalized.years) throw new Error('A valid selected year is required.');
  const params = new URLSearchParams({ v: RECIPE_VERSION, model: MODEL_VERSION, catalog: source.commit, law: lawId });
  for (const key of fields) params.set(key, String(normalized[key]));
  params.set('year', String(year));
  return params.toString();
}

export function makeReport(law, result, source, selectedYear) {
  if (law.id !== result.lawId || result.modelVersion !== MODEL_VERSION) throw new Error('The selected law and model result must match.');
  if (!Number.isInteger(selectedYear) || !result.points[selectedYear]) throw new Error('The selected report year is unavailable.');
  return {
    schemaVersion: 'hbl-helios-law-report.v1',
    source: structuredClone(source),
    law: structuredClone(law),
    selectedYear,
    units: { baseline: 'dimensionless index', scenario: 'dimensionless index', delta: 'index points', adoption: 'percent of eligible target group', low: 'dimensionless index', high: 'dimensionless index', year: 'model years' },
    comparison: 'One independently modeled proposal versus a fixed index-100 reference.',
    limitations: [
      'All numerical inputs are illustrative assumptions, not fitted impact estimates.',
      'Within the index scenario, the reference is constant by assumption; no economy or individual population is simulated.',
      'The sensitivity range varies effectiveness only; it is not a confidence interval.',
      'Within the index scenario, actual costs, other suggested measures, physical city changes, individual behavior and interactions between laws are not modeled.',
      'Indices for different proposals cannot be added into a combined impact or welfare score.',
    ],
    result: structuredClone(result),
  };
}
