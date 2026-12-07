# Reusable parallel algorithms

HappyBearLandia's [Parallel Playground](/tools/webgpu/parallel-algorithms.html) runs eight numerical building blocks through one API. The WebGPU backend executes WGSL compute shaders. The CPU reference provides the same input/output contracts and an explicitly labeled fallback.

These are synthetic numerical fixtures, not new City or Population models. The library does not advance a simulation clock, modify a resident, predict a social outcome, or change an existing exhibit's engine.

## Start here

```js
import { createParallelCompute } from '/world/parallel/index.js';

const engine = await createParallelCompute({ backend: 'auto' });
console.log(engine.backend); // 'webgpu' or 'cpu'; always inspect this for timings
console.log(engine.fallbackReason); // explanation when automatic setup uses CPU

try {
  const values = new Float32Array([0.2, 0.8, 0.4, 0.9]);
  const moved = await engine.map(values, { scale: 1.25, bias: 0.075 });
  const selected = await engine.compact(moved, new Uint32Array([0, 1, 0, 1]));
  const total = await engine.reduce(selected.values);
  console.log(selected.indices, total);
} finally {
  engine.dispose();
}
```

Use `backend: 'webgpu'` to require WebGPU; initialization failures reject instead of switching engines. Use `backend: 'cpu'` for the reference. Automatic fallback happens only during initialization. A shader error or device loss during a run remains an error and requires explicit recovery.

WebGPU requires an available adapter in a secure browser context. An existing device may be supplied with `createParallelCompute({ backend: 'webgpu', device })`; disposal leaves that borrowed device alive. Coordinate device error scopes if other code also uses the borrowed device. Calls on one engine are serialized. Call `dispose()` when finished; later calls reject. Disposal is idempotent.

## Version and common contracts

`VERSION` is `parallel-primitives.1.0.0`. The index also exports `MAX_ELEMENTS`, `MAX_GRID_CELLS`, `WebGPUPrimitives`, and the synchronous CPU module as `reference`. Both engines return fresh typed arrays and preserve caller-owned inputs.

Numeric inputs may be ordinary arrays or numeric typed arrays. Float inputs and float parameters must be finite and representable as f32; they are normalized to f32 before execution. Integer inputs must be integral values in `[0, 4294967295]`. DataView, BigInt arrays, nonfinite inputs, malformed grids, and invalid graph indices are rejected. Floating arithmetic may overflow even when its inputs are finite.

The shared bounds are 1,048,576 scalar array elements, 65,536 grid cells or histogram bins, 256 stencil steps, and 4,096 graph nodes. Flat XY arrays therefore support up to 524,288 positions. A particular device may impose lower resource limits; exceeding one produces an error.

## API

All engine methods are asynchronous; `reference` methods below are synchronous with the same arguments and result shapes.

| Method | Result | Contract |
| --- | --- | --- |
| `map(values, { scale=1, bias=0 })` | `Float32Array` | Affine map `value * scale + bias`. This version is a reusable affine specialization, not an arbitrary JavaScript callback compiler. |
| `stencil2d(values, width, height, { diffusion=.15, steps=1, boundary='clamp' })` | `Float32Array` | Row-major four-neighbor diffusion. Shape must match exactly; coefficient is 0–0.25, steps 0–256, boundary `clamp` or `wrap`. Each tick reads the previous field and writes a separate field. |
| `reduce(values, { op='sum' })` | `number` | `sum`, `min`, or `max`. Empty identities are `0`, `Infinity`, and `-Infinity`. A mean can be obtained from a sum and nonzero length. |
| `histogram(values, { bins=16, min=0, max=1 })` | `Uint32Array` | Counts values in inclusive `[min,max]`; the exact maximum belongs to the last bin. Out-of-range values are ignored. Range must be positive and finite after f32 normalization. |
| `scan(values)` | `Uint32Array` | Exclusive prefix sum: `[3,1,0,2] → [0,3,4,4]`. Additions wrap modulo 2³². The final offset excludes the last input count. |
| `compact(values, flags)` | `{ values, indices, count }` | Flags must be 0/1 and match input length. Packs selected values in original order; `indices` preserves their original IDs. |
| `sortKeys(keys)` | `{ keys, indices }` | Stable ascending u32 sort. Equal keys keep original index order, including the maximum u32 key. |
| `spatialBins(positions, { width, height, cellSize=1, originX=0, originY=0 })` | `{ cellIds, counts, offsets, indices }` | Groups flat XY points into a row-major grid. Width and height count cells. Out-of-grid points clamp to the nearest edge cell. `offsets` has `cellCount+1` entries; each cell's original IDs are `indices.slice(offsets[cell], offsets[cell+1])` in input order. |
| `traverseGraph({ offsets, edges }, sources, { maxDepth })` | `Uint32Array` | Directed CSR multi-source breadth-first search. Returns shortest unweighted hop counts, or `0xffffffff` for unreached nodes. Defaults to `nodeCount-1` levels; explicit depth must be 0–4,096. Source distance is zero. |

