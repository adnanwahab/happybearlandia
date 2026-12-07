import { createParallelCompute, VERSION } from '../../world/parallel/index.js';
import { OPERATIONS, FIXTURE_VERSION, makeFixture, executeFixture, toJSON } from '../../world/parallel/fixtures.js';
import { verifyPrimitives } from '../../world/parallel/verify.js';

const $ = id => document.getElementById(id);
const canvas = $('output-canvas'), context = canvas.getContext('2d');
const format = new Intl.NumberFormat('en-US');
let engine = null, operation = OPERATIONS[0], fixture = null, lastRun = null, busy = false, connecting = 0;
const ids = ['backend', 'count', 'seed', 'amount', 'run', 'run-all', 'verify'];
const buttons = new Map(), checkCards = new Map();

for (const [i, item] of OPERATIONS.entries()) {
  const button = document.createElement('button');
  button.className = 'algorithm'; button.type = 'button';
  button.dataset.operation = item.id;
  button.setAttribute('aria-pressed', String(i === 0));
  const number = document.createElement('span'), name = document.createElement('span'), arrow = document.createElement('span');
  number.className = 'number'; number.textContent = String(i + 1).padStart(2, '0');
  name.textContent = item.name; arrow.className = 'arrow'; arrow.textContent = '↗'; arrow.setAttribute('aria-hidden', 'true');
  button.append(number, name, arrow);
  button.addEventListener('click', () => { if (!busy) { operation = item; updateSelection(); runSelected(); } });
  $('algorithm-list').append(button); buttons.set(item.id, button);
  const card = document.createElement('div'), title = document.createElement('strong'), state = document.createElement('span');
  card.className = 'check-card'; card.dataset.state = 'pending'; card.dataset.check = item.id;
  title.textContent = item.name; state.textContent = 'Not checked'; card.append(title, state);
  $('verification-grid').append(card); checkCards.set(item.id, card);
}
$('version').textContent = VERSION;

function setBusy(value) {
  busy = value;
  ids.forEach(id => { $(id).disabled = value; });
  buttons.forEach(button => { button.disabled = value; });
  $('export').disabled = value || !lastRun;
  if (!value) {
    $('run-all').disabled = !engine;
    $('verify').disabled = !engine;
    $('amount').disabled = !['map', 'stencil', 'compaction', 'graph'].includes(operation.id);
  }
}

function settings() {
  const seedText = $('seed').value.trim();
  if (!seedText) throw new RangeError('Enter a seed between 0 and 4,294,967,295.');
  const count = Number($('count').value), seed = Number(seedText);
  return { count, seed, amount: Number($('amount').value) };
}

function updateSelection() {
  const i = OPERATIONS.indexOf(operation);
  buttons.forEach((button, id) => button.setAttribute('aria-pressed', String(id === operation.id)));
  $('operation-label').textContent = `${String(i + 1).padStart(2, '0')} / ${operation.name.toUpperCase()}`;
  $('experiment-title').textContent = operation.title;
  $('experiment-subtitle').textContent = operation.subtitle;
  $('use-copy').textContent = operation.use;
  $('run').textContent = `Run ${operation.id === 'reduction' ? 'reduction' : operation.name.split(' / ')[0].toLowerCase()} ↗`;
  const labels = { map: 'Transform strength', stencil: 'Diffusion steps', compaction: 'Selection threshold', graph: 'Traversal depth' };
  const labelText = $('amount-label').firstChild;
  labelText.textContent = `${labels[operation.id] || 'Uses the full input'} `;
  updateAmount();
  $('code-example').textContent = examples()[operation.id];
  $('amount').disabled = busy || !labels[operation.id];
}

function updateAmount() {
  const value = Number($('amount').value);
  $('amount-value').textContent = operation.id === 'stencil' ? `${Math.round(1 + value / 100 * 63)} steps`
    : operation.id === 'graph' ? `${Math.round(value / 100 * 30)} hops` : `${value}%`;
}

