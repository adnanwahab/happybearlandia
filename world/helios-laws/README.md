# Helios Law Lab

Open `/world/helios-laws/` from the **Simulate the 100 Helios laws** homepage link,
or use the **Helios · 100 Law Futures** entry in the experience directory.
`/helios-laws` and the direct `index.html` route also work.

This page contains all 100 canonical Helios proposals, with an independent
dashboard, source text, safeguards, an indexed scenario, and a reproducible link
for each. It uses the `goals` array in the pinned catalog; the separate moonshots
are excluded. HFL proposal IDs, HGA goal IDs and HBL's older `law-N` mechanism
IDs are distinct namespaces.

## Run locally

```sh
bun install --frozen-lockfile
bun run dev
```

Open `http://localhost:3000/world/helios-laws/`. Preview tooling can pass
`bun run dev --port 4173`; production continues to use `PORT` and `bun start`.
The feature needs no account, external inference service, database or new
server endpoint. Recorded behavior executes in the existing disposable local
comparison worker.

## Explore a proposal

1. Search by name, category, `HFL-031`, or `HGA-031`.
2. Adjust reach, delivery capacity, effectiveness, rollout duration and delay.
   The optional controls set a 1–30-year horizon and effect sensitivity.
3. Scrub the year or play the timeline. Inspect the with/without indices,
   their difference, coverage, exact annual table and source safeguards.
4. Try **No rollout**, **Slow rollout**, or **Adverse effect**. Settings belong
   to the selected proposal and survive switching proposals in the same tab.
5. **Share scenario** retains the exact selected index recipe and versions.
   **Export report** downloads the complete source law, provenance, model
   results, units, assumptions and limitations. A completed behavior comparison
   for the selected law is included separately when available.

**Simulate all 100** recomputes 100 independent comparisons using each law's
own settings. It does not combine laws, rank social welfare, or add unrelated
outcome indices. All index scenarios share the same explicit smoothstep and
defaults; there are no fitted, law-specific effectiveness coefficients.

## Recorded behavior

Select **With recorded behavior** to find four source-checked associations:
permits, childcare, paid sick days, and transit. **Run the HBL mechanism** runs
an actual paired City or Population comparison from the same initial state and
seed. These are narrower existing mechanisms, not execution of legal prose.
The associated source and target texts/parameters are checked before use.

The fixed fixture uses seed 42, 30 modeled people and two explicitly synthetic
districts 4 km apart. Population comparisons run for seven days; the permit
comparison runs for 12 City months. Both arms receive the same initial world.
The exported local receipt includes the full world context and recipe version.

Results expose recorded aggregate metrics, exact checkpoints and differences
among up to 12 stable sampled actors. Missing measurements remain unavailable;
no-difference results remain no-difference results. The page does not infer
unobserved trajectories or treat the sampled actors as representative.

These runs are separate from the indexed scenario: its sliders never change
the reviewed City/Population inputs. The behavior receipt/export retains the
fixed run recipe and actual engine version. A share URL reopens the indexed
scenario; the actual mechanism can be rerun using the page or retained as an
export. Switching proposals or cancelling terminates outstanding workers, and
late results cannot overwrite the selected proposal.

## Source, scope and maintenance

`catalog.json` is an exact CC0 policy-text snapshot from
`adnanwahab/HeliosHTML/data/catalog.json` at
`b167115258743d75dd7065afbb91b05ef517fab1`. `provenance.json` contains its SHA-256,
source URL, catalog identity and license-source URL. No Helios application
JavaScript is copied. The source calls these editorial proposals, not enacted
laws, evaluated effects, official votes, or demonstrated global consent.

Update the snapshot and provenance together. Recheck every exact measure in
`definitions.js` and every association in `behavior-bridge.js`; do not infer
new mappings from titles or coincident numeric IDs. A changed model mechanism
requires a new model version and updated documentation. A versioned recipe for
a different model or catalog fails explicitly. The browser verifies the
catalog hash when Web Crypto is available; tests always verify it.

The [model description](../../docs/models/helios-laws.md) specifies all seven
ODD elements, the formulas and boundaries, the separate existing engine
authority, and unavailable outcomes. Program costs, cross-law interactions,
empirical policy effects and general City/Population mappings for the other
96 proposals remain unavailable.

## Verification

```sh
bun run test:helios-laws
bun test test/html-navigation.test.js test/server.test.js
node --test scripts/pr-hygiene.test.cjs
bunx playwright test --config test/helios-laws.browser.config.js
```

Focused browser coverage is in `test/e2e/helios-laws.e2e.js` and
`test/helios-laws.browser.config.js`. CI retains screenshots/traces against
the tested commit; generated browser evidence is not committed to the repository.
