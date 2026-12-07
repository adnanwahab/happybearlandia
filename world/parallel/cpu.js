/**
 * Deterministic CPU references for the parallel-primitives.1.0.0 contract.
 * Inputs are copied and numeric float inputs are normalized to f32. Floating
 * arithmetic can overflow, as it can in WGSL; comparisons need an appropriate
 * tolerance rather than a promise of cross-device bitwise identity.
 */
export const VERSION = 'parallel-primitives.1.0.0';
export const MAX_ELEMENTS = 1_048_576;
export const MAX_GRID_CELLS = 65_536;

const UINT_MAX = 0xffff_ffff;
const MAX_GRAPH_NODES = 4_096;
const f32 = Math.fround;

function arrayInput(value, name, maximum = MAX_ELEMENTS) {
  const view = ArrayBuffer.isView(value);
  if ((!Array.isArray(value) && !view) || typeof value.length !== 'number'
      || /Big(?:Int|Uint)64Array/.test(Object.prototype.toString.call(value))) {
    throw new TypeError(`${name} must be an array or a numeric typed array`);
  }
  if (value.length > maximum) throw new RangeError(`${name} exceeds ${maximum} elements`);
  return value;
}

function float(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isFinite(f32(value))) {
    throw new TypeError(`${name} must be a finite f32-representable number`);
  }
  return f32(value);
}

function integer(value, name, minimum, maximum) {
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`${name} must be an integer from ${minimum} to ${maximum}`);
  }
  return value;
}

function floats(values, name = 'values') {
  arrayInput(values, name);
  const result = new Float32Array(values.length);
  for (let i = 0; i < values.length; i++) result[i] = float(values[i], `${name}[${i}]`);
  return result;
}

function uints(values, name = 'values', maximum = MAX_ELEMENTS) {
  arrayInput(values, name, maximum);
  const result = new Uint32Array(values.length);
  for (let i = 0; i < values.length; i++) {
    result[i] = integer(values[i], `${name}[${i}]`, 0, UINT_MAX);
  }
  return result;
}

function grid(width, height) {
  integer(width, 'width', 1, MAX_GRID_CELLS);
  integer(height, 'height', 1, MAX_GRID_CELLS);
  if (width * height > MAX_GRID_CELLS) {
    throw new RangeError(`grid exceeds ${MAX_GRID_CELLS} cells`);
  }
  return width * height;
}

/** Apply an affine numeric map. This API does not accept arbitrary JS callbacks. */
export function map(values, { scale = 1, bias = 0 } = {}) {
  scale = float(scale, 'scale');
  bias = float(bias, 'bias');
  const result = floats(values);
  for (let i = 0; i < result.length; i++) result[i] = f32(f32(result[i] * scale) + bias);
  return result;
}

/** Four-neighbor diffusion on a row-major grid, with a synchronous tick. */
export function stencil2d(values, width, height, { diffusion = 0.15, steps = 1, boundary = 'clamp' } = {}) {
  const size = grid(width, height);
  diffusion = float(diffusion, 'diffusion');
  if (diffusion < 0 || diffusion > 0.25) throw new RangeError('diffusion must be between 0 and 0.25');
  integer(steps, 'steps', 0, 256);
  if (boundary !== 'clamp' && boundary !== 'wrap') throw new TypeError('boundary must be clamp or wrap');
  let current = floats(values);
  if (current.length !== size) throw new RangeError('values length must equal width * height');
  if (!steps || diffusion === 0) return current;
  let next = new Float32Array(size);
  const wrap = boundary === 'wrap';
  for (let step = 0; step < steps; step++) {
    for (let y = 0; y < height; y++) {
      const up = (y > 0 ? y - 1 : wrap ? height - 1 : y) * width;
      const down = (y + 1 < height ? y + 1 : wrap ? 0 : y) * width;
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const left = row + (x > 0 ? x - 1 : wrap ? width - 1 : x);
        const right = row + (x + 1 < width ? x + 1 : wrap ? 0 : x);
        const i = row + x;
        const neighbors = f32(f32(f32(current[left] + current[right]) + current[up + x]) + current[down + x]);
        const laplacian = f32(neighbors - f32(4 * current[i]));
        next[i] = f32(current[i] + f32(diffusion * laplacian));
      }
    }
    [current, next] = [next, current];
  }
  return current;
}

/** Pairwise f32 sum, minimum, or maximum; empty inputs have the usual identities. */
export function reduce(values, { op = 'sum' } = {}) {
  if (!['sum', 'min', 'max'].includes(op)) throw new TypeError('op must be sum, min or max');
  const input = floats(values);
  if (!input.length) return op === 'sum' ? 0 : op === 'min' ? Infinity : -Infinity;
  if (op !== 'sum') {
    let value = input[0];
    for (let i = 1; i < input.length; i++) value = op === 'min' ? Math.min(value, input[i]) : Math.max(value, input[i]);
    return value;
  }
  // Reuse a private copy for a balanced tree: no caller-owned memory is changed.
  for (let length = input.length; length > 1; length = Math.ceil(length / 2)) {
    for (let i = 0; i < Math.ceil(length / 2); i++) {
      input[i] = i * 2 + 1 < length ? f32(input[i * 2] + input[i * 2 + 1]) : input[i * 2];
    }
  }
  return input[0];
}