function examples() {
  const head = "import { createParallelCompute }\n  from '/world/parallel/index.js';\nconst engine = await createParallelCompute();\n";
  return {
    map: head + 'const next = await engine.map(values,\n  { scale: 1.25, bias: 0.075 });',
    stencil: head + 'const next = await engine.stencil2d(field, width, height,\n  { diffusion: 0.2, steps: 32, boundary: "clamp" });',
    reduction: head + 'const total = await engine.reduce(values);\nconst peak = await engine.reduce(values, { op: "max" });',
    histogram: head + 'const counts = await engine.histogram(values,\n  { bins: 16, min: 0, max: 1 });',
    scan: head + 'const offsets = await engine.scan(counts);\n// Exclusive uint32 prefix sums.',
    compaction: head + 'const { values: selected, indices, count } =\n  await engine.compact(values, flags);',
    spatial: head + 'const cells = await engine.spatialBins(positions,\n  { width: 16, height: 16, cellSize: 1 });\nconst sorted = await engine.sortKeys(keys);',
    graph: head + 'const hops = await engine.traverseGraph(\n  { offsets, edges }, [source], { maxDepth: 30 });',
  };
}

function fail(error) {
  $('run-status').textContent = error instanceof Error ? error.message : String(error);
  $('run-status').classList.add('fail');
}

function markStale() {
  lastRun = null; $('export').disabled = true; updateAmount();
  $('run-status').classList.remove('fail');
  $('run-status').textContent = 'Inputs changed. Run again to compute a new result.';
  $('elapsed').textContent = '—';
}

async function connect() {
  const ticket = ++connecting;
  setBusy(true); lastRun = null; engine?.dispose(); engine = null;
  $('engine-name').textContent = 'Connecting…'; $('engine-note').textContent = 'Preparing the selected engine.';
  $('run-status').classList.remove('fail');
  for (const card of checkCards.values()) { card.dataset.state = 'pending'; card.lastChild.textContent = 'Not checked'; }
  $('verification-summary').textContent = 'Run independent fixtures and cross-workgroup checks on the selected engine.';
  delete $('verification-summary').dataset.result;
  $('verification-details').replaceChildren(Object.assign(document.createElement('li'), { textContent: 'No checks have run on this engine.' }));
  try {
    const next = await createParallelCompute({ backend: $('backend').value });
    if (ticket !== connecting) { next.dispose(); return; }
    engine = next;
    $('engine-name').textContent = engine.backend === 'webgpu' ? 'WebGPU compute active' : 'CPU reference active';
    $('engine-dot').style.background = engine.backend === 'webgpu' ? '#b9ed88' : '#ffc28d';
    $('engine-note').textContent = engine.fallbackReason ? `WebGPU unavailable. ${engine.fallbackReason}` : engine.backend === 'webgpu' ? 'Actual compute shaders. Results are read back for inspection.' : 'The same contracts, executed in JavaScript.';
    $('verify').textContent = engine.backend === 'webgpu' ? 'Check GPU against fixtures' : 'Check CPU reference';
    setBusy(false); await runSelected();
  } catch (error) {
    $('engine-name').textContent = 'Engine unavailable';
    $('engine-note').textContent = 'Choose CPU reference to explore the algorithms, or retry WebGPU.';
    $('engine-dot').style.background = '#ffb8a5';
    fail(error); setBusy(false); $('run').textContent = 'Retry engine';
  }
}

async function compute(id, currentFixture, config) {
  const start = performance.now();
  const result = await executeFixture(engine, id, currentFixture, config.amount);
  return { operation: id, backend: engine.backend, modelVersion: VERSION, fixtureVersion: FIXTURE_VERSION, seed: config.seed,
    inputCount: config.count, amount: config.amount, elapsedMs: performance.now() - start,
    timingScope: 'validation + upload + compute + readback; drawing excluded; first use includes pipeline compilation', result };
}

async function runSelected() {
  if (busy) return;
  if (!engine) return connect();
  setBusy(true); lastRun = null; $('export').disabled = true;
  $('run-status').classList.remove('fail'); $('run-status').textContent = `Running ${operation.name.toLowerCase()}…`;
  try {
    const config = settings(); fixture = makeFixture(config.count, config.seed);
    const result = await compute(operation.id, fixture, config);
    lastRun = result; showResult(result);
  } catch (error) { fail(error); }
  finally { setBusy(false); }
}

