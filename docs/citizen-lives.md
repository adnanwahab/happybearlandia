# Citizen Lives

Citizen Lives follows individual wants, needs, and remembered experiences through
a paired childcare-policy experiment. Open `/world/citizen-lives.html` from the
homepage or the experience directory. The Living World person inspector also
shows the same citizen-life projection for its own resident and run.

## Run locally

```sh
bun install --frozen-lockfile
bun run start
```

Open `http://localhost:3000/world/citizen-lives.html`. The development runner also
accepts `bun run dev --host 127.0.0.1 --port 4173` when a specific local binding
is needed.

## Model and comparison

Both arms reuse `world/population/model.js`: identical initial people, households,
seed, identities, resident rules, and simulated clock. The proposal changes only
the declared childcare parameters. It cannot manufacture a job, place, wage, or
successful application. Outcomes flow through the existing care, employment,
travel, and household accounting mechanisms.

Needs are seven existing 0–100 satisfaction meters: food, energy, fun, connection,
hygiene, bathroom comfort and comfort. Every actual citizen receives three
persistent goals and an eight-entry memory buffer. Adults pursue an essential
savings buffer; children pursue play; connection, rest and household care goals
use the existing needs and family state. The targets and learning coefficients
are synthetic game assumptions, documented in the Population ODD.

Actual care allocations and committed beneficial activities write memories.
Learned summaries affect later eligible flexible choices. Inspector prose comes
from those records, including the time of the last flexible choice. Reading an
inspector does not generate a past life or advance the model. Older episodes can
be evicted while learned summaries and coverage counts persist.

Fresh runs pin `citizenLife: "citizen-life.v1"` in their resident-rule manifest.
Older manifests without this extension keep their earlier behavior; an unknown
version is rejected. The population model version, resident rules, recipe, clock,
and typed citizen state are retained in paired saves.

The dashboard reports modeled outcomes for synthetic people. Its subsidy metric
is **subsidy exposure**: the existing Population engine does not have a government
funding ledger. Household and person denominators remain explicit. These outcomes
are not human votes, empirical forecasts, or a claim that all residents benefit.

## Save and reopen

Use the dashboard's checkpoint export and import controls to download or reopen
the paired experiment. The typed graph codec preserves numerical arrays, both
arms, and retained memory. A recipe identifies a fresh experiment; a checkpoint
continues the recorded state. Browser file export does not publish a shared run.

## Scale boundary

The interactive comparison defaults to 250 actual citizens, with 100–5,000
available in the page and 10–5,000 in the engine API. One worker owns both arms.
Each advance accepts 1–7 days, with a total limit of 30 days or 3,000,000 outer
resident-steps across both arms, whichever is reached first. At 5,000 residents,
the run admits six days. Outer steps are 30 modeled minutes; the existing model
continues to split at its internal boundaries.

The existing full-model maximum remains 100,000 actual citizens. Population
weights are shown separately and do not create additional individuals. The new
citizen-life typed columns allocate 272 bytes per person, excluding all existing
simulation state, snapshots and checkpoints. This is a storage calculation,
not a throughput claim.

This PR establishes the behavioral and save contracts for subsequent scaling.
It does not implement WebGPU citizen kernels, coordinated multiworker state
sharding, or prove three-million-person throughput. A full-scale backend must
preserve shared-resource accounting, recorded rules, and matched comparisons.

Measure the actual comparison workload with:

```sh
bun run benchmark:citizen-lives
bun run test:citizen-lives
bun run test:citizen-lives:browser
```

The benchmark reports its runtime/platform context, model versions, population,
horizon, and actual timings. It is a CPU simulation benchmark and does not measure
browser frame rate or GPU memory. See the [Population ODD](models/population.md)
and [implementation review](reviews/CITIZEN-LIVES.md) for mechanisms and evidence.
