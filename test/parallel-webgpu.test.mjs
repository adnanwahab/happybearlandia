import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import * as cpu from '../world/parallel/cpu.js';
import { WebGPUPrimitives } from '../world/parallel/gpu.js';
import { shaders } from '../world/parallel/shaders.js';

// Optional test runtime, deliberately not a production dependency:
// HBL_WEBGPU_MODULE=/absolute/path/to/webgpu/index.js node --test test/parallel-webgpu.test.mjs
// Dawn selects an available native backend; HBL_WEBGPU_BACKEND can force e.g. vulkan.
const modulePath = process.env.HBL_WEBGPU_MODULE;
const skipReason = !modulePath && 'Set HBL_WEBGPU_MODULE to a Dawn webgpu module to run actual GPU dispatch tests.';

test('parallel primitives on an actual WebGPU device', {
  skip: skipReason,
  timeout: 120_000,
  concurrency: false,
}, async t => {
  const moduleURL = modulePath.startsWith('file:') ? modulePath : pathToFileURL(resolve(modulePath)).href;
  const { create } = await import(moduleURL);
  assert.equal(typeof create, 'function', 'HBL_WEBGPU_MODULE exports Dawn create()');
  const options = process.env.HBL_WEBGPU_BACKEND ? ['backend=' + process.env.HBL_WEBGPU_BACKEND] : [];
  // Keep Dawn alive until all device work and cleanup finish, then release it so
  // its background work does not keep the Node test process alive.
  let gpu = create(options);
  let adapter;
  let device;
  let backend;
  let scalarComparisons = 0;
  const uncaptured = [];
  const recordError = event => uncaptured.push(event.error.message);

  function equal(actual, expected, label, tolerance = 0) {
    if (typeof expected === 'number') {
      const close = Number.isFinite(actual) && Number.isFinite(expected)
        && Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected));
      assert(Object.is(actual, expected) || close, label + ': ' + actual + ' !== ' + expected);
      scalarComparisons++;
    } else if (ArrayBuffer.isView(expected)) {
      assert.equal(actual.constructor, expected.constructor, label + ' typed-array kind');
      assert.equal(actual.length, expected.length, label + ' length');
      for (let i = 0; i < expected.length; i++) equal(actual[i], expected[i], label + '[' + i + ']', tolerance);
    } else {
      assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), label + ' result fields');
      for (const key of Object.keys(expected)) equal(actual[key], expected[key], label + '.' + key, tolerance);
    }
  }

  async function parity(name, args, tolerance = 0) {
    equal(await backend[name](...args), cpu[name](...args), name, tolerance);
  }

  try {
    adapter = await gpu.requestAdapter();
    assert(adapter, 'The configured Dawn runtime must provide a WebGPU adapter; a configured but unavailable runtime is a failure, not a skip.');
    device = await adapter.requestDevice();
    device.addEventListener('uncapturederror', recordError);
    backend = await WebGPUPrimitives.create({ device });
    assert.equal(backend.backend, 'webgpu');

    await t.test('map, reductions, histogram, compaction and sorting cross workgroup boundaries', async () => {
      for (const size of [0, 1, 63, 64, 65, 127, 128, 129, 1025]) {
        const values = Float32Array.from({ length: size }, (_, i) => (i % 27) - 13);
        await parity('map', [values, { scale: 0.5, bias: -2 }], 1e-6);
        for (const op of ['sum', 'min', 'max']) await parity('reduce', [values, { op }], 1e-6);
        await parity('histogram', [values, { bins: 7, min: -10, max: 11 }]);
        const flags = Uint32Array.from({ length: size }, (_, i) => i % 3 === 0 ? 1 : 0);
        await parity('compact', [values, flags]);
        const keys = Uint32Array.from({ length: size }, (_, i) => i % 7 === 0 ? 0xffffffff : (i * 47) % 31);
        await parity('sortKeys', [keys]);
      }
    });

    await t.test('hierarchical scan remains exact through the maximum input size and u32 wrap', async () => {
      assert.deepEqual(Array.from(await backend.scan([5, 0, 7, 2])), [0, 5, 5, 12]);
      for (const size of [0, 1, 63, 64, 65, 127, 128, 129, 255, 256, 257, 16385, 1048576]) {
        const values = Uint32Array.from({ length: size }, (_, i) => i % 3 === 0 ? 0xffffffff : (i * 29) % 1021);
        await parity('scan', [values]);
      }
    });

    await t.test('stencil diffusion handles boundaries, degenerate grids and synchronous ticks', async () => {
      for (const [width, height] of [[1, 1], [1, 7], [7, 1], [7, 9]]) {
        const values = Float32Array.from({ length: width * height }, (_, i) => (i * 11) % 19);
        for (const boundary of ['clamp', 'wrap']) {
          for (const diffusion of [0, 0.15, 0.25]) {
            await parity('stencil2d', [values, width, height, { diffusion, steps: 5, boundary }], 1e-5);
          }
        }
      }
      await parity('stencil2d', [[3.4e38], 1, 1, { diffusion: 0 }]);
      await parity('stencil2d', [[1, 2, 3, 4], 2, 2, { steps: 0 }]);
    });

    await t.test('histogram endpoints, recursive stable compaction and maximum keys are correct', async () => {
      const endpoints = [-1, 0, 0.125, 0.25, 0.5, 0.75, 0.875, 1, 2];
      assert.deepEqual(Array.from(await backend.histogram(endpoints, { bins: 8 })), [1, 1, 1, 0, 1, 0, 1, 2]);
      await parity('compact', [
        Float32Array.from({ length: 16385 }, (_, i) => i / 4),
        Uint32Array.from({ length: 16385 }, (_, i) => i % 2),
      ]);
      await parity('compact', [[1, 2, 3], [0, 0, 0]]);
      await parity('compact', [[1, 2, 3], [1, 1, 1]]);
      await parity('sortKeys', [Uint32Array.from({ length: 4097 }, (_, i) => i % 3 ? 0xffffffff : (i * 31) % 57)]);
    });

    await t.test('spatial bins have exact counts, complete offsets and stable cell order', async () => {
      for (const [width, height] of [[1, 1], [7, 9], [256, 256]]) {
        const positions = Float32Array.from({ length: 258 }, (_, i) => (i * 13) % 67 - 10.25);
        await parity('spatialBins', [positions, { width, height, cellSize: 0.5, originX: -1, originY: 2 }]);
        await parity('spatialBins', [[], { width, height }]);
      }
      // Clamp floating coordinates before integer conversion, even when finite
      // positions/origins cause an intermediate f32 subtraction to overflow.
      await parity('spatialBins', [
        [-3e38, 3e38, 3e38, -3e38, 0, 0],
        { width: 7, height: 9, cellSize: 1e-20, originX: -3e38, originY: 3e38 },
      ]);
    });

    await t.test('directed CSR BFS handles cycles, disconnected nodes, multiple sources and depth', async () => {
      const graphs = [
        { offsets: [0], edges: [] },
        { offsets: [0, 0], edges: [] },
        { offsets: [0, 3, 5, 6, 7, 7, 7], edges: [1, 2, 1, 2, 3, 0, 4] },
        {
          offsets: Array.from({ length: 131 }, (_, i) => Math.min(i, 129)),
          edges: Array.from({ length: 129 }, (_, i) => i + 1),
        },
      ];
      for (const graph of graphs) {
        const nodes = graph.offsets.length - 1;
        const sourceSets = nodes ? [[], [0], [0, 0], [0, nodes - 1]] : [[]];
        for (const sources of sourceSets) {
          for (const maxDepth of [0, 1, 3, undefined]) await parity('traverseGraph', [graph, sources, { maxDepth }]);
        }
      }
    });

    await t.test('invalid input is rejected and concurrent calls preserve inputs and results', async () => {
      const invalid = [
        ['map', [[1], { scale: Infinity }], /finite/],
        ['map', [new DataView(new ArrayBuffer(4))], /numeric array/],
        ['map', [[2 ** 128]], /finite/],
        ['map', [new BigInt64Array([1n])], /BigInt/],
        ['stencil2d', [[1], 1, 1, { steps: 257 }], /steps/],
        ['stencil2d', [[1], 1, 1, { diffusion: 0.5 }], /diffusion/],
        ['reduce', [[], { op: 'mean' }], /op/],
        ['histogram', [[], { min: 1, max: 1 }], /positive/],
        ['scan', [[-1]], /integer/],
        ['compact', [[], [1]], /equal lengths/],
        ['compact', [[1], [2]], /only 0 or 1/],
        ['spatialBins', [[], { width: 257, height: 256 }], /grid cell count/],
        ['spatialBins', [[0], { width: 1, height: 1 }], /x,y pairs/],
        ['traverseGraph', [{ offsets: [0, 1], edges: [1] }, [0]], /existing nodes/],
        ['traverseGraph', [{ offsets: [0], edges: [] }, [], { maxDepth: null }], /maxDepth/],
        ['traverseGraph', [{ offsets: [0, 0], edges: [] }, new Uint32Array(4097)], /sources.length/],
      ];
      for (const [name, args, expectedError] of invalid) {
        await assert.rejects(() => backend[name](...args), expectedError, name + ' rejects invalid input');
      }
      const values = new Float32Array([2, 3]);
      const pendingMap = backend.map(values, { scale: 2 });
      values[0] = 100;
      const results = await Promise.all([backend.scan([1, 2, 3]), pendingMap, backend.sortKeys([3, 1, 2])]);
      equal(results[0], cpu.scan([1, 2, 3]), 'serialized concurrent scan');
      equal(results[1], new Float32Array([4, 6]), 'map snapshots input before caller mutation');
      equal(results[2], cpu.sortKeys([3, 1, 2]), 'serialized concurrent sort');
      assert.deepEqual(Array.from(values), [100, 3], 'backend does not modify caller memory');
      assert.equal(backend._active.size, 0, 'completed calls release their operation resources');
      assert.equal(backend.lastRun.succeeded, true);
      assert.equal(backend.lastRun.includesTransfers, true);
    });

    await t.test('real shader failure releases scopes and permits retry; disposal preserves supplied device', async () => {
      const fresh = await WebGPUPrimitives.create({ device });
      const originalMap = shaders.map;
      try {
        // Preserve a caller-owned error scope. The backend must push and pop
        // only its own scopes even when WGSL compilation fails.
        device.pushErrorScope('validation');
        let callerError;
        try {
          shaders.map = 'this is invalid WGSL';
          await assert.rejects(() => fresh.map([1]), /WGSL map: line 1:/);
        } finally {
          shaders.map = originalMap;
          callerError = await device.popErrorScope();
        }
        assert.equal(callerError, null, 'backend consumed its validation error and balanced its scopes');
        assert.equal(fresh._active.size, 0, 'compilation failure releases operation resources');
        assert.equal(fresh._pipelines.size, 0, 'failed pipelines are not cached');
        assert.equal(fresh.lastRun.succeeded, false);
        assert.deepEqual(Array.from(await fresh.map([2], { scale: 3 })), [6], 'retry compiles and dispatches repaired WGSL');
        assert.equal(fresh.lastRun.succeeded, true);
        const pending = fresh.sortKeys(Uint32Array.from({ length: 1025 }, (_, i) => 1025 - i));
        await Promise.resolve();
        fresh.dispose();
        await assert.rejects(() => pending, /disposed|destroyed|unavailable/);
        assert.equal(fresh._active.size, 0, 'interruption releases operation resources');
        fresh.dispose();
        await assert.rejects(() => fresh.map([1]), /disposed/);
        // The original backend still uses the same caller-owned device.
        assert.deepEqual(Array.from(await backend.map([4])), [4]);
      } finally {
        shaders.map = originalMap;
        fresh.dispose();
      }
    });

    await t.test('device loss rejects work and disposal remains idempotent', async () => {
      device.destroy();
      await device.lost;
      await assert.rejects(() => backend.map([1]), /device lost/);
      backend.dispose();
      backend.dispose();
      await assert.rejects(() => backend.scan([1]), /disposed/);
    });

    await nextTurn();
    assert.deepEqual(uncaptured, [], 'all expected GPU errors stayed inside operation error scopes');
    t.diagnostic(scalarComparisons + ' CPU/GPU scalar comparisons; zero uncaptured GPU errors.');
  } finally {
    backend?.dispose();
    if (device) {
      device.removeEventListener('uncapturederror', recordError);
      device.destroy();
    }
    backend = null;
    device = null;
    adapter = null;
    gpu = null;
  }
});