async function runAll() {
  if (busy || !engine) return;
  setBusy(true); lastRun = null;
  $('run-status').classList.remove('fail');
  try {
    const config = settings(); fixture = makeFixture(config.count, config.seed);
    const runs = [];
    for (const item of OPERATIONS) {
      $('run-status').textContent = `Running ${runs.length + 1}/8: ${item.name}…`;
      runs.push(await compute(item.id, fixture, config));
    }
    lastRun = runs.find(run => run.operation === operation.id);
    lastRun.batchTimings = runs.map(({ operation: name, elapsedMs }) => ({ operation: name, elapsedMs }));
    showResult(lastRun);
    $('run-status').textContent = `All eight workloads completed on ${engine.backend === 'webgpu' ? 'WebGPU' : 'the CPU reference'}. Total wall time: ${runs.reduce((sum, run) => sum + run.elapsedMs, 0).toFixed(2)} ms. Select a pattern to inspect it.`;
  } catch (error) { fail(error); }
  finally { setBusy(false); }
}

function resultDescription(run) {
  const r = run.result;
  switch (run.operation) {
    case 'reduction': return ['Total / sum', r.sum.toFixed(3)];
    case 'compaction': return ['Selected records', `${format.format(r.count)} / ${format.format(run.inputCount)}`];
    case 'spatial': return ['Occupied cells', String(r.counts.filter(n => n > 0).length) + ' / 256'];
    case 'graph': return ['Reached nodes', `${r.filter(n => n !== 0xffffffff).length} / ${r.length}`];
    case 'stencil': return ['Grid cells', `${fixture.side} × ${fixture.side}`];
    case 'histogram': return ['Counted records', format.format(r.reduce((a, b) => a + b, 0))];
    case 'scan': return ['Final offset', format.format(r.at(-1) || 0)];
    default: return ['Output records', format.format(r.length)];
  }
}

function preview(value) {
  if (ArrayBuffer.isView(value)) return { length: value.length, first: Array.from(value.slice(0, 20)).map(v => Number.isInteger(v) ? v : Number(v.toFixed(6))) };
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, val]) => [key, preview(val)]));
  return value;
}

function showResult(run) {
  const [label, count] = resultDescription(run);
  $('elapsed').textContent = `${run.elapsedMs.toFixed(2)} ms`;
  $('result-label').textContent = label; $('result-count').textContent = count;
  $('output-preview').textContent = JSON.stringify(preview(run.result), null, 2);
  $('run-status').textContent = `${operation.name} completed on ${run.backend === 'webgpu' ? 'WebGPU' : 'the CPU reference'} · seed ${run.seed}.`;
  $('visual-caption').textContent = `${operation.input} → ${operation.output}`;
  $('sample-note').textContent = run.operation === 'graph' ? '144 nodes · directed edges' : run.operation === 'spatial' ? `First ${Math.min(2048, run.inputCount).toLocaleString()} positions` : run.operation === 'map' || run.operation === 'scan' || run.operation === 'compaction' ? 'Sampled display · full output available in export' : 'Complete result field';
  canvas.setAttribute('aria-label', `${operation.name}: ${label} ${count}. ${operation.subtitle}`);
  draw();
}

