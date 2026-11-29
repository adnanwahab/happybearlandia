# Citizen Lives — interface review

## Scope and owned files

The Citizen Lives page presents the existing Population model's paired childcare
experiment. The interface owns no citizen clock, behavioral rule, or generated
history. Owned paths are `world/citizen-lives.{html,css,js}`,
`world/population/citizen-life-view.{js,css}`, and
`test/citizen-life-view.test.js`.

## Planned acceptance

- Start a bounded, seed-matched baseline and proposal through the comparison
  worker; present actual population counts and modeled units.
- Inspect any real citizen index or identifier, including citizens outside the
  bounded quick-pick list. Needs, wants, memories, and explanations come from
  the selected arm's returned record.
- Plot recorded daily metrics. Historical chart selection does not claim that
  current citizen records are historical snapshots.
- Download and reopen a complete validated checkpoint through the model worker.
  Show invalid input, worker failure, cancellation, and unavailable data.
- Keep controls keyboard accessible and layout usable on narrow screens.
- Verify pure read-only rendering, escaping, unknown data, and bounded display.
  Root coordinates browser verification against the integrated worker.

## Dependencies and risks

`citizen-lab.worker.js` owns experiment execution and checkpoint validation.
`inspectPerson().citizenLife` supplies the new state projection. Current behavior
is a bounded CPU Population experiment; neither three-million-person execution
nor WebGPU acceleration is claimed by the interface. Checkpoint files can be
large and are explicitly downloaded to the user's device, rather than silently
written to browser local storage.

## Verification

Implemented the complete page and reusable `citizenLifeMarkup` /
`mountCitizenLife` presentation. The page initially compares one modeled day,
then advances only through explicit controls. Draft parameter edits apply only
when starting a fresh comparison. Any individual index or ID is inspectable;
the quick-pick list is paginated. Historical chart selection is explicitly
separate from the current citizen inspection time.

After a completed create/advance/restore batch, the page retains a full checkpoint
in memory. Cancel terminates the in-progress worker and reopens the last completed
checkpoint in a fresh worker. Download refreshes selection metadata before saving.
File import checks its size before parsing and sends the checkpoint to the worker
for validation. An invalid file leaves the existing result available. Operation
and worker-generation checks prevent stale responses from replacing a newer run.

Verified with Bun 1.4.5: `bun test test/citizen-life-view.test.js` — 6 passed,
34 assertions. Coverage includes observational rendering, unavailable legacy
history, HTML/attribute escaping, bounded retention display, correct measure
signs and units, and chart gaps for missing values. `node --check` passed for both
JavaScript modules. `git diff --check` passed. Browser verification is coordinated
by root after integrating the comparison worker and new Population state.

Lifecycle follow-up: a persisted `pageshow` reopens the last completed checkpoint
and current citizen selection after `pagehide` terminates the worker. If the first
comparison was interrupted before a checkpoint existed, it starts a fresh first
day. Generation and operation checks remain active across both events. Every
worker termination now clears readiness, including request timeouts, so a retained
checkpoint remains downloadable without querying an empty replacement worker.
The six focused rendering tests and JavaScript syntax checks pass after this fix;
root owns the actual browser Back/Forward regression check.

File-import follow-up: each file selection has a separate sequence token. Before
parsing, reporting an error, clearing the input, or requesting restore, the reader
must still match the selection, operation, worker generation, and live page.
`pagehide` and explicit destruction invalidate outstanding reads. File reading
finishes before the independently guarded restore operation starts. A stale
read therefore cannot clear a newer file selection or report an obsolete error.
Citizen age labels now use “1 year” and “N years” consistently in the list and
selected detail. The six focused tests, syntax check, and diff check still pass.
