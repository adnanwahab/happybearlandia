import { shaders, reductionShader } from './shaders.js';

const MAX_ELEMENTS = 1_048_576;
const MAX_GRID_CELLS = 65_536;
const MAX_GRAPH_NODES = 4_096;
const WORKGROUP = 64;
const U32_MAX = 0xffffffff;
const USAGE = { MAP_READ: 1, COPY_SRC: 4, COPY_DST: 8, UNIFORM: 64, STORAGE: 128 };
const clock = () => globalThis.performance?.now?.() ?? Date.now();

function integer(value, name, minimum, maximum) {
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(name + ' must be an integer from ' + minimum + ' to ' + maximum + '.');
  }
  return value;
}

function scalar(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isFinite(Math.fround(value))) {
    throw new TypeError(name + ' must be a finite, f32-representable number.');
  }
  return Math.fround(value);
}

function numericArray(value, name, maximum = MAX_ELEMENTS) {
  if (!Array.isArray(value) && !(ArrayBuffer.isView(value) && !(value instanceof DataView))) {
    throw new TypeError(name + ' must be a numeric array or typed array.');
  }
  if (value instanceof BigInt64Array || value instanceof BigUint64Array) {
    throw new TypeError(name + ' must not contain BigInt values.');
  }
  integer(value.length, name + '.length', 0, maximum);
  return value;
}

function floats(value, name = 'values') {
  numericArray(value, name);
  const result = new Float32Array(value.length);
  for (let i = 0; i < value.length; i++) result[i] = scalar(value[i], name + '[' + i + ']');
  return result;
}

function uints(value, name = 'values', maximum = MAX_ELEMENTS) {
  numericArray(value, name, maximum);
  const result = new Uint32Array(value.length);
  for (let i = 0; i < value.length; i++) result[i] = integer(value[i], name + '[' + i + ']', 0, U32_MAX);
  return result;
}

function grid(width, height) {
  integer(width, 'width', 1, MAX_GRID_CELLS);
  integer(height, 'height', 1, MAX_GRID_CELLS);
  integer(width * height, 'grid cell count', 1, MAX_GRID_CELLS);
}

function errorMessage(error) {
  return error?.message || String(error);
}

/**
 * Portable numerical WebGPU primitives with typed-array convenience results.
 *
 * Numeric work is computed by GPU kernels (empty/identity cases need no work).
 * Upload, encoding, compilation and readback are included in lastRun.elapsedMs;
 * input validation is before that timer. This is NOT a GPU-only timing.
 * Calls are serialized per instance to keep its error scopes and buffers
 * isolated. The convenience API does read back results; it is not a promise
 * of zero-copy, GPU-resident composition between public method calls.
 */