/** Count finite values in [min,max]; max belongs to the final bin. */
export function histogram(values, { bins = 16, min = 0, max = 1 } = {}) {
  integer(bins, 'bins', 1, MAX_GRID_CELLS);
  min = float(min, 'min');
  max = float(max, 'max');
  const span = f32(max - min);
  if (!(span > 0) || !Number.isFinite(span)) throw new RangeError('histogram requires a positive finite f32 range');
  const input = floats(values);
  const result = new Uint32Array(bins);
  for (const value of input) {
    if (value < min || value > max) continue;
    const bin = Math.min(bins - 1, Math.floor(f32(f32(f32(value - min) / span) * bins)));
    result[bin]++;
  }
  return result;
}

/** Exclusive u32 prefix sum. Addition intentionally wraps modulo 2^32. */
export function scan(values) {
  const input = uints(values);
  const result = new Uint32Array(input.length);
  let sum = 0;
  for (let i = 0; i < input.length; i++) {
    result[i] = sum;
    sum = (sum + input[i]) >>> 0;
  }
  return result;
}

/** Stable selection; flags must be 0 or 1, rather than arbitrary truthy values. */
export function compact(values, flags) {
  const input = floats(values);
  const mask = uints(flags, 'flags');
  if (mask.length !== input.length) throw new RangeError('flags and values must have equal lengths');
  let count = 0;
  for (const flag of mask) {
    if (flag > 1) throw new RangeError('flags must contain only 0 or 1');
    count += flag;
  }
  const result = new Float32Array(count);
  const indices = new Uint32Array(count);
  for (let i = 0, destination = 0; i < input.length; i++) {
    if (mask[i]) {
      result[destination] = input[i];
      indices[destination++] = i;
    }
  }
  return { values: result, indices, count };
}

/** Stable ascending u32-key order, including keys equal to UINT_MAX. */
export function sortKeys(keys) {
  const input = uints(keys, 'keys');
  const indices = Uint32Array.from(input, (_, i) => i);
  indices.sort((a, b) => input[a] - input[b] || a - b);
  return { keys: Uint32Array.from(indices, i => input[i]), indices };
}

/**
 * Group flat XY positions by row-major cell ID. Grid dimensions count cells.
 * Out-of-grid positions clamp to the edge. Each cell retains input order.
 */
export function spatialBins(positions, { width, height, cellSize = 1, originX = 0, originY = 0 } = {}) {
  const cellCount = grid(width, height);
  cellSize = float(cellSize, 'cellSize');
  originX = float(originX, 'originX');
  originY = float(originY, 'originY');
  if (!(cellSize > 0)) throw new RangeError('cellSize must be positive');
  const input = floats(positions, 'positions');
  if (input.length % 2) throw new RangeError('positions must contain complete x,y pairs');
  const count = input.length / 2;
  const cellIds = new Uint32Array(count);
  const counts = new Uint32Array(cellCount);
  for (let i = 0; i < count; i++) {
    const x = Math.max(0, Math.min(width - 1, Math.floor(f32(f32(input[i * 2] - originX) / cellSize))));
    const y = Math.max(0, Math.min(height - 1, Math.floor(f32(f32(input[i * 2 + 1] - originY) / cellSize))));
    const id = y * width + x;
    cellIds[i] = id;
    counts[id]++;
  }
  const offsets = new Uint32Array(cellCount + 1);
  for (let cell = 0; cell < cellCount; cell++) offsets[cell + 1] = offsets[cell] + counts[cell];
  const cursors = offsets.slice(0, cellCount);
  const indices = new Uint32Array(count);
  for (let i = 0; i < count; i++) indices[cursors[cellIds[i]]++] = i;
  return { cellIds, counts, offsets, indices };
}

/** Directed CSR multi-source breadth-first traversal; unreachable is UINT_MAX. */
export function traverseGraph(graph, sources, { maxDepth } = {}) {
  if (!graph || typeof graph !== 'object') throw new TypeError('graph must contain offsets and edges');
  const offsets = uints(graph.offsets, 'offsets', MAX_GRAPH_NODES + 1);
  const edges = uints(graph.edges, 'edges');
  if (!offsets.length) throw new RangeError('CSR offsets must include at least the initial zero');
  const nodeCount = offsets.length - 1;
  if (offsets[0] !== 0 || offsets[nodeCount] !== edges.length) {
    throw new RangeError('CSR offsets must start at zero and end at edges.length');
  }
  for (let i = 1; i < offsets.length; i++) {
    if (offsets[i] < offsets[i - 1]) throw new RangeError('CSR offsets must be nondecreasing');
  }
  for (const edge of edges) {
    if (edge >= nodeCount) throw new RangeError('CSR edge is outside the graph');
  }
  const seeds = uints(sources, 'sources', MAX_GRAPH_NODES);
  for (const source of seeds) {
    if (source >= nodeCount) throw new RangeError('source is outside the graph');
  }
  if (maxDepth === undefined) maxDepth = Math.max(0, nodeCount - 1);
  integer(maxDepth, 'maxDepth', 0, MAX_GRAPH_NODES);
  const distances = new Uint32Array(nodeCount).fill(UINT_MAX);
  const queue = new Uint32Array(nodeCount);
  let head = 0;
  let tail = 0;
  for (const source of seeds) {
    if (distances[source] === UINT_MAX) {
      distances[source] = 0;
      queue[tail++] = source;
    }
  }
  while (head < tail) {
    const node = queue[head++];
    if (distances[node] >= maxDepth) continue;
    const distance = distances[node] + 1;
    for (let edge = offsets[node]; edge < offsets[node + 1]; edge++) {
      const neighbor = edges[edge];
      if (distances[neighbor] === UINT_MAX) {
        distances[neighbor] = distance;
        queue[tail++] = neighbor;
      }
    }
  }
  return distances;
}