Spatial binning and sorting form one playground category but expose two useful operations. A bin is a candidate-neighbor list: callers still compute exact distances or collisions. BFS computes reachability and hop distance; weighted road routing needs a different algorithm.

### A field tick

```js
const next = await engine.stencil2d(previous, 128, 128, {
  diffusion: 0.2,
  steps: 16,
  boundary: 'wrap',
});
const peak = await engine.reduce(next, { op: 'max' });
```

### A directed network

```js
// 0 → 1,2; 1 → 3; 2 → 3; 3 and 4 have no outgoing edges.
const graph = {
  offsets: new Uint32Array([0, 2, 3, 4, 4, 4]),
  edges: new Uint32Array([1, 2, 3, 3]),
};
const hops = await engine.traverseGraph(graph, [0]);
// [0, 1, 1, 2, 4294967295]
```

CSR offsets start at zero, are nondecreasing, and end at `edges.length`. Every edge and source refers to an existing node. An empty graph uses `offsets: [0]`, `edges: []`, and `sources: []`.

## What runs in parallel

Map assigns work to individual values; stencil uses ping-pong fields; reductions combine workgroup partials; histogram uses integer atomics; scan recursively scans block totals before adding offsets. Compaction combines scan and scatter. Stable bitonic sorting compares key/index pairs, and spatial bins compose counting, scans, and sorting. BFS launches bounded levels and uses atomic discovery. Inter-workgroup dependencies use separate dispatches; there is no global spin barrier.

This first API is a **typed-array convenience interface**: public GPU calls upload inputs and read results back to JavaScript. The playground's Canvas2D view draws those computed results. It does not turn CPU results into a claim of GPU execution.

Pipeline compilation is cached per engine, but buffers are released after every operation. A continuously animated production simulation should add a buffer-resident interface before chaining these calls every frame. Bitonic sorting has O(n log² n) work; BFS visits possible frontier nodes at every bounded depth and does not stop early when the frontier empties. Those choices make this version portable and inspectable, not a claim of optimal throughput.

## Timing, reproducibility, and checks

The playground offers seeded inputs, four input sizes, an actual backend label, adjustable parameters, all-eight execution, a JSON export, and independent fixture checks. The graph has 144 authored nodes regardless of the input-size selector; the diffusion field is capped at 128 × 128. These sizes are reported in the outputs. Map, reduction, histogram, scan, compaction, and spatial positions use the selected input count.

Playground wall time includes validation, upload, command preparation, compute, and readback; first runs also include pipeline compilation. Drawing is excluded. Backend `lastRun.elapsedMs` starts after input validation. Neither number is a GPU-only timestamp or an automatic speedup comparison. A thousand invocations is a work count, not a promise of a thousandfold acceleration.

Integer outputs compare exactly. The bundled fixture comparator permits float error of `1e-5 + 2e-5 * abs(expected)`; applications need tolerances appropriate to their scale and numerical conditioning. Floating reductions may use different accumulation orders, and cross-device bitwise identity is not promised.

```sh
node --test test/parallel-primitives.test.mjs test/parallel-runtime.test.mjs
```

`verifyPrimitives(engine)` in `verify.js` runs the same inspection checks on either backend. `fixtures.js` records `parallel-fixtures.1.0.0` and creates reproducible synthetic workloads; exported runs include both versions, seed, parameters, full numerical inputs, backend, and results.

The portable GPU suite uses a separately installed official Node `webgpu`/Dawn runtime; it explicitly skips when no runtime path is supplied and fails if a configured runtime cannot execute. The `Parallel primitives` workflow supplies software Vulkan and runs the actual shader suite, then separately checks desktop/mobile browser interactions and preserves screenshots for the tested revision. Software Vulkan establishes correctness, not hardware acceleration.

```sh
HBL_WEBGPU_MODULE=/absolute/path/to/node_modules/webgpu/index.js \
  node --test test/parallel-webgpu.test.mjs
bunx playwright test --config test/parallel-primitives.browser.config.js
```
