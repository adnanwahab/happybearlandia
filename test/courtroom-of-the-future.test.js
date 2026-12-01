import { expect, test } from 'bun:test';
import { compareCase, PLANS, SEED } from '../world/courtroom-of-the-future.js';
import { EXPERIENCES } from '../world/universe/registry.js';

test('courtroom is discoverable and uses immutable, paired comparisons', () => {
  expect(EXPERIENCES.find(e => e.id === 'courtroom-of-the-future')?.route).toBe('/world/courtroom-of-the-future');
  const control = compareCase('standard', 30);
  expect(control.scenario).toEqual(control.baseline);
  const trial = compareCase('trial', 30);
  expect(trial).toEqual(compareCase('trial', 30));
  expect(trial.seed).toBe(SEED);
  expect(trial.baseline).toEqual(control.baseline);
  expect(trial.scenario).toMatchObject({ workerHours: 18, exposure: 21, multiplier: 1.15 });
  expect(compareCase('extended', 30).scenario).toMatchObject({ workerHours: 20, exposure: 120, multiplier: 1.3 });
  expect(PLANS.map(p => p.id)).toEqual(['standard', 'trial', 'extended']);
});

test('more late hours are not automatically more profitable, and invalid inputs are rejected', () => {
  const zeroDemand = compareCase('extended', 0);
  expect(zeroDemand.scenario.sales).toBe(zeroDemand.baseline.sales);
  expect(zeroDemand.scenario.profit).toBeLessThan(zeroDemand.baseline.profit);
  const addedDemand = compareCase('extended', 30);
  expect(addedDemand.baseline).toEqual(zeroDemand.baseline);
  expect(addedDemand.scenario.sales).toBeGreaterThan(addedDemand.baseline.sales);
  for (const bad of [NaN, Infinity, -1, 71, 1.5, '30']) {
    expect(() => compareCase('trial', bad)).toThrow(RangeError);
  }
  expect(() => compareCase('missing', 30)).toThrow(RangeError);
});
