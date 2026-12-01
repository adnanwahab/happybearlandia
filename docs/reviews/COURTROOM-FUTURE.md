# Courtroom of the Future: first playable case

**Scope.** A fictional local-market late-hours dispute, a matched one-day business
comparison, a resident-side exposure proxy, and a handoff into the existing
Entrepreneur Mode. No verdict, actual permit, personal data, external providers,
or saved-world integration.

**Acceptance.** Open the experience via the routes directory or its direct URL,
inspect the operator and household claims, compare a 9 p.m. control against a
10 p.m. trial or 11 p.m. extension, vary assumed extra demand, then reopen the
same scenario using the query parameters. Baseline vs itself must show no change.
The route should remain usable at a 390 px viewport. Business Simulator opens
separately without a synthetic-to-real company identity mapping.

**Model and provenance.** The fictional Lantern Market case is
`courtroom-case.v1`; the reused engine is `business-v1@1.0.0` with seed 187.
Operating hours, matched starting state, normalized wage and demand multiplier
are explicit in `world/courtroom-of-the-future.js`. The receipt reports one
operating day per option. The household outcome is an explicitly assumed
weighted-minutes proxy (arithmetic only), not a new agent-based community model,
an acoustic measurement, or a forecast. The 10 p.m. trial assumes indoor
pickup and a steward; their costs/effectiveness are neither estimated nor
included in profit. The evidence cards distinguish authored claims and missing
evidence. No real policy approval or authority is represented.

**Checks.** `bun test test/courtroom-of-the-future.test.js` and
`bun run test:e2e -- test/e2e/courtroom-of-the-future.e2e.js`.

**Next only if useful.** Calibrate with observed opening-hour demand and measured
exposure, model recurring compliance costs, and preserve the changed plan's
provenance across City and Business timeframes before proposing live integration.
