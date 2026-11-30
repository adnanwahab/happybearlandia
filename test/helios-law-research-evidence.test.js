import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { RESEARCH_VERSION, researchForLaw } from '../world/helios-laws/research-evidence.js';

const catalog = JSON.parse(readFileSync(new URL('../world/helios-laws/catalog.json', import.meta.url)));
const law = id => catalog.goals.find(row => row.id === id);

describe('Helios related external research', () => {
  test('all 100 proposals have an explicit reviewed or unreviewed state', () => {
    const results = catalog.goals.map(researchForLaw);
    expect(results).toHaveLength(100);
    expect(results.filter(result => result.status === 'related-evidence')).toHaveLength(23);
    expect(results.filter(result => result.status === 'not-reviewed')).toHaveLength(77);
    expect(results.flatMap(result => result.records)).toHaveLength(24);
    for (const result of results) {
      expect(result.version).toBe(RESEARCH_VERSION);
      expect(result.summary.length).toBeGreaterThan(25);
      expect(result.conclusion).toContain('does not validate the full Helios proposal');
      expect(result.conclusion).toContain('simulator’s assumed effect');
      expect(JSON.parse(JSON.stringify(result))).toEqual(result);
      if (result.status === 'not-reviewed') {
        expect(result.records).toEqual([]);
        expect(result.summary).toContain('review gap');
      } else {
        expect(result.records.length).toBeGreaterThan(0);
      }
    }
  });

  test('every source retains attribution, study design, context and limits tied to its exact proposal', () => {
    const seen = new Set();
    for (const row of catalog.goals) {
      for (const record of researchForLaw(row).records) {
        expect(seen.has(record.id)).toBe(false);
        seen.add(record.id);
        expect(record.lawId).toBe(row.id);
        expect(record.sourceProposalId).toBe(row.sourceProposalId);
        expect(record.sourceProposalTitle).toBe(row.sourceProposalTitle);
        for (const field of ['title', 'publisher', 'authors', 'kind', 'studyContext', 'finding', 'limitations', 'scope']) {
          expect(typeof record[field]).toBe('string');
          expect(record[field].length).toBeGreaterThan(3);
        }
        expect(new URL(record.url).protocol).toBe('https:');
        if (record.updateUrl) expect(new URL(record.updateUrl).protocol).toBe('https:');
        expect(record.date).toMatch(/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/);
        expect(record.retrievedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(Date.parse(record.date)).toBeLessThanOrEqual(Date.parse(record.retrievedDate));
        expect(record).not.toHaveProperty('effect');
        expect(record).not.toHaveProperty('delta');
        expect(record).not.toHaveProperty('calibratedEffect');
      }
    }
  });

  test('source identity or implementation changes close every reviewed association', () => {
    for (const row of catalog.goals.filter(row => researchForLaw(row).status === 'related-evidence')) {
      for (const field of ['sourceProposalId', 'sourceProposalTitle', 'illustrativeLocalOption']) {
        const changed = researchForLaw({ ...row, [field]: `${row[field]} changed` });
        expect(changed.status).toBe('not-reviewed');
        expect(changed.reason).toBe('source-mismatch');
        expect(changed.records).toEqual([]);
      }
      const changedId = researchForLaw({ ...row, id: 'HGA-999' });
      expect(changedId.records).toEqual([]);
      expect(changedId.status).toBe('not-reviewed');
    }
  });

  test('older uploaded numbering never substitutes for canonical proposal identity', () => {
    expect(researchForLaw(law('HGA-006')).records).toEqual([]);
    expect(researchForLaw(law('HGA-042')).records[0].id).toBe('paid-sick-leave-2021');
    expect(researchForLaw(law('HGA-018')).records).toEqual([]);
    expect(researchForLaw(law('HGA-091')).records[0].id).toBe('epa-lead-rule-benefits-2024');
    expect(researchForLaw(law('HGA-001')).records[0].id).toBe('snap-takeup-2018');
    expect(researchForLaw({ ...law('HGA-042'), id: 'HGA-006' }).records).toEqual([]);
  });

  test('unknown and prototype-like IDs return no evidence without throwing', () => {
    for (const row of [null, undefined, {}, { id: '__proto__' }, { id: 'constructor' }, { id: 'toString' }]) {
      expect(researchForLaw(row).status).toBe('not-reviewed');
      expect(researchForLaw(row).records).toEqual([]);
    }
  });

  test('callers cannot mutate later results through returned arrays or records', () => {
    const row = law('HGA-033');
    const expected = researchForLaw(row);
    const changed = researchForLaw(row);
    changed.summary = 'All preschool is proven beneficial';
    changed.records[0].finding = 'Fabricated';
    changed.records[0].url = 'https://example.invalid';
    changed.records.pop();
    changed.records.push({ id: 'invented' });
    expect(researchForLaw(row)).toEqual(expected);
    const unreviewed = researchForLaw(law('HGA-100'));
    unreviewed.records.push({ id: 'invented' });
    expect(researchForLaw(law('HGA-100')).records).toEqual([]);
  });

  test('mixed and null findings remain visible beside intended benefits', () => {
    const preschool = researchForLaw(law('HGA-033'));
    expect(preschool.records.map(record => record.id)).toEqual(['boston-preschool-2021', 'tennessee-prek-2022']);
    expect(preschool.records[1].kind).toContain('adverse and null');
    expect(preschool.records[0].finding).toContain('not detectable');
    expect(researchForLaw(law('HGA-031')).records[0].kind).toContain('mixed findings');
    expect(researchForLaw(law('HGA-015')).records[0].finding).toContain('without improving generic quality of life');
    expect(researchForLaw(law('HGA-008')).records[0].scope).toContain('not a direct test');
    expect(researchForLaw(law('HGA-008')).records[0].finding).toContain('no effects on surveyed health');
  });

  test('estimates, observations and implementation descriptions are not relabeled as policy experiments', () => {
    expect(researchForLaw(law('HGA-091')).records[0].kind).toBe('Modeled regulatory benefit-cost estimate');
    expect(researchForLaw(law('HGA-087')).records[0].kind).toBe('Regulatory evidence review');
    expect(researchForLaw(law('HGA-012')).records[0].kind).toContain('implementation description');
    expect(researchForLaw(law('HGA-029')).records[0].kind).toBe('Observational price analysis');
    expect(researchForLaw(law('HGA-036')).records[0].scope).toContain('not a direct estimate');
    expect(researchForLaw(law('HGA-002')).records[0].updateUrl).toContain('sehsd-wp2026-17');
  });
});
