// Synthetic numerical workloads. These are not City or Population model records.
export const FIXTURE_VERSION = 'parallel-fixtures.1.0.0';
export const OPERATIONS = Object.freeze([
  { id: 'map', name: 'Map', title: 'Move every particle.', subtitle: 'The same rule, applied independently to every value.', use: 'Particle motion · household transforms', input: 'Seeded values', output: 'Transformed values', accent: '#b9ed88' },
  { id: 'stencil', name: 'Stencil', title: 'Let a change spread.', subtitle: 'Each cell exchanges a signal with its four neighbors.', use: 'Heat · local fields · cellular automata', input: 'Synthetic heat field', output: 'Diffused field', accent: '#7cdded' },
  { id: 'reduction', name: 'Reduction', title: 'Find the whole in the parts.', subtitle: 'Combine many observations into a sum, minimum, or maximum.', use: 'Total spending · peak depth · mean commute', input: 'Seeded values', output: 'Three aggregate values', accent: '#c3b0ff' },
  { id: 'histogram', name: 'Histogram', title: 'See the distribution.', subtitle: 'Count how many values fall inside each interval.', use: 'Rent burden · opinion distributions', input: 'Seeded values', output: '16 interval counts', accent: '#ffc28d' },
  { id: 'scan', name: 'Scan / prefix sum', title: 'Give every item a place.', subtitle: 'Cumulative counts become non-overlapping output offsets.', use: 'Cell offsets · generated geometry · active lists', input: 'Small integer counts', output: 'Exclusive offsets', accent: '#b9ed88' },
  { id: 'compaction', name: 'Compaction', title: 'Keep what matters.', subtitle: 'Pack selected items together while preserving their order.', use: 'Moving residents · visible particles', input: 'Values and selection flags', output: 'Selected values + original IDs', accent: '#ffc28d' },
  { id: 'spatial', name: 'Spatial binning / sorting', title: 'Make neighbors easy to find.', subtitle: 'Group particles by cell and keep their original identities.', use: 'Swarms · collision candidates · local interactions', input: 'Seeded particle positions', output: 'Cell lists and sorted keys', accent: '#7cdded' },
  { id: 'graph', name: 'Sparse graph traversal', title: 'Follow the connections.', subtitle: 'Explore a directed network one hop at a time.', use: 'Reachability · infrastructure dependencies', input: 'Authored directed grid network', output: 'Shortest unweighted hop counts', accent: '#c3b0ff' },
]);

export function random(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeFixture(count = 4096, seed = 42) {
  if (!Number.isInteger(count) || count < 16 || count > 65536) throw new RangeError('Playground count must be 16–65,536.');
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('Seed must be a uint32.');
  const rng = random(seed);
  const values = Float32Array.from({ length: count }, () => rng());
  const counts = Uint32Array.from(values, v => Math.floor(v * 4));
  const flags = Uint32Array.from(values, v => v >= 0.5 ? 1 : 0);
  const positions = Float32Array.from({ length: count * 2 }, () => rng() * 16);
  const side = Math.min(128, Math.max(8, 2 ** Math.floor(Math.log2(Math.sqrt(count)))));
  const field = new Float32Array(side * side);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const dx = x / side - 0.35, dy = y / side - 0.45;
    field[y * side + x] = Math.exp(-(dx * dx + dy * dy) * 180);
  }
  const graphSide = 12, nodes = graphSide * graphSide;
  const offsets = new Uint32Array(nodes + 1), edgeList = [];
  for (let i = 0; i < nodes; i++) {
    offsets[i] = edgeList.length;
    const x = i % graphSide, y = Math.floor(i / graphSide);
    // A wall with two openings makes paths visible; both directions are explicit.
    for (const [nx, ny] of [[x - 1,y],[x + 1,y],[x,y - 1],[x,y + 1]]) {
      if (nx < 0 || ny < 0 || nx >= graphSide || ny >= graphSide) continue;
      if (((x === 5 && nx === 6) || (x === 6 && nx === 5)) && y !== 2 && y !== 9) continue;
      edgeList.push(ny * graphSide + nx);
    }
  }
  offsets[nodes] = edgeList.length;
  return { count, seed, values, counts, flags, positions, field, side, graphSide, graph: { offsets, edges: new Uint32Array(edgeList) } };
}

export async function executeFixture(engine, id, fixture, amount = 50) {
  const t = Math.min(100, Math.max(0, Number(amount))) / 100;
  const { values, counts, positions, field, side, graph } = fixture;
  switch (id) {
    case 'map': return engine.map(values, { scale: 0.5 + t * 1.5, bias: t * 0.15 });
    case 'stencil': return engine.stencil2d(field, side, side, { diffusion: 0.2, steps: Math.round(1 + t * 63), boundary: 'clamp' });
    case 'reduction': return { sum: await engine.reduce(values), min: await engine.reduce(values, { op: 'min' }), max: await engine.reduce(values, { op: 'max' }) };
    case 'histogram': return engine.histogram(values, { bins: 16, min: 0, max: 1 });
    case 'scan': return engine.scan(counts);
    case 'compaction': return engine.compact(values, Uint32Array.from(values, v => v >= t ? 1 : 0));
    case 'spatial': {
      const result = await engine.spatialBins(positions, { width: 16, height: 16, cellSize: 1 });
      const sorted = await engine.sortKeys(result.cellIds);
      return { ...result, sortedKeys: sorted.keys, sortedIndices: sorted.indices };
    }
    case 'graph': return engine.traverseGraph(graph, [0], { maxDepth: Math.round(t * 30) });
    default: throw new TypeError(`Unknown operation: ${id}`);
  }
}

export function toJSON(value) {
  if (ArrayBuffer.isView(value) || Array.isArray(value)) return Array.from(value, toJSON);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toJSON(v)]));
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
  return value;
}