function draw() {
  if (!context) { $('sample-note').textContent = 'Canvas unavailable. Inspect the numeric output below.'; return; }
  const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight), dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const ctx = context; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0e161b'; ctx.fillRect(0, 0, width, height);
  ctx.font = '11px system-ui'; ctx.fillStyle = '#b0bebf';
  if (!lastRun || !fixture) { ctx.fillText('Preparing a seeded experiment…', 22, 35); return; }
  const r = lastRun.result, pad = 22, plotW = width - pad * 2, plotH = height - 55;
  const label = (text, x, y, color = '#b0bebf') => { ctx.fillStyle = color; ctx.font = '11px system-ui'; ctx.fillText(text, x, y); };
  const color = (t, blue = false) => { const k = Math.max(0, Math.min(1, t)); return blue ? `hsl(${220 - 45 * k} 68% ${14 + k * 61}%)` : `hsl(${155 - 65 * k} 64% ${14 + k * 58}%)`; };
  function field(data, side, x, y, w, h, max = 1) {
    const cellW = w / side, cellH = h / Math.ceil(data.length / side);
    for (let i = 0; i < data.length; i++) { ctx.fillStyle = color(data[i] / max, true); ctx.fillRect(x + i % side * cellW, y + Math.floor(i / side) * cellH, cellW + 0.3, cellH + 0.3); }
  }
  function bars(data, x, y, w, h, max, fill = '#b9ed88', count = 80) {
    const n = Math.min(count, data.length), step = w / Math.max(n, 1);
    for (let i = 0; i < n; i++) { const value = data[Math.min(data.length - 1, Math.floor(i * data.length / n))]; const v = Math.max(0, value / Math.max(max, 0.00001)); ctx.fillStyle = fill; ctx.fillRect(x + i * step, y + h - v * h, Math.max(1, step - 2), v * h); }
  }
  switch (lastRun.operation) {
    case 'map': {
      const h = (plotH - 32) / 2;
      label('INPUT  /  value range 0–1', pad, 20); bars(fixture.values, pad, 30, plotW, h, 2.2, '#526b78');
      label('OUTPUT  /  same scale 0–2.2', pad, 48 + h); bars(r, pad, 57 + h, plotW, h, 2.2);
      break;
    }
    case 'stencil': {
      const gap = 18, w = (plotW - gap) / 2, h = Math.min(plotH, w);
      label('INITIAL FIELD', pad, 19); label('AFTER DIFFUSION', pad + w + gap, 19);
      field(fixture.field, fixture.side, pad, 32, w, h); field(r, fixture.side, pad + w + gap, 32, w, h);
      label('Fixed color scale: 0 → 1', pad, height - 13); break;
    }
    case 'reduction': {
      bars(fixture.values, pad, 30, plotW * 0.58, plotH, 1, '#526b78', 64);
      label('INPUT VALUES', pad, 19);
      ctx.strokeStyle = '#50666d'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(width * 0.64, height * 0.5); ctx.lineTo(width * 0.71, height * 0.5); ctx.stroke();
      const values = [['SUM', r.sum.toFixed(2)], ['MIN', r.min.toFixed(4)], ['MAX', r.max.toFixed(4)]];
      for (const [i, [name, value]] of values.entries()) { label(name, width * 0.75, 48 + i * 78); ctx.font = `${width < 450 ? 18 : 26}px system-ui`; ctx.fillStyle = '#c3b0ff'; ctx.fillText(value, width * 0.75, 77 + i * 78); }
      break;
    }
    case 'histogram': {
      label('COUNT PER INTERVAL', pad, 19); bars(r, pad, 35, plotW, plotH - 20, Math.max(...r) * 1.1, '#ffc28d', 16);
      for (let i = 0; i < 16; i++) { const x = pad + (i + 0.5) * plotW / 16; ctx.textAlign = 'center'; if (width > 500 || i % 4 === 0) label(String(r[i]), x, 28 + plotH - 20 - (r[i] / (Math.max(...r) * 1.1)) * (plotH - 20)); }
      ctx.textAlign = 'left'; label('0', pad, height - 12); ctx.textAlign = 'right'; label('Value → 1', width - pad, height - 12); ctx.textAlign = 'left'; break;
    }
    case 'scan': {
      label('EXCLUSIVE OFFSET BY INPUT POSITION', pad, 19);
      const max = Math.max(1, r.at(-1)); ctx.strokeStyle = '#b9ed88'; ctx.lineWidth = 2; ctx.beginPath();
      const n = Math.min(500, r.length);
      for (let i = 0; i < n; i++) { const j = Math.floor(i / Math.max(1, n - 1) * (r.length - 1)); const x = pad + i / Math.max(1, n - 1) * plotW, y = 35 + plotH - r[j] / max * plotH; if (i === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y); } ctx.stroke();
      label(`0 → ${format.format(r.at(-1) || 0)} final exclusive offset`, pad, height - 10); break;
    }
    case 'compaction': {
      const n = Math.min(160, fixture.values.length), columns = width < 450 ? 20 : 32, cell = Math.min(14, plotW / columns), threshold = lastRun.amount / 100;
      label('INPUT  /  selected values glow', pad, 19);
      for (let i = 0; i < n; i++) { ctx.fillStyle = fixture.values[i] >= threshold ? '#ffc28d' : '#34454e'; ctx.fillRect(pad + i % columns * cell, 35 + Math.floor(i / columns) * cell, cell - 3, cell - 3); }
      label('PACKED OUTPUT  /  original order retained', pad, height * 0.57);
      for (let i = 0; i < Math.min(n, r.count); i++) { ctx.fillStyle = '#ffc28d'; ctx.fillRect(pad + i % columns * cell, height * 0.62 + Math.floor(i / columns) * cell, cell - 3, cell - 3); }
      break;
    }
    case 'spatial': {
      const size = Math.min(plotW, plotH), x0 = (width - size) / 2, y0 = 25, cell = size / 16, max = Math.max(...r.counts);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { ctx.fillStyle = color(r.counts[y * 16 + x] / max * 0.55, true); ctx.fillRect(x0+x*cell,y0+y*cell,cell-1,cell-1); }
      ctx.fillStyle = '#d3f7f4';
      for (let i = 0; i < Math.min(2048, fixture.count); i++) { ctx.beginPath(); ctx.arc(x0+fixture.positions[i*2]/16*size,y0+fixture.positions[i*2+1]/16*size,1.2,0,Math.PI*2); ctx.fill(); }
      label('Cell shade = occupancy · points retain original IDs', pad, height - 11); break;
    }
    case 'graph': {
      const s = fixture.graphSide, cellX = plotW / s, cellY = plotH / s, pos = i => [pad + (i%s+.5)*cellX, 30+(Math.floor(i/s)+.5)*cellY];
      ctx.strokeStyle = '#293e49'; ctx.lineWidth = 1;
      for (let i = 0; i < r.length; i++) for (let e = fixture.graph.offsets[i]; e < fixture.graph.offsets[i+1]; e++) { const a=pos(i),b=pos(fixture.graph.edges[e]); ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke(); }
      for (let i = 0; i < r.length; i++) { const [x,y] = pos(i); ctx.fillStyle = r[i] === 0xffffffff ? '#3a4b54' : color(1-r[i]/35);ctx.beginPath();ctx.arc(x,y,Math.min(cellX,cellY)*.25,0,Math.PI*2);ctx.fill(); }
      label('SOURCE', pad, 17, '#b9ed88'); label('Unreached = gray · distance = unweighted hops', pad, height - 10); break;
    }
  }
}

