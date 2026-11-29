# Citizen Lives — integrated implementation review

## Scope and result

Review branch: `codex/citizen-wants-memories`, originally based on
`c74a14cfcf655fd9876bcb92618b48c83638cedb` and rebased onto
`2aab4a08e9d0df9d36e4674c9d18b15f01536ee1` after Helios PRs #572/#573 landed.
Both homepage entries, all registered experiences, existing scripts and planning
sections are preserved. The new page follows the shared native transition setup.

[PR #574](https://github.com/adnanwahab/happybearlandia/pull/574) contains this
slice. Citizen Lives [CI run 46205526136](https://github.com/adnanwahab/happybearlandia/actions/runs/46205526136)
passed its behavior/compatibility step and all three Chromium journeys at head
`32981f02147b0c5baa5c45aed5d2314812355a0f`. Browser reporting also retains a full
HTML report so attached desktop/mobile screenshots remain inspectable artifacts.
The complete report and screenshots were uploaded by
[run 46206226253](https://github.com/adnanwahab/happybearlandia/actions/runs/46206226253/artifacts/15286874990)
at head `ed9630f0ea8ada2db062313c22348a67a6b88933`; all three journeys passed.
Subsequent head status and wider integration checks are recorded on the PR.

The first complete slice adds three persistent wants and eight retained memories
to every actual citizen in fresh World Population runs, displays all seven
existing needs, and uses remembered outcomes in later flexible choices. The
normal Living World inspector and new `/world/citizen-lives.html` page read the
same model projection. Homepage and universe navigation expose the new page.

Citizen Lives creates two independent copies of one initial Population state and
compares childcare fee, subsidy and capacity assumptions. It retains IDs, clocks,
rules, needs, wants, learning and memory in exact continuation checkpoints. The
worker owns simulation; presentation reads observations and never creates history.
Older rule manifests preserve original behavior. There is no second public-money
ledger: the subsidy metric remains accrued exposure.

## Acceptance evidence

Verified with Bun 1.4.5 on Linux x64 on November 28, 2026 (America/Chicago).

| Check | Observed result |
| --- | --- |
| Integrated citizen, comparison, inspector, needs, resident compatibility, navigation and full-checkpoint suites | 66 passed, one browser-gated command-palette skip, 0 failed; 889 assertions |
| Existing Population and childcare suites | 26 passed, 0 failed; 523 assertions |
| Additional family/heritage suites | 20 passed, one existing failure; identical failure reproduced on pristine base commit |
| Real worker selected-life smoke | Inspect, packed selected snapshot, save/restore and subsequent continuation matched |
| Browser homepage → Citizen Lives | Default comparison and fresh 100-person comparison completed |
| Browser citizen lookup | Index 99 resolved; seven need meters, three wants and actual retained memories displayed |
| Browser download/reopen | Selected ID and complete rendered citizen-life text matched the saved day |
| Browser exact continuation | Advancing the reopened day-one checkpoint reproduced the same day-two outcome table |
| PR hygiene unit checks | 3 passed |
| Helios model/dashboard/behavior suites after rebase and rule-metadata propagation | 35 passed, 0 failed; 2,379 assertions |
| Browser cancellation and back navigation after rebase | Completed results retained on cancel; homepage exposes both Citizen Lives and Helios; returned lab can advance |
| Source whitespace check | `git diff --check` passed |

Browser evidence was obtained through the managed preview's actual browser. Its
console included browser-extension metadata errors; no application error was
observed in the completed Citizen Lives flow. No generated screenshot, trace,
checkpoint or benchmark output is committed. The focused GitHub Actions workflow
records three Playwright journeys and uploads evidence named with the exact PR
head SHA: save/continuation, 390px layout and invalid-file recovery, and cancel /
cached-page lifecycle recovery. CI status belongs to the PR's checked revision.

The additional family failure is `permanent birth and first birthday survive
more than128 actual care events` in `world/house/family-system.test.js`. Its care
loop attempts a new action before the preceding action finishes its attended
minutes, producing `A participant already has a player-directed activity`.
The exact test also fails on unchanged original base
`c74a14cfcf655fd9876bcb92618b48c83638cedb`, with the same source locations.
This work does not modify that test or the unrelated House action rule.

## Review against the model description

The coordinator and an independent review agent compared all seven elements of
`docs/models/population.md`, `world/population/MODEL_CARD.md` and the linked
`DATA_FORMATS.md` contract against the changed paths:

- `citizen-life.js`: column types, 272-byte budget, goal initialization, memory
  retention, care deduplication, gain/minute learning, bounded utility and read
  projection.
- `behavior.js`, `children.js`, `model.js`, `population-growth.js`: exact
  initialization/commit order, real care outcomes, mandatory constraints,
  appended children and read-only inspection.
- `checkpoint.js`, `resident-rules.js`: typed validation, missing/legacy
  manifests, version mismatch rejection and deterministic continuation.
- `citizen-lab.js` and its worker: common initial graph, allowed interventions,
  step partition, units, workload admission, immutable inspection, serialized
  requests and restore validation.
- `citizen-lives.js`, `citizen-life-view.js`, `world-view.js`: selected-only
  refresh, current-versus-historical wording, import/export, stale responses,
  cancellation, page lifecycle and model-derived explanations.

Review found and resolved three concrete failure paths: back/forward-cache
restoration could retain a destroyed page; worker timeout could leave readiness
true; and malformed child/employment columns could survive a recomputed integrity
checksum. Recovery now restores the completed checkpoint, termination clears
readiness, and import checks expected per-column type, length, finiteness and
child references. A separate import sequence token guards overlapping file reads.
The learning comment now matches gain per committed minute, and the inspector
explicitly labels its last flexible choice rather than claiming a current action.
No known model/description discrepancy remains in the reviewed slice. This record
does not replace human PR review or branch protection.

The rebase review additionally found that Helios dropped resident-rule metadata
from its bounded behavior receipts. Population law manifests and Helios receipts
now retain the actual manifest, with version validation when supplied. Older
receipts still play recorded frames without invented rule provenance. Receipt
rerun semantics and existing behavior settings are unchanged. The updated Helios
tests verify detached metadata, current/legacy rules and unknown-version rejection.

### Reduced-motion navigation integration

Wider browser CI exposed an intermittent homepage-to-Helios error:
`ViewTransition opt-in disabled`. The shared deferred portal script replaced an
initial native transition opt-in with `navigation: none` during activation.
Removing that late opt-out keeps navigation stable. The existing OS/local motion
CSS, skipped transition names and `pagereveal` cancellation still suppress motion;
transition promise observation and all page-error assertions remain in place.
The final-head CI result on the PR records verification after this fix. This
failure was not reproduced on the base and is not claimed as a proven baseline
failure. The event timing concern is consistent with
[Chrome's cross-document transition guidance](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document),
which requires `pagereveal` observation before the first rendering opportunity.

## Actual scale observations and limits

The new citizen-life columns allocate **272 bytes per actual resident**, excluding
all existing model state, snapshots, checkpoints, strings and object overhead.
The page defaults to 250 people and accepts up to 5,000. One worker owns both
arms, with 30-minute outer steps. The horizon is at most 30 days and at most
3,000,000 outer resident-steps across both arms (six days at 5,000 people).

A host-specific 250-person, two-arm, one-day run measured 48.49 ms initialization,
1,037.97 ms simulation and 197.27 ms snapshot, 1,283.73 ms total, with process RSS
121,647,104 bytes. This excludes rendering, GPU and worker message transfer.

A separate upper-size check completed 5,000 people in each arm for one day and
exported a 34,023,135-byte checkpoint, below the 64 MiB file cap. Initialization,
simulation, export and snapshot together took 18,853.50 ms; process RSS was
1,009,184,768 bytes. This is an observed process value including runtime and
serialization overhead, not isolated resident state or peak browser memory.
Large runs can therefore be expensive; the default remains small. Neither
measurement establishes three-million-person performance.

Unimplemented follow-on work: coordinated resident state sharding, WebGPU citizen
kernels, full-scale equivalence/performance testing, empirical calibration,
government subsidy funding, and a broader policy catalog. The existing full
Population cap remains unchanged. Represented weights never count as additional
individually simulated citizens.

## Reproduction

```sh
bun install --frozen-lockfile
bun run start
bun run test:citizen-lives
bun run test:citizen-lives:browser
bun scripts/benchmark-citizen-lab.js 250 1 42
```

For broader regression evidence, run the affected resident compatibility,
population, child, need and checkpoint tests with `--timeout 60000`. Keep the
recorded rules, recipe, seed and outer step partition for exact continuation.
