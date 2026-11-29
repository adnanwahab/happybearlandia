# Helios benefits: related external research

## Scope and acceptance

This worker owns only `world/helios-laws/research-evidence.js`,
`test/helios-law-research-evidence.test.js`, and this review. The coordinator owns
the UI, integration, deployment and shared implementation plan. Work starts from
main commit `2aab4a08e9d0df9d36e4674c9d18b15f01536ee1` in the isolated
`codex/helios-benefit-research` worktree.

The completed slice supplies 24 primary-source records for 23 exact canonical
proposals. The other 77 return an explicit **not reviewed** state. This is a
bounded reading list, not a systematic review of the whole catalog. Record
selection includes adverse and null findings and documents intervention,
population and measurement differences. A missing review does not mean a policy
is ineffective, and a related citation does not prove a complete proposal.

Acceptance criteria:

- Every catalog proposal receives a defined research state.
- Every displayed reference has a retrievable primary URL, publisher, publication
  date, study type, context, finding, limitations and narrow scope.
- Records bind to exact HGA ID, HFL ID, proposal title and implementation text.
  A source-text mismatch closes the association pending review.
- No external finding supplies a numerical coefficient to the simulation. The
  common assumed effect remains an assumption, independent of this module.
- Callers receive detached records and cannot mutate later lookups.
- Mixed evidence and unreviewed states survive serialization and UI integration.

## Interface

```js
import { RESEARCH_VERSION, researchForLaw } from './research-evidence.js';
const evidence = researchForLaw(canonicalLaw);
```

`RESEARCH_VERSION` is `helios-related-research-1`. The returned object contains
`version`, `status`, `summary`, `records`, and `conclusion`. `status` is
`related-evidence` or `not-reviewed`. Unreviewed results have an empty record
array and `reason` equal to `no-reviewed-association` or `source-mismatch`.
Unknown and malformed identities fail closed without producing references.

Each record includes `id`, `title`, `url`, `publisher`, `authors`, `date`,
`retrievedDate`, `kind`, `studyContext`, `finding`, `limitations`, `scope`, `lawId`,
`sourceProposalId` and `sourceProposalTitle`. Optional `revisionDate` identifies
the reviewed paper revision; optional `updateUrl` links a material data
correction. Publication dates retain the precision supplied by the source.
Retrieval date is **2026-11-29 UTC**. The module needs no runtime network access.

Render the study type and limitations with the findings. In particular,
implementation descriptions, regulatory projections and observational
associations must not become badges saying that the law is proven. The module
does not change the catalog’s `impactEvidence: not_evaluated` or its editorial
legal status.

## Source inventory

The URLs are the source records used in the module. Retrieval references are
included for the coordinator to reopen before citing web evidence in chat.
Search-indexed primary abstracts were read where publishers blocked direct
fetches; findings are confined to those abstracts unless the full article or
report was available. These references are research provenance, not simulator
output or a claim of exhaustive literature coverage.

