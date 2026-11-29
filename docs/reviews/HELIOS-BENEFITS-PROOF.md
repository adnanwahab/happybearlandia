# Helios benefits and computation evidence

## Request and integrated slice

Show the supplied benefits on each law's dashboard, investigate evidence for
them, and make it possible to check whether the repeated ±8.4-point result is
actually computed. Work starts from main `2aab4a08e9d0df9d36e4674c9d18b15f01536ee1`
on coordinator branch `codex/helios-benefits-evidence`.

[PR #575](https://github.com/adnanwahab/happybearlandia/pull/575) contains this
integrated slice and its exact-head CI evidence. Human review, merge and
authorized release remain separate.

The coordinator owns the page, browser tests, workflow, shared plan and
integration. Three isolated workers supplied the source-bound benefit catalog,
related research inventory, and computation/replay verifier. Their changes are
integrated without changing the existing aggregate formula or behavior engines.

Acceptance is a complete page journey: select any canonical law, read its
intended benefits and evidence status, inspect the arithmetic, rerun the
calculation, change an input, export a receipt and independently check it. The
four existing behavior associations additionally support a fresh-worker replay.
Source mismatches, altered evidence and stale asynchronous results must fail
explicitly rather than leave a successful verification label.

## What changed and why

- All 100 canonical proposals have two individually authored qualitative
  benefits, named beneficiaries, and a concrete evaluation question. These are
  proposed aims, not measured outcomes.
- The supplied policy list differs from the pinned catalog. Content review
  matched 39 notes to 38 laws: 12 aligned pairs and 27 partial pairs. The other
  61 notes are explicitly listed as unmatched. Numbers never supply a join.
  For example, supplied note 6 is canonical HGA-042 sick leave; note 58 proposes
  a different permit deadline from HGA-013. Source differences remain visible.
- The attachment's numerical claims, private conversation URL and unrelated
  naming sections are excluded. Provenance keeps its filename-derived date and
  SHA-256. Every canonical source field used by the benefit association is
  checked against the authored record.
- The research panel supplies 24 primary-source records for 23 laws. The other
  77 explicitly say research is not yet reviewed. Records include the study
  design, setting, finding, limitations and scope; mixed, null and adverse
  results are included. See [the source inventory](HELIOS-BENEFIT-RESEARCH.md).
- The result label is now **Assumed index change**. A visible explanation derives
  the shared default `100 × .60 × .70 × .20 = 8.4`; the direction supplies the
  sign. The selected-year formula and full unrounded trace update with inputs.
- **Recompute & verify** checks the pinned source, makes a fresh simulator call,
  compares the complete result, derives the arithmetic independently, runs a
  zero-effect control, perturbs reach, and compares canonical SHA-256 digests.
  Recipe changes invalidate the visible proof; pending checks cannot certify a
  different selection. Missing crypto is an error, not a skipped pass.
- **Re-run & compare every checkpoint** executes an actual second comparison
  worker with the retained world, seed and mechanism. It checks the complete
  exported receipt and keeps the original comparison on cancellation.
- JSON exports include separate benefit/research annotations and optional
  computation/replay manifests. `scripts/verify-helios-law-report.js` recomputes
  downloaded evidence in a separate process, including actual engine execution
  with `--behavior`. A stored PASS flag is insufficient.

## Authorities and boundaries

The original aggregate authority remains `hbl-helios-rollout.1.0.0` and the
catalog remains pinned to `b167115258743d75dd7065afbb91b05ef517fab1`. The exact
comparison still uses existing City or Population engines and the same four
source-checked associations. No study estimate changes the common 20% effect
assumption or engine parameters.

Verification establishes reproducible computation under stated assumptions.
It does not prove that an intended benefit occurs in the real world, estimate
its size, validate a complete legal proposal, or supply an independent trusted
attestation. SHA-256 identifies canonical data rather than signing them. A
behavior comparison covers all retained checkpoints, metrics and sampled actor
fields, not unrecorded engine state or a representative population sample.
CLI output explicitly excludes editorial benefit/research annotations from its
verification scope.

The 96 proposals without an existing behavior association remain unsupported
for actual resident/City execution. All 100 index scenarios remain illustrative.
Additional research coverage, empirical calibration, program financing and
cross-law effects require separate reviewed models and evidence.

## Verification and review

Reviewed executable contracts and documentation:

- `world/helios-laws/model.js`, `recipe.js`, `definitions.js`, `behavior-bridge.js`
  and the new benefit/research/computation modules.
- `world/helios-laws/app.js`, `behavior-ui.js`, `benefits-ui.js`, `proof-ui.js`,
  `index.html`, `evidence.css`, README and the focused E2E flow.
- `world/laws/comparison-client.js`, the existing comparison/engine contract,
  and `docs/models/helios-laws.md`. No ODD mechanism or scheduling change is
  introduced; the model description now documents the separate proof layer.

The independent integration review found no blocking stale-result or false-pass
bug. It identified and resolved an object-valued tolerance display and narrowed
the export label to **Export calculation + checks**. A browser regression now
holds source verification pending while inputs and law selection change.

Local automated checks passed:

```sh
bun --no-env-file test --timeout 60000 \
  test/helios-law-model.test.js test/helios-law-dashboard.test.js \
  test/helios-law-behavior-bridge.test.js test/helios-law-benefits.test.js \
  test/helios-law-research-evidence.test.js test/helios-law-computation-proof.test.js \
  test/html-navigation.test.js test/universe-shell.test.js test/server.test.js
node --test scripts/pr-hygiene.test.cjs
```

Result: **83 tests passed, 0 failed, 12,552 assertions**, plus **3 PR-hygiene
tests passed**. The checks include all-100 benefit/source bindings, semantic
note mapping, external-evidence states, tiny result tampering, unavailable
crypto, altered versions, real City and Population repetitions and independent
CLI verification. Syntax and whitespace checks passed.

The managed browser preview verified benefits, actual research links and
limitations, note 6 mapping to HGA-042, five successful index checks, and input
changes clearing the prior proof. A fresh transit worker reproduced all 97
checkpoints, 3,298 metric values and 2,328 retained actor records. The unchanged
fixture showed 15.3926 versus 14.2305 experienced minutes per completed trip.
The page retained those recorded observations when the independent index reach
changed from 60% to 30%, changing its assumed difference from −8.4 to −4.2.
Desktop screenshots were visually reviewed. Browser-extension metadata errors
were separate from the application; page-level exceptions are gated by CI.

The focused CI suite contains 15 browser regressions, including desktop/mobile
layout, navigation, note matching, real workers, cancellation, pending-proof
invalidation and browser-download/CLI round trips. CI status and exact tested
head are reported on the PR; generated screenshots/traces are CI artifacts and
are not committed. Production deployment is not part of this slice.

The first CI run passed all new calculation, evidence, replay and CLI cases but
exposed an intermittent reduced-motion rejection during homepage navigation.
The next run passed all 13 cases before that repair, confirming a timing race.
The existing deferred portal script now also blocks first rendering on this
page, so its reveal/cancellation handlers and reduced-motion setup run before
the transition begins. Its parsed-DOM semantics remain unchanged. A new delayed
portal-script regression preserves strict uncaught-error checks. This ordering
follows [Chrome's cross-document transition guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/consistent-cross-document-transitions).

Further CI isolated a second cause: the homepage's shared motion stylesheet
unconditionally re-enabled navigation capture after the portal's reduced-motion
opt-out. `shared/media/motion.js` now keeps that rule aligned with its existing
combined OS/local preference, including live changes, and removes the rule on
disposal. Presentation tokens and simulation clocks are unchanged. A browser
case switches the local preference in both directions before entering Helios;
the focused workflow also runs the existing motion and media preference tests.
Those 12 additional tests passed locally (41 assertions), bringing the focused
workflow's contract set to 95 tests. The shared code adds no policy model or
new preference and retains ordinary navigation.
