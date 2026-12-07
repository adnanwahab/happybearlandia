import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VERSION, MAX_ELEMENTS, MAX_GRID_CELLS, map, stencil2d, reduce,
  histogram, scan, compact, sortKeys, spatialBins, traverseGraph,
} from '../world/parallel/cpu.js';

const array = value => Array.from(value);
const unreachable = 0xffff_ffff;
const graph = {
  offsets: [0, 2, 3, 5, 6, 7, 7, 8, 9],
  edges: [1, 2, 3, 3, 4, 5, 5, 7, 6],
};

test('publishes the version and bounded scalar/grid contracts', () => {
  assert.equal(VERSION, 'parallel-primitives.1.0.0');
  assert.equal(MAX_ELEMENTS, 1_048_576);
  assert.equal(MAX_GRID_CELLS, 65_536);
});

test('affine map has a hand-derived result and leaves the caller unchanged', () => {
  const input = new Float32Array([-2, 0, 1.5, 8, 3]);
  const before = input.slice();
  assert.deepEqual(array(map(input, { scale: 2, bias: -1 })), [-5, -1, 2, 15, 5]);
  assert.deepEqual(input, before);
  assert.notEqual(map(input), input);
  assert.deepEqual(array(map([])), []);
});

test('map normalizes values and options to f32', () => {
  const x = 1 / 3, scale = 7 / 11, bias = 1 / 13;
  const expected = Math.fround(Math.fround(Math.fround(x) * Math.fround(scale)) + Math.fround(bias));
  assert.equal(map([x], { scale, bias })[0], expected);
});

test('stencil distributes a central impulse to four neighbors, conserving its sum', () => {
  const input = new Float32Array([0, 0, 0, 0, 100, 0, 0, 0, 0]);
  const one = stencil2d(input, 3, 3, { diffusion: 0.25 });
  assert.deepEqual(array(one), [0, 25, 0, 25, 0, 25, 0, 25, 0]);
  const two = stencil2d(input, 3, 3, { diffusion: 0.25, steps: 2 });
  assert.deepEqual(array(two), [12.5, 6.25, 12.5, 6.25, 25, 6.25, 12.5, 6.25, 12.5]);
  assert.equal(reduce(one), 100);
  assert.equal(reduce(two), 100);
  assert.deepEqual(array(input), [0, 0, 0, 0, 100, 0, 0, 0, 0]);
});

test('stencil distinguishes edge clamping from wrapping on a one-row grid', () => {
  assert.deepEqual(array(stencil2d([8, 0, 0], 3, 1, { diffusion: 0.25 })), [6, 2, 0]);
  assert.deepEqual(array(stencil2d([8, 0, 0], 3, 1, { diffusion: 0.25, boundary: 'wrap' })), [4, 2, 2]);
});

test('constant fields, one-cell grids and explicit zero-step runs remain unchanged', () => {
  for (const boundary of ['wrap', 'clamp']) {
    assert.deepEqual(array(stencil2d([7, 7, 7, 7, 7, 7], 3, 2, { steps: 17, boundary })), [7, 7, 7, 7, 7, 7]);
    assert.deepEqual(array(stencil2d([7], 1, 1, { steps: 17, boundary })), [7]);
  }
  const input = new Float32Array([2, 3]);
  const output = stencil2d(input, 2, 1, { steps: 0 });
  assert.deepEqual(output, input);
  assert.notEqual(output, input);
  assert.deepEqual(array(stencil2d(input, 2, 1, { diffusion: 0, steps: 16 })), [2, 3]);
});

test('reductions support signed and non-power-of-two input plus empty identities', () => {
  const input = [3, -4, 10, 2, -1, 7, 5];
  assert.equal(reduce(input), 22);
  assert.equal(reduce(input, { op: 'min' }), -4);
  assert.equal(reduce(input, { op: 'max' }), 10);
  assert.equal(reduce([], { op: 'sum' }), 0);
  assert.equal(reduce([], { op: 'min' }), Infinity);
  assert.equal(reduce([], { op: 'max' }), -Infinity);
  assert.equal(reduce([17]), 17);
});

test('reduction handles a partial workgroup-sized tail and does not mutate input', () => {
  const values = Float32Array.from({ length: 259 }, (_, i) => i - 129);
  const copy = values.slice();
  assert.equal(reduce(values), 0);
  assert.equal(reduce(values, { op: 'min' }), -129);
  assert.equal(reduce(values, { op: 'max' }), 129);
  assert.deepEqual(values, copy);
});

test('histogram includes both endpoints and ignores finite out-of-range samples', () => {
  const input = [-1, 0, 0.125, 0.25, 0.5, 0.75, 1, 1.1];
  assert.deepEqual(array(histogram(input, { bins: 4 })), [2, 1, 1, 2]);
  assert.deepEqual(array(histogram([-3, -2, -1, 0, 1, 2, 3], { bins: 2, min: -2, max: 2 })), [2, 3]);
  assert.deepEqual(array(histogram([], { bins: 3 })), [0, 0, 0]);
  assert.deepEqual(array(histogram([0, 0.5, 1], { bins: 1 })), [3]);
});

