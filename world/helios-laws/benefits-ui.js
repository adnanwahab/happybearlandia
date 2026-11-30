import { BENEFITS_VERSION, BENEFITS_SOURCE, benefitsForLaw, benefitCatalogSummary } from './benefits.js';
import { RESEARCH_VERSION, researchForLaw } from './research-evidence.js';

const $ = id => document.getElementById(id);
const node = (tag, value, className) => {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  if (className) element.className = className;
  return element;
};

/** Proposal intent, related research and simulation outputs have separate authorities. */
export function mountBenefitsPanel() {
  let selected = null;
  const summary = benefitCatalogSummary();
  $('benefit-catalog-note').textContent = `The two lists use different numbering and include different proposals. ${summary.matchedNoteCount} supplied notes have an explicit content match; ${summary.unmatchedNotes.length} have no matching proposal here. All ${summary.lawCount} canonical laws have intended-benefit descriptions. A related note never establishes empirical support.`;
  $('unmatched-benefit-notes').replaceChildren(...summary.unmatchedNotes.map(item => node('li', `Note ${item.number}: ${item.title}`)));

  function select(law) {
    if (selected?.law.id === law.id) return;
    const benefits = benefitsForLaw(law);
    const research = researchForLaw(law);
    selected = { law, benefits, research };
    $('law-benefits').replaceChildren(...benefits.intendedBenefits.map(benefit => node('li', benefit)));
    $('benefit-beneficiaries').replaceChildren(node('strong', 'Who could benefit: '), document.createTextNode(benefits.beneficiaries.join('; ')));
    $('benefit-test-plan').textContent = benefits.howToTest;
    $('benefit-evidence-status').textContent = research.records.length ? `${research.records.length} related ${research.records.length === 1 ? 'source' : 'sources'}` : 'Research not yet reviewed';
    $('benefit-evidence-status').dataset.evidence = research.records.length ? 'related' : 'not-reviewed';
    $('research-summary').textContent = research.summary;
    $('research-conclusion').textContent = research.conclusion;
    const records = document.createDocumentFragment();
    for (const record of research.records) {
      const article = node('article', undefined, 'research-record');
      const heading = node('h4');
      const link = node('a', record.title);
      const url = new URL(record.url);
      if (url.protocol !== 'https:') throw new Error('Research sources must use an HTTPS URL.');
      link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
      heading.append(link);
      article.append(heading, node('p', [record.publisher, record.date, record.kind.replaceAll('-', ' ')].filter(Boolean).join(' · '), 'research-metadata'));
      article.append(node('p', record.finding));
      if (record.studyContext) article.append(node('p', `Studied context: ${record.studyContext}`, 'research-context'));
      const limits = node('p', undefined, 'research-limits');
      const limitation = Array.isArray(record.limitations) ? record.limitations.join(' ') : record.limitations;
      limits.append(node('strong', 'Limits: '), document.createTextNode([limitation, record.scope].filter(Boolean).join(' ')));
      article.append(limits);
      if (record.updateUrl) {
        const update = new URL(record.updateUrl);
        if (update.protocol !== 'https:') throw new Error('Research updates must use an HTTPS URL.');
        const note = node('p', undefined, 'research-metadata');
        const updateLink = node('a', 'Read the source’s correction or update');
        updateLink.href = update.href; updateLink.target = '_blank'; updateLink.rel = 'noopener noreferrer';
        note.append(updateLink); article.append(note);
      }
      records.append(article);
    }
    if (!research.records.length) records.append(node('p', 'No reviewed research source is attached to this proposal yet. The benefit statements above describe its purpose; the scenario index is not a substitute for evidence.', 'research-unavailable'));
    $('research-records').replaceChildren(records);
    $('benefit-note-source').textContent = benefits.noteMatches.length
      ? 'These supplied benefit notes concern the same mechanism or a stated part of it. Note numbers belong to your supplied list, not to the HFL catalog.'
      : 'No direct benefit-note match is recorded for this law. Its intended benefits come from the canonical proposal’s goal and implementation text.';
    $('benefit-note-matches').replaceChildren(...benefits.noteMatches.map(match => node('li', `Note ${match.number} · ${match.title} — ${match.relationship === 'aligned' ? 'aligned policy content' : 'partial overlap'}. ${match.explanation}`)));
  }

  function report() {
    if (!selected) return null;
    return {
      schemaVersion: 'hbl-helios-benefit-evidence.v1',
      benefitsVersion: BENEFITS_VERSION,
      researchVersion: RESEARCH_VERSION,
      source: structuredClone(BENEFITS_SOURCE),
      benefits: structuredClone(selected.benefits),
      research: structuredClone(selected.research),
      interpretation: 'Intended benefits and related external evidence are separate from the assumption-driven index calculation and recorded synthetic behavior. No research estimate calibrates the index effectiveness input.',
    };
  }
  return { select, report };
}
