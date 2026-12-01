import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { BENEFITS_DATA, NOTES_DATA } from '../world/helios-laws/benefits-data.js';
import {
  BENEFITS_VERSION, BENEFITS_SOURCE, benefitsForLaw, benefitCatalogSummary,
} from '../world/helios-laws/benefits.js';

const catalogBytes = readFileSync(new URL('../world/helios-laws/catalog.json', import.meta.url));
const catalog = JSON.parse(catalogBytes);
const provenance = JSON.parse(readFileSync(new URL('../world/helios-laws/provenance.json', import.meta.url)));
const law = id => catalog.goals.find(row => row.id === id);
const benefit = id => benefitsForLaw(law(id));
const noteNumbers = id => benefit(id).noteMatches.map(note => note.number);

describe('source-bound Helios intended benefits', () => {
  test('all 100 canonical proposals have individual qualitative benefits and evaluation requirements', () => {
    const ids = catalog.goals.map(row => row.id);
    expect(ids).toHaveLength(100);
    expect(Object.keys(BENEFITS_DATA)).toEqual(ids);
    const records = catalog.goals.map(benefitsForLaw);
    expect(new Set(records.map(record => record.intendedBenefits.join('\n'))).size).toBe(100);
    expect(new Set(records.map(record => record.howToTest)).size).toBe(100);
    for (const [index, record] of records.entries()) {
      const source = catalog.goals[index];
      expect(record.lawId).toBe(source.id);
      expect(record.lawTitle).toBe(source.title);
      expect(record.sourceProposalId).toBe(source.sourceProposalId);
      expect(record.sourceProposalTitle).toBe(source.sourceProposalTitle);
      expect(record.sharedGoal).toBe(source.sharedGoal);
      expect(record.illustrativeLocalOption).toBe(source.illustrativeLocalOption);
      expect(record.risksAndSafeguards).toBe(source.risksAndSafeguards);
      expect(record.suggestedMeasures).toEqual(source.suggestedMeasures);
      expect(record.status).toBe('proposed-benefit');
      expect(record.version).toBe(BENEFITS_VERSION);
      expect(record.intendedBenefits).toHaveLength(2);
      expect(new Set(record.intendedBenefits).size).toBe(2);
      expect(record.beneficiaries.length).toBeGreaterThan(0);
      for (const text of [...record.intendedBenefits, ...record.beneficiaries, record.howToTest]) {
        expect(typeof text).toBe('string');
        expect(text.trim().length).toBeGreaterThan(0);
        expect(text).not.toMatch(/\b(?:TODO|TBD|placeholder)\b/i);
      }
      expect(JSON.parse(JSON.stringify(record))).toEqual(record);
    }
  });

  test('source metadata pins the actual catalog bytes and the supplied attachment identity', () => {
    const actualHash = createHash('sha256').update(catalogBytes).digest('hex');
    expect(BENEFITS_SOURCE.catalog.sha256).toBe(actualHash);
    expect(BENEFITS_SOURCE.catalog.sha256).toBe(provenance.sha256);
    expect(BENEFITS_SOURCE.catalog.commit).toBe(provenance.commit);
    expect(BENEFITS_SOURCE.catalog.sourceUrl).toBe(provenance.sourceUrl);
    expect(BENEFITS_SOURCE.catalog.collectionId).toBe(catalog.metadata.collectionId);
    expect(BENEFITS_SOURCE.catalog.version).toBe(catalog.metadata.version);
    expect(BENEFITS_SOURCE.catalog.date).toBe(catalog.metadata.date);
    expect(BENEFITS_SOURCE.notes.sha256).toBe('94228050b441b52acf7dfb031e2c8611879d91b1ca51e356e067ef4e9cb71854');
    expect(BENEFITS_SOURCE.notes.attachmentName).toBe('Pasted text(20261128-232714).txt');
    expect(BENEFITS_SOURCE.notes.date).toBe('2026-11-28');
    expect(BENEFITS_SOURCE.notes.dateBasis).toContain('filename');
    expect(BENEFITS_SOURCE.notes.noteCount).toBe(100);
  });

  test('canonical-only intentions do not acquire a false uploaded-note source', () => {
    for (const source of catalog.goals) {
      const record = benefitsForLaw(source);
      expect(record.source.catalog).toEqual(BENEFITS_SOURCE.catalog);
      if (record.noteMatches.length) {
        expect(record.sourceBasis).toBe('canonical-proposal-and-uploaded-notes');
        expect(record.source.notes).toEqual(BENEFITS_SOURCE.notes);
      } else {
        expect(record.sourceBasis).toBe('canonical-proposal');
        expect(record.source.notes).toBeNull();
      }
    }
    expect(benefit('HGA-001').noteMatches).toEqual([]);
    expect(benefit('HGA-100').noteMatches).toEqual([]);
  });

  test('the mapping accounts for every uploaded note once as matched or unmatched', () => {
    const summary = benefitCatalogSummary();
    expect(NOTES_DATA.map(note => note.number)).toEqual(Array.from({ length: 100 }, (_, index) => index + 1));
    expect(summary.lawCount).toBe(100);
    expect(summary.noteCount).toBe(100);
    expect(summary.lawsWithNotes).toBe(38);
    expect(summary.lawsWithoutNotes).toBe(62);
    expect(summary.matchedNoteCount).toBe(39);
    expect(summary.alignedPairCount).toBe(12);
    expect(summary.partialPairCount).toBe(27);
    expect(summary.unmatchedNotes).toHaveLength(61);
    const numbers = [...summary.matchedNoteNumbers, ...summary.unmatchedNotes.map(note => note.number)];
    expect(numbers.sort((a, b) => a - b)).toEqual(Array.from({ length: 100 }, (_, index) => index + 1));
    expect(new Set(numbers).size).toBe(100);
    expect(summary.matchedNotes.map(note => note.number)).toEqual(summary.matchedNoteNumbers);
    for (const sourceNote of NOTES_DATA) {
      expect(Object.keys(sourceNote).sort()).toEqual(['number', 'title']);
      const associated = catalog.goals.flatMap(source => benefitsForLaw(source).noteMatches
        .filter(note => note.number === sourceNote.number).map(note => ({ note, lawId: source.id })));
      for (const { note, lawId } of associated) {
        expect(note.title).toBe(sourceNote.title);
        expect(['aligned', 'partial']).toContain(note.relationship);
        expect(note.explanation.trim().length).toBeGreaterThan(0);
        expect(summary.matchedNotes.find(row => row.number === note.number).lawIds).toContain(lawId);
        if (note.relationship === 'partial') {
          expect(note.mismatchExplanation).toBe(note.explanation);
        } else {
          expect(note.mismatchExplanation).toBeNull();
        }
      }
      expect(summary.unmatchedNotes.some(note => note.number === sourceNote.number)).toBe(associated.length === 0);
    }
  });

  test('different numbering never turns a source note into the same-numbered law', () => {
    expect(noteNumbers('HGA-042')).toEqual([6]);
    expect(benefit('HGA-042').sourceProposalId).toBe('HFL-042');
    expect(benefit('HGA-042').noteMatches[0].title).toBe('Paid sick days');
    expect(noteNumbers('HGA-006')).not.toContain(6);
    expect(noteNumbers('HGA-012')).toEqual([53]);
    expect(noteNumbers('HGA-024')).toEqual([69]);
    expect(noteNumbers('HGA-062')).toEqual([63]);
    expect(noteNumbers('HGA-073')).toEqual([95]);
    expect(noteNumbers('HGA-095')).toEqual([]);
    expect(noteNumbers('HGA-091')).toEqual([18]);
    expect(noteNumbers('HGA-069')).not.toContain(69);
    expect(noteNumbers('HGA-100')).not.toContain(100);
  });

  test('material differences remain inspectable partial matches', () => {
    const permits = benefit('HGA-013');
    expect(permits.sourceProposalTitle).toBe('30-Day Permit Decision Act');
    expect(permits.noteMatches[0].number).toBe(58);
    expect(permits.noteMatches[0].title).toBe('Permit decisions within 90 days');
    expect(permits.noteMatches[0].relationship).toBe('partial');
    expect(permits.noteMatches[0].explanation).toContain('90 days');
    expect(permits.noteMatches[0].explanation).toContain('30-Day');
    expect(permits.noteMatches[0].explanation).toContain('routine, complete residential');
    expect(benefit('HGA-033').noteMatches[0].relationship).toBe('partial');
    expect(benefit('HGA-033').noteMatches[0].explanation).toContain('fees and financing unstated');
    expect(benefit('HGA-079').noteMatches[0].relationship).toBe('partial');
    expect(benefit('HGA-079').noteMatches[0].explanation).toContain('without that interval');
    expect(benefit('HGA-081').noteMatches[0].relationship).toBe('partial');
    expect(benefit('HGA-081').noteMatches[0].explanation).toContain('does not explicitly establish');
    expect(noteNumbers('HGA-092')).toEqual([47, 71]);
    expect(benefit('HGA-092').noteMatches.every(note => note.relationship === 'partial')).toBe(true);
  });

  test('unsupported policies remain unmatched instead of borrowing a related law', () => {
    const unmatched = new Map(benefitCatalogSummary().unmatchedNotes.map(note => [note.number, note.title]));
    expect(unmatched.get(1)).toBe('Citizen cash dividend');
    expect(unmatched.get(5)).toBe('Insulin and generic price caps');
    expect(unmatched.get(14)).toBe('No paying more than other rich countries');
    expect(unmatched.get(22)).toBe('Term limits');
    expect(unmatched.get(51)).toBe('Self-driving once it\'s safer than humans');
    expect(unmatched.get(70)).toBe('ID and job training on release');
    expect(unmatched.get(80)).toBe('PFAS testing and removal');
    expect(unmatched.get(91)).toBe('Dynamicland in every city');
    expect(unmatched.get(97)).toBe('Cancer and Alzheimer\'s moonshot');
    expect(unmatched.get(98)).toBe('Asteroid defense');
    expect(unmatched.get(100)).toBe('The Helios clause');
    expect(noteNumbers('HGA-029')).toEqual([20]);
    expect(noteNumbers('HGA-094')).not.toContain(51);
    expect(noteNumbers('HGA-069')).not.toContain(70);
    expect(noteNumbers('HGA-091')).not.toContain(80);
  });

  test('source identity, goal, implementation, and safeguards drift fail closed for every law', () => {
    for (const source of catalog.goals) {
      for (const field of ['title', 'sourceProposalId', 'sourceProposalTitle', 'category',
        'sharedGoal', 'illustrativeLocalOption', 'risksAndSafeguards']) {
        expect(() => benefitsForLaw({ ...source, [field]: `${source[field]} changed` })).toThrow(/pinned source/);
        const missing = { ...source };
        delete missing[field];
        expect(() => benefitsForLaw(missing)).toThrow(/pinned source/);
      }
      expect(() => benefitsForLaw({ ...source, suggestedMeasures: [...source.suggestedMeasures, 'New outcome'] })).toThrow(/suggestedMeasures/);
      expect(() => benefitsForLaw({ ...source, suggestedMeasures: source.suggestedMeasures.map((value, index) => index === 0 ? `${value} changed` : value) })).toThrow(/suggestedMeasures/);
    }
    for (const invalid of [undefined, null, [], {}, 'HGA-001', 1,
      { ...law('HGA-001'), id: 'HGA-000' }, { ...law('HGA-001'), id: 'HGA-101' },
      { ...law('HGA-001'), id: 'HFL-001' }, { ...law('HGA-001'), id: 'toString' },
      { ...law('HGA-001'), id: 'HGA-002' }]) {
      expect(() => benefitsForLaw(invalid)).toThrow();
    }
    for (const suggestedMeasures of [null, undefined, [], new Array(law('HGA-001').suggestedMeasures.length),
      [...law('HGA-001').suggestedMeasures].reverse(), 'Eligible residents receiving benefits']) {
      expect(() => benefitsForLaw({ ...law('HGA-001'), suggestedMeasures })).toThrow();
    }
  });

  test('intentions contain neither quantitative effect claims nor model coefficients', () => {
    for (const source of catalog.goals) {
      const record = benefitsForLaw(source);
      expect(record.intendedBenefits.join(' ')).not.toMatch(/\d|%|\$|\b(?:proven|guaranteed)\b/i);
      for (const forbidden of ['effect', 'delta', 'predictedOutcome', 'calibration', 'empiricalEffect', 'proof']) {
        expect(Object.hasOwn(record, forbidden)).toBe(false);
      }
    }
    const data = JSON.stringify({ source: BENEFITS_SOURCE, notes: NOTES_DATA, records: BENEFITS_DATA });
    const urls = data.match(/https?:\/\/[^\s"]+/g) || [];
    expect([...new Set(urls)]).toEqual([BENEFITS_SOURCE.catalog.sourceUrl]);
    expect(BENEFITS_SOURCE.scope).toContain('not observed outcomes');
  });

  test('returned records are detached from the catalog, static definitions, and each other', () => {
    const catalogBefore = JSON.stringify(catalog);
    const baseline = benefit('HGA-042');
    const untouched = benefit('HGA-073');
    const frozenInput = Object.freeze({ ...law('HGA-042'), suggestedMeasures: Object.freeze([...law('HGA-042').suggestedMeasures]) });
    const modified = benefitsForLaw(frozenInput);
    modified.intendedBenefits[0] = 'Changed';
    modified.beneficiaries.push('Changed');
    modified.howToTest = 'Changed';
    modified.noteMatches[0].title = 'Changed';
    modified.noteMatches[0].explanation = 'Changed';
    modified.suggestedMeasures[0] = 'Changed';
    modified.source.catalog.commit = 'Changed';
    modified.source.notes.sha256 = 'Changed';
    expect(benefitsForLaw(frozenInput)).toEqual(baseline);
    expect(benefit('HGA-073')).toEqual(untouched);
    expect(JSON.stringify(catalog)).toBe(catalogBefore);
    expect(Object.isFrozen(BENEFITS_DATA)).toBe(true);
    expect(Object.isFrozen(BENEFITS_DATA['HGA-042'].intendedBenefits)).toBe(true);
    expect(Object.isFrozen(BENEFITS_DATA['HGA-042'].noteMatches[0])).toBe(true);
    expect(Object.isFrozen(NOTES_DATA[0])).toBe(true);
    expect(Object.isFrozen(BENEFITS_SOURCE.catalog)).toBe(true);
    expect(Object.isFrozen(BENEFITS_SOURCE.notes)).toBe(true);
  });

  test('coverage summaries are detached and retain unmatched source titles', () => {
    const before = benefitCatalogSummary();
    const changed = benefitCatalogSummary();
    changed.unmatchedNotes[0].title = 'Changed';
    changed.unmatchedNotes.pop();
    changed.matchedNoteNumbers.push(101);
    changed.matchedNotes[0].lawIds.push('HGA-999');
    changed.lawCount = 0;
    expect(benefitCatalogSummary()).toEqual(before);
    expect(benefit('HGA-002').noteMatches[0].title).toBe('Bigger child tax credit');
  });
});
