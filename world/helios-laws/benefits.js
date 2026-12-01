import { BENEFITS_DATA, NOTES_DATA } from './benefits-data.js';

export const BENEFITS_VERSION = 'hbl-helios-intended-benefits.1.0.0';

export const BENEFITS_SOURCE = Object.freeze({
  catalog: Object.freeze({
    label: '100 Shared Goals for Human Flourishing — pinned canonical proposals',
    repository: 'adnanwahab/HeliosHTML',
    path: 'data/catalog.json',
    commit: 'b167115258743d75dd7065afbb91b05ef517fab1',
    sha256: 'e05959b25f54fa0b0e690cc3a20bd6ea85d81c8a8d9046916b60cc9f90cc00c9',
    sourceUrl: 'https://github.com/adnanwahab/HeliosHTML/blob/b167115258743d75dd7065afbb91b05ef517fab1/data/catalog.json',
    date: '2026-11-18',
    collectionId: 'helios-global-agreements-100',
    version: 1,
    selection: 'The 100 goals, HGA-001 through HGA-100, retaining their original HFL proposal identities.',
  }),
  notes: Object.freeze({
    label: 'Uploaded benefits notes for the older “Helios 100” policy list',
    attachmentName: 'Pasted text(20261128-232714).txt',
    date: '2026-11-28',
    dateBasis: 'Attachment filename. The text describes an older November 19 policy list.',
    sha256: '94228050b441b52acf7dfb031e2c8611879d91b1ca51e356e067ef4e9cb71854',
    noteCount: 100,
    numbering: 'Independent note numbers; not HGA or HFL identifiers.',
    selection: 'Numbered policy titles and qualitative intent only; quantitative claims and unrelated sections are excluded.',
  }),
  authoredDate: '2026-11-29',
  scope: 'Intended benefits are proposed aims, not observed outcomes, numerical effect estimates, or inputs to the index model.',
  matching: 'Individually reviewed policy meaning. Aligned means the same core intervention; partial means a stated scope or implementation difference. Unmatched notes are not assigned to a different law merely to fill the catalog.',
});

const SOURCE_FIELDS = Object.freeze({
  id: 'lawId',
  title: 'lawTitle',
  sourceProposalId: 'sourceProposalId',
  sourceProposalTitle: 'sourceProposalTitle',
  category: 'category',
  sharedGoal: 'sharedGoal',
  illustrativeLocalOption: 'illustrativeLocalOption',
  risksAndSafeguards: 'risksAndSafeguards',
});

/**
 * Return detached, source-bound policy intentions for one exact catalog law.
 * This does not estimate an effect, choose an index parameter, or establish
 * empirical proof. A changed source needs review of the authored record.
 */
export function benefitsForLaw(law) {
  if (!law || typeof law !== 'object' || Array.isArray(law)
    || typeof law.id !== 'string' || !Object.hasOwn(BENEFITS_DATA, law.id)) {
    throw new RangeError('Choose an exact pinned Helios proposal, HGA-001 through HGA-100.');
  }
  const record = BENEFITS_DATA[law.id];
  for (const [sourceField, recordField] of Object.entries(SOURCE_FIELDS)) {
    if (law[sourceField] !== record[recordField]) {
      throw new Error(`Intended benefits for ${law.id} are unavailable: ${sourceField} differs from the pinned source. Review the benefit record before using a changed catalog.`);
    }
  }
  if (!Array.isArray(law.suggestedMeasures)
    || law.suggestedMeasures.length !== record.suggestedMeasures.length
    || record.suggestedMeasures.some((measure, index) => measure !== law.suggestedMeasures[index])) {
    throw new Error(`Intended benefits for ${law.id} are unavailable: suggestedMeasures differ from the pinned source.`);
  }
  const hasNotes = record.noteMatches.length > 0;
  return structuredClone({
    ...record,
    status: 'proposed-benefit',
    version: BENEFITS_VERSION,
    sourceBasis: hasNotes ? 'canonical-proposal-and-uploaded-notes' : 'canonical-proposal',
    source: {
      catalog: BENEFITS_SOURCE.catalog,
      notes: hasNotes ? BENEFITS_SOURCE.notes : null,
    },
  });
}

/** Report semantic mapping coverage without implying all source lists match. */
export function benefitCatalogSummary() {
  const records = Object.values(BENEFITS_DATA);
  const pairs = records.flatMap(record => record.noteMatches.map(note => ({
    ...note,
    lawId: record.lawId,
  })));
  const matchedNumbers = new Set(pairs.map(pair => pair.number));
  const lawsWithNotes = records.filter(record => record.noteMatches.length > 0).length;
  return structuredClone({
    version: BENEFITS_VERSION,
    lawCount: records.length,
    noteCount: NOTES_DATA.length,
    lawsWithNotes,
    lawsWithoutNotes: records.length - lawsWithNotes,
    matchedNoteCount: matchedNumbers.size,
    alignedPairCount: pairs.filter(pair => pair.relationship === 'aligned').length,
    partialPairCount: pairs.filter(pair => pair.relationship === 'partial').length,
    matchedNoteNumbers: [...matchedNumbers].sort((a, b) => a - b),
    matchedNotes: NOTES_DATA.filter(note => matchedNumbers.has(note.number)).map(note => ({
      ...note,
      lawIds: pairs.filter(pair => pair.number === note.number).map(pair => pair.lawId),
    })),
    unmatchedNotes: NOTES_DATA.filter(note => !matchedNumbers.has(note.number)),
  });
}
