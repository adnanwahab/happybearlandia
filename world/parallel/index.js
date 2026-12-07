import * as reference from './cpu.js';
import { WebGPUPrimitives } from './gpu.js';

export { WebGPUPrimitives };
export { VERSION, MAX_ELEMENTS, MAX_GRID_CELLS } from './cpu.js';
export { reference };

const METHODS = Object.freeze(['map', 'stencil2d', 'reduce', 'histogram', 'scan', 'compact', 'sortKeys', 'spatialBins', 'traverseGraph']);

/** Typed-array convenience API. GPU timings include upload, dispatch, and readback. */
export async function createParallelCompute({ backend = 'auto', device } = {}) {
  if (!['auto', 'cpu', 'webgpu'].includes(backend)) throw new TypeError('backend must be auto, cpu, or webgpu');
  let fallbackReason = null;
  if (backend !== 'cpu') {
    try {
      const gpu = await WebGPUPrimitives.create({ device });
      gpu.version = reference.VERSION;
      gpu.fallbackReason = null;
      return gpu;
    } catch (error) {
      if (backend === 'webgpu' || device) throw error;
      fallbackReason = error instanceof Error ? error.message : String(error);
    }
  }
  let disposed = false;
  const engine = { backend: 'cpu', version: reference.VERSION, fallbackReason, dispose() { disposed = true; } };
  for (const method of METHODS) engine[method] = async (...args) => {
    if (disposed) throw new Error('Parallel compute engine has been disposed.');
    return reference[method](...args);
  };
  return engine;
}
