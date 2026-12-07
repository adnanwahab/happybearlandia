import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createParallelCompute, VERSION, reference } from '../world/parallel/index.js';
import { OPERATIONS, makeFixture, executeFixture, toJSON } from '../world/parallel/fixtures.js';
import { compareResults, verifyPrimitives } from '../world/parallel/verify.js';

test('CPU facade exposes the shared async contract and enforces disposal', async () => {
  const engine = await createParallelCompute({ backend: 'cpu' });
  assert.equal(engine.backend, 'cpu');
  assert.equal(engine.version, VERSION);
  assert.equal(engine.fallbackReason, null);
  const pending = engine.map([1, 2], { scale: 2, bias: 1 });
  assert.ok(pending instanceof Promise);
  assert.deepEqual(await pending, new Float32Array([3, 5]));
  engine.dispose(); engine.dispose();
  await assert.rejects(engine.map([]), /disposed/i);
  await assert.rejects(createParallelCompute({ backend: 'pretend-gpu' }), /backend/);
});

test('unavailable WebGPU falls back only when automatic mode permits it', async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  try {
    const automatic = await createParallelCompute();
    assert.equal(automatic.backend, 'cpu');
    assert.match(automatic.fallbackReason, /WebGPU is unavailable/);
    automatic.dispose();
    await assert.rejects(createParallelCompute({ backend: 'webgpu' }), /WebGPU is unavailable/);
    await assert.rejects(createParallelCompute({ backend: 'auto', device: {} }), /GPUDevice/);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'navigator', previous);
    else delete globalThis.navigator;
  }
});

test('seeded fixtures are reproducible, bounded, and do not change authored network topology', () => {
  const a = makeFixture(256, 42), b = makeFixture(256, 42), c = makeFixture(256, 43);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.values, c.values);
  assert.deepEqual(a.graph, c.graph);
  assert.equal(a.field.length, a.side ** 2);
  assert.equal(makeFixture(65536, 42).field.length, 128 ** 2);
  assert.equal(a.graph.offsets.length, 145);
  for (const args of [[0, 42], [65537, 42], [256, -1], [256, 1.5]]) assert.throws(() => makeFixture(...args), RangeError);
});

test('all eight playground workloads compose with expected conservation and identity properties', async () => {
  const engine = await createParallelCompute({ backend: 'cpu' });
  const fixture = makeFixture(257, 42);
  try {
    const results = new Map();
    for (const { id } of OPERATIONS) results.set(id, await executeFixture(engine, id, fixture));
    assert.equal(results.size, 8);
    assert.equal(results.get('map').length, 257);
    assert.ok(Math.abs(results.get('map')[0] - (fixture.values[0] * 1.25 + 0.075)) < 1e-6);
    const sum = values => Array.from(values).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum(results.get('stencil')) - sum(fixture.field)) < 1e-4);
    assert.ok(Math.abs(results.get('reduction').sum - sum(fixture.values)) < 1e-4);
    assert.equal(sum(results.get('histogram')), fixture.count);
    const offsets = results.get('scan');
    assert.equal(offsets.at(-1) + fixture.counts.at(-1), sum(fixture.counts));
    const compact = results.get('compaction');
    assert.deepEqual(Array.from(compact.indices), Array.from(fixture.values.keys()).filter(i => fixture.values[i] >= 0.5));
    assert.deepEqual(compact.values, Float32Array.from(compact.indices, i => fixture.values[i]));
    const spatial = results.get('spatial');
    assert.equal(sum(spatial.counts), fixture.count);
    assert.equal(spatial.offsets.at(-1), fixture.count);
    assert.deepEqual(spatial.indices, spatial.sortedIndices);
    assert.deepEqual(spatial.sortedKeys, Uint32Array.from(spatial.indices, i => spatial.cellIds[i]));
    assert.equal(results.get('graph')[0], 0);
    assert.equal(results.get('graph')[11], 15, 'the wall forces a four-hop detour');
    await assert.rejects(executeFixture(engine, 'unknown', fixture), /Unknown operation/);
  } finally { engine.dispose(); }
});

test('every displayed verification category passes independent and cross-workgroup fixtures', async () => {
  const engine = await createParallelCompute({ backend: 'cpu' });
  const progress = [];
  try {
    const report = await verifyPrimitives(engine, (row, completed, total) => progress.push({ row, completed, total }));
    assert.equal(report.passed, true, JSON.stringify(report.rows.filter(row => !row.passed)));
    assert.equal(report.count, 38);
    assert.equal(progress.at(-1).completed, report.count);
    assert.deepEqual([...new Set(report.rows.map(row => row.group))].sort(), OPERATIONS.map(item => item.id).sort());
  } finally { engine.dispose(); }
});

test('verification rejects broken wrapped boundaries, integer offsets, and global indexing', async () => {
  const engine = await createParallelCompute({ backend: 'cpu' });
  const faulty = {
    ...engine,
    stencil2d: (...args) => engine.stencil2d(args[0], args[1], args[2], { ...args[3], boundary: 'clamp' }),
    scan: values => engine.scan(values).then(result => { if (result.length > 64) result[64]++; return result; }),
    compact: (values, flags) => engine.compact(values.slice(0, 64), flags.slice(0, 64)),
  };
  try {
    const report = await verifyPrimitives(faulty);
    assert.equal(report.passed, false);
    for (const group of ['stencil', 'scan', 'compaction']) assert.ok(report.rows.some(row => row.group === group && !row.passed), group);
    assert.match(compareResults(new Uint32Array([1000001]), new Uint32Array([1000000])), /expected/);
    assert.equal(compareResults(new Float32Array([1.000001]), new Float32Array([1])), null);
  } finally { engine.dispose(); }
});

test('JSON export preserves arrays, all output records, and exceptional scalar values', () => {
  const receipt = {
    batchTimings: [{ operation: 'scan', elapsedMs: 1 }],
    result: { values: new Float32Array([1, Infinity, -Infinity, NaN]), indices: new Uint32Array([0, 2, 3, 5]) },
  };
  const restored = JSON.parse(JSON.stringify(toJSON(receipt)));
  assert.ok(Array.isArray(restored.batchTimings));
  assert.deepEqual(restored.result.values, [1, 'Infinity', '-Infinity', 'NaN']);
  assert.deepEqual(restored.result.indices, [0, 2, 3, 5]);
});

test('the integrated experience is reachable from homepage, universe directory, and Compute Lab', () => {
  const root = new URL('../', import.meta.url);
  const read = name => readFileSync(new URL(name, root), 'utf8');
  for (const path of ['index.html', 'world/universe/registry.js', 'tools/webgpu/index.html']) {
    assert.match(read(path), /parallel-algorithms\.html/, path);
  }
  const page = read('tools/webgpu/parallel-algorithms.html');
  assert.match(page, /href="\/tools\/webgpu\/"/);
  assert.match(page, /src="parallel-algorithms\.js"/);
  assert.match(page, /id="verification-details"/);
  assert.equal((read('tools/webgpu/index.html').match(/class="card"/g) || []).length, 8);
  assert.equal(reference.VERSION, VERSION);
});