$('run').addEventListener('click', runSelected);
$('run-all').addEventListener('click', runAll);
$('backend').addEventListener('change', connect);
$('amount').addEventListener('input', markStale);
$('count').addEventListener('change', markStale);
$('seed').addEventListener('input', markStale);
$('verify').addEventListener('click', async () => {
  if (busy || !engine) return;
  setBusy(true); $('verification-details').replaceChildren();
  delete $('verification-summary').dataset.result;
  const groups = new Map();
  try {
    const report = await verifyPrimitives(engine, (row, completed, total) => {
      const rows = groups.get(row.group) || []; rows.push(row); groups.set(row.group, rows);
      const card = checkCards.get(row.group), passed = rows.every(r => r.passed);
      card.dataset.state = passed ? 'passed' : 'failed';
      card.lastChild.textContent = passed ? `${rows.length} checks passed` : 'Check failed';
      const li = document.createElement('li'); li.textContent = `${row.passed ? 'PASS' : 'FAIL'} · ${row.name}${row.error ? ': '+row.error : ''}`;
      if (!row.passed) li.className = 'fail'; $('verification-details').append(li);
      $('verification-summary').textContent = `${completed}/${total} checks completed on ${engine.backend}.`;
    });
    $('verification-summary').textContent = `${report.passed ? 'All' : 'Some'} ${report.count} checks ${report.passed ? 'passed' : 'completed with failures'} on ${report.backend === 'webgpu' ? 'WebGPU' : 'the CPU reference'}. Integer outputs are exact; floating outputs use explicit tolerances.`;
    $('verification-summary').dataset.result = report.passed ? 'passed' : 'failed';
  } catch (error) { $('verification-summary').textContent = `Checks stopped: ${error.message}`; $('verification-summary').dataset.result = 'failed'; }
  finally { setBusy(false); }
});
$('export').addEventListener('click', () => {
  if (!lastRun) return;
  const receipt = { ...lastRun, source: 'seeded synthetic numerical fixture', input: { values: fixture.values, counts: fixture.counts, positions: fixture.positions, field: fixture.field, side: fixture.side, graph: fixture.graph }, result: lastRun.result };
  const url = URL.createObjectURL(new Blob([JSON.stringify(toJSON(receipt), null, 2)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = `parallel-${lastRun.operation}-seed-${lastRun.seed}.json`; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
new ResizeObserver(draw).observe(canvas);
window.addEventListener('pagehide', event => { if (!event.persisted) { connecting++; engine?.dispose(); engine = null; } });
updateSelection();
connect();
