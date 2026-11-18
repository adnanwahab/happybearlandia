import path from 'node:path';
import { appendFile, mkdir, readdir, lstat, readFile, unlink } from 'node:fs/promises';
import { redactTelemetry } from './telemetry-format.js';

const DAY = 24 * 60 * 60 * 1000;
const MAX_SEGMENT_BYTES = 1024 * 1024;
const MAX_SEGMENTS = 256;
const MAX_RECORD_BYTES = 8192;
const MAX_OBSERVATION_GAP_MS = 60_000;
const safePart = value => String(value ?? '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);

function cleanText(value, max = 500) {
  if (value == null) return null;
  return redactTelemetry(String(value)).slice(0, max);
}
function cleanError(value) {
  if (value == null) return null;
  const text = cleanText(value, 500);
  // Error strings can embed prompts, tool arguments, file contents, or command
  // output. Preserve bounded machine-shaped failures and redact free-form text.
  if (/^[A-Za-z][A-Za-z0-9_.-]{0,50}(?: exited -?\d+| failed| timed out| unavailable)?$/.test(text)) return text;
  return '[redacted error detail]';
}
function safeArtifacts(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const ref = typeof item.path === 'string' ? item.path.replaceAll('\\', '/') : '';
    const url = typeof item.url === 'string' && /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+$/.test(item.url) ? item.url : null;
    if (!url && (!ref || ref.startsWith('/') || ref.split('/').includes('..'))) return [];
    const artifact = { kind: safePart(item.kind || 'file'), ...(url ? { url } : { path: ref.slice(0, 240) }) };
    if (Number.isSafeInteger(item.bytes) && item.bytes >= 0) artifact.bytes = item.bytes;
    if (typeof item.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(item.sha256)) artifact.sha256 = item.sha256;
    return [artifact];
  });
}
function cleanDetails(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const allowed = ['operation', 'tool', 'eventType', 'attempt', 'exitCode', 'code', 'signal', 'bytes', 'reasonCode', 'decision', 'count', 'retryInMs', 'runnable', 'disabled', 'terminal', 'priorAttempts', 'running', 'status', 'reused', 'targetHours', 'timeoutMs', 'workers', 'passed', 'removed'];
  return Object.fromEntries(allowed.filter(k => value[k] !== undefined).slice(0, 12).map(k => {
    const v = value[k];
    return [k, typeof v === 'string' ? cleanText(v, 120) : typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'boolean' ? v : null];
  }));
}
function sortKey(e) { return `${e.timestamp}\0${e.sessionId}\0${String(e.seq).padStart(16, '0')}`; }
function encodeCursor(key) { return Buffer.from(key).toString('base64url'); }
function decodeCursor(value) {
  try {
    const text = Buffer.from(value, 'base64url').toString();
    return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\0[0-9a-f-]{36}\0\d{16}$/i.test(text) ? text : null;
  } catch { return null; }
}

