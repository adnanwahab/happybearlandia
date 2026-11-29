# Helios proposal rollout scenarios — model description

This description uses the seven ODD elements for consistency with the
[model inventory](README.md). The implementation is an original aggregate
scenario calculation, not an agent-based model or the Monthly City engine.
It does not import Helios application code. Proposal text and measure labels
come from the CC0 catalog snapshot; retain its [provenance record](../../world/helios-laws/provenance.json)
and license alongside the page.

Model version: `hbl-helios-rollout.1.0.0`.
Result schema: `hbl-helios-law-scenario.v1`.
Implementation: [model.js](../../world/helios-laws/model.js) and the explicit
[measure definitions](../../world/helios-laws/definitions.js).

## 1. Purpose and patterns

Explore the consequences of stated rollout and effectiveness assumptions for
each of the 100 Helios proposals. Compare an implementation scenario with a
fixed baseline, inspect the timeline, and vary assumptions to see which values
drive the displayed difference. Slow rollout, delayed implementation, partial
reach, capacity limitations and adverse effectiveness are authored scenario
patterns. No result is an empirical forecast, observed impact or legal conclusion.

The source catalog calls these voluntary editorial goals, not enacted laws,
and supplies no evaluated impact evidence or program-cost estimate. Its original
HFL proposed-act identity is separate from its HGA goal identity. This model
uses HGA IDs and the catalog's first suggested measure; it does not create a
new claim about the proposals' legal or evidentiary status.

## 2. Entities, state variables and scales

A run contains one proposal, its exact first measure and implementation option,
the versioned measurement direction, normalized numerical assumptions, and
one result per whole year from zero through the selected horizon.

Both arms start at a dimensionless index of 100. The no-new-policy arm remains
at 100 by explicit assumption. Outcome values and deltas are index points even
when the source measure's label refers to people, dollars, minutes or rates.
An index change cannot be converted into those units without additional data
and a reviewed mechanism. Adoption is an assumed implementation share expressed
as a percentage, not a count of modeled residents or evidence of consent.

There are no individuals, organizations, districts, world coordinates, budgets,
agent identities, or CityState records. The year clock does not map to the
monthly City or daily World Population clocks. No saved city is modified.

## 3. Process overview and scheduling

`describeLaw(law)` checks the ID against the explicit 100-entry registry,
requires its exact pinned first measure and a nonempty implementation option,
and returns the source label/text with the declared direction and model version.
A changed or missing measure is an error rather than an inferred replacement.

`normalizeAssumptions(input)` fills omitted fields with defaults and rejects
unknown keys, coercible strings, nonfinite numbers and values outside the
declared bounds. It never clips or silently repairs supplied assumptions.

`simulateLaw(law, inputs)` validates both inputs, then evaluates each whole year
independently from the same recipe. There is no accumulated state, asynchronous
update, stochastic scheduling, random seed or external call. The final record
is the terminal timeline point. Returned objects are ordinary serializable
data, and changing them does not change the catalog, defaults or another run.

## 4. Design concepts

The mechanism assumes that rollout can be represented by a bounded smooth
curve, that reach and delivery capacity multiply, and that effectiveness scales
the chosen outcome index linearly. These assumptions do not establish that a
proposal causes its intended effect in a real population.

There is no behavioral adaptation, learning, interaction, competition,
endogenous feedback, migration, economic drift or stochasticity. A positive
effectiveness input follows the declared measurement direction; a negative input
reverses it. Direction is a modeling convention, not a universal judgment about
what is good for everyone. The model does not combine proposals, resolve
conflicts, infer spillovers or add their differently defined outcome indices.
Running all 100 means 100 independent comparisons.

The optional sensitivity band varies only effectiveness by the specified number
of percentage points. It is not a confidence interval or probability range.
Structural uncertainty, data error and alternative rollout shapes remain
unquantified. Identical recipes produce identical numerical results without
a seed.

## 5. Initialization

Every run starts at year 0 with both outcome indices at 100, zero adoption and
zero scenario difference. Shared illustrative defaults are deliberately common
across proposals; they are not fitted or law-specific efficacy estimates.

| Assumption | Default | Accepted range | Meaning |
| --- | --- | --- | --- |
| `years` | 10 | Integer 1–30 | Terminal year, with year 0 retained |
| `reach` | 60 | 0–100 | Maximum eligible share the implementation can reach, percent |
| `capacity` | 70 | 0–100 | Fraction of that reach delivered, percent |
| `effect` | 20 | −50–50 | Assumed relative index effect at full adoption, percent |
| `rolloutYears` | 4 | 0.5–15 | Time from start of rollout to its full assumed extent, years |
| `delayYears` | 0 | 0–15 | Time before rollout starts, years |
| `sensitivity` | 10 | 0–30 | Effectiveness variation for the two sensitivity corners, percentage points |

