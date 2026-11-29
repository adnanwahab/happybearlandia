# Citizen life model implementation

## Plan and ownership

Extend the existing World Population authority with persistent wants, bounded
episodic memories and learned activity preferences. The new submodel is synthetic,
versioned and observable through the existing person inspector. It must preserve
household money, childcare capacity and mandatory schedules.

Owned files: `world/population/citizen-life.js`, narrow integration changes in
`model.js`, `behavior.js`, `children.js`, `checkpoint.js`, `population-growth.js`,
and `test/citizen-life.test.js`. Shared ODD and implementation-plan changes are
owned by the integration coordinator.

Acceptance: deterministic continuation through checkpoints; no memory or choice
mutation by inspection; bounded retention for every actual citizen; missing legacy
state remains unavailable; invalid typed state rejects; appended children gain
correctly aligned state; remembered executed outcomes influence future feasible
choices; childcare allocation and money remain under the existing authorities.

## Status

Implemented and integrated; see [coordinator evidence](CITIZEN-LIVES.md). This is the first integrated slice,
not a claim of a three-million-resident or WebGPU execution backend.

## Implemented rules and ODD handoff

1. **Purpose/patterns:** provide inspectable synthetic citizen goals and learning
   from actual care allocations and committed activity. This is game behavior;
   there is no empirical psychological calibration or real civic voting.
2. **Entities/state/scales:** every actual Population resident owns three goal
   codes/targets, an eight-entry circular memory buffer, four learned activity
   benefits, one care-reliability estimate and bounded sample/decision metadata.
   All columns are typed arrays under `model.citizenLife`, version
   `citizen-life.v1`. The exact column budget is **272 bytes per actual resident**
   (27.2 MB for 100k), excluding array-object overhead and the existing simulation.
   Memory capacity is fixed; no per-resident strings are allocated until inspection.
3. **Process/scheduling:** new runs initialize after ordinary population and
   employment initialization. The existing childcare allocator records eligible
   accepted/rejected attempts before activities; identical child/day/outcome/reason
   observations are deduplicated. A changed outcome remains recordable that day.
   After ordinary need integration, an activity becomes memorable after at least
   30 committed minutes of that activity in one modeled day with positive need
   gain. At most one such memory per activity/day is written. Existing mandatory
   schedules, affordability and service/transport gates retain precedence.
4. **Design concepts:** adults want a month of essential savings (initial rent +
   330 + household size * 140 USD); children want leisure. Everyone has a connection
   goal. Adults in households with children have a care goal; other people have a
   rest goal. Goals persist; progress is a read-only projection of current state.
   A new household child gives its adult household members a care goal. Connection,
   rest and play target 70/75/75 need points. Care progress is enrolled supervised-
   age children / supervised-age household children, with an empty denominator
   treated as satisfied, not a service-availability forecast.

   Activity learning is `.75 * previous + .25 * clamp(positiveNeedGain / minutes)`;
   the accumulated sample begins with the first interval of that activity/day and
   is retained only once. Care learning uses the same .25 update weight on actual
   acceptance (1) or rejection (0), from a declared .5 prior; the inspector reports
   no reliability estimate before an observation. Care observations count guardian
   applications (including multiple children), not independent people.

   Flexible activity utilities add: up to -.16 for dining/shopping while a savings
   goal is unmet; up to +.12 for relevant social/rest/play goals; +.3 times learned
   benefit for that activity; and up to +.12*(1-careReliability) for home time after
   actual care observations. Care memory currently affects later flexible time
   choices, **not** application eligibility, capacity allocation or a new provider
   choice model. Components are recorded in actual choice traces. Original seeded
   choice draws remain unchanged.
5. **Initialization/reproduction:** enablement is pinned by optional
   `residentRules.citizenLife:'citizen-life.v1'`. Older rule manifests and saved
   states without this field stay disabled, preserving their original behavior.
   No prehistory is created. Exact continuation needs existing version/config,
   seed, input, step-partition and checkpoint contracts, plus the new typed state.
   State/rule mismatches fail on restore and checkpoint ingestion.
6. **Inputs:** existing Population needs, age/household data, budgets, care
   eligibility/availability and committed activity intervals; synthetic targets
   and learning coefficients are declared above. This submodel introduces no
   external network, language-model or real-person data source.
7. **Submodels/observation:** `inspectCitizenLife` is read-only and projects three
   wants, eight newest memories, learned estimates, last recorded flexible-choice
   contributions and coverage counters. It is exposed through `inspectPerson`.
   A selected-only `snapshotPopulation.selectedCitizenLife` refreshes the normal
   World inspector without serializing memories for all visible rows. Read-only
   journal inspection no longer creates a previously missing daily entry. All
   actual expenses stay in existing household accounting; childcare subsidy is
   exposure, with no new public funding ledger.

## Verification evidence

- `bun test test/citizen-life.test.js`: **9 passed, 402 assertions**. Covers all-
  citizen state, retention, selected-frame freshness, observational journal reads,
  deterministic run/continuation, actual care outcomes and capacities, actual
  flexible-choice memory components, legacy manifests, malformed saved state and
  appended-child alignment/restoration.
- Existing adjacent need/checkpoint/children suites: **22 passed** in the initial
  combined run. Population model suite had 13 passes and one **5-second timeout**
  in its existing eight-day workload, with no assertion failure.
- Repeated that exact population suite using its required longer runtime budget:
  `bun test --timeout 30000 test/population-model.test.js`: **14 passed, 193
  assertions**, including the eight-day case (11.2 seconds on this shared host).
- `git diff --check` passed.

No browser, three-million-resident simulation, WebGPU kernel or ten-worker live
population benchmark was performed by this work item. Those remain separate
execution-engine work; the current population cap is preserved.