export async function createFlightRecorder({ root, sessionId, now = () => Date.now(), maxSegmentBytes = MAX_SEGMENT_BYTES, retentionMs = DAY, onError = () => {} }) {
  const dir = path.join(root, 'telemetry', 'flight-recorder');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  let seq = await lastSequence(dir, sessionId);
  let writes = Promise.resolve(), closed = false;
  const purge = () => expireFlightSegments(dir, { now: now(), retentionMs }).catch(error => onError(`Flight recorder retention failed: ${cleanText(error, 200)}`));
  await purge();
  const timer = setInterval(() => { void purge(); }, 15 * 60 * 1000); timer.unref?.();
  async function record({ taskId = null, phase = 'coordinator', action, status = 'observed', durationMs = null, error = null, artifacts = [], details = {} }) {
    if (closed) return;
    const timestamp = new Date(now()).toISOString();
    const record = {
      schemaVersion: 1, timestamp, sessionId, taskId: taskId ? safePart(taskId) : null,
      seq: seq++, phase: safePart(phase), action: safePart(action), status: safePart(status),
      durationMs: Number.isFinite(durationMs) && durationMs >= 0 ? Math.round(durationMs) : null,
      error: cleanError(error), artifactReferences: safeArtifacts(artifacts), details: cleanDetails(details),
    };
    let line = JSON.stringify(record) + '\n';
    if (Buffer.byteLength(line) > MAX_RECORD_BYTES) {
      record.error = record.error?.slice(0, 160) ?? null;
      record.details = {};
      line = JSON.stringify(record) + '\n';
    }
    const write = writes.then(async () => {
      const hour = timestamp.slice(0, 13).replaceAll(':', '');
      const prefix = `${safePart(sessionId)}-${hour}-`;
      let candidates = (await readdir(dir)).filter(n => n.startsWith(prefix) && n.endsWith('.jsonl')).sort();
      let file = candidates.at(-1);
      if (!file || (await lstat(path.join(dir, file))).size + Buffer.byteLength(line) > maxSegmentBytes) {
        const index = candidates.length ? Number(candidates.at(-1).match(/-(\d+)\.jsonl$/)?.[1] ?? 0) + 1 : 0;
        file = `${prefix}${String(index).padStart(3, '0')}.jsonl`;
      }
      await appendFile(path.join(dir, file), line, { mode: 0o600 });
      await purge();
    });
    writes = write.catch(error => { onError(`Mini Symphony flight recorder write failed: ${cleanText(error, 200)}`); });
    await writes;
  }
  return { dir, sessionId, record, flush: () => writes, async close() { if (closed) return; clearInterval(timer); await writes; closed = true; } };
}

async function lastSequence(dir, sessionId) {
  let max = -1;
  for (const name of (await readdir(dir)).filter(n => n.startsWith(`${safePart(sessionId)}-`) && n.endsWith('.jsonl')).sort()) {
    try {
      const info = await lstat(path.join(dir, name)); if (!info.isFile() || info.isSymbolicLink() || info.size > MAX_SEGMENT_BYTES * 2) continue;
      const lines = (await readFile(path.join(dir, name), 'utf8')).trimEnd().split('\n');
      for (const line of lines) { try { const row = JSON.parse(line); if (row.sessionId === sessionId && Number.isSafeInteger(row.seq)) max = Math.max(max, row.seq); } catch {} }
    } catch {}
  }
  return max + 1;
}

export async function expireFlightSegments(dir, { now = Date.now(), retentionMs = DAY } = {}) {
  const cutoff = now - retentionMs;
  let removed = 0;
  for (const name of await readdir(dir)) {
    const match = name.match(/^[a-zA-Z0-9._-]+-(\d{4}-\d{2}-\d{2}T\d{2})-(\d{3})\.jsonl$/);
    if (!match) continue;
    const file = path.join(dir, name), info = await lstat(file);
    const segmentEnd = Date.parse(`${match[1]}:00:00Z`) + 60 * 60 * 1000;
    if (Number.isFinite(segmentEnd) && info.isFile() && !info.isSymbolicLink() && segmentEnd <= cutoff) { await unlink(file); removed++; }
  }
  return removed;
}

