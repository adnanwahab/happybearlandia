# Reusable parallel primitives — integration review

PR: [#579](https://github.com/adnanwahab/happybearlandia/pull/579). Initial published
tree `8e86ef1fc3ee1677b236d36dd5f150ef16bb55fb` exactly matches the locally tested
tree. The connected GitHub API published the tree because this checkout has no
CLI push credential. Final independent integration review found no blocking
regressions; the PR carries current CI and release evidence.

## Request and scope

Add all eight requested parallel building blocks to HappyBearLandia, merge a PR, deploy the existing hosted application, and verify it in the cloud browser. The user explicitly authorized merge and deployment.

The completed implementation includes a shared async API, actual WGSL compute backend, synchronous CPU references, and `/tools/webgpu/parallel-algorithms.html`. The page is linked from the homepage, universe directory, and Compute Lab. It exposes seeded inputs, all eight operations, numerical outputs, explicit engine/timing labels, reusable code examples, full JSON exports, and 38 fixture checks.

This is a numerical algorithm library and synthetic playground, not a new social model. City/Population identity, time, persistence, and scientific claims are unchanged. Existing exhibits can import the library; their current engines have not been rewritten.

## Ownership and integration

- CPU worker: `cpu.js`, reference tests, `PARALLEL-CPU.md`; isolated worktree/branch.
- GPU worker: `gpu.js`, `shaders.js`, actual-execution tests, `PARALLEL-GPU.md`; isolated worktree/branch.
- Coordinator: public facade, fixtures/checks, playground, navigation, documentation, focused browser/CI integration, merge/deployment.

Shared contracts were agreed before implementation: bounded typed arrays, f32 input normalization, stable selection/sort, u32 wraparound for scan, clamped spatial bins, directed multi-source CSR traversal, exact integer comparisons, and tolerance-based float comparisons.

## Evidence before PR

- Node reference/runtime/PR hygiene: **37 tests passed**.
- Bun reference/runtime/existing navigation: **44 tests passed**.
- All **38 integrated verification cases passed on actual WebGPU**, followed by all eight default playground workloads. No uncaptured GPU errors.
- Portable Dawn/Vulkan suite: **10 tests passed**, **1,362,861 scalar CPU/GPU comparisons**, zero uncaptured errors. Includes maximum-size hierarchical scan, recursive compaction, stable maximum-key sorting, full spatial grid, graph cycles/depth, compilation retry, caller-owned device/scopes, interrupted cleanup, and device loss.
- CPU fixtures independently specify small answers and adversarial boundaries. Integration fault injection confirms that broken wrapped boundaries, scan offsets, and compaction indexing fail the displayed verification.
- Focused read-only review caught an export array-shape bug and a scan allocation label error; both are fixed and covered. It also identified missing wrapped/iterative stencil and cross-workgroup fixtures; both gaps are closed.

The GPU runtime used official Dawn 0.6.2 with Mesa llvmpipe software Vulkan. It verifies real WGSL compilation, dispatch, and readback. It does not measure physical GPU acceleration. No repository production dependencies were added for this runtime.

## Browser and release gates

`test/parallel-primitives.browser.config.js` covers normal Compute Lab navigation, all operations, verification, JSON download, unavailable-GPU recovery, invalid seed recovery, mobile layout, and actual browser WebGPU when an adapter is exposed.

[CI run 47845720597](https://github.com/adnanwahab/happybearlandia/actions/runs/47845720597) on `dffdfd691d2433a57bb7e7b655d3903284386523` passed all **four browser tests**, including real Chromium WebGPU with no skip, as well as 37 Node and 10 actual GPU tests. Its screenshot uploader exposed a relative-path mismatch: Playwright resolved output under `test/`, while upload expected the repository root. The config now uses an absolute root output directory and missing evidence fails the upload step. The PR carries the final rerun/artifact result; do not treat the initial run as having retained screenshots.

The production homepage was reachable in the cloud browser before this change. The existing Fly deployment session redirects to sign-in. No Fly deploy workflow exists in the repository; merge alone cannot update production. Fly CLI and a normal browser-auth path are prepared outside the repository. Deployment will use the exact merged revision, existing single writer and volume, retained health checks, and expected build-ID probes. No production deployment has occurred at this stage.

Current main already has failures in unrelated Mini Symphony telemetry expectation and downtown frame-budget checks. Focused gates and any new failures must be assessed on the candidate revision, without claiming those baseline failures were repaired.

## Material limits

The affine map is a built-in specialization, stencil is a scalar diffusion kernel, and traversal is unweighted BFS. The convenience API uploads and reads back each public call. Bitonic sorting is O(n log² n); BFS scans possible frontier nodes per bounded level. A buffer-resident production simulation API, custom shader generation, weighted routing, and hardware speedup benchmarks remain outside this slice. Those limits are documented beside the public API and timing controls.
