import * as cpu from './cpu.js';

export function compareResults(actual, expected, path = 'result') {
  if (typeof expected === 'number') {
    if (Object.is(actual, expected) || actual === expected) return null;
    if (Number.isFinite(actual) && Number.isFinite(expected) && Math.abs(actual - expected) <= 1e-5 + 2e-5 * Math.abs(expected)) return null;
    return `${path}: expected ${expected}, received ${actual}`;
  }
  if (ArrayBuffer.isView(expected) || Array.isArray(expected)) {
    if (!actual || actual.length !== expected.length) return `${path}: length differs`;
    const exact = expected instanceof Uint32Array;
    for (let i = 0; i < expected.length; i++) {
      if (exact && actual[i] !== expected[i]) return `${path}[${i}]: expected ${expected[i]}, received ${actual[i]}`;
      const error = exact ? null : compareResults(actual[i], expected[i], `${path}[${i}]`);
      if (error) return error;
    }
    return null;
  }
  for (const key of Object.keys(expected)) {
    if (!(key in (actual || {}))) return `${path}.${key}: missing`;
    const error = compareResults(actual[key], expected[key], `${path}.${key}`);
    if (error) return error;
  }
  return null;
}

/** Small independent fixtures plus cross-workgroup parity cases, run on the selected backend. */
export async function verifyPrimitives(engine, onCase = () => {}) {
  const cases = [];
  const add = (group, name, method, args, expected) => cases.push({ group, name, method, args, expected });
  add('map', 'Affine transform', 'map', [[1, -2, 3], { scale: 2, bias: 1 }], new Float32Array([3, -3, 7]));
  add('map', 'Empty map', 'map', [[]], new Float32Array());
  add('stencil', 'Clamped 2 × 2 field', 'stencil2d', [[1, 0, 0, 0], 2, 2, { diffusion: 0.25 }], new Float32Array([0.5, 0.25, 0.25, 0]));
  add('stencil', 'Constant wrapped field', 'stencil2d', [new Float32Array(77).fill(3), 11, 7, { steps: 9, boundary: 'wrap' }], new Float32Array(77).fill(3));
  add('stencil', 'Wrapped edge carries a signal', 'stencil2d', [[8, 0, 0], 3, 1, { diffusion: 0.25, boundary: 'wrap' }], new Float32Array([4, 2, 2]));
  add('stencil', 'Two synchronous diffusion steps', 'stencil2d', [[0, 0, 0, 0, 8, 0, 0, 0, 0], 3, 3, { diffusion: 0.25, steps: 2 }], new Float32Array([1, 0.5, 1, 0.5, 2, 0.5, 1, 0.5, 1]));
  add('reduction', 'Sum', 'reduce', [[3, -4, 7, 2]], 8);
  add('reduction', 'Minimum', 'reduce', [[3, -4, 7, 2], { op: 'min' }], -4);
  add('reduction', 'Maximum', 'reduce', [[3, -4, 7, 2], { op: 'max' }], 7);
  add('reduction', 'Empty sum', 'reduce', [[]], 0);
  add('reduction', 'Empty minimum', 'reduce', [[], { op: 'min' }], Infinity);
  add('histogram', 'Edges and outliers', 'histogram', [[-1, 0, 0.25, 0.5, 0.75, 1, 2], { bins: 4, min: 0, max: 1 }], new Uint32Array([1, 1, 1, 2]));
  add('scan', 'Exclusive offsets', 'scan', [[3, 1, 0, 2]], new Uint32Array([0, 3, 4, 4]));
  add('scan', 'Unsigned overflow', 'scan', [[0xffffffff, 2, 1]], new Uint32Array([0, 0xffffffff, 1]));
  add('scan', 'Empty scan', 'scan', [[]], new Uint32Array());
  add('compaction', 'Stable original IDs', 'compact', [[8, 3, 9, 2], [0, 1, 1, 0]], { values: new Float32Array([3, 9]), indices: new Uint32Array([1, 2]), count: 2 });
  add('compaction', 'No selected items', 'compact', [[8, 3], [0, 0]], { values: new Float32Array(), indices: new Uint32Array(), count: 0 });
  add('spatial', 'Stable key ties and padding', 'sortKeys', [[7, 2, 7, 0xffffffff, 2]], { keys: new Uint32Array([2, 2, 7, 7, 0xffffffff]), indices: new Uint32Array([1, 4, 0, 2, 3]) });
  add('spatial', 'Clamped cell boundaries', 'spatialBins', [[-1, 0, 0.2, 0.1, 1.5, 0.2, 5, 5], { width: 2, height: 2 }], { cellIds: new Uint32Array([0, 0, 1, 3]), counts: new Uint32Array([2, 1, 0, 1]), offsets: new Uint32Array([0, 2, 3, 3, 4]), indices: new Uint32Array([0, 1, 2, 3]) });
  const graph = { offsets: [0, 2, 3, 4, 4, 4], edges: [1, 2, 3, 3] };
  add('graph', 'Directed graph with unreachable node', 'traverseGraph', [graph, [0]], new Uint32Array([0, 1, 1, 2, 0xffffffff]));
  add('graph', 'Depth bound', 'traverseGraph', [graph, [0], { maxDepth: 1 }], new Uint32Array([0, 1, 1, 0xffffffff, 0xffffffff]));
  add('graph', 'Multiple sources', 'traverseGraph', [graph, [0, 4]], new Uint32Array([0, 1, 1, 2, 0]));
  for (const n of [1, 63, 65, 257, 1025]) {
    const values = Uint32Array.from({ length: n }, (_, i) => (i * 17) % 5);
    add('scan', `Cross-workgroup scan (${n})`, 'scan', [values], cpu.scan(values));
    add('reduction', `Cross-workgroup sum (${n})`, 'reduce', [values], cpu.reduce(values));
  }
  const values = Float32Array.from({ length: 257 }, (_, i) => (i % 17) / 16);
  const flags = Uint32Array.from(values, (_, i) => i % 3 === 0 ? 1 : 0);
  const keys = Uint32Array.from(values, (_, i) => (i * 47) % 17);
  const positions = Float32Array.from({ length: 514 }, (_, i) => (i * 7 % 33) / 2);
  add('map', 'Cross-workgroup transform', 'map', [values, { scale: 1.5, bias: -0.25 }], cpu.map(values, { scale: 1.5, bias: -0.25 }));
  add('histogram', 'Cross-workgroup atomic counts', 'histogram', [values], cpu.histogram(values));
  add('compaction', 'Cross-workgroup stable selection', 'compact', [values, flags], cpu.compact(values, flags));
  add('spatial', 'Cross-workgroup stable key ties', 'sortKeys', [keys], cpu.sortKeys(keys));
  add('spatial', 'Cross-workgroup spatial grouping', 'spatialBins', [positions, { width: 16, height: 16 }], cpu.spatialBins(positions, { width: 16, height: 16 }));
  const chain = { offsets: Uint32Array.from({ length: 132 }, (_, i) => Math.min(i, 130)), edges: Uint32Array.from({ length: 130 }, (_, i) => i + 1) };
  add('graph', 'Directed path across workgroups', 'traverseGraph', [chain, [0], { maxDepth: 70 }], Uint32Array.from({ length: 131 }, (_, i) => i <= 70 ? i : 0xffffffff));
  const rows = [];
  for (const c of cases) {
    let error = null;
    try { error = compareResults(await engine[c.method](...c.args), c.expected); }
    catch (caught) { error = caught instanceof Error ? caught.message : String(caught); }
    const row = { group: c.group, name: c.name, passed: !error, error };
    rows.push(row);
    onCase(row, rows.length, cases.length);
  }
  return { backend: engine.backend, passed: rows.every(r => r.passed), count: rows.length, rows };
}