export async function readFlightHistory(root, { now = Date.now(), limit = 100, cursor = null, retentionMs = DAY, maxObservationGapMs = MAX_OBSERVATION_GAP_MS } = {}) {
  const dir = path.join(root, 'telemetry', 'flight-recorder');
  limit = Math.max(1, Math.min(200, Number.isInteger(limit) ? limit : 100));
  const from = now - retentionMs, after = cursor ? decodeCursor(cursor) : null;
  if (cursor && !after) throw new Error('Invalid pagination cursor');
  const result = [], observations = [];
  let scannedSegments = 0, skippedSegments = 0, truncated = false;
  let names;
  try { names = (await readdir(dir)).filter(n => n.endsWith('.jsonl')).sort(); }
  catch (error) { if (error.code === 'ENOENT') names = []; else throw error; }
  if (names.length > MAX_SEGMENTS) { names = names.slice(-MAX_SEGMENTS); truncated = true; }
  for (const name of names) {
    try {
      const file = path.join(dir, name), info = await lstat(file);
      if (!info.isFile() || info.isSymbolicLink() || info.size > MAX_SEGMENT_BYTES * 2) { skippedSegments++; truncated = true; continue; }
      scannedSegments++;
      const text = await readFile(file, 'utf8');
      for (const line of text.split('\n')) {
        if (!line) continue;
        try {
          const event = JSON.parse(line), time = Date.parse(event.timestamp);
          if (event.schemaVersion !== 1 || !Number.isFinite(time) || time > now || typeof event.sessionId !== 'string' || !Number.isSafeInteger(event.seq)) { skippedSegments++; truncated = true; continue; }
          if (time < from - maxObservationGapMs) continue;
          const key = sortKey(event);
          observations.push({ ...event, _time: time });
          if (time >= from && (!after || key > after)) result.push({ ...event, _key: key });
        } catch { skippedSegments++; truncated = true; }
      }
    } catch { skippedSegments++; truncated = true; }
  }
  result.sort((a, b) => a._key.localeCompare(b._key));
  observations.sort((a, b) => a._time - b._time || a.sessionId.localeCompare(b.sessionId) || a.seq - b.seq);
  const lastBySession = new Map();
  for (const event of observations) {
    const previous = lastBySession.get(event.sessionId);
    if (previous !== undefined && event.seq !== previous + 1) truncated = true;
    lastBySession.set(event.sessionId, event.seq);
  }
  const storageComplete = !truncated;
  const coverage = calculateCoverage(observations, { from, now, maxObservationGapMs, storageComplete });
  const hasMore = result.length > limit, page = result.slice(0, limit), nextCursor = hasMore && page.length ? encodeCursor(page.at(-1)._key) : null;
  return {
    schemaVersion: 1, window: { from: new Date(from).toISOString(), to: new Date(now).toISOString(), hours: retentionMs / 3600000 },
    events: page.map(({ _key, ...event }) => event),
    pagination: { limit, nextCursor, hasMore, truncated },
    coverage: { ...coverage, scannedSegments, skippedSegments, truncated, storageComplete, complete: coverage.complete && storageComplete },
  };
}

function calculateCoverage(events, { from, now, maxObservationGapMs, storageComplete }) {
  const gaps = [], reasonCodes = new Set();
  const addGap = (start, end, reason) => {
    reasonCodes.add(reason);
    if (end <= start) return;
    if (gaps.length < 100) gaps.push({ from: new Date(start).toISOString(), to: new Date(end).toISOString(), reason });
  };
  if (!events.length) {
    addGap(from, now, 'no_flight_events');
    return { available: false, windowComplete: false, complete: false, coveredFrom: null, coveredTo: null,
      observationCount: 0, maxObservationGapMs: null, maxAllowedGapMs: maxObservationGapMs, tailFreshMs: null, gaps, reasonCodes:['no_flight_events'], reason: 'no_flight_events' };
  }
  const first = events[0]._time, last = events.at(-1)._time;
  if (first > from) addGap(from, first, 'recording_started_after_window_start');
  let largestGap = 0;
  for (let i = 1; i < events.length; i++) {
    const previous = events[i - 1], current = events[i], delta = current._time - previous._time;
    largestGap = Math.max(largestGap, delta);
    if (delta > maxObservationGapMs) addGap(previous._time + maxObservationGapMs, current._time, 'observation_gap');
    if (previous.sessionId === current.sessionId && current.seq !== previous.seq + 1) addGap(previous._time, current._time, 'sequence_gap');
  }
  if (last < now - maxObservationGapMs) addGap(last + maxObservationGapMs, now, 'stale_heartbeat');
  if (!storageComplete) reasonCodes.add('storage_incomplete');
  const windowComplete = first <= from && last >= now - maxObservationGapMs && reasonCodes.size === 0;
  return { available: true, windowComplete, complete: windowComplete && storageComplete,
    coveredFrom: new Date(Math.max(from, first)).toISOString(), coveredTo: new Date(Math.min(now, last)).toISOString(),
    observationCount: events.length, maxObservationGapMs: largestGap, maxAllowedGapMs: maxObservationGapMs,
    tailFreshMs: Math.max(0, now - last), gaps, reasonCodes:[...reasonCodes], reason: windowComplete && storageComplete ? null : [...reasonCodes][0] ?? 'recording_started_after_window_start' };
}
