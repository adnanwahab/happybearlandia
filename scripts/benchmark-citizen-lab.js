import { createCitizenLab, stepCitizenLab, snapshotCitizenLab, CITIZEN_LAB_LIMITS } from '../world/population/citizen-lab.js';

// Explicit opt-in benchmark. No result is a three-million-person/FPS claim.
const values = process.argv.slice(2).map(Number);
const [population = 250, days = 1, seed = 42] = values;
if (values.length > 3 || !Number.isInteger(days) || days < 1 || days > CITIZEN_LAB_LIMITS.maxDays) throw new Error('Usage: bun scripts/benchmark-citizen-lab.js [population=250] [days=1] [seed=42]');
const started = performance.now();
const lab = createCitizenLab({ population, seed });
const initialized = performance.now();
const perDayMs = [];
for (let day = 0; day < days; day++) {
  const before = performance.now();
  stepCitizenLab(lab, { days: 1 });
  perDayMs.push(performance.now() - before);
}
const advanced = performance.now();
const snapshot = snapshotCitizenLab(lab);
const finished = performance.now();
const sorted = [...perDayMs].sort((a, b) => a - b);
console.log(JSON.stringify({
  schemaVersion: 'citizen-lab.benchmark.v1', recordedAt: new Date().toISOString(),
  runtime: { name: typeof Bun === 'undefined' ? 'node' : 'bun', version: typeof Bun === 'undefined' ? process.version : Bun.version, platform: process.platform, arch: process.arch },
  recipe: snapshot.recipe, days, actualCitizensPerArm: population, representedCitizensPerArm: snapshot.representedPopulation,
  execution: 'Two existing Population CPU arms; rendering, GPU and worker messaging are excluded.',
  agentOuterSteps: population * 2 * days * (1440 / CITIZEN_LAB_LIMITS.stepMinutes),
  measurements: {
    initializationMs: initialized - started, simulationMs: advanced - initialized,
    snapshotMs: finished - advanced, totalMs: finished - started,
    modeledDaysPerSecond: days / ((advanced - initialized) / 1000),
    pairedDayP95Ms: sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * .95) - 1)],
    processMemoryBytes: process.memoryUsage(),
  },
  interpretation: 'Host-specific observed CPU timings. Process memory includes runtime overhead and is not isolated model/GPU memory. No projection to three million people is established.',
  metrics: snapshot.metrics,
}, null, 2));
