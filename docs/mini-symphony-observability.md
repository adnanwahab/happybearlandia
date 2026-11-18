# Measuring a 25-hour Mini Symphony run

Open `/mini-symphony` on the local HappyBearLandia server. The dashboard is
read-only: it neither launches workers nor changes execution approvals.

The first measurement is **one continuous observed coordinator session**. Each
start creates a new session ID. Regular 15-second heartbeats and phase changes
show that it continued running. A gap over 60seconds, a missing event sequence,
or a restart breaks observed continuity. Missing time is never filled from the
wall clock. Laptop sleep and slow synchronous Git/GitHub commands can cause gaps;
a stale heartbeat means unobserved, not necessarily that the process died.

The 25-hour bar measures runtime, not useful coding. Read it alongside:

- **Coding time:** union of worker-active intervals, including worktree preparation
  and Codex execution. It includes model/tool waiting and does not prove useful
  edits. Two concurrent workers never turn one hour into two hours of runtime.
- **Publishing time:** commit/push/PR preparation after a worker finishes.
- **Waiting time:** no active worker. An idle coordinator can reach25hours of
  runtime while delivering no code; the dashboard explicitly identifies that.
- **Unobserved time:** heartbeat or sequence gaps, excluded from goal credit.
- **Output:** confirmed new draft-PR receipts, final task attempts, failures,
  no-change outcomes and publication errors. Imported/reused PRs are excluded.
  A PR or a zero exit is not a passing test suite or accepted implementation.
- **External interruptions/edits:** observed signals or task-file edits outside
  this runner. These may come from an operator or another automation; their
  absence cannot prove that no human helped elsewhere.

For example, a 26-hour observed run with 2hours coding and 24hours waiting reaches
the runtime threshold but is not 25hours of coding. A 10-hour run plus a restarted
15-hour run is two sessions, not one25-hour session. The dashboard reports both
runtime and coding target flags separately and preserves session history.

## Run and read the logs

Start the updated runner normally. HappyBearLandia uses `bun run symphony:mini`;
Dear Congress uses the same command from its own checkout. The HBL command no
longer uses hot reload: changing runner source should not silently restart a long
experiment. Existing running processes retain their old code; let a worker finish
before restarting to load instrumentation. No historical runtime is backfilled.

The start message prints the session ID and text-log path:

```text
<project data directory>/telemetry/sessions/<session ID>/session.log
<project data directory>/telemetry/sessions/<session ID>/events.jsonl
```

`session.log` is a readable operations timeline: task claims, board refreshes,
queue exhaustion, output activity notices, publication results and stop reasons.
`events.jsonl` is the matching version 1 measurement record with monotonic elapsed
time, wall-clock timestamps and ordered sequence numbers. Raw Codex output stays
in existing `logs/<task>.log` files and is not exposed by the dashboard. The
Download text log action exports only curated, redacted event records.

Each Codex task still has its own default one-hour timeout. That is not a one-hour
coordinator/session limit. A timed-out task is failed even if its signal handler
exits 0; a worker that ignores termination is forcibly stopped after a bounded
10-second grace period. The coordinator can then continue with other runnable
work. Keeping the machine awake and a reviewed queue available is necessary for
a long useful run; the dashboard does not invent work to keep itself busy.

## Local project sources and limits

The operator API reads explicitly configured roots from
`.hbl-private/mini-symphony-sources.json`, or a file supplied through
`HBL_MINI_SYMPHONY_SOURCES`. Relative roots are relative to the server working
directory. Without this file only the HBL root is read. Example:

```json
{"projects":[
  {"id":"happybearlandia","name":"HappyBearLandia","repository":"adnanwahab/happybearlandia","root":"."},
  {"id":"dear-congress","name":"Dear Congress","repository":"adnanwahab/dear_congress","root":"/absolute/path/to/dear_congress/.mini-symphony"}
]}
```

`GET /api/mini-symphony` returns metrics and recent curated events.
`GET /api/mini-symphony/log?project=<id>&session=<uuid>` downloads that session's
curated log. The API accepts loopback, same-origin, read-only requests only.
Requests cannot select arbitrary filesystem roots. Source paths, prompts, raw
transcripts and credentials are excluded; responses have no-store headers.