test('exclusive scan matches a hand-computed non-power-of-two prefix', () => {
  assert.deepEqual(array(scan([3, 1, 7, 0, 4, 1, 6])), [0, 3, 4, 11, 11, 15, 16]);
  assert.deepEqual(array(scan([])), []);
  assert.deepEqual(array(scan([42])), [0]);
  assert.deepEqual(array(scan([unreachable, 2, 3])), [0, unreachable, 1]);
});

test('exclusive scan propagates across block-sized boundaries', () => {
  const input = new Uint32Array(513).fill(1);
  const output = scan(input);
  for (const index of [0, 1, 63, 64, 127, 128, 255, 256, 511, 512]) assert.equal(output[index], index);
  assert.ok(input.every(value => value === 1));
});

test('compaction keeps stable order, source indices, and aligned values', () => {
  const values = [10, 20, 30, 40, 50, 60, 70];
  const flags = [1, 0, 1, 0, 1, 1, 0];
  const result = compact(values, flags);
  assert.deepEqual(array(result.values), [10, 30, 50, 60]);
  assert.deepEqual(array(result.indices), [0, 2, 4, 5]);
  assert.equal(result.count, 4);
  assert.deepEqual(values, [10, 20, 30, 40, 50, 60, 70]);
  assert.deepEqual(flags, [1, 0, 1, 0, 1, 1, 0]);
});

test('compaction handles empty, all-rejected, and all-selected input', () => {
  for (const values of [[], [2, 4, 6]]) {
    const rejected = compact(values, values.map(() => 0));
    assert.equal(rejected.count, 0);
    assert.equal(rejected.indices.length, 0);
    assert.equal(rejected.values.length, 0);
    const selected = compact(values, values.map(() => 1));
    assert.deepEqual(array(selected.values), values);
    assert.deepEqual(array(selected.indices), values.map((_, i) => i));
  }
});

test('key sorting preserves ties, source indices and UINT_MAX as actual data', () => {
  const input = new Uint32Array([7, 2, 7, 0, unreachable, 2, unreachable]);
  const result = sortKeys(input);
  assert.deepEqual(array(result.keys), [0, 2, 2, 7, 7, unreachable, unreachable]);
  assert.deepEqual(array(result.indices), [3, 1, 5, 0, 2, 4, 6]);
  assert.deepEqual(array(input), [7, 2, 7, 0, unreachable, 2, unreachable]);
  assert.deepEqual(array(sortKeys([]).indices), []);
  assert.deepEqual(array(sortKeys([4]).indices), [0]);
});

test('spatial bins honor origin, cell size, stable order, clamping, and terminal offset', () => {
  const result = spatialBins([10, -2, 15.9, -0.1, 9, -3, 16, 2, 12, 0, 11, -1, 12, -2], {
    width: 3, height: 2, cellSize: 2, originX: 10, originY: -2,
  });
  assert.deepEqual(array(result.cellIds), [0, 2, 0, 5, 4, 0, 1]);
  assert.deepEqual(array(result.counts), [3, 1, 1, 0, 1, 1]);
  assert.deepEqual(array(result.offsets), [0, 3, 4, 5, 5, 6, 7]);
  assert.deepEqual(array(result.indices), [0, 2, 5, 6, 1, 4, 3]);
  for (let cell = 0; cell < result.counts.length; cell++) {
    assert.equal(result.offsets[cell + 1] - result.offsets[cell], result.counts[cell]);
    for (let i = result.offsets[cell]; i < result.offsets[cell + 1]; i++) {
      assert.equal(result.cellIds[result.indices[i]], cell);
    }
  }
});

test('empty spatial input still returns a complete empty cell index', () => {
  const result = spatialBins([], { width: 2, height: 2 });
  assert.deepEqual(array(result.cellIds), []);
  assert.deepEqual(array(result.counts), [0, 0, 0, 0]);
  assert.deepEqual(array(result.offsets), [0, 0, 0, 0, 0]);
  assert.deepEqual(array(result.indices), []);
});

test('CSR traversal finds directed shortest hop counts and unreachable components', () => {
  assert.deepEqual(array(traverseGraph(graph, [0])), [0, 1, 1, 2, 2, 3, unreachable, unreachable]);
  assert.deepEqual(array(traverseGraph(graph, [0, 6, 0])), [0, 1, 1, 2, 2, 3, 0, 1]);
  assert.deepEqual(array(traverseGraph(graph, [5])), [unreachable, unreachable, unreachable, unreachable, unreachable, 0, unreachable, unreachable]);
});

test('CSR depth boundaries, empty sources, empty graphs, cycles, and self-loops are explicit', () => {
  assert.deepEqual(array(traverseGraph(graph, [0], { maxDepth: 1 })), [0, 1, 1, unreachable, unreachable, unreachable, unreachable, unreachable]);
  assert.deepEqual(array(traverseGraph(graph, [0], { maxDepth: 0 })), [0, unreachable, unreachable, unreachable, unreachable, unreachable, unreachable, unreachable]);
  assert.deepEqual(array(traverseGraph(graph, [])), Array(8).fill(unreachable));
  assert.deepEqual(array(traverseGraph({ offsets: [0], edges: [] }, [])), []);
  assert.deepEqual(array(traverseGraph({ offsets: [0, 2, 3], edges: [0, 1, 0] }, [0])), [0, 1]);
});

