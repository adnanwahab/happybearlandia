# Reusable parallel algorithms — WebGPU implementation review

## Scope and acceptance criteria

Implement the GPU half of the `parallel-primitives.1.0.0` numeric contract, in
`world/parallel/gpu.js` and `world/parallel/shaders.js`. The integration coordinator
owns the public contract, lab UI, shared implementation plan and release. The CPU
reference is a separate implementation used as a correctness oracle.

Acceptance criteria: all eight requested building blocks execute through actual
WGSL compute dispatches; whole-grid dependencies use dispatch boundaries; results
are deterministic where the contract requires stable order; input bounds and CSR
structure are checked; failures release buffers; a supplied GPUDevice remains
owned by its caller. These generic numerical primitives introduce no agent-based
social model and do not change an existing model's assumptions.

Prerequisites reviewed: root `AGENTS.md`, product design, implementation plan,
existing storm GPU conventions, and the CPU implementation's numeric contract.

## Implemented algorithms

| API | GPU algorithm | Result / scheduling decisions |
| --- | --- | --- |
| `map` | Independent affine f32 kernel | One output per input. |
| `stencil2d` | Four-neighbor Laplacian | Clamp/wrap boundaries, separate previous/next buffers, one dispatch per tick. Zero steps or zero diffusion returns the identity. |
| `reduce` | 64-lane workgroup tree, repeated over partials | Sum/min/max; empty input identities are defined. Floating sum order can differ from the CPU reference. |
| `histogram` | Per-bin atomic increments | Inclusive maximum in final bin, out-of-range values ignored; new buffers begin at zero. |
| `scan` | 128-element Blelloch blocks, recursive scan of block totals, uniform add | Exclusive u32 scan, modulo-2^32 addition. Barriers are reached uniformly by every lane. |
| `compact` | Flag scan followed by scatter | Stable values and original indices; count comes from a GPU kernel. |
| `sortKeys` | Ping-pong bitonic network | Lexicographic `(key, originalIndex)` ordering. Padding uses `(0xffffffff, 0xffffffff)`, retaining valid maximum-valued keys. |
| `spatialBins` | Cell ID map + atomic histogram + scan + stable key sort | Cell offsets include the final count; same-cell items retain input order. Coordinates clamp as floats before conversion to u32. |
| `traverseGraph` | Directed CSR breadth-first expansion with atomics | One completed BFS level per dispatch, multi-source initialization; unreachable distance is `0xffffffff`. |

All kernels use 64 invocations per workgroup and no optional subgroup feature.
There is no global spin barrier. Workgroup reductions/scan synchronize only within
their workgroups; subsequent dispatches establish dependencies across groups.

All numeric output work occurs on the GPU. JavaScript validates and copies inputs,
encodes commands, reads typed arrays back, and deinterleaves pair structures. Empty
and identity cases require no numerical compute. No CPU implementation is imported
or silently used inside the GPU backend.

## Limits, ownership and error behavior

- Inputs are plain numeric arrays or numeric typed arrays. Finite float inputs and
  options are rounded to f32; invalid f32 conversions, BigInt arrays, DataViews,
  malformed dimensions, flags and CSR structures are rejected before dispatch.
- Numeric arrays are limited to 1,048,576 scalar entries. Flat spatial positions
  therefore support at most 524,288 XY points. Grids are limited to 65,536 cells;
  graphs to 4,096 nodes; stencil steps to 256; BFS maximum depth to 4,096. Sources
  are limited to 4,096 entries, including duplicates.
- Pipelines are cached. An operation gets private buffers and immutable parameter
  buffers per dispatch. Calls on an instance are serialized so its error scopes
  cannot overlap with one another.
- Validation and out-of-memory scopes surface GPU errors. WGSL diagnostics include
  the kernel name and source line. Failed pipelines are evicted so retry is possible.
  Device loss rejects subsequent work with an explicit recreation message.
- Every operation destroys its temporary buffers after readback or failure.
  `dispose()` is idempotent, interrupts active work, clears caches, and destroys
  only a device that the backend requested itself.

