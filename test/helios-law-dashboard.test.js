import { describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import catalog from '../world/helios-laws/catalog.json';
import source from '../world/helios-laws/provenance.json';
import { MODEL_VERSION, DEFAULT_ASSUMPTIONS, simulateLaw } from '../world/helios-laws/model.js';
import { makeReport, readRecipe, writeRecipe } from '../world/helios-laws/recipe.js';
import { experienceFromLocation } from '../world/universe/html-navigation.js';

describe('Helios catalog provenance and independent reports', () => {
  test('the exact pinned CC0 snapshot contains each canonical proposal once', async () => {
    const bytes = await readFile(new URL('../world/helios-laws/catalog.json', import.meta.url));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(source.sha256);
    expect(source.commit).toMatch(/^[a-f0-9]{40}$/);
    expect(catalog.metadata.schema).toBe(source.catalogSchema);
    expect(catalog.metadata.version).toBe(source.catalogVersion);
    expect(catalog.goals.map(row => row.id)).toEqual(Array.from({ length: 100 }, (_, i) => `HGA-${String(i + 1).padStart(3, '0')}`));
    expect(catalog.goals.every(row => row.sourceProposalId === row.id.replace('HGA', 'HFL'))).toBe(true);
    expect(catalog.categories).toHaveLength(10);
  });

  test('every dashboard report retains its source, full result, units and absent quantities', () => {
    for (const law of catalog.goals) {
      const result = simulateLaw(law);
      const report = makeReport(law, result, source, 3);
      expect(report.law).toEqual(law);
      expect(report.source.sha256).toBe(source.sha256);
      expect(report.result.points).toHaveLength(11);
      expect(report.result.modelVersion).toBe(MODEL_VERSION);
      expect(report.units.delta).toBe('index points');
      expect(report.limitations.join(' ')).toContain('interactions between laws are not modeled');
      expect(JSON.parse(JSON.stringify(report))).toEqual(report);
      report.result.points[0].scenario = 999;
      expect(result.points[0].scenario).toBe(100);
    }
    const result = simulateLaw(catalog.goals[0]);
    expect(() => makeReport(catalog.goals[1], result, source, 3)).toThrow();
    expect(() => makeReport(catalog.goals[0], result, source, 11)).toThrow();
  });
});

describe('versioned scenario links', () => {
  test('every canonical law reopens with exact assumptions and selected year', () => {
    for (const law of catalog.goals) {
      const recipe = { lawId: law.id, assumptions: { years: 20, reach: 35.5, capacity: 84, effect: -12, rolloutYears: 6.5, delayYears: 2.5, sensitivity: 7 }, year: 8 };
      expect(readRecipe(writeRecipe(recipe, source), catalog.goals, source)).toEqual(recipe);
    }
  });

  test('every accepted decimal magnitude round trips including exponential notation', () => {
    for (const reach of [1e-8, .00000000001, .25, 12.125, 100]) {
      const recipe = { lawId: 'HGA-012', assumptions: { ...DEFAULT_ASSUMPTIONS, reach, effect: .25, rolloutYears: 1.25, sensitivity: .25 }, year: 2 };
      expect(readRecipe(writeRecipe(recipe, source), catalog.goals, source)).toEqual(recipe);
    }
    expect(readRecipe('?reach=0.00000001', catalog.goals, source).assumptions.reach).toBe(1e-8);
  });

  test('plain law links use current defaults; share links freeze both versions', () => {
    expect(readRecipe('?law=HGA-031&utm_source=example', catalog.goals, source)).toEqual({ lawId: 'HGA-031', assumptions: DEFAULT_ASSUMPTIONS, year: 10 });
    const params = new URLSearchParams(writeRecipe({ lawId: 'HGA-031', assumptions: DEFAULT_ASSUMPTIONS, year: 0 }, source));
    expect(params.get('model')).toBe(MODEL_VERSION);
    expect(params.get('catalog')).toBe(source.commit);
    expect(params.get('year')).toBe('0');
  });

  test('stale versions and malformed recipes fail explicitly', () => {
    for (const query of [
      '?v=0', '?v=1', '?model=older-model', '?catalog=older-catalog', '?law=law-12', '?law=HGA-101', '?law=',
      '?reach=', '?reach=NaN', '?reach=Infinity', '?reach=1e999', '?reach=-1', '?reach=101', '?reach=0x10',
      '?reach=30&reach=40', '?year=11', '?year=-1', '?year=1.5', '?years=2.5', '?rolloutYears=0',
      '?delayYears=16', '?effect=-51', '?sensitivity=31',
    ]) expect(() => readRecipe(query, catalog.goals, source)).toThrow();
  });

  test('changing one law has no effect on another independently recorded recipe', () => {
    const first = simulateLaw(catalog.goals[11], { reach: 0 });
    const second = simulateLaw(catalog.goals[30], { effect: -20 });
    const firstLink = writeRecipe({ lawId: first.lawId, assumptions: first.assumptions, year: 10 }, source);
    const secondLink = writeRecipe({ lawId: second.lawId, assumptions: second.assumptions, year: 10 }, source);
    expect(readRecipe(firstLink, catalog.goals, source).assumptions.reach).toBe(0);
    expect(readRecipe(secondLink, catalog.goals, source).assumptions.effect).toBe(-20);
    expect(first.final.delta).toBe(0);
    expect(second.final.delta).toBeGreaterThan(0);
  });

  test('normal entry, alias and refreshed document retain experience identity', () => {
    for (const path of ['/helios-laws', '/helios-laws/', '/world/helios-laws', '/world/helios-laws/', '/world/helios-laws/index.html?law=HGA-031']) {
      expect(experienceFromLocation(path)?.id).toBe('helios-laws');
    }
  });
});