The dashboard shows the latest 10sessions from a bounded 500-folder scan and reads
at most 16 MiB per source file. Unreadable/oversized evidence is marked unavailable,
not counted as success. Logging failure stops heartbeat evidence and reports a
console diagnostic while allowing coding to continue. The session's curated
heartbeat/activity logs are small append-only files; raw worker transcripts can
still grow. Retain session records for comparisons and review disk usage before
very long runs.

Earlier state.json task totals are shown only as **legacy history**. They cannot
establish how long an old autonomous session lasted. Start collecting now, compare
longest continuous duration, coding utilization, PR output and failure reasons
across sessions, and use those observations to choose the next reliability fix.

## Rolling flight history

The runner also writes detailed, redacted records to
`telemetry/flight-recorder/<session>-<UTC-hour>-<segment>.jsonl`. Segments rotate
at the hour boundary or 1 MiB. The recorder expires complete hourly segments
once their final hour is outside the rolling 24-hour window; API reads filter
events to the exact window. This can retain an older event for less than one
hour in a segment on disk, but it is never returned after its 24-hour expiry.
Retention only unlinks recorder `.jsonl` segments. It does not touch session
summaries, task state, private logs, worktrees, Git history, PRs, or recovery
metadata. Sequence numbers resume from retained segments if a process restarts
with the same session ID; normal starts continue to receive a new session ID.

`GET /api/mini-symphony/history?project=happybearlandia&limit=100` returns
timestamped events in stable event order. An empty `events` array is not proof
of a quiet or fully observed day: `coverage.complete` is false when there are
no recorder observations. Follow `pagination.nextCursor` with
`&cursor=<value>` for the next page. The response includes the exact 24-hour
window, `hasMore`, `truncated`, and a separate coverage proof. `storageComplete`
means all retained segments were readable. `windowComplete` means timestamped
observations cover the full window without gaps greater than 60 seconds and the
latest observation is fresh within that same bound. `complete` requires both;
the response includes `coveredFrom`, `coveredTo`, observation count, largest
gap, and reason codes such as `no_flight_events`,
`recording_started_after_window_start`, `observation_gap`, `stale_heartbeat`,
`sequence_gap`, and `storage_incomplete`. `pagination.truncated` indicates
missing/corrupt storage evidence; partial wall-clock coverage is reported in the
coverage fields separately. Limits are 1–200 events per page. The endpoint is
local-only, GET-only and read-only, like the existing dashboard APIs.

Each event includes `sessionId`, `taskId`, `seq`, `phase`, `action`, `status`,
`durationMs`, `error`, and `artifactReferences`, plus UTC timestamp and schema
version. Coordinator lifecycle events, queue decisions, Git/GitHub command
categories and exit codes, Codex JSON event types/tool categories, detected test
commands, retries, publication outcomes, and operator interventions are
recorded. Command arguments, prompts, structured tool inputs, output text, raw
Codex transcripts, credentials and secret environment variables are excluded.
Free-form errors are replaced by a redacted marker; the private task log remains
the place to inspect detailed diagnostics. The dashboard links directly to this
JSON endpoint. Existing session metrics and curated text-log downloads are
unchanged. The recorder provides no historical backfill: a new install remains
incomplete until it has accumulated 24 hours of continuous observations. It
also cannot prove activity outside the instrumented coordinator; it records
what that runner observes, not unrelated operator or machine activity.


## Transformer activity report

Copy `http://localhost:3000/mini-symphony/activity?project=happybearlandia` into a local transformer to provide a current, machine-readable view of queue eligibility, exclusion reasons, recent publication/worker failures, and the latest bounded session events. The dashboard's “Open transformer activity JSON” link follows the selected project. The endpoint is GET-only and accepts local same-origin requests; it is not a public or remote API. It excludes raw Codex transcripts, issue descriptions, prompts and filesystem paths. Failure reasons are redacted and length-limited. Queue rows are capped at 1,200, recent failures at 100, and session events to the latest 80 for each of the latest 10 sessions. The report is diagnostic evidence: it suggests causes but does not mutate the queue, assign labels, retry tasks, or approve merges/releases.
