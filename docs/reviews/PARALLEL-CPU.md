# Parallel CPU reference review

## Owned slice and acceptance

Own `world/parallel/cpu.js`, `test/parallel-primitives.test.mjs`, and this record.
The coordinating agent owns shared architecture, navigation, GPU integration,
the implementation plan, PR and deployment. Deliver pure CPU references for all
eight requested building-block categories, including a stable key sort within
the spatial category. Verify hand-derived outcomes, invariants, boundary cases,
input immutability and explicit failure behavior before integration.

The numerical fixture library introduces no resident behavioral rules, social
state authority or model clock. Read `docs/models/README.md` and the product
design; existing Population/City ODD descriptions remain unchanged.

## Contract decisions

- Version `parallel-primitives.1.0.0`; all methods copy caller-owned input.
- Numeric arrays normalize to f32; reject NaN, infinities, values outside f32
  range, BigInt views and DataViews. Arithmetic itself may overflow like WGSL.
- Arrays have at most 1,048,576 scalar elements; XY positions therefore have
  at most 524,288 points. Grids have at most 65,536 cells.
- Stencil is a synchronous four-neighbor diffusion step, with clamp or wrap
  boundaries, coefficient 0–0.25 and 0–256 steps. It is a numerical primitive,
  not a calibrated flood or heat model.
- Histogram accepts both endpoints, places max in the last bin and ignores
  finite out-of-range observations. Its f32 span must be finite and positive.
- Prefix sum is exclusive, with intentional unsigned 32-bit wrap semantics.
- Compaction and key sorting preserve source-index order among equal keys.
- Spatial coordinates are floored relative to the origin, then edge-clamped;
  width and height count cells. Offsets include the final total sentinel.
- CSR traversal follows outgoing directed edges, supports multiple/duplicate
  sources and depth zero, and uses `0xffffffff` for unreachable nodes. It
  accepts at most 4,096 nodes and depth 4,096, including an empty graph.

## Verification

`node --test test/parallel-primitives.test.mjs` passed **26 tests, 0 failures**.
Fixtures cover a hand-derived two-step diffusion impulse and conservation,
clamp/wrap differences, signed reductions and a 259-element tail, histogram
endpoints, 513-element scan boundaries and unsigned overflow, stable selection
and repeated-key sorting (including `0xffffffff` data), spatial offsets and
clamped points, directed shortest paths, cycles, duplicate sources, disconnected
nodes, depth limits, malformed data and caller-input immutability.

Node reports the checkout's existing implicit-ES-module package warning; tests
still execute successfully. No package configuration was changed for this
isolated slice. Browser and GPU parity are owned by the integration coordinator;
these CPU results do not establish GPU execution. GPU and CPU agents have shared
the f32 evaluation and validation rules; the coordinator will verify the combined
implementation before publishing its PR.