A caller that supplies a shared GPUDevice should coordinate its own error-scope
usage with this backend; WebGPU scopes belong to the device, not the instance.

## Verification evidence

`node --check` passed for both JavaScript modules and the portable test file.

`test/parallel-webgpu.test.mjs` now preserves the actual-dispatch parity and failure
checks as a `node:test` suite. It imports the optional Dawn runtime from
`HBL_WEBGPU_MODULE`, without adding a production dependency or an absolute runtime
path to the repository. When that variable is unset, the suite explicitly skips
and explains how to enable it. A configured runtime that cannot load or provide
an adapter fails the test instead of silently skipping. `HBL_WEBGPU_BACKEND` can
optionally select a Dawn backend; otherwise Dawn selects an available backend.

Default invocation (one explicit skip):

```sh
node --test test/parallel-webgpu.test.mjs
```

Actual WebGPU invocation, with a separately installed Dawn `webgpu` module:

```sh
HBL_WEBGPU_MODULE=/path/to/webgpu/index.js \
  node --test test/parallel-webgpu.test.mjs
```

For a custom Vulkan software driver, set `VK_ICD_FILENAMES` to its ICD manifest as
well. This suite was executed using Dawn WebGPU and Vulkan Mesa llvmpipe (LLVM
19.1.7): **10 tests passed, 0 failed, 0 skipped**, in approximately 1.4 seconds.
It compared results with the separate CPU reference:

- All pipelines compiled and dispatched successfully.
- 1,362,861 scalar comparisons passed, with appropriate f32 tolerance for affine
  mapping, stencil diffusion and sum reduction; integer outputs/order were exact.
- Covered empty/single-element inputs and sizes around workgroup/block boundaries;
  the recursive scan passed at the full 1,048,576-element limit with u32 wrap.
- Covered stable compaction across recursive scan levels, all/none-selected cases,
  non-power-of-two sort lengths, duplicate keys and `0xffffffff` keys.
- Covered stencil clamp/wrap, one-row/one-column/one-cell grids, zero/multiple ticks
  and zero diffusion with extreme f32 input.
- Covered histogram range endpoints and excluded values; spatial grids through
  65,536 cells, empty positions, clamping and overflowing finite coordinate
  differences; exact cell counts, offsets and stable grouping all matched.
- Covered empty/isolated/directed/cyclic CSR graphs, duplicate and multiple sources,
  depth caps and a 130-node chain. Invalid inputs were rejected, and concurrently
  requested operations completed correctly through serialization.
- No uncaptured GPU errors occurred.

A real-device failure subtest intentionally submits invalid WGSL, confirms
named/line-numbered compilation diagnostics, resource cleanup and failed-cache
removal, then recovers with a successful dispatch. It also verifies a caller-owned
outer validation scope remains balanced and empty, interruption by `dispose()`,
reuse of a borrowed device after backend disposal, device-loss rejection, repeated
disposal, and input snapshotting before caller mutation. The suite destroys its
devices and releases Dawn on completion or failure. No uncaptured GPU errors
occurred.

These checks validate compute semantics on a software Vulkan implementation, not
hardware performance or cross-browser coverage. Browser integration, PR/CI
and live deployment remain owned by the coordinator.

## Tradeoffs and remaining constraints

The public API is a typed-array convenience API: every call uploads and reads back.
`lastRun.elapsedMs` includes pipeline compilation when needed, command encoding,
transfers and readback; validation occurs before that timer. It is not a GPU-only
timer and is not evidence of speedup over CPU execution. GPU-resident chaining is a
future API extension rather than an implied property of these methods.

Bitonic sort is straightforward and stable through explicit original indices, but
has O(n log² n) work and O(log² n) dispatches; large datasets may favor a radix-sort
extension. BFS scans nodes once per level and does not stop the command sequence
early when a frontier empties; its bounded depth keeps this implementation finite,
but a compacted frontier is a useful future optimization. Floating point overflow,
underflow and operation ordering remain numerical limits, so cross-device bitwise
identity is not promised for f32 arithmetic.
