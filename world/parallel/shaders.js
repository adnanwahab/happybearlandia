// Portable WGSL kernels: 64 invocations per workgroup, no subgroup extension.
// Dispatch boundaries establish dependencies between whole-grid stages.
const params = `
struct Params {
  a: u32, b: u32, c: u32, d: u32,
  x: f32, y: f32, z: f32, w: f32,
}
@group(0) @binding(0) var<uniform> p: Params;
`;

export const shaders = {
  map: params + `
@group(0) @binding(1) var<storage, read> src: array<f32>;
@group(0) @binding(2) var<storage, read_write> dst: array<f32>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i < p.a) { dst[i] = src[i] * p.x + p.y; }
}`,

  stencil: params + `
@group(0) @binding(1) var<storage, read> src: array<f32>;
@group(0) @binding(2) var<storage, read_write> dst: array<f32>;
fn cell(x: i32, y: i32) -> f32 {
  var xx = clamp(x, 0, i32(p.b) - 1);
  var yy = clamp(y, 0, i32(p.c) - 1);
  if (p.d == 1u) {
    xx = (x + i32(p.b)) % i32(p.b);
    yy = (y + i32(p.c)) % i32(p.c);
  }
  return src[u32(yy) * p.b + u32(xx)];
}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= p.a) { return; }
  let x = i32(i % p.b);
  let y = i32(i / p.b);
  let center = src[i];
  let neighbors = ((cell(x - 1, y) + cell(x + 1, y)) + cell(x, y - 1)) + cell(x, y + 1);
  dst[i] = center + p.x * (neighbors - 4.0 * center);
}`,

  histogram: params + `
@group(0) @binding(1) var<storage, read> src: array<f32>;
@group(0) @binding(2) var<storage, read_write> counts: array<atomic<u32>>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= p.a) { return; }
  let value = src[i];
  if (value < p.x || value > p.y) { return; }
  let fraction = (value - p.x) / (p.y - p.x);
  let bin = min(u32(floor(fraction * f32(p.b))), p.b - 1u);
  atomicAdd(&counts[bin], 1u);
}`,

  scanBlocks: params + `
@group(0) @binding(1) var<storage, read> src: array<u32>;
@group(0) @binding(2) var<storage, read_write> dst: array<u32>;
@group(0) @binding(3) var<storage, read_write> totals: array<u32>;
var<workgroup> scratch: array<u32, 128>;
@compute @workgroup_size(64)
fn main(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) lane: u32) {
  let base = group.x * 128u;
  var left = 0u;
  var right = 0u;
  if (base + lane < p.a) { left = src[base + lane]; }
  if (base + lane + 64u < p.a) { right = src[base + lane + 64u]; }
  scratch[lane] = left;
  scratch[lane + 64u] = right;
  var stride = 1u;
  for (var remaining = 64u; remaining > 0u; remaining = remaining / 2u) {
    workgroupBarrier();
    if (lane < remaining) {
      let a = stride * (2u * lane + 1u) - 1u;
      let b = stride * (2u * lane + 2u) - 1u;
      scratch[b] = scratch[b] + scratch[a];
    }
    stride = stride * 2u;
  }
  workgroupBarrier();
  if (lane == 0u) {
    totals[group.x] = scratch[127];
    scratch[127] = 0u;
  }
  for (var remaining = 1u; remaining < 128u; remaining = remaining * 2u) {
    stride = stride / 2u;
    workgroupBarrier();
    if (lane < remaining) {
      let a = stride * (2u * lane + 1u) - 1u;
      let b = stride * (2u * lane + 2u) - 1u;
      let saved = scratch[a];
      scratch[a] = scratch[b];
      scratch[b] = scratch[b] + saved;
    }
  }
  workgroupBarrier();
  if (base + lane < p.a) { dst[base + lane] = scratch[lane]; }
  if (base + lane + 64u < p.a) { dst[base + lane + 64u] = scratch[lane + 64u]; }
}`,

  scanAdd: params + `
@group(0) @binding(1) var<storage, read_write> dst: array<u32>;
@group(0) @binding(2) var<storage, read> blockOffsets: array<u32>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i < p.a) { dst[i] = dst[i] + blockOffsets[i / 128u]; }
}`,

  compact: params + `
@group(0) @binding(1) var<storage, read> src: array<f32>;
@group(0) @binding(2) var<storage, read> flags: array<u32>;
@group(0) @binding(3) var<storage, read> offsets: array<u32>;
struct Selected { value: f32, index: u32 }
@group(0) @binding(4) var<storage, read_write> dst: array<Selected>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i < p.a && flags[i] == 1u) { dst[offsets[i]] = Selected(src[i], i); }
}`,

  total: params + `
@group(0) @binding(1) var<storage, read> values: array<u32>;
@group(0) @binding(2) var<storage, read> offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> dst: array<u32>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x == 0u) { dst[p.b] = offsets[p.a - 1u] + values[p.a - 1u]; }
}`,

  sortInit: params + `
@group(0) @binding(1) var<storage, read> keys: array<u32>;
struct Pair { key: u32, index: u32 }
@group(0) @binding(2) var<storage, read_write> dst: array<Pair>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= p.b) { return; }
  var pair = Pair(0xffffffffu, 0xffffffffu);
  if (i < p.a) { pair = Pair(keys[i], i); }
  dst[i] = pair;
}`,

  sortPass: params + `
struct Pair { key: u32, index: u32 }
@group(0) @binding(1) var<storage, read> src: array<Pair>;
@group(0) @binding(2) var<storage, read_write> dst: array<Pair>;
fn less(a: Pair, b: Pair) -> bool {
  return a.key < b.key || (a.key == b.key && a.index < b.index);
}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= p.a) { return; }
  let other = i ^ p.b;
  let a = src[i];
  let b = src[other];
  let ascending = (i & p.c) == 0u;
  let low = (i & p.b) == 0u;
  let wantMinimum = ascending == low;
  var selected = a;
  if ((wantMinimum && less(b, a)) || (!wantMinimum && less(a, b))) { selected = b; }
  dst[i] = selected;
}`,

  binCells: params + `
@group(0) @binding(1) var<storage, read> positions: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> ids: array<u32>;
@group(0) @binding(3) var<storage, read_write> counts: array<atomic<u32>>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= p.a) { return; }
  let point = positions[i];
  let x = u32(clamp(floor((point.x - p.y) / p.x), 0.0, f32(p.b - 1u)));
  let y = u32(clamp(floor((point.y - p.z) / p.x), 0.0, f32(p.c - 1u)));
  let cell = y * p.b + x;
  ids[i] = cell;
  atomicAdd(&counts[cell], 1u);
}`,

  graphInit: params + `
@group(0) @binding(1) var<storage, read_write> distance: array<atomic<u32>>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x < p.a) { atomicStore(&distance[gid.x], 0xffffffffu); }
}`,

  graphSeed: params + `
@group(0) @binding(1) var<storage, read> sources: array<u32>;
@group(0) @binding(2) var<storage, read_write> distance: array<atomic<u32>>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x < p.a) { atomicStore(&distance[sources[gid.x]], 0u); }
}`,

  graphStep: params + `
@group(0) @binding(1) var<storage, read> offsets: array<u32>;
@group(0) @binding(2) var<storage, read> edges: array<u32>;
@group(0) @binding(3) var<storage, read_write> distance: array<atomic<u32>>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= p.a) { return; }
  // A dispatch only expands one completed BFS level. New discoveries have
  // level + 1, so they cannot be expanded early in this same dispatch.
  if (atomicLoad(&distance[i]) != p.b) { return; }
  for (var edge = offsets[i]; edge < offsets[i + 1u]; edge = edge + 1u) {
    atomicMin(&distance[edges[edge]], p.b + 1u);
  }
}`,
};

export function reductionShader(operation) {
  const expression = { sum: 'a + b', min: 'min(a, b)', max: 'max(a, b)' }[operation];
  const identity = { sum: '0.0', min: '3.402823466e+38', max: '-3.402823466e+38' }[operation];
  if (!expression) throw new RangeError('Unknown reduction operation');
  return params + `
@group(0) @binding(1) var<storage, read> src: array<f32>;
@group(0) @binding(2) var<storage, read_write> dst: array<f32>;
var<workgroup> scratch: array<f32, 64>;
fn combine(a: f32, b: f32) -> f32 { return ` + expression + `; }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u,
        @builtin(workgroup_id) group: vec3u,
        @builtin(local_invocation_index) lane: u32) {
  var value = ` + identity + `;
  if (gid.x < p.a) { value = src[gid.x]; }
  scratch[lane] = value;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride / 2u) {
    if (lane < stride) { scratch[lane] = combine(scratch[lane], scratch[lane + stride]); }
    workgroupBarrier();
  }
  if (lane == 0u) { dst[group.x] = scratch[0]; }
}`;
}