Defaults give a maximum implementation share of 42%. A reach or capacity of
zero keeps both outcome arms identical. Zero central effectiveness also leaves
the central outcome unchanged; a nonzero sensitivity setting can still show
alternative nonzero-effect scenarios. A delay beyond the selected horizon
correctly produces no implementation during that horizon.

## 6. Input data

The page uses [catalog.json](../../world/helios-laws/catalog.json), a pinned
snapshot of the public Helios catalog with IDs `HGA-001` through `HGA-100`.
It preserves source proposal IDs/titles, editorial goals, implementation text,
safeguards and suggested measures. The adjacent provenance record identifies
the original repository, source revision and catalog version. Catalog content
is data, not instructions to execute.

`definitions.js` explicitly binds each HGA ID to its first measure and an
authored direction; it does not classify arbitrary titles using keywords.
For example, the childcare-cost-share index decreases under positive assumed
effectiveness, whereas the benefits-receipt index increases. HGA-065 assumes
that compensation and reimbursement reduce hardship-driven jury exemptions.
That interpretation does not judge individual exemptions or restrict the right
to request one. Ambiguous measure definitions require review before reuse;
they are not resolved by claiming a welfare score.

Retain the model version, definition code, exact source catalog snapshot and
all normalized assumptions when exporting or replaying a scenario. The page's
report wrapper is responsible for attaching the catalog provenance. A model
version or source-measure change requires a new interpretation and must not be
presented as a replay of an older result.

## 7. Submodels

For year `t`, let `d` be delay years and `r` be rollout years. First compute
bounded rollout progress:

```text
u = min(1, max(0, (t - d) / r))
rollout = u² × (3 - 2u)
adoptionShare = (reach / 100) × (capacity / 100) × rollout
```

The cubic is an authored smoothstep, with zero slope at the start and end of
rollout. It is exactly zero through the delay and exactly one at and after
`delayYears + rolloutYears`. The same curve is used for all proposals; changing
the source title or wording does not create additional behavioral rules.

With direction `s` equal to +1 or −1 and effectiveness `e` in percent:

```text
baseline = 100
scenario = 100 × (1 + s × (e / 100) × adoptionShare)
delta = scenario - baseline
adoption = 100 × adoptionShare
```

The sensitivity corners use `max(-50, effect - sensitivity)` and
`min(50, effect + sensitivity)` in place of `e`. The lower and upper values are
the minimum and maximum of those two outcome indices, so metric direction
cannot invert the band's ordering. Only sensitivity corners are bounded in
this way; invalid supplied central effects are rejected. A zero sensitivity
setting collapses the band to the central outcome.

The formulas keep all indices between 50 and 150 at the full input bounds.
They imply no actual cost, resident count, construction inventory, health outcome,
emissions total or happiness score. Those require additional, separately
documented models and data.

## Verification

Run `bun test test/helios-law-model.test.js`. Tests cover exact 100-proposal
coverage/source text, finite serializable histories, deterministic reproduction,
common starting state, zero-effect controls, delay and saturation behavior,
negative effectiveness, sensitivity bounds and ordering, malformed inputs,
changed-measure rejection and input/run isolation. The coordinator verifies
the integrated browser workflow separately.

### Inspectable computation and independent replay

[computation-proof.js](../../world/helios-laws/computation-proof.js) adds
verification without changing this model's rules or coefficients. The default
terminal magnitude is `100 × 0.60 × 0.70 × 1 × 0.20 = 8.4` index points;
the explicit direction supplies its sign. Equal default magnitudes are a
consequence of the common assumed inputs. They are not separate estimated
policy effects.

`explainIndexComputation` returns the inputs and each intermediate quantity for
one recorded year, including clamped progress, smoothstep, effective coverage,
outcome, difference and sensitivity corners. `verifyIndexRun` requires the
exact bundled catalog record and provenance, verifies the catalog's raw
SHA-256, makes a fresh `simulateLaw` call, and compares every unrounded result
field using canonical JSON. It also derives each year's arithmetic separately,
runs a zero-effect control, and changes reach to test the expected response.
The independent arithmetic permits absolute tolerance `1e-10` plus relative
tolerance `1e-12`; exact history equality and hashes still reject smaller
alterations. A zero-response perturbation can legitimately pass when another
input prevents an effect.

