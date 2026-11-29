import { canonicalSerialize, explainIndexComputation, verifyIndexRun } from './computation-proof.js';

const $ = id => document.getElementById(id);
const number = value => Number(value).toLocaleString('en-US', { maximumSignificantDigits: 8 });
const signed = value => `${value > 0 ? '+' : ''}${number(value)}`;
const line = (passed, message) => {
  const item = document.createElement('li');
  item.className = passed ? 'check-passed' : 'check-failed';
  item.textContent = `${passed ? 'PASS' : 'FAIL'} · ${message}`;
  return item;
};

/** Proof is bound to the complete visible result, never just a badge or law ID. */
export function mountComputationPanel({ onExport }) {
  const verifiedRuns = new Map();
  let current = null, generation = 0, busy = false;

  function cancel() {
    generation += 1; busy = false;
    $('verify-calculation').disabled = false;
  }

  function renderVerification() {
    const saved = verifiedRuns.get(current?.law.id);
    const proof = saved?.key === current?.key ? saved.report : null;
    $('export-proof').disabled = !proof?.passed;
    $('verification-record').hidden = !proof;
    $('computation-state').textContent = proof ? (proof.passed ? 'Computation reproduced' : 'Verification failed') : 'Replay not yet checked';
    $('computation-state').dataset.verified = String(Boolean(proof?.passed));
    if (!proof) {
      $('verification-checks').replaceChildren();
      $('verification-record').textContent = '';
      if (!busy) $('verification-status').textContent = 'Run the check to compare a fresh calculation with every recorded year, test a zero effect, and change an input. A changed recipe needs a fresh check.';
      return;
    }
    const checks = proof.checks;
    $('verification-status').textContent = proof.passed
      ? `Reproduced all ${proof.checkpointCount} yearly records. This verifies the calculation, not the policy’s real-world benefit.`
      : 'The recorded result did not pass every verification. Inspect the failed check; this result is not verified.';
    $('verification-checks').replaceChildren(
      line(checks.fullHistory.passed, `Fresh simulator call matches every field in all ${checks.fullHistory.checkpointCount} yearly records.`),
      line(checks.independentFormula.passed, `Separately derived arithmetic matches the recorded timeline within absolute tolerance ${checks.independentFormula.tolerance.absolute} plus relative tolerance ${checks.independentFormula.tolerance.relative}.`),
      line(checks.zeroEffect.passed, `Zero-effect control: largest absolute change is ${number(checks.zeroEffect.maxAbsoluteDelta)} index points.`),
      line(checks.reachPerturbation.passed, `Change reach from ${number(checks.reachPerturbation.fromReach)}% to ${number(checks.reachPerturbation.toReach)}%: final delta ${signed(checks.reachPerturbation.finalBefore.delta)} → ${signed(checks.reachPerturbation.finalAfter.delta)}. The observed response matches the expected calculation, including zero-response cases.`),
      line(proof.hashes.recorded === proof.hashes.recomputed, 'Canonical input/output SHA-256 digests agree. A digest identifies the data; it is not an external attestation.'),
    );
    $('verification-record').textContent = JSON.stringify(proof, null, 2);
  }

  function select({ law, result, source, year }) {
    const key = canonicalSerialize({ lawId: law.id, result, source });
    if (current?.key !== key) cancel();
    current = { law, result, source, year, key };
    const trace = explainIndexComputation(law, result, year);
    const i = trace.intermediates;
    $('index-equation').textContent = `100 × ${number(i.reachFraction)} × ${number(i.capacityFraction)} × ${number(i.smoothstep)} × (${trace.inputs.direction > 0 ? '+' : '−'}1 × ${number(i.effectFraction)}) = ${signed(trace.calculated.delta)} index points`;
    $('proof-rollout').textContent = `${number(i.smoothstep * 100)}% · year ${year}`;
    $('proof-coverage').textContent = `${number(i.adoptionShare * 100)}%`;
    $('proof-scenario').textContent = `${number(trace.calculated.baseline)} ${trace.calculated.delta < 0 ? '−' : '+'} ${number(Math.abs(trace.calculated.delta))} = ${number(trace.calculated.scenario)}`;
    $('computation-trace').textContent = JSON.stringify(trace, null, 2);
    renderVerification();
  }

  $('verify-calculation').addEventListener('click', async () => {
    if (!current || busy) return;
    const input = current, attempt = ++generation;
    busy = true; $('verify-calculation').disabled = true;
    $('verification-status').textContent = 'Checking the pinned source, recalculating the timeline, running controls and hashing the complete inputs and results…';
    try {
      const report = await verifyIndexRun(input.law, input.result, input.source);
      if (attempt !== generation || current.key !== input.key) return;
      verifiedRuns.set(input.law.id, { key: input.key, report });
      busy = false; renderVerification();
    } catch (error) {
      if (attempt !== generation) return;
      verifiedRuns.delete(input.law.id); busy = false; renderVerification();
      $('computation-state').textContent = 'Verification unavailable';
      $('verification-status').textContent = `No verification is claimed: ${error.message}`;
    } finally {
      if (attempt === generation) { busy = false; $('verify-calculation').disabled = false; }
    }
  });
  $('export-proof').addEventListener('click', () => { if (report()?.passed) onExport(); });

  function report() {
    const saved = verifiedRuns.get(current?.law.id);
    return saved?.key === current?.key ? structuredClone(saved.report) : null;
  }
  return { select, report, cancel };
}