| Canonical proposal | Primary source | Evidence read and key boundary | Retrieval reference |
| --- | --- | --- | --- |
| HGA-001 Automatic Benefits Enrollment | [Finkelstein & Notowidigdo, SNAP take-up, 2018](https://www.nber.org/papers/w24652) | Randomized outreach/application assistance increased take-up; automatic enrollment was not tested. | `turn239953095search1`, `turn239953095search7` |
| HGA-002 Child Poverty Reduction | [Census, expanded child credit, 2022](https://www.census.gov/library/working-papers/2022/demo/SEHSD-wp2022-24.html) | Poverty accounting, not all behavioral effects. Original thresholds were later revised. | `turn390107997view1` |
| HGA-004 Free Automatic Tax Filing | [IRS Direct File pilot report, May 3, 2024](https://www.irs.gov/pub/irs-pdf/p5969.pdf) | Implemented free filing and favorable user reports; selected respondents and limited returns. | `turn671948689view2`, `turn578894301view3` |
| HGA-008 Medical Debt Relief | [Kluender et al., debt-relief experiments, 2024 revision](https://www.nber.org/papers/w32315) | Null health/financial-wellness findings; downstream forgiveness differs from collection protections. | `turn104740899search0` |
| HGA-011 Freedom to Build Housing | [Greenaway-McGrevy & Phillips, Auckland, 2023](https://cowles.yale.edu/research/cfp-1863-impact-upzoning-housing-construction-auckland) | Quasi-experimental construction increase; no automatic inference about rents. | `turn540917573search5` |
| HGA-012 Backyard Homes | [California HCD ADU Handbook, March 2026](https://www.hcd.ca.gov/sites/default/files/docs/policy-and-research/adu-handbook-update.pdf) | Implementation and permit growth; permits are not completions or a causal effect. | `turn828167611view0` |
| HGA-015 Housing First Stabilization | [Stergiopoulos et al., JAMA trial, 2015](https://jamanetwork.com/journals/jama/fullarticle/2174029) | Housing stability improved; generic quality of life did not. | `turn671948689view0`, `turn578894301view1` |
| HGA-017 Prevent Homelessness | [Evans et al., Chicago assistance, 2016](https://pubmed.ncbi.nlm.nih.gov/27516600/) | Aid availability reduced shelter entry; quasi-random funding design, one city. | `turn671948689view3` |
| HGA-024 Community Mental Health Crisis Response | [Dee & Pyne, Denver STAR, 2022](https://tom-dee.github.io/files/sciadv.abm2106.pdf) | Fewer recorded minor offenses; partly different classification, selected nonviolent calls. | `turn772811862view1` |
| HGA-029 Affordable Medicines Competition | [FDA generic competition analysis, 2019](https://www.fda.gov/media/133509/download?attachment=) | More competitors associated with lower prices; not patient out-of-pocket prices. | `turn578894301view0`, `turn101309197view3` |
| HGA-031 Affordable Childcare | [Baker et al., Quebec childcare, 2005](https://www.nber.org/papers/w11832) | More maternal work; adverse measured child/family outcomes in this expansion. | `turn140988342search2`, `turn140988342search10` |
| HGA-032 Paid Parental Bonding | [Rossin-Slater et al., California leave, 2011](https://www.nber.org/papers/w17715) | Increased maternity leave; later labor-market estimates are suggestive. | `turn626159245search8` |
| HGA-033 Voluntary Universal Preschool | [Gray-Lobe et al., Boston preschool, 2021](https://www.nber.org/papers/w28756) | Lottery-based later educational gains; no detectable state-test-score effect. | `turn415633700search0`, `turn415633700search6` |
| HGA-033 Voluntary Universal Preschool | [Durkin et al., Tennessee pre-K, 2022](https://pubmed.ncbi.nlm.nih.gov/35007113/) | Randomized adverse later achievement/behavior findings; program-specific counterevidence. | `turn415633700search2`, `turn415633700search7` |
| HGA-035 Every Child Can Read | [Nickow et al., tutoring experiments review, 2020](https://www.nber.org/papers/w27476) | Average learning gains with heterogeneous delivery and age effects. | `turn975093315search5`, `turn975093315search9` |
| HGA-036 Free Healthy School Meals | [Gordon & Ruffini, free meals and discipline, 2018](https://www.nber.org/papers/w24986) | Modest suspension reductions in younger grades; dietary intake unobserved. | `turn140988342search0`, `turn140988342search9` |
| HGA-039 Earn While You Learn | [Mathematica/DOL apprenticeship assessment, 2012](https://www.dol.gov/sites/dolgov/files/ETA/publications/ETAOP_2012_10.pdf) | Higher adjusted earnings; observational selection and projected lifetime benefits. | `turn104740899search6` |
| HGA-042 Paid Sick Days | [Pichler et al., paid sick leave, 2021](https://onlinelibrary.wiley.com/doi/10.1002/pam.22284) | Quasi-experimental reduction in influenza-like illness, not an HBL transmission model. | `turn101309197view0` |
| HGA-062 Second Chance Records | [Prescott & Starr, Michigan expungement, 2020](https://chicagounbound.uchicago.edu/journal_articles/10423/) | Improving employment and low crime among recipients; selection remains. | `turn540917573search4` |
| HGA-073 Citizens’ Assembly | [OECD, deliberative institutions, June 10, 2020](https://www.oecd.org/en/publications/innovative-citizen-participation-and-new-democratic-institutions_339306da-en/full-report.html) | Comparative implementation cases; no guaranteed agreement or causal welfare effect. | `turn578894301search1`, `turn578894301search7` |
| HGA-087 Right to Repair and Maintain | [FTC, Nixing the Fix, May 2021](https://www.ftc.gov/system/files/documents/reports/nixing-fix-ftc-report-congress-repair-restrictions/nixing_the_fix_report_final_5521_630pm-508_002.pdf) | Regulatory evidence review, not a measured savings or waste-reduction effect. | `turn671948689view4`, `turn578894301view2` |
| HGA-091 Lead-Free Drinking Water | [EPA benefits/costs fact sheet, October 2024](https://www.epa.gov/system/files/documents/2024-10/final_lcri_fact-sheet_cost_benefit.pdf) | Modeled exposure-related benefits; projections are not realized outcomes. | `turn813704185search6` |
| HGA-092 Clean Air for Every Child | [Gilraine, classroom air filters, March 2020](https://edworkingpapers.com/ai20-188) | Boundary-based achievement estimate; one setting and intervention. | `turn813704185search2`, `turn813704185search7` |
| HGA-094 No Preventable Road Deaths | [DiMaggio & Li, Safe Routes to School, 2013](https://pubmed.ncbi.nlm.nih.gov/23319533/) | Lower pedestrian injuries near treated schools; nonrandom sites, limited outcome. | `turn626159245search5` |

The child-credit record additionally links [Census’s 2026 threshold correction](https://www.census.gov/library/working-papers/2026/demo/sehsd-wp2026-17.html)
(`turn390107997view0`). The correction page reports little change in the overall
historical trend. The record deliberately avoids copying old numerical child
poverty estimates rather than silently treating them as current.

## Mapping and interpretation decisions

The supplied older benefit list uses a different numbering scheme. No source is
attached solely because its number matches. In particular, HGA-001 is benefits
enrollment, not a cash dividend; sick leave belongs to HGA-042; lead service lines
belong to HGA-091. FDA generic-competition evidence does not establish the older
list’s international price-cap claims. HGA-008’s collection protections are
explicitly distinguished from the related debt-forgiveness trial.

The matching key includes the complete implementation option so a changed policy
cannot quietly inherit an old evidence association. Metadata and explanatory
strings are copied into each returned record; internal data are not exported.
All research is read-only and has no dependency on, import into, or mutation of
`model.js` or behavior-engine parameters. No pooled effect, study percentage,
projected dollar saving or permit total is converted to the assumed 20% effect.

Research findings often concern a different outcome from the first dashboard
measure. Those differences are explicit: school-meal discipline versus food
insecurity, pharmacy prices versus patient spending, and injury rates versus
all traffic deaths. These are related sources, not metric calibration.

## Verification and remaining work

Read `AGENTS.md`, the product design, affected implementation-plan section,
Helios README, source catalog, model tests and definitions. No more-specific
AGENTS file was found under the owned paths. No model rules or ODD elements are
changed by this data-only module.

Focused command:

```sh
bun test test/helios-law-research-evidence.test.js
```

Result: **8 passed, 0 failed, 1,616 assertions**. Coverage checks all 100 states,
metadata and bindings, source-mismatch rejection, old-numbering collisions,
unknown/prototype IDs, detached return values, and the distinction between
experiments, projections, implementation descriptions and mixed findings.

Browser tests are left to the coordinator’s integrated UI slice. This worker
does not add a browser surface, send external messages, push, merge or deploy.
Empirical calibration, systematic coverage of the remaining proposals, local
costing and independent expert evaluation remain open work. The delivered
module supports transparent assessment of evidence rather than a proof label.