The verification schema is `hbl-helios-computation-verification.v1`; sorted
object keys and unchanged array order use `hbl-canonical-json.v1`. Serialization
rejects nonfinite, cyclic, executable and silently lossy data. SHA-256 covers
the authority, input and complete result. Missing Web Crypto is an explicit
verification failure. Digests identify the compared data; they are not
signatures, external attestations or evidence that a policy works.

The page binds a verification to the entire normalized recipe and result;
input changes and late asynchronous responses cannot leave a stale PASS state.
The offline [report verifier](../../scripts/verify-helios-law-report.js) loads
the same checked source, recomputes results and optional stored verification
manifests, and exits nonzero on failure. With `--behavior`, it additionally
executes the existing comparison engine from the retained recipe and compares
the full recorded receipt. The browser's corresponding replay creates a fresh
worker. Verification covers retained observations and bounded actor samples,
not the entire unexported engine state.

### Proposed benefits and external research

[benefits.js](../../world/helios-laws/benefits.js) supplies source-bound intended
benefits and evaluation questions for all 100 proposals. Explicit aligned and
partial associations refer to a differently numbered user-supplied policy
list. No association is inferred from a numeric suffix. Unsupported numerical
claims from that list are excluded.

[research-evidence.js](../../world/helios-laws/research-evidence.js) supplies
24 related primary-source records across 23 exact proposals and an explicit
not-reviewed state for the remaining 77. Findings retain their design, setting,
limits and narrow scope, including null and adverse results. These modules
have no authority over model coefficients, actual behavior observations or
the catalog's editorial status. The aggregate scenario, deterministic replay,
and external evidence answer different questions; none is an empirical
validation of all 100 proposed laws.

## Optional recorded-behavior bridge

[behavior-bridge.js](../../world/helios-laws/behavior-bridge.js) adds a separate,
source-bound path to four existing HappyBearLandia mechanisms. It does not
change the aggregate rollout calculation above or add a behavioral model.
Actual state remains authoritative in [World Population](population.md) or
[Monthly City](city.md), as selected by the existing
[law comparison](../../world/laws/comparison.js).

Bridge version: `hbl-helios-behavior-bridge.1.1.0`. Each association requires
the exact HGA ID, source HFL ID, source proposal title, first suggested measure
and implementation option. It also checks that the target HBL title, engine,
mechanism and parameter values still match the reviewed association. A changed
or unsupported association returns no behavior mapping. HGA, HFL and HBL
`law-N` numbers are independent namespaces and are never equated by their suffix.

| Helios proposal | Existing HBL mechanism | Bounded model interpretation |
| --- | --- | --- |
| HGA-013 / HFL-013, 30-Day Permit Decision Act | `law-23`, permit queue capacity | Double monthly permit throughput; this does not implement the legal deadline, safety review or a by-right process. |
| HGA-031 / HFL-031, Affordable Childcare for Every Family Act | `law-47`, childcare subsidy and capacity | Existing 75% fee subsidy and 500 synthetic seats; means testing, income-share caps, quality regulation and provider financing are not added. |
| HGA-042 / HFL-042, Paid Sick Days Act | `law-11`, paid sick-workday allowance | Existing seven-paid-workday annual allowance; legal accrual, anti-retaliation protection and health benefits are not inferred. |
| HGA-095 / HFL-095, Reliable Public Transit Act | `law-83`, transit service frequency | Existing service index multiplied by 1.5; actual mode choice and travel respond through existing rules, without adding a timetable, reliability or demand-responsive service model. |

`behaviorRequest(law, settings)` returns the exact bounded input accepted by the
existing `POST /api/law-behavior` route: a mapped numeric `lawId`, uint32 `seed`,
integer `population` from 1 through 60, and `implementationStrength` from 0
through 1. Defaults are seed 42, population 30 and strength 1. Only the permit
and transit factors have continuous strength; childcare and sick-leave settings
require strength 1. Unknown options and arbitrary initial states, parameter
patches, worlds and expanded horizons are refused.

The page runs `behaviorRunOptions(law, settings)` in the existing detached
comparison worker. This helper adds exactly 12 City months or 10,080 Population
minutes (seven model days) and a fresh copy of a common, versioned world
context. `behaviorWorldContext(mapping)` returns that context independently.
Both arms start from the same synthetic state and seed. These clocks and
results remain separate from the aggregate dashboard's 1–30-year index
scenario. Its reach, capacity, effectiveness, delay and sensitivity sliders
do not reconfigure this worker. Only the source-bound mechanism and explicitly
supported strength apply. The separate server API remains unchanged at 720
Population minutes or 12 City months and accepts no supplied geography.

