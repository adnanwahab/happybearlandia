# World Population and House — ODD

The model description follows the ODD (Overview, Design concepts, Details) protocol (Grimm et al. 2006, updated 2010 and 2020). See [scope and review rules](README.md). Citizen-life rules and the paired childcare experiment reviewed against the repository sources on 2026-11-28; retain the checkout revision with any run.

## 1. Purpose and patterns

Explore synthetic daily activity, household constraints and social consequences. Patterns of commuting, unmet needs and budget stress are programmed outcomes; no empirical target fit is claimed. Versioned citizen wants and remembered outcomes make flexible choices inspectable. Citizen Lives compares childcare assumptions on two copies of the same initial population; it does not introduce an independent social model. The [model card](../../world/population/MODEL_CARD.md) distinguishes diagnostic checks from validation.

## 2. Entities, state variables and scales

People have persistent prefixed IDs, age bands, employment, destinations, activity, travel time and needs in typed arrays; households own membership, income, rent, savings and vehicles. Fresh citizen-life-enabled runs add three persistent wants, eight retained memories and learned activity/care summaries per actual resident. These columns allocate 272 bytes per resident, excluding existing model state and object overhead. Districts and locations supply capacity and local coordinates. House interiors, objects, relationships, children and local firms share these people and household balances. Time is elapsed minutes (1440/day); represented population weight is separate from raw individuals. Monthly City IDs are unrelated.

## 3. Process overview and scheduling

In [stepPopulation](../../world/population/model.js), tick must increase and minutes must be positive and at most 1440 (default 15). Each interval prepares traditions, roommates, tasks, household systems, parties and life; splits at quarter-hour and supported event/action/system boundaries; prepares employment and children; advances activities, traditions/promises and household systems. At a day boundary it finalizes child/employment/progression records, steps the local economy and household choices, synchronizes roommates and goals. Hotspot social encounters run after the outer loop, then metrics and the bounded series update. Preserve outer step sizes as well as seed: not every subsystem is invariant to arbitrary chunking.

## 4. Design concepts

Basic principles: bounded needs and constrained utility choices, with analyst coefficients. Emergence: activity, congestion, budgets and encounters arise from competing choices/capacities. Adaptation/objectives: people respond to needs, affordability, access and bounded persistent goals, rather than optimizing lifetime welfare. Learning/prediction: citizen-life-enabled runs update simple exponential estimates from actual activity benefits and care allocations; no general learned policy or foresight is claimed. Schedules and local alternatives remain heuristics. Sensing: modeled district accessibility, available capacity and resident state. Interaction: shared jobs/housing, local firms, household actions and sparse relationship ties. Stochasticity: seeded generation and counter draws in contracts.js; citizen-life learning introduces no extra draws. Collectives: households and social groups, not an extra population. Observation: metrics, decision traces and activity/history buffers; retained records are incomplete histories.

## 5. Initialization

Ordinary World visits defer this model until a Population toolbar action. Explicit
`living=1` links still initialize on entry; saved Living runs restore their recorded
checkpoint. Deferral changes allocation timing only, not the generator, seed,
initial model minute or configured resident count. The legacy preview has its own
model identity and is not a partially initialized Population run.


[createPopulationModel](../../world/population/model.js) normalizes config, calls [generatePopulation](../../world/population/generator.js), initializes needs, employment, economy and histories and aggregates. A fresh initialMinute is within day one; it supplies no prehistory. Save full config, context, initialMinute/tick and optional subsystem configuration, or use the [checkpoint codec](../../world/population/checkpoint.js) for continuation. Keep the recorded POPULATION_VERSION from contracts.js rather than assuming the latest version.

## 6. Input data

Synthetic generation uses configured population, seed, household/income/employment targets and supplied district/building context. [Data formats](../../world/population/DATA_FORMATS.md) describe imports. Coordinates may be sourced geography; preferences, costs and targets remain synthetic unless explicitly documented otherwise. Missing weather uses neutral effects. Culture/weather are host-supplied minute-aligned inputs, not independent household ledgers.