export class WebGPUPrimitives {
  static async create({ device } = {}) {
    let ownsDevice = false;
    if (!device) {
      if (!globalThis.navigator?.gpu) throw new Error('WebGPU is unavailable. Use the CPU reference or a WebGPU-enabled browser over HTTPS.');
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) throw new Error('No WebGPU adapter is available. The CPU reference remains available.');
      device = await adapter.requestDevice();
      ownsDevice = true;
    }
    try {
      return new WebGPUPrimitives(device, ownsDevice);
    } catch (error) {
      if (ownsDevice) device.destroy();
      throw error;
    }
  }

  constructor(device, ownsDevice = false) {
    if (!device || typeof device.createBuffer !== 'function' || typeof device.createComputePipelineAsync !== 'function') {
      throw new TypeError('A WebGPU GPUDevice is required.');
    }
    const needs = {
      maxComputeInvocationsPerWorkgroup: WORKGROUP,
      maxComputeWorkgroupSizeX: WORKGROUP,
      maxStorageBuffersPerShaderStage: 4,
      maxUniformBufferBindingSize: 32,
      maxComputeWorkgroupStorageSize: 512,
    };
    for (const [key, needed] of Object.entries(needs)) {
      if (!(device.limits?.[key] >= needed)) throw new Error('WebGPU device limit ' + key + ' is below ' + needed + '.');
    }
    this.backend = 'webgpu';
    this.device = device;
    this.ownsDevice = ownsDevice;
    this.disposed = false;
    this.lastRun = null;
    this._lost = null;
    this._pipelines = new Map();
    this._active = new Set();
    this._tail = Promise.resolve();
    device.lost.then(info => {
      if (!this.disposed) this._lost = new Error('WebGPU device lost: ' + (info.message || info.reason || 'unknown reason') + '. Recreate the backend.');
      this._pipelines.clear();
    }, error => {
      if (!this.disposed) this._lost = new Error('WebGPU connection failed: ' + errorMessage(error));
      this._pipelines.clear();
    });
  }

  _ready() {
    if (this.disposed) throw new Error('This WebGPU backend has been disposed.');
    if (this._lost) throw this._lost;
  }

  _run(operation, execute) {
    const task = async () => {
      this._ready();
      const started = clock();
      const context = { buffers: [], encoder: null };
      this._active.add(context);
      let scopes = 0;
      let result;
      let failure;
      try {
        this.device.pushErrorScope('out-of-memory');
        scopes++;
        this.device.pushErrorScope('validation');
        scopes++;
        context.encoder = this.device.createCommandEncoder({ label: 'Parallel ' + operation });
        result = await execute(context);
        this._ready();
      } catch (error) {
        failure = error;
      } finally {
        for (let scope = 0; scope < scopes; scope++) {
          try {
            const gpuError = await this.device.popErrorScope();
            if (gpuError && !failure) failure = new Error(operation + ': ' + errorMessage(gpuError));
          } catch (error) {
            if (!failure) failure = error;
          }
        }
        for (const buffer of context.buffers) {
          try { buffer.destroy(); } catch { /* Continue releasing other resources. */ }
        }
        this._active.delete(context);
      }
      this.lastRun = { operation, backend: 'webgpu', elapsedMs: clock() - started, includesTransfers: true, succeeded: !failure };
      if (failure) throw failure;
      return result;
    };
    const pending = this._tail.then(task, task);
    this._tail = pending.catch(() => {});
    return pending;
  }

  _buffer(context, size, label, usage = USAGE.STORAGE | USAGE.COPY_SRC | USAGE.COPY_DST) {
    this._ready();
    const bytes = Math.max(4, Math.ceil(size / 4) * 4);
    if (bytes > this.device.limits.maxBufferSize ||
        ((usage & USAGE.STORAGE) && bytes > this.device.limits.maxStorageBufferBindingSize)) {
      throw new RangeError(label + ' exceeds this WebGPU device buffer limit.');
    }
    const buffer = this.device.createBuffer({ label, size: bytes, usage });
    context.buffers.push(buffer);
    return buffer;
  }

  _upload(context, values, label) {
    const buffer = this._buffer(context, values.byteLength, label);
    if (values.byteLength) this.device.queue.writeBuffer(buffer, 0, values);
    return buffer;
  }

  _parameters(context, fields) {
    const bytes = new ArrayBuffer(32);
    const view = new DataView(bytes);
    for (const [i, key] of ['a', 'b', 'c', 'd'].entries()) view.setUint32(i * 4, fields[key] ?? 0, true);
    for (const [i, key] of ['x', 'y', 'z', 'w'].entries()) view.setFloat32(16 + i * 4, fields[key] ?? 0, true);
    const buffer = this._buffer(context, 32, 'Parallel parameters', USAGE.UNIFORM | USAGE.COPY_DST);
    this.device.queue.writeBuffer(buffer, 0, bytes);
    return buffer;
  }

  async _pipeline(key, source = shaders[key]) {
    if (!this._pipelines.has(key)) {
      const build = (async () => {
        const module = this.device.createShaderModule({ code: source, label: 'Parallel ' + key });
        const info = await module.getCompilationInfo();
        const errors = info.messages.filter(message => message.type === 'error');
        if (errors.length) throw new Error('WGSL ' + key + ': ' + errors.map(message => 'line ' + message.lineNum + ': ' + message.message).join('; '));
        return this.device.createComputePipelineAsync({ label: 'Parallel ' + key, layout: 'auto', compute: { module, entryPoint: 'main' } });
      })();
      this._pipelines.set(key, build);
      build.catch(() => { if (this._pipelines.get(key) === build) this._pipelines.delete(key); });
    }
    return this._pipelines.get(key);
  }

  async _dispatch(context, key, buffers, fields, items, source, groupSize = WORKGROUP) {
    if (!items) return;
    const groups = Math.ceil(items / groupSize);
    if (groups > this.device.limits.maxComputeWorkgroupsPerDimension) throw new RangeError('Dispatch exceeds this device workgroup limit.');
    const pipeline = await this._pipeline(key, source);
    this._ready();
    const params = this._parameters(context, fields);
    const bindGroup = this.device.createBindGroup({
      label: 'Parallel ' + key,
      layout: pipeline.getBindGroupLayout(0),
      entries: [params, ...buffers].map((buffer, binding) => ({ binding, resource: { buffer } })),
    });
    const pass = context.encoder.beginComputePass({ label: key });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(groups);
    pass.end();
  }

  async _read(context, outputs) {
    this._ready();
    const reads = outputs.map(({ buffer, length, Type }) => {
      const bytes = length * Type.BYTES_PER_ELEMENT;
      const staging = this._buffer(context, bytes, 'Parallel readback', USAGE.MAP_READ | USAGE.COPY_DST);
      context.encoder.copyBufferToBuffer(buffer, 0, staging, 0, bytes);
      return { staging, bytes, Type, length };
    });
    this.device.queue.submit([context.encoder.finish()]);
    try {
      await Promise.all(reads.map(({ staging, bytes }) => staging.mapAsync(1, 0, bytes)));
      return reads.map(({ staging, Type, length }) => new Type(staging.getMappedRange()).slice(0, length));
    } finally {
      for (const { staging } of reads) if (staging.mapState === 'mapped') staging.unmap();
    }
  }

  async _scanBuffer(context, source, length) {
    const groups = Math.ceil(length / 128);
    const result = this._buffer(context, length * 4, 'Exclusive scan');
    const totals = this._buffer(context, groups * 4, 'Scan block sums');
    await this._dispatch(context, 'scanBlocks', [source, result, totals], { a: length }, length, undefined, 128);
    if (groups > 1) {
      const offsets = await this._scanBuffer(context, totals, groups);
      await this._dispatch(context, 'scanAdd', [result, offsets], { a: length }, length);
    }
    return result;
  }

  async _sortBuffer(context, keys, length) {
    let padded = 1;
    while (padded < length) padded *= 2;
    const states = [
      this._buffer(context, padded * 8, 'Sort pairs A'),
      this._buffer(context, padded * 8, 'Sort pairs B'),
    ];
    await this._dispatch(context, 'sortInit', [keys, states[0]], { a: length, b: padded }, padded);
    let current = 0;
    for (let width = 2; width <= padded; width *= 2) {
      for (let stride = width / 2; stride >= 1; stride /= 2) {
        await this._dispatch(context, 'sortPass', [states[current], states[1 - current]], { a: padded, b: stride, c: width }, padded);
        current = 1 - current;
      }
    }
    return states[current];
  }

  async map(values, { scale = 1, bias = 0 } = {}) {
    const data = floats(values);
    scale = scalar(scale, 'scale');
    bias = scalar(bias, 'bias');
    return this._run('map', async context => {
      if (!data.length) return data;
      const source = this._upload(context, data, 'Map input');
      const output = this._buffer(context, data.byteLength, 'Map result');
      await this._dispatch(context, 'map', [source, output], { a: data.length, x: scale, y: bias }, data.length);
      const [result] = await this._read(context, [{ buffer: output, length: data.length, Type: Float32Array }]);
      return result;
    });
  }

  async stencil2d(values, width, height, { diffusion = 0.15, steps = 1, boundary = 'clamp' } = {}) {
    const data = floats(values);
    grid(width, height);
    if (data.length !== width * height) throw new RangeError('values length must equal width * height.');
    diffusion = scalar(diffusion, 'diffusion');
    if (diffusion < 0 || diffusion > 0.25) throw new RangeError('diffusion must be from 0 to 0.25.');
    integer(steps, 'steps', 0, 256);
    if (!['clamp', 'wrap'].includes(boundary)) throw new RangeError('boundary must be clamp or wrap.');
    return this._run('stencil2d', async context => {
      const states = [this._upload(context, data, 'Stencil previous'), this._buffer(context, data.byteLength, 'Stencil next')];
      const ticks = diffusion === 0 ? 0 : steps;
      for (let step = 0; step < ticks; step++) {
        await this._dispatch(context, 'stencil', [states[step % 2], states[1 - step % 2]], {
          a: data.length, b: width, c: height, d: boundary === 'wrap' ? 1 : 0, x: diffusion,
        }, data.length);
      }
      const [result] = await this._read(context, [{ buffer: states[ticks % 2], length: data.length, Type: Float32Array }]);
      return result;
    });
  }

  async reduce(values, { op = 'sum' } = {}) {
    const data = floats(values);
    if (!['sum', 'min', 'max'].includes(op)) throw new RangeError('op must be sum, min, or max.');
    return this._run('reduce', async context => {
      if (!data.length) return { sum: 0, min: Infinity, max: -Infinity }[op];
      let source = this._upload(context, data, 'Reduction input');
      let length = data.length;
      while (length > 1) {
        const nextLength = Math.ceil(length / WORKGROUP);
        const output = this._buffer(context, nextLength * 4, 'Reduction partials');
        await this._dispatch(context, 'reduce-' + op, [source, output], { a: length }, length, reductionShader(op));
        source = output;
        length = nextLength;
      }
      const [result] = await this._read(context, [{ buffer: source, length: 1, Type: Float32Array }]);
      return result[0];
    });
  }

  async histogram(values, { bins = 16, min = 0, max = 1 } = {}) {
    const data = floats(values);
    integer(bins, 'bins', 1, MAX_GRID_CELLS);
    min = scalar(min, 'min');
    max = scalar(max, 'max');
    const span = Math.fround(max - min);
    if (!(span > 0) || !Number.isFinite(span)) throw new RangeError('Histogram max - min must be positive and finite in f32.');
    return this._run('histogram', async context => {
      if (!data.length) return new Uint32Array(bins);
      const source = this._upload(context, data, 'Histogram input');
      // Newly allocated WebGPU buffers are initialized to zero.
      const counts = this._buffer(context, bins * 4, 'Histogram bins');
      await this._dispatch(context, 'histogram', [source, counts], { a: data.length, b: bins, x: min, y: max }, data.length);
      const [result] = await this._read(context, [{ buffer: counts, length: bins, Type: Uint32Array }]);
      return result;
    });
  }

  async scan(values) {
    const data = uints(values);
    return this._run('scan', async context => {
      if (!data.length) return data;
      const source = this._upload(context, data, 'Scan input');
      const output = await this._scanBuffer(context, source, data.length);
      const [result] = await this._read(context, [{ buffer: output, length: data.length, Type: Uint32Array }]);
      return result;
    });
  }

  async compact(values, flags) {
    const data = floats(values);
    const mask = uints(flags, 'flags');
    if (mask.length !== data.length) throw new RangeError('flags and values must have equal lengths.');
    if (mask.some(value => value > 1)) throw new RangeError('flags must contain only 0 or 1.');
    return this._run('compact', async context => {
      if (!data.length) return { values: data, indices: new Uint32Array(), count: 0 };
      const source = this._upload(context, data, 'Compaction input');
      const selected = this._upload(context, mask, 'Compaction flags');
      const offsets = await this._scanBuffer(context, selected, mask.length);
      const output = this._buffer(context, data.length * 8, 'Stable compacted pairs');
      const countBuffer = this._buffer(context, 4, 'Compacted count');
      await this._dispatch(context, 'compact', [source, selected, offsets, output], { a: data.length }, data.length);
      await this._dispatch(context, 'total', [selected, offsets, countBuffer], { a: mask.length, b: 0 }, 1);
      const [packed, countResult] = await this._read(context, [
        { buffer: output, length: data.length * 2, Type: Uint32Array },
        { buffer: countBuffer, length: 1, Type: Uint32Array },
      ]);
      const count = countResult[0];
      const valuesOut = new Float32Array(count);
      const indices = new Uint32Array(count);
      const floatsOut = new Float32Array(packed.buffer);
      for (let i = 0; i < count; i++) { valuesOut[i] = floatsOut[i * 2]; indices[i] = packed[i * 2 + 1]; }
      return { values: valuesOut, indices, count };
    });
  }

  async sortKeys(keys) {
    const data = uints(keys, 'keys');
    return this._run('sortKeys', async context => {
      if (!data.length) return { keys: data, indices: new Uint32Array() };
      const input = this._upload(context, data, 'Sort keys');
      const sorted = await this._sortBuffer(context, input, data.length);
      const [pairs] = await this._read(context, [{ buffer: sorted, length: data.length * 2, Type: Uint32Array }]);
      const keysOut = new Uint32Array(data.length);
      const indices = new Uint32Array(data.length);
      for (let i = 0; i < data.length; i++) { keysOut[i] = pairs[i * 2]; indices[i] = pairs[i * 2 + 1]; }
      return { keys: keysOut, indices };
    });
  }

  async spatialBins(positions, { width, height, cellSize = 1, originX = 0, originY = 0 } = {}) {
    const points = floats(positions, 'positions');
    if (points.length % 2) throw new RangeError('positions must contain x,y pairs.');
    grid(width, height);
    cellSize = scalar(cellSize, 'cellSize');
    originX = scalar(originX, 'originX');
    originY = scalar(originY, 'originY');
    if (!(cellSize > 0)) throw new RangeError('cellSize must be positive.');
    const length = points.length / 2;
    const cells = width * height;
    return this._run('spatialBins', async context => {
      if (!length) return { cellIds: new Uint32Array(), counts: new Uint32Array(cells), offsets: new Uint32Array(cells + 1), indices: new Uint32Array() };
      const source = this._upload(context, points, 'Spatial positions');
      const ids = this._buffer(context, length * 4, 'Spatial cell IDs');
      const counts = this._buffer(context, cells * 4, 'Spatial cell counts');
      await this._dispatch(context, 'binCells', [source, ids, counts], {
        a: length, b: width, c: height, x: cellSize, y: originX, z: originY,
      }, length);
      const prefix = await this._scanBuffer(context, counts, cells);
      const offsets = this._buffer(context, (cells + 1) * 4, 'Spatial cell offsets');
      context.encoder.copyBufferToBuffer(prefix, 0, offsets, 0, cells * 4);
      await this._dispatch(context, 'total', [counts, prefix, offsets], { a: cells, b: cells }, 1);
      const sorted = await this._sortBuffer(context, ids, length);
      const [cellIds, countsOut, offsetsOut, pairs] = await this._read(context, [
        { buffer: ids, length, Type: Uint32Array },
        { buffer: counts, length: cells, Type: Uint32Array },
        { buffer: offsets, length: cells + 1, Type: Uint32Array },
        { buffer: sorted, length: length * 2, Type: Uint32Array },
      ]);
      const indices = new Uint32Array(length);
      for (let i = 0; i < length; i++) indices[i] = pairs[i * 2 + 1];
      return { cellIds, counts: countsOut, offsets: offsetsOut, indices };
    });
  }

  async traverseGraph(graph, sources, { maxDepth } = {}) {
    if (!graph || typeof graph !== 'object') throw new TypeError('graph must contain CSR offsets and edges.');
    const offsets = uints(graph.offsets, 'offsets', MAX_GRAPH_NODES + 1);
    const edges = uints(graph.edges, 'edges');
    const roots = uints(sources, 'sources', MAX_GRAPH_NODES);
    if (!offsets.length) throw new RangeError('CSR offsets must contain at least [0].');
    const nodes = integer(offsets.length - 1, 'graph node count', 0, MAX_GRAPH_NODES);
    if (offsets[0] !== 0 || offsets[nodes] !== edges.length) throw new RangeError('CSR offsets must start at 0 and end at edges.length.');
    for (let i = 1; i < offsets.length; i++) {
      if (offsets[i] < offsets[i - 1] || offsets[i] > edges.length) throw new RangeError('CSR offsets must be monotone and within edges.length.');
    }
    for (const target of edges) if (target >= nodes) throw new RangeError('CSR edges must reference existing nodes.');
    for (const root of roots) if (root >= nodes) throw new RangeError('sources must reference existing nodes.');
    if (maxDepth === undefined) maxDepth = Math.max(0, nodes - 1);
    integer(maxDepth, 'maxDepth', 0, MAX_GRAPH_NODES);
    return this._run('traverseGraph', async context => {
      if (!nodes) return new Uint32Array();
      const distances = this._buffer(context, nodes * 4, 'Graph distances');
      await this._dispatch(context, 'graphInit', [distances], { a: nodes }, nodes);
      if (roots.length) {
        const rootBuffer = this._upload(context, roots, 'Graph sources');
        const offsetBuffer = this._upload(context, offsets, 'Graph CSR offsets');
        const edgeBuffer = this._upload(context, edges, 'Graph CSR edges');
        await this._dispatch(context, 'graphSeed', [rootBuffer, distances], { a: roots.length }, roots.length);
        for (let level = 0; level < Math.min(maxDepth, nodes - 1); level++) {
          await this._dispatch(context, 'graphStep', [offsetBuffer, edgeBuffer, distances], { a: nodes, b: level }, nodes);
        }
      }
      const [result] = await this._read(context, [{ buffer: distances, length: nodes, Type: Uint32Array }]);
      return result;
    });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this._pipelines.clear();
    for (const context of this._active) {
      for (const buffer of context.buffers) {
        try { buffer.destroy(); } catch { /* Continue cleanup. */ }
      }
    }
    if (this.ownsDevice) this.device.destroy();
  }
}