The local recipe is `hbl-helios-behavior-run.1.0.0`; its world is
`helios-law-behavior-world.v1`. It reuses the two-district coordinate pattern
already exercised in `test/laws.test.js`: `west` at `(0, 0)` and `east` at
`(4000, 0)`, in model-local metres. Both districts are named and labeled as
synthetic, and `locationSource` is explicitly `synthetic`. The context supplies
no buildings, roads, observed people or altered costs, jobs, illness rates,
capacity constraints, initial resources or behavioral coefficients. All other
inputs remain the existing engine defaults. Coordinates are assumed anchors,
not a street map. Matching district names across City and Population do not
establish shared household identities or clocks.

This initialization resolves an observed degeneracy: without supplied geometry,
`world/population/generator.js` creates one anchor at `(0, 0)` for all home and
work destinations. There is then no spatial travel to simulate, even over seven
days. Adding a declared second district enables the existing travel choices;
it does not force a transit benefit. The weekly window also retains real daily
household settlements and more than a partial day of activity.

`behaviorReceipt(result, mapping)` is a pure projection of the real worker
result into the local `hbl-helios-behavior-receipt.v2` shape. It uses
`pairedLawFrames`, requires the exact mapped target, engine, paired manifest,
model version and bounded horizon, and retains the API's allowlisted
metrics plus actual recorded childcare ledger observations and at most 12
fixed-index synthetic actors per recorded checkpoint. The extra local metrics
are `childcareAccruedCost` and `childcarePaidCost` in synthetic USD,
`childcareSubsidyExposure` in synthetic USD exposure, `childCareMinutes` in
child-minutes, and `parentCareLostWorkMinutes` in adult-minutes. These values
come directly from the recorded model; they are not generated from the index
scenario. Subsidy exposure is not a government financing ledger.
It imports no server-only handler, changes no CORS configuration, and performs
no network request or production mutation. The manifest retains the exact
`recipeVersion`, full `worldContext`, model version, seed, population, strength
and start/end/checkpoint metadata for export and replay. Local receipts reject
changed geometry or unknown recipe versions. The original server
`hbl-law-behavior-receipt.v1` remains readable, with its original metrics and
720-minute horizon; it is not silently treated as the weekly local experiment.

`summarizeBehavior(receipt, mapping, frameIndex)` reads a selected recorded
checkpoint, defaulting to the last one. It returns paired metric values/deltas,
exact-ID actor field changes, the time/unit, model manifest and limitations.
Absent or nonfinite metrics remain null and unavailable. Actor counts describe
only the matched bounded sample; unmatched IDs remain separately counted.
Unchanged actors do not establish zero effects outside that sample. No movement
or outcome is interpolated between checkpoints.

The local receipt still omits direct childcare cost-share, leave-payment and
permit-processing-time outputs. It also does not provide a direct transit-wait
series. Available activity, care-fee, housing or travel metrics are separate
recorded outcomes and must not be relabeled as those missing source measures.
The legacy API also omits the new local care-fee fields. A lack of visible
change during the selected bounded horizon is an admissible result. These
are synthetic model comparisons, not literal execution of the Helios legal
text, predictions of real-world behavior, or measured effects on real people.

Bridge verification: `bun test test/helios-law-behavior-bridge.test.js` checks
all source/target bindings, independent namespaces, bounded inputs, discrete
versus editable strength, real City permit and Population transit runs,
API-compatible receipt projection, exact actor/clock matching, zero-strength
controls, missing measurements, record field allowlisting and refusal paths.

### Observed weekly fixture evidence

The declared local recipe with seed 42, 30 people and full mechanism strength
was run through the unchanged comparison implementation. Both transit arms
completed 80 trips. Mean experienced travel was approximately 15.3926 minutes
in the baseline and 14.2305 minutes with the service-index change; tracked
actor fields differed at 85 of 97 recorded checkpoints. The childcare run
recorded household fees paid of 722.5 versus 180.625 synthetic USD, and subsidy
exposure of 0 versus 541.875 synthetic USD exposure, without sampled actor
activity differences. The paid-sick-days run recorded no scenario differences
over this week, and no paid sick minutes occurred in either full model result.
The UI must preserve that unchanged result and the absence of leave-payment
fields in its receipt.

These are engineering observations for this exact synthetic recipe, not
expected population effects or required outcomes for other seeds. Individual
seven-day comparisons took approximately 1.0–1.5 seconds in the observed Bun
environment; this is not a browser-performance guarantee. No engine rules or
parameters were altered to obtain a positive difference.