## 7. Submodels

[behavior.js](../../world/population/behavior.js) defines activities, destination/mode utility, event effects and household choices; [economy.js](../../world/population/economy.js) defines daily demand and firms; employment.js and children.js account for committed work/care intervals. [House model](../../world/house/model.js) validates requests and resources, reserves participants/objects and applies effects only over committed intervals. System installers/registry add life, safety and family mechanisms on the same clock. [Relationships](../../world/relationships/model.js) uses seeded sparse ties, bounded friendship/trust/tension, proximity and availability gates; promises and traditions retain actual attendance. These are stylized social assumptions, not observed friendships. Culture scene strengths are bounded aggregate indices; hourly synthetic events project only supported district multipliers ([culture contract](../../world/culture/README.md)). Weather is synthetic environmental input ([weather contract](../../world/weather/README.md)). Reproduce with saved checkpoint/config and identical commands, event schedule, seed, versions and step partition. Verify: `bun test test/population-model.test.js world/population/checkpoint.test.js world/house/model.test.js test/culture-simulation.test.js`.


### Optional transport-channel research controls

[The headless transport experiment](../../world/research/interaction-ablation.js) reuses this same Population authority and the synthetic two-district benchmark context; it introduces no new residents or clock. It attaches [transport controls](../../world/population/transport-experiment.js) once to a fresh midnight model, then advances one to 31 days using 60-minute outer calls and the existing internal boundaries. Each population/seed pair starts from the same complete state digest. The full arm leaves ordinary arithmetic unchanged. Alternative arms freeze congestion, crowding and boarding-demand reads at their initial values, permute district feedback using a separate seeded stream at each internal interval, or scale congestion above free flow and crowding/demand by one half or two. Physical capacities, household budgets, care, housing, firms and social dependencies remain active, so none is a complete no-interaction model.

The read hooks run at travel choice/boarding; the observer records work-bound planned departure minutes and end-interval resident/resource incidences after ordinary demand accounting. The graph is a sampled resource dependency graph, with isolated residents retained and no claim of causal pair interactions or cross-shard execution. Controls and observers live outside serialized production state; experimental runs must be regenerated from their versioned recipe, source hashes, population, seeds, days and fixed step partition, not resumed as production checkpoints. The report includes denominators and actual units, uses paired synthetic-seed Student-t intervals, and withholds the complete interaction release criterion. See [the protocol and limitations](../research/million-agent-architectures.md); verify with `bun test test/interaction-ablation.test.js test/population-model.test.js world/population/checkpoint.test.js`.


### Spatial activity diagnostics

The optional retained `selectionActivity` record and [neighborhood query](../../world/population/neighborhood-selection.js) observe this same Population state. Each successful outer step records distinct residents whose x/z position, activity, remaining travel or hunger/energy/fun/social need fields changed, accumulating internal-boundary changes even if a value later reverts. The final hotspot-social update is included; no random draws, choices or simulated clock increments are introduced by inspection. Checkpoints retain the optional typed diagnostic array. A legacy save or unstepped state has no measured activity window and reports null, not zero.