test('graph inputs remain unchanged, including typed array sources', () => {
  const input = { offsets: new Uint32Array(graph.offsets), edges: new Uint32Array(graph.edges) };
  const sources = new Uint32Array([0, 6]);
  traverseGraph(input, sources);
  assert.deepEqual(array(input.offsets), graph.offsets);
  assert.deepEqual(array(input.edges), graph.edges);
  assert.deepEqual(array(sources), [0, 6]);
});

test('float input validation rejects implicit coercion, holes, nonfinite and overflowing values', () => {
  for (const input of [[NaN], [Infinity], [-Infinity], [1e100], ['3'], [undefined], [true], new Array(1)]) {
    assert.throws(() => map(input), /finite f32/);
  }
  for (const input of ['123', null, {}, new Set([1]), new DataView(new ArrayBuffer(4)), new BigInt64Array(0)]) {
    assert.throws(() => map(input), /array|typed array/);
  }
  assert.throws(() => map(new Float32Array(MAX_ELEMENTS + 1)), /exceeds/);
});

test('unsigned input validation rejects fractional, negative and overflowing integers', () => {
  for (const input of [[-1], [1.5], [2 ** 32], [NaN], ['1'], new BigUint64Array(0)]) {
    assert.throws(() => scan(input));
    assert.throws(() => sortKeys(input));
  }
});

test('options are validated even for empty workloads', () => {
  assert.throws(() => map([], { scale: Infinity }));
  assert.throws(() => map([], { bias: '2' }));
  assert.throws(() => reduce([], { op: 'average' }));
  assert.throws(() => histogram([], { bins: 0 }));
  assert.throws(() => histogram([], { bins: 1.5 }));
  assert.throws(() => histogram([], { bins: MAX_GRID_CELLS + 1 }));
  assert.throws(() => histogram([], { min: 2, max: 1 }));
  assert.throws(() => histogram([], { min: 1, max: 1 + Number.EPSILON }));
  assert.throws(() => histogram([], { min: -3e38, max: 3e38 }));
  assert.throws(() => spatialBins([], { width: 0, height: 2 }));
  assert.throws(() => spatialBins([], { width: 257, height: 256 }));
  assert.throws(() => spatialBins([], { width: 1, height: 1, cellSize: 0 }));
  assert.throws(() => spatialBins([], { width: 1, height: 1, cellSize: 1e-100 }));
  assert.throws(() => traverseGraph({ offsets: [0], edges: [] }, [], { maxDepth: -1 }));
});

test('stencil rejects unsupported shape, boundary, coefficients, and iteration budgets', () => {
  assert.throws(() => stencil2d([1, 2], 2, 2), /length/);
  assert.throws(() => stencil2d([], 0, 0));
  assert.throws(() => stencil2d([1], 1, 1, { diffusion: -0.1 }));
  assert.throws(() => stencil2d([1], 1, 1, { diffusion: 0.26 }));
  assert.throws(() => stencil2d([1], 1, 1, { steps: 257 }));
  assert.throws(() => stencil2d([1], 1, 1, { steps: 0.5 }));
  assert.throws(() => stencil2d([1], 1, 1, { boundary: 'mirror' }));
  assert.throws(() => stencil2d(new Float32Array(257 * 256), 257, 256));
});

test('compaction rejects mismatched masks and flags outside the binary contract', () => {
  assert.throws(() => compact([1], []), /equal lengths/);
  assert.throws(() => compact([1], [2]), /only 0 or 1/);
  assert.throws(() => compact([1], [-1]));
  assert.throws(() => compact([1], [0.5]));
});

test('spatial bins reject incomplete coordinates and invalid origins', () => {
  assert.throws(() => spatialBins([1], { width: 1, height: 1 }), /pairs/);
  assert.throws(() => spatialBins([1, 2], { width: 1, height: 1, originX: NaN }));
  assert.throws(() => spatialBins(new Float32Array(MAX_ELEMENTS + 2), { width: 1, height: 1 }), /exceeds/);
});

test('malformed CSR graphs and invalid sources fail before traversal', () => {
  for (const invalid of [
    null,
    { offsets: [], edges: [] },
    { offsets: [1, 1], edges: [0] },
    { offsets: [0, 1], edges: [] },
    { offsets: [0, 2, 1, 3], edges: [0, 1, 2] },
    { offsets: [0, 1], edges: [1] },
    { offsets: [0, 1], edges: [-1] },
    { offsets: new Uint32Array(4098), edges: [] },
  ]) assert.throws(() => traverseGraph(invalid, []));
  assert.throws(() => traverseGraph(graph, [8]));
  assert.throws(() => traverseGraph(graph, [-1]));
  assert.throws(() => traverseGraph(graph, [1.5]));
  assert.throws(() => traverseGraph(graph, [0], { maxDepth: 4097 }));
  assert.throws(() => traverseGraph({ offsets: [0], edges: [] }, [0]));
});
