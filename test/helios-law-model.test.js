import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { LAW_DEFINITIONS } from '../world/helios-laws/definitions.js';
import {
  MODEL_VERSION, DEFAULT_ASSUMPTIONS, normalizeAssumptions, describeLaw, simulateLaw,
} from '../world/helios-laws/model.js';

const catalog = JSON.parse(readFileSync(new URL('../world/helios-laws/catalog.json', import.meta.url)));
const law = id => catalog.goals.find(row => row.id === id);
const upward = law('HGA-001');
const downward = law('HGA-031');

describe('Helios proposal rollout scenarios', () => {
  test('the registry covers every exact catalog ID and preserves source text', () => {
    const ids = catalog.goals.map(row => row.id);
    expect(ids).toHaveLength(100);
    expect(new Set(ids).size).toBe(100);
    expect(Object.keys(LAW_DEFINITIONS)).toEqual(ids);
    for (const row of catalog.goals) {
      const spec = describeLaw(row);
      expect(spec.id).toBe(row.id);
      expect(spec.metric).toBe(row.suggestedMeasures[0]);
      expect(spec.lever).toBe(row.illustrativeLocalOption);
      expect(spec.version).toBe(MODEL_VERSION);
      expect([-1, 1]).toContain(spec.direction);
    }
  });

  test('all 100 produce finite, bounded, serializable histories at the maximum horizon', () => {
    for (const row of catalog.goals) {
      const result = simulateLaw(row, { years: 30, reach: 100, capacity: 100, effect: 50, sensitivity: 30 });
      expect(result.points).toHaveLength(31);
      expect(result.final).toEqual(result.points[30]);
      expect(result.points.every(point => Object.values(point).every(Number.isFinite))).toBe(true);
      expect(result.points.every(point => point.baseline === 100
        && point.scenario >= 50 && point.scenario <= 150
        && point.adoption >= 0 && point.adoption <= 100
        && point.low <= point.scenario && point.high >= point.scenario)).toBe(true);
      expect(structuredClone(result)).toEqual(result);
      expect(JSON.parse(JSON.stringify(result))).toEqual(result);
    }
  });

  test('paired histories share their start and repeated inputs replay exactly', () => {
    const inputs = { years: 8, reach: 75, capacity: 40, effect: -15, rolloutYears: 3.5, delayYears: 1.25 };
    const first = simulateLaw(downward, inputs);
    expect(first.points[0]).toEqual({ year: 0, baseline: 100, scenario: 100, delta: 0, adoption: 0, low: 100, high: 100 });
    expect(simulateLaw(downward, inputs)).toEqual(first);
    expect(first.lawId).toBe('HGA-031');
    expect(first.modelVersion).toBe(MODEL_VERSION);
  });

  test('zero reach, capacity, or effectiveness leaves the central outcome at baseline', () => {
    for (const row of [upward, downward]) {
      for (const inputs of [{ reach: 0 }, { capacity: 0 }, { effect: 0 }]) {
        const result = simulateLaw(row, inputs);
        expect(result.points.every(point => point.scenario === 100 && point.delta === 0)).toBe(true);
        if (inputs.effect !== 0) expect(result.points.every(point => point.low === 100 && point.high === 100)).toBe(true);
      }
    }
  });

  test('delay postpones changes and full rollout reaches its declared capacity ceiling', () => {
    const result = simulateLaw(upward, { years: 10, delayYears: 3, rolloutYears: 4 });
    expect(result.points.slice(0, 4).every(point => point.delta === 0 && point.adoption === 0)).toBe(true);
    expect(result.points[4].adoption).toBeGreaterThan(0);
    expect(result.points[4].adoption).toBeLessThan(result.points[5].adoption);
    expect(result.points[5].adoption).toBeCloseTo(21);
    expect(result.points[7].adoption).toBeCloseTo(42);
    expect(result.points.slice(7).every(point => point.adoption === result.points[7].adoption)).toBe(true);
    expect(result.final.scenario).toBeCloseTo(108.4);
  });

  test('a delay beyond the horizon produces no implemented effect', () => {
    const result = simulateLaw(upward, { years: 2, delayYears: 15 });
    expect(result.points.every(point => point.scenario === point.baseline && point.adoption === 0)).toBe(true);
  });

  test('negative effectiveness reverses each declared measurement direction', () => {
    expect(describeLaw(upward).direction).toBe(1);
    expect(describeLaw(downward).direction).toBe(-1);
    for (const row of [upward, downward]) {
      const positive = simulateLaw(row, { effect: 20 }).final.delta;
      const adverse = simulateLaw(row, { effect: -20 }).final.delta;
      expect(positive * describeLaw(row).direction).toBeGreaterThan(0);
      expect(adverse * describeLaw(row).direction).toBeLessThan(0);
      expect(adverse).toBeCloseTo(-positive);
    }
    expect(describeLaw(law('HGA-065')).direction).toBe(-1);
  });

  test('effect sensitivity contains the central outcome and clips corners to valid effects', () => {
    for (const row of [upward, downward]) {
      for (const effect of [-50, -45, 0, 45, 50]) {
        const result = simulateLaw(row, { reach: 100, capacity: 100, effect, sensitivity: 30 });
        expect(result.points.every(point => point.low <= point.scenario && point.high >= point.scenario
          && point.low >= 50 && point.high <= 150)).toBe(true);
        const lowEffect = simulateLaw(row, { reach: 100, capacity: 100, effect: Math.max(-50, effect - 30) }).final.scenario;
        const highEffect = simulateLaw(row, { reach: 100, capacity: 100, effect: Math.min(50, effect + 30) }).final.scenario;
        expect(result.final.low).toBe(Math.min(lowEffect, highEffect));
        expect(result.final.high).toBe(Math.max(lowEffect, highEffect));
      }
    }
  });

  test('zero sensitivity collapses the range without changing the outcome', () => {
    const result = simulateLaw(downward, { sensitivity: 0 });
    expect(result.points.every(point => point.low === point.scenario && point.high === point.scenario)).toBe(true);
    expect(result.final.scenario).toBe(simulateLaw(downward).final.scenario);
  });

  test('normalization accepts inclusive boundaries without coercion or silent correction', () => {
    expect(normalizeAssumptions()).toEqual(DEFAULT_ASSUMPTIONS);
    expect(normalizeAssumptions({ years: 1, reach: 0, capacity: 100, effect: -50, rolloutYears: 0.5, delayYears: 0, sensitivity: 0 }))
      .toEqual({ years: 1, reach: 0, capacity: 100, effect: -50, rolloutYears: 0.5, delayYears: 0, sensitivity: 0 });
    expect(normalizeAssumptions({ years: 30, reach: 100, capacity: 0, effect: 50, rolloutYears: 15, delayYears: 15, sensitivity: 30 }).years).toBe(30);
    for (const [key, value] of [['years', 1.5], ['years', 31], ['reach', -1], ['capacity', 101], ['effect', 51],
      ['effect', -51], ['rolloutYears', 0], ['rolloutYears', 16], ['delayYears', -1], ['delayYears', 16],
      ['sensitivity', -1], ['sensitivity', 31], ['effect', '20'], ['reach', null], ['years', undefined],
      ['capacity', Infinity], ['effect', NaN], ['reach', true], ['seed', 42], ['baseline', 100]]) {
      expect(() => normalizeAssumptions({ [key]: value })).toThrow();
    }
    for (const input of [null, [], '10', 10, new Date()]) expect(() => normalizeAssumptions(input)).toThrow();
  });

  test('unknown proposals and changed or absent measure semantics cannot acquire a scenario', () => {
    for (const candidate of [null, {}, { ...upward, id: 'HGA-000' }, { ...upward, id: 'HGA-101' },
      { ...upward, id: 'HFL-001' }, { ...upward, id: 'toString' }, { ...upward, suggestedMeasures: [] },
      { ...upward, suggestedMeasures: ['Different measure'] }, { ...upward, suggestedMeasures: null },
      { ...upward, illustrativeLocalOption: '' }]) {
      expect(() => simulateLaw(candidate)).toThrow();
    }
  });

  test('running one proposal does not mutate inputs, catalog records, defaults or other runs', () => {
    const frozenLaw = Object.freeze({ ...upward, suggestedMeasures: Object.freeze([...upward.suggestedMeasures]) });
    const frozenInputs = Object.freeze({ years: 12, reach: 35 });
    const before = JSON.stringify(catalog);
    const original = simulateLaw(downward);
    const result = simulateLaw(frozenLaw, frozenInputs);
    result.assumptions.reach = 99;
    result.points[0].scenario = -100;
    expect(frozenInputs).toEqual({ years: 12, reach: 35 });
    expect(DEFAULT_ASSUMPTIONS.reach).toBe(60);
    expect(JSON.stringify(catalog)).toBe(before);
    expect(simulateLaw(downward)).toEqual(original);
    expect(simulateLaw(frozenLaw, frozenInputs).points[0].scenario).toBe(100);
  });
});