Neighborhood bounds use inclusive current world x/z positions and count full individual records in the authoritative worker, independently of the rendering sample. These are synthetic resident counts and a declared subset of changed fields, not a complete interaction measure. Current-interaction evidence remains unavailable; represented weights are not separately located aggregate-only people. The toolbar pauses for inspection and retains the measured tick/window until the user selects again. See [the read contract](../../world/population/DATA_FORMATS.md#neighborhood-selection-diagnostic). Existing allocation-recovery rules still apply if diagnostic buffer allocation fails; this does not create a cohort simulation backend.


Current snapshots also expose [a current-position density aggregate](../../world/population/density.js): a 32×32 grid over model location bounds plus origin and a one-world-unit margin. Each finite in-bounds individual contributes once; weighted values multiply those counts by the run's declared represented-population weight. Missing and outside positions remain separate and are never clamped into a tile. These are counts per tile, not people per square kilometre or counts of residents who changed state in the last step. Rendering, grid formation and neighborhood inspection do not advance time or draw random numbers. The [density read contract](../../world/population/DATA_FORMATS.md#current-position-density-population-densityv1) specifies scope and unavailable snapshots.


The separate [city heatmap](../../world/population/city-heatmap.js) projects all
resident records onto assigned homes, while its interaction view counts only
retained hotspot encounter records in the preceding 30 model minutes. The
120-record citywide encounter cap can make those counts incomplete; encounters
are neither population-weighted nor a count of distinct changed residents. This
projection leaves RNG, choices, time and current-position density unchanged.
See [the heatmap read contract](../../world/population/DATA_FORMATS.md#assigned-home-occupancy-and-retained-encounters-city-heatmapv1)
for normalization and missingness. Verify with `bun test test/city-heatmap.test.js
test/population-density.test.js test/neighborhood-selection.test.js`.


### Adaptive wall-clock admission

The live runtime's [scheduling guard](../../world/population/scheduling-guard.js)
measures successful automatic commit duration on the host, including worker
queue/transport and snapshot acceptance. At 100 ms or more it admits subsequent
automatic steps no sooner than 400 ms after the previous completion; eight
consecutive measurements at or below 40 ms restore normal admission. These are
illustrative presentation thresholds. Cooldown time is discarded by the existing
busy-clock path, rather than accumulated into a catch-up burst. Explicit steps,
replay and household observation keep their existing fixed-step schedule.

This policy changes how many ticks fit in elapsed wall time, not model entities,
seed, RNG consumption, fixed-step duration or command order. Compare the same
modeled ticks and command timeline, not equal wall time. Session diagnostics
retain at most 64 transitions across resets and are not authoritative checkpoint
state. The receiving runtime retains its device policy on checkpoint restore.
Allocation failure and explicit smaller-population recovery remain separate
from slow commits. Failed or cancelled commits produce no successful timing
sample. The guard cannot preempt a single expensive tick or promise a frame-rate
bound. See [the runtime policy](../../world/workers/README.md#adaptive-live-population-scheduling-she-174).
Verify with `bun test test/population-scheduling.test.js test/population-memory-pressure.test.js`.


### Building home observation for lighting

`buildingHomeCounts` in [model.js](../../world/population/model.js) scans the full
individual population at snapshot time, grouping assigned `homeLocation` IDs and
counting presence with House `personAtHome`. It has no RNG, scheduling or state
mutation. Unmapped homes are omitted; raw residents and atHome counts are
unweighted. The renderer uses their ratio; no visible-sample or district-vacancy
substitution is allowed. Synthetic anchors are not observed unit occupancy.
Visitors are excluded from the resident numerator; this does not alter housing
assignment or the House guest/roommate roster.

### Current-trip presentation (SHE-261)

`world/population/trip-display.js` projects committed `remaining`, `tripTotal`,
`departureMinute`, `plannedActivity` and endpoint arrays into each bounded
snapshot/inspection row. Null means no current trip. This read introduces no
random draws, rules or time advancement. Coordinates retain behavior.js's
straight-line approximation for older checkpoints without the residentRules
manifest; sidewalk access endpoints alone do not establish a road
path. Car shapes represent traveling residents; bus/rail shapes represent
passengers, since the model has no shared fleet identity. Neither shape counts
nor sampled points establish real traffic volume. Ongoing trips are distinct
from a retained completed-trip ledger. Seed, model version, clock and run
identity remain on the enclosing snapshot/runtime. Verify with
`test/population-trip-display.test.js` and the existing model/replay suites.

### Bounded neighborhood What If comparison

The [What If orchestrator](../../world/what-if/README.md) runs two fresh synthetic
Population instances from the same context and seed, adds one supported project
after generation, then advances each through 96 fifteen-minute steps. It does not
edit the live Population. SHE-561 adds placement validation and retention of the
existing hash recipe as a manifest; no generator, model coefficients, IDs, clock
or random stream changed. Local x/z pins must be finite and inside inclusive,
positive-area loaded rectangular bounds. These bounds do not establish parcel
feasibility. Unsupported policy keys reject. Context origin, geometry source,
synthetic district identities and assumptions remain in the recorded recipe.

### Neighbor RSVP rule (house-rsvp.v1)

The existing Population visit subsystem now accepts opt-in RSVP commands; see
[invitation contract](../../world/house/invitation-contract.md#opt-in-synthetic-rsvp--house-rsvpv1-she-554).
Current obligations, host physical presence and needs gate a keyed synthetic
relationship-influenced willingness draw. Declines are minute/ID/seed/version
recorded; acceptance uses existing walking and explicit door admission, with
care constraints retained. No empirical preference calibration or future
calendar reservation is implied. Existing immediate player transport remains
unchanged. Reproduce with checkpoint, command history and identical step sizes;
`world/house/rsvp.test.js` checks decisions and arrival replay.

### Tiny shelf repair — shelf-repair.v1 (SHE-557)

This optional House submodel reuses the existing repair café and Population
identity, clock, life conditions, ledger, task queue and progression. It introduces
no independent agents or RNG draws. Its purpose is a bounded repair story, not an
empirically calibrated maintenance estimate. Existing broken household `books`
furniture is the supported object; quote/init does not generate damage or items.

An explicit `quote-shelf` command records one current quote for a helper and café
job; `undo-shelf` removes it without time or money. `commit-shelf` preflights the
same object, worker, budget and free queue, then starts a canonical 30-minute
`cafeRepair` and records it as an active resident task. The synthetic material
assumption is wood glue plus two brackets, costing 12 illustrative USD, consumed
once at commitment by the house ledger. No separate stock or real purchase is
claimed. Atomic rejection leaves the original model untouched. Retried command
IDs reuse café receipts; changed requests with the same ID reject.

Actual attendance grows existing repair and handiness skill minutes. Only full
attendance completes the repair, resets the existing life condition and appends
an action-linked event and material receipt (`shelf-repair.v1`, object/job,
source action, helper and completion minute). Cancellation spends materials and
retains attended learning but does not repair the object. There is no random
repair-success probability. Failure means unavailable resources/worker/object or
interrupted attendance. Current quote, bounded café jobs/events and task history
persist in the same checkpoint; replay requires that checkpoint and the same
commands and time partition. Quote amounts/durations/version are validated on
restore. No mapping to Monthly City is implied. See
[repair source](../../world/house/repair-cafe.js),
[house system contract](../../world/house/systems-contract.md) and
[deterministic tests](../../world/house/tiny-repair.test.js).

The optional Tonight pantry approach orchestrates the existing recipe economy,
shared dinner and conversation submodels; see [evening contract](../../world/house/evening-contract.md).
It always starts with preparation, enumerates recipe catalog order, and requests the
first feasible recipe at max(30, recipe minutes). This is an authored gameplay
selection rule, not an observed food preference. Finite ingredients reserve at
admission, food requires completed attendance, and kitchen help remains a separate
real cleaning task. Inspector stock counts are saved synthetic gameplay quantities.
No new agent, RNG, clock, need coefficient or independent state authority is added.


### Versioned pedestrian paths and visible encounters (SHE-789)

Fresh Population states carry `residentRules` alongside the unchanged compatible
model envelope: `sidewalks.v1` and `resident-encounters.v1`. Full checkpoints retain
that manifest, network, active routes, social holds/cooldowns and bounded outcomes.
Absent manifests retain former behavior on restore. The initial road-polylines
input is the same x/z metre geometry passed by `deriveLivingContext`; no entity or
time mapping to Legacy is asserted.

`pedestrian-routes.js` splits roads at intersections, offsets sidewalks by 6m,
trims segment ends by up to 6.5m and joins adjacent ends around each junction.
These synthetic dimensions match the nominal 9m road/2m sidewalk renderer, not
surveyed footways. A keyed seed/person/day draw allows at most the declared 2%
short crossing opportunity on opposite sides of one block; lack of opportunity
does not force a jaywalk. Walking mode utility and duration use routed distance
at configured km/h, and every movement substep interpolates that same polyline.
Missing/disconnected networks declare a straight-line fallback. Building access
connectors and geographic obstacle avoidance remain approximations. Other modes
retain their original district route assumptions.

After the outer activity/hotspot update, `resident-encounters.js` scans a bounded
spatial candidate sample per cell and admits at most eight nearby pairs (4m),
awake and available, drawn from housemates/coworkers/neighbors or shared park/food
activity. Work/school, care, House actions and manual walks take priority. The
existing relationship authority records the talk outcome and +8 social need at
initiation; some outcomes are awkward. A three-minute hold consumes actual
activity time without locomotion, followed by a fifteen-minute resident cooldown.
Trip metadata separates the added social delay, and completion records elapsed
travel including holds. The outer partition affects admission frequency; retain
it for replay. Active participant IDs, start/until, heading, text and outcome feed
the same snapshot used by the renderer; animation never creates an encounter.

Inspect [the data contract](../../world/population/DATA_FORMATS.md#current-trip-read-projection)
and [implementation evidence](../she-789-residents.md). Verify route continuity,
missing paths, genuine social effects, pause and checkpoint continuation with
`bun test test/resident-launch.test.js test/population-trip-display.test.js
world/population/checkpoint.test.js`.


The shared [resident-rule validator](../../world/resident-rules.js) accepts the
known two-field manifest, its optional `citizenLife: 'citizen-life.v1'` extension,
or absent/null older state, and rejects unknown or mixed
versions before restore mutates resident state. Snapshots, previous-run and social
network provenance, future recipes and their workers retain `residentRules`.
Replay and future inspection honor the stored manifest; an older recipe without
it uses prior rules. The runtime retains restored rules across explicit config
resets, rather than changing assumptions silently. `resident-rules-compatibility.test.js`
checks atomic unknown-version failure and matching old/new future replay results.

### Persistent citizen wants and memories — citizen-life.v1

Population law-comparison manifests also retain the actual `residentRules` from
their final snapshot. Helios's bounded behavior receipts preserve and validate
that optional metadata. Older receipts without it remain readable as recorded
playback; absence does not infer current rules or establish exact rerun provenance.
This projection changes no behavioral rule, seed, clock or receipt frame.

[citizen-life.js](../../world/population/citizen-life.js) shares Population IDs,
the minute clock, needs and household ledger. It initializes after the existing
population, child and employment setup, only when the recorded resident-rule
manifest enables it. Older manifests keep their original behavior and expose
unavailable citizen-life history; no past is generated on inspection. Appended
children receive new aligned columns beginning at their actual creation minute.
Saved typed columns and manifest must agree; malformed or mismatched state rejects.

Adults receive an essential-savings target equal to initial monthly rent + 330 +
household size × 140 illustrative USD. Children receive a play target of 75 fun
points. Everyone receives a connection target of 70 social points. Adults in
households with children receive a care goal; others receive a 75-point energy
goal. These are persistent synthetic targets, not clinical or empirical needs.
Care progress is enrolled supervised-age children divided by supervised-age
household children; no such children means satisfied. A newly appended child
gives adult household members a care goal. Progress reads current authoritative
state without mutating it; savings remain household money.

Before activity execution, the existing child allocator records eligible care
acceptance or rejection and its capacity, affordability or service reason. An
identical child/day/outcome/reason is deduplicated; a changed outcome can be
recorded. The assumed daily fee is retained separately from actual attendance
charges. Guardian care reliability starts at .5 and updates as .75 × old + .25 ×
acceptance (1 or 0); it is unavailable in the inspector before an observation.

After need integration commits an interval, the first positive experience of
each of HOME, DINING, RECREATION and SHOPPING becomes memorable after at least
30 accumulated minutes of that activity during a modeled day. Its positive
hunger, energy, fun and social gains are summed. The learned benefit is .75 ×
old + .25 × clamp(gain / committed minutes, 0, 1). At most one activity memory
per activity/day is written. The eight-entry circular buffer evicts old episodes
while retaining sequence/coverage counts and learned summaries. No prose is
stored for every citizen and no unobserved events are reconstructed.

Flexible activity utility adds up to −.16 for dining/shopping when essential
savings are unmet; up to +.12 for each applicable connection/rest/play goal;
.3 × learned benefit for that activity; and, after a care observation, up to
.12 × (1 − care reliability) for time at home. These declared game coefficients
do not override mandatory schedules, travel time, service availability or
affordability. Care memories influence flexible home time, not care eligibility,
provider choice or allocation priority. The inspector labels the last flexible
choice and its recorded minute; it does not attribute a current mandatory
activity to an older decision. Exact replay preserves the existing seed,
manifest, full state, inputs, commands and outer step partition.

The [read contract](../../world/population/DATA_FORMATS.md#citizen-life-read-projection)
specifies selected-only worker refresh and missing history. Verify with
`bun test test/citizen-life.test.js test/resident-rules-compatibility.test.js
world/population/checkpoint.test.js`.

### Citizen Lives paired childcare experiment — citizen-lab.v1

[citizen-lab.js](../../world/population/citizen-lab.js) generates one synthetic
two-district scenario (`citizen-lab-city.v1`) at minute zero, clones its complete
typed state into two arms, then changes only proposal childcare subsidy fraction,
hourly fee and capacity. Each district has population-sized housing/job capacity,
specified homes/work/care/school/park coordinates, transit .75 and service 1.
Rent assumptions are 1,400 and 1,100 USD/month; median income is 48,000 USD/year
and initial savings use .5 buffer months. These are scenario inputs, not real
neighborhood observations. Other generator defaults remain pinned by the model
version and normalized saved configuration. Journals are disabled in this lab;
citizen memories remain enabled.

The default has 250 actual people, weight one, seed 42, an 8 USD/hour fee, and
baseline 0% subsidy / 12 care places versus proposal 75% subsidy / 24 places.
Capacity becomes available immediately; construction, staffing expansion and
eligibility reform are absent. Allocation and attended charges retain the
existing child/employment/household authorities. Subsidy is accrued exposure,
not funded public expenditure. Identical policy settings preserve full equality.

One module worker owns both arms. It advances each with fixed 30-minute outer
steps, records initial and completed-day metrics, and yields between days.
Limits are 10–5,000 actual residents, 1–7 days per advance, at most 30 days and
3,000,000 outer resident-steps across both arms. Thus a 5,000-person run admits
six days. This computational budget is not a three-million-resident backend.
Household savings/fees use actual USD, care uses child-hours, work loss uses
adult-hours, need means use 0–100 points, and unmet-needs counts mean any of seven
needs below the declared 35-point threshold. Household savings distribution uses
paired household IDs with a 0.01 USD unchanged tolerance; it is not a vote.

Snapshots inspect either current citizen by shared ID/index and never advance
time. Chart history contains recorded daily aggregate metrics, not historical
person snapshots. Checkpoints retain the initial graph, both current graphs,
daily observations, recipe, versions, selection and clock. Import checks size
(64 MiB), versions, integrity, identity, column shape, configuration, Population
invariants and initial/final observations before replacing the active experiment.
Checksums diagnose corruption; they are not authentication. Intermediate saved
observations are not independently replayed during import. Cancellation discards
an unfinished batch and restores the previous completed checkpoint. See
[Citizen Lives](../citizen-lives.md) and the
[review evidence](../reviews/CITIZEN-LIVES.md). Verify with
`bun test --timeout 60000 test/citizen-lab.test.js` and the focused browser journey.
