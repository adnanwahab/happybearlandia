# Citizen Lives — paired childcare comparison

## Owned slice and plan

This work owns `world/population/citizen-lab.js`, its module worker,
`test/citizen-lab.test.js`, and `scripts/benchmark-citizen-lab.js`. It reuses the
existing Population authority; the coordinating change owns citizen state,
navigation, the interface, and the Population ODD update.

Implement one bounded, inspectable comparison from a common initial state. Both
arms retain the same synthetic people, households, minute clock, seed and fixed
30-minute outer schedule. Only childcare subsidy fraction, hourly fee and care
capacity may differ. Record actual day-boundary observations and expose any
resident by stable ID or index. Save both arms with the existing typed graph
codec; restoration must reject incompatible versions, clocks and identities.

Acceptance covers no-policy equality, policy changes through real capacity and
cost mechanisms, full versus weighted counts, bounded inputs, observational
inspection, deterministic replay, and continued checkpoint equality.

## Boundaries

The existing model has no public subsidy funding ledger. Report accrued subsidy
exposure, not funded public expenditure. This is a CPU Population comparison,
with one authoritative worker holding two arms. Neither multiworker resident
sharding nor a three-million-person/WebGPU execution claim is part of this slice.
All values are synthetic model results under declared assumptions. No human
votes or empirical predictions are generated.

## Verification

Implemented the engine, one-owner module worker, typed JSON checkpoint export and
restore, explicit citizen pagination/index selection, and an opt-in benchmark.
The default is 250 actual citizens, one per represented resident. Runs accept
10–5,000 citizens, at most 30 modeled days and 3,000,000 outer agent-steps across
both arms. An advance request accepts 1–7 days; the population-dependent horizon
is validated before any state mutation. Existing Population internals still
split the 30-minute outer step at their own supported boundaries.

The checkpoint pins the model, resident rules, citizen-memory version, seed,
scenario, configuration and shared initial-state checksum. It uses the existing
typed graph codec, a separate state integrity checksum, explicit identity/clock/
column/configuration checks, the existing Population invariant audit and
initial/final timeline reconciliation. Checksums are noncryptographic corruption
diagnostics, not authentication. Selected citizen identity is saved separately
from authoritative model state. Historical intermediate observations are saved
records; they are not independently replay-verified during import.

Executed with Bun 1.4.5 on Linux x64:

```sh
bun test --timeout 30000 test/citizen-lab.test.js
bun scripts/benchmark-citizen-lab.js 250 1 42
```

The focused suite passed **10 tests / 82 assertions**. It covers shared initial
state and independent buffers, whole-state no-policy equality, actual care fee
accounting, zero and constrained capacity, read-only inspection/export, every
citizen by index, JSON checkpoint continuation, deterministic recipe replay,
corrupt and incompatible imports, admission bounds, worker request sequencing,
error responses and saved selection. Worker tests await rejection explicitly:
Bun's async rejection matcher delayed worker message handling in this host.

The single benchmark before citizen-state integration observed 987.6 ms for one
paired modeled day (250 citizens in each arm), 1,234.5 ms including initialization
and snapshot, and process RSS 126,046,208 bytes. It excludes renderer, browser,
GPU and worker messaging. This is one host measurement without a scaling claim;
the coordinator must rerun after integrating the new citizen-state rules.

After integrating citizen-state commit `0271735` and the coordinator's recorded
`citizenLife: citizen-life.v1` resident rule, the same **10 tests / 82 assertions**
passed in 7.16 seconds. The actual enabled-state benchmark observed 48.49 ms
initialization, 1,037.97 ms simulation, 197.27 ms snapshot, 1,283.73 ms total, and
process RSS 121,647,104 bytes. These are a separate single-run observation, not
a controlled performance comparison with the earlier measurement.

In that enabled-state seed-42 example, latest care enrollment changes from 12 to
24 children, attendance from 11.89 to 63.65 child-hours, and lost parental work
time from 132.05 to 95.08 adult-hours. Mean household savings differ by +5.97 USD,
with 381.89 USD of subsidy exposure. Total household care fees increase because
more care is attended; lower fees per hour do not imply lower aggregate spending.
All results belong to this synthetic one-day scenario.

Browser journey verification and the Population ODD/code review are owned by the
coordinator. The comparison suite checks integration and persistence but does not
replace the citizen-state module's separate memory-to-choice acceptance checks.

An independent import review found that a recomputed diagnostic checksum could
hide a shortened child counter column: `careMinutes` of length one was accepted
and produced a nonfinite inspector value. Restoration now validates every typed
children and employment column against its original constructor and its own
length, including person, household, employer and 24-hour columns, and rejects
nonfinite entries before restoring the model. Child membership and guardian and
friend references are also bounded. The regression suite supplies recomputed
checksums with shortened columns, wrong typed-array constructors, NaN/Infinity,
and invalid indices. With citizen memories enabled, all **11 tests / 95
assertions** passed in 9.45 seconds, including valid checkpoint continuation.

After rebasing onto the merged Helios law dashboard, its three focused suites
passed. Review found that Population snapshots carried their resident rules but
the law-comparison manifest and bounded Helios receipt omitted them. The manifest
now clones the actual snapshot rule record, and new Population receipts retain
and validate that record. Older receipts without the optional field still play
their recorded observations; no rerun behavior or recipe semantics changed.
Assertions cover the new rules, detached metadata, old two-field manifests,
receipts without a manifest field, and rejection of unknown rule versions. The
Helios model, dashboard and behavior-bridge suites passed **35 tests / 2,379
assertions**, including the existing server receipt compatibility checks.
