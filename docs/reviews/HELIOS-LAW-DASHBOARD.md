# Helios Law Lab review record

Date: November 28, 2026. Branch: `codex/helios-law-impact-dashboard`.
Status: integrated and locally verified. [PR #572](https://github.com/adnanwahab/happybearlandia/pull/572)
tracks current CI results and human review. No merge or production deployment
is included.

GitHub subsequently recorded PR #572 as merged. Follow-up
[PR #573](https://github.com/adnanwahab/happybearlandia/pull/573) carries the
browser-harness correction and native homepage-transition integration. The
assistant did not initiate the merge or production deployment.

## Request and delivered slice

Create a HappyBearLandia page for the 100 Helios proposals, with a dashboard for
each showing how an implementation scenario changes the modeled world.

The normal homepage now links to `/world/helios-laws/`; the experience directory,
shared navigation, `/helios-laws` alias and direct HTML entry also work. The page
has a searchable catalog, category and behavior-availability filters, independent
settings for every proposal, an outcome narrative, with/without cards and chart,
timeline playback/scrubbing, an exact annual table, coverage schematic, source
text/safeguards, shareable recipes and JSON exports. Narrow screens collapse the
catalog and retain keyboard focus on the selected dashboard.

## Source and architecture decisions

- `world/helios-laws/catalog.json` is the exact CC0 policy-text catalog from
  `adnanwahab/HeliosHTML` at
  `b167115258743d75dd7065afbb91b05ef517fab1`. Its `goals` array contains HGA-001
  through HGA-100 and corresponding HFL proposal identities. The separate ten
  moonshots are excluded. The adjacent provenance file pins SHA-256, source and
  license references. The source describes editorial proposals with unevaluated
  impacts and no cost estimates. No AGPL Helios application JavaScript is copied.
- `model.js` and `definitions.js` implement an original deterministic aggregate
  scenario, `hbl-helios-rollout.1.0.0`. Explicit bindings check every source
  measure and direction. All proposals use the same smoothstep and default
  coefficients. Reference index 100, partial rollout, adverse effectiveness and
  sensitivity are declared assumptions, not empirical per-law efficacy.
- The coverage grid is a 100-cell percentage schematic, not an invented count
  of residents or buildings. The graph uses dimensionless index units even when
  the source measure refers to money, time or people. Sensitivity varies one
  assumed coefficient and is not a confidence interval.
- `behavior-bridge.js` provides four exact source/target associations: HFL-013
  permits to HBL law-23; HFL-031 childcare to law-47; HFL-042 sick days to law-11;
  and HFL-095 transit to law-83. The namespaces are independent. A changed title,
  measure, implementation, engine, target mechanism or parameter invalidates the
  mapping. The existing engines retain authority; no engine rule was changed.
- `behavior-ui.js` uses the existing disposable comparison worker. It records
  two matched worlds with seed 42 and 30 modeled people, for 12 City months or
  seven Population days. The versioned synthetic west/east districts are 4 km
  apart. This avoids the original single-anchor fixture's absence of travel.
  The complete initial context and recipe are exported in a v2 local receipt.
- Exact recorded metrics and up to 12 fixed sampled actors can be scrubbed.
  Missing observations remain unavailable, unchanged outcomes remain unchanged,
  and no intermediate actor trajectories are invented. The sampled actors are
  not representative. Index sliders never reconfigure the behavior experiment.
- Cancelling or switching proposals aborts the worker and invalidates late
  results. Share links preserve the index recipe; exports can additionally
  retain a completed behavior receipt. Source/model version mismatches fail
  explicitly. Fractional values, including exponent-form values, replay exactly.
- The feature requires no new server API, credentials or external inference.
  `scripts/dev-server.js` accepts the managed preview's standard `--port` flag;
  production continues to use the existing `PORT`/`bun start` contract.

## Model review

Reviewed the seven-element [model description](../models/helios-laws.md) against
`world/helios-laws/model.js`, `definitions.js`, `recipe.js`, `behavior-bridge.js`
and `behavior-ui.js`, together with `world/laws/comparison.js`,
`comparison-client.js`, `comparison.worker.js`, the existing law catalog and
the Population and City model descriptions. Source policy text and licensing
were checked against the pinned Helios catalog and license audit.

Resolved discrepancies: the initial Population fixture had one location and no
trips; its replacement is explicit, versioned and identical in both arms. The
local weekly receipt is distinct from the unchanged server v1/720-minute
receipt. The browser accepts the model's fractional parameter domain and can
reopen exponent-form share values. The universe registry test now protects all
named destinations without a stale fixed catalog count.
The final review also scoped export limitations to the index scenario and
ensured invalid browser-history recipes cancel any now-hidden worker.

## Observed synthetic comparisons

These values describe this exact fixture only; they are not real-world estimates.

| Experiment | Recorded result |
| --- | --- |
| Transit, seven days | 80 completed trips in both arms; mean experienced travel 15.3926 → 14.2305 minutes/trip. At the final checkpoint, four aggregate fields and three of 12 sampled residents differ. |
| Childcare, seven days | Household fees paid 722.5 → 180.625 synthetic USD; subsidy exposure 0 → 541.875 synthetic USD exposure. No sampled actor activity difference. Exposure does not establish government financing. |
| Paid sick days, seven days | No difference for this seed/window; no paid sick minutes in either full run. The dashboard does not manufacture a benefit. |
| Permits, 12 City months | Existing paired City mechanism runs and checkpoint projection were verified; no legal 30-day deadline or empirical processing-time estimate is inferred. |

## Verification evidence

Local integrated command:

```sh
bun test --timeout 60000 \
  test/helios-law-model.test.js \
  test/helios-law-dashboard.test.js \
  test/helios-law-behavior-bridge.test.js \
  test/universe-shell.test.js \
  test/html-navigation.test.js \
  test/server.test.js
```

Result: **45 passed, zero failed, 2,668 assertions**. Covers all 100 source
bindings, deterministic/zero/adverse/delayed scenarios, bounds and missing data,
exact source/recipe serialization, real City and Population comparisons, bounded
receipts, unchanged legacy API behavior, normal server routes and navigation.

`node --test scripts/pr-hygiene.test.cjs`: **three passed**. JavaScript syntax,
CSS compilation and `git diff --check` passed. No repository-wide test or
performance claim is made.

The managed preview and actual cloud browser verified the homepage entry,
catalog/filtering, independent proposal settings, zero/adverse results,
share/reload, a 390-pixel mobile frame without horizontal overflow, actual weekly
childcare/transit worker completion and scrubbing the 97 exact checkpoints
from minute 0 through 10,080. Only extension metadata errors were observed in
the inspected console errors; no application exception was observed.

`test/e2e/helios-laws.e2e.js` adds ten focused Playwright checks for these paths,
JSON downloads, malformed version recovery, mobile focus, actual workers,
cancellation and stale-result prevention. The dedicated GitHub workflow checks
out the exact PR head and uploads screenshots, exports, failure traces and
`tested-source.json` as a commit-labeled artifact. Execution status and exact-head
artifacts are tracked on the PR. Generated evidence is not committed.

The first CI attempt passed all 45 contract tests but exposed a test-harness
module-loading issue before the browser suite started. The config and fixture
reads now follow the repository's root-invoked CommonJS-compatible conventions;
Playwright test discovery verifies all ten journeys load.

The next exact-head run passed nine of ten browser journeys, including the real
worker, exports, share/reopen, mobile and error recovery. The homepage entry
itself worked, but its strict page-exception check exposed a native transition
rejection: the homepage opts in before navigation and the new destination did
not. The Helios page now includes the existing portal stylesheet/script and
early opt-in, preserving reduced-motion and cancellation handling without
filtering or suppressing the regression assertion. The follow-up CI verifies
the complete journey again.

## Remaining work and practical limits

All 100 proposals have independent assumption-driven index dashboards. Only
four have reviewed links to existing resident/City behavior mechanisms, and
those links implement narrower mechanisms than the full source proposals.
The remaining 96 need explicit model rules, observable metrics and source review
before claiming recorded behavioral effects. None of the scenarios establishes
real-world causal impact, policy cost, legal implementation or global consent.
Cross-law interactions and empirical calibration remain outside this slice.

Review the focused CI and its source-bound evidence before merging. Production
deployment requires separate authorization under the repository instructions.
