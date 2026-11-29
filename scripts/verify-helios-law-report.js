#!/usr/bin/env bun
/** Recompute an exported Helios report using this checkout's actual model code.
 * Usage: bun scripts/verify-helios-law-report.js report.json [--behavior]
 * --behavior also accepts a standalone recorded-comparison export. No UI,
 * network service, report-provided code, model override or generated fixture.
 */
import { createHash } from 'node:crypto';
import { makeReport } from '../world/helios-laws/recipe.js';
import { behaviorMapping, behaviorRunOptions, behaviorReceipt } from '../world/helios-laws/behavior-bridge.js';
import { compareLaw } from '../world/laws/comparison.js';
import { canonicalSerialize, explainIndexComputation, verifyIndexRun, verifyBehaviorReplay, VERIFICATION_CAVEAT } from '../world/helios-laws/computation-proof.js';

const USAGE = 'Usage: bun scripts/verify-helios-law-report.js PATH [--behavior]';
const same = (a, b) => canonicalSerialize(a) === canonicalSerialize(b);
const requireField = (value, key) => {
  if (!value || typeof value !== 'object' || !Object.hasOwn(value, key)) throw new Error(`The report is missing ${key}.`);
  return value[key];
};

async function localSource() {
  const catalogText = await Bun.file(new URL('../world/helios-laws/catalog.json', import.meta.url)).text();
  const source = await Bun.file(new URL('../world/helios-laws/provenance.json', import.meta.url)).json();
  if (createHash('sha256').update(catalogText).digest('hex') !== source.sha256) throw new Error('The checkout catalog does not match its pinned SHA-256.');
  const catalog = JSON.parse(catalogText);
  if (catalog.metadata?.schema !== source.catalogSchema || catalog.metadata?.version !== source.catalogVersion) throw new Error('The checkout catalog version is inconsistent.');
  return { source, laws: catalog.goals };
}

async function replayBehavior(recorded, law, source) {
  for (const field of ['schemaVersion', 'heliosLawId', 'source', 'mapping', 'recipe', 'selectedFrameIndex', 'receipt', 'interpretation']) requireField(recorded, field);
  if (recorded.schemaVersion !== 'hbl-helios-recorded-behavior.v1' || recorded.heliosLawId !== law.id || !same(recorded.source, source)) {
    throw new Error('The recorded comparison has a missing, stale or mismatched source identity.');
  }
  const mapping = behaviorMapping(law);
  if (!mapping || !same(recorded.mapping, mapping)) throw new Error('The recorded comparison does not retain the exact reviewed source mapping.');
  for (const field of ['seed', 'population', 'implementationStrength']) requireField(recorded.recipe, field);
  const request = behaviorRunOptions(law, {
    seed: recorded.recipe.seed, population: recorded.recipe.population,
    implementationStrength: recorded.recipe.implementationStrength,
  });
  if (!same(recorded.recipe, request)) throw new Error('The recorded request is incomplete, changed or outside the current bounded recipe.');
  if (!Number.isInteger(recorded.selectedFrameIndex) || recorded.selectedFrameIndex < 0
    || recorded.selectedFrameIndex >= recorded.receipt?.frames?.length) throw new Error('The selected behavior checkpoint is invalid.');
  // Validate the full receipt and bind its manifest to the request before work.
  // Comparing a record with itself here is only validation, never replay proof.
  const validation = await verifyBehaviorReplay(recorded.receipt, recorded.receipt, mapping);
  if (!same(validation.input, request)) throw new Error('The recorded request and receipt manifest disagree.');
  const result = await compareLaw(request);
  const replayed = behaviorReceipt(result, mapping);
  const verification = await verifyBehaviorReplay(recorded.receipt, replayed, mapping);
  if (!verification.passed) throw new Error(`Behavior replay differs from the recorded receipt at ${verification.checks.fullReceipt.firstMismatch?.path || 'an unknown field'}.`);
  if (Object.hasOwn(recorded, 'verification') && !same(recorded.verification, verification)) {
    throw new Error('The exported behavior verification differs from this fresh replay verification.');
  }
  return verification;
}

export async function verifyReportFile(path, { behavior = false } = {}) {
  const file = Bun.file(path);
  if (!await file.exists()) throw new Error('The report file does not exist.');
  if (file.size > 10_000_000) throw new Error('The report exceeds the 10 MB bounded verification input.');
  const report = await file.json();
  canonicalSerialize(report);
  const bundled = await localSource();
  let index = null, recorded = null, law;
  if (report.schemaVersion === 'hbl-helios-law-report.v1') {
    for (const field of ['source', 'law', 'selectedYear', 'units', 'comparison', 'limitations', 'result']) requireField(report, field);
    index = await verifyIndexRun(report.law, report.result, report.source);
    if (!index.passed) throw new Error(`Index recomputation failed at ${index.checks.fullHistory.firstMismatch?.path || 'a formula/control check'}.`);
    explainIndexComputation(report.law, report.result, report.selectedYear);
    const core = makeReport(report.law, report.result, report.source, report.selectedYear);
    for (const [key, value] of Object.entries(core)) {
      if (!same(report[key], value)) throw new Error(`The report's ${key} differs from the current export contract.`);
    }
    if (Object.hasOwn(report, 'computationVerification') && !same(report.computationVerification, index)) {
      throw new Error('The exported index verification differs from this fresh computation verification.');
    }
    law = report.law;
    recorded = report.recordedBehavior;
  } else if (report.schemaVersion === 'hbl-helios-recorded-behavior.v1') {
    if (!behavior) throw new Error('A standalone recorded-comparison report requires --behavior.');
    law = bundled.laws.find(item => item.id === report.heliosLawId);
    if (!law) throw new Error('The behavior report refers to an unknown Helios proposal.');
    recorded = report;
  } else {
    throw new Error('The report schema is missing, unsupported or stale.');
  }
  if (behavior && !recorded) throw new Error('--behavior requires a completed recordedBehavior export; no substitute run is treated as evidence.');
  const replay = behavior ? await replayBehavior(recorded, law, bundled.source) : null;
  return {
    schemaVersion: 'hbl-helios-report-verification.v1', status: 'passed',
    scope: [...(index ? ['index'] : []), ...(replay ? ['recorded-behavior'] : [])],
    index,
    behavior: replay || { status: 'not-requested', reason: 'Use --behavior to execute and compare a fresh City/Population run.' },
    excluded: ['Editorial benefits and research annotations are not evaluated by this computation verifier.'],
    caveat: VERIFICATION_CAVEAT,
  };
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
      console.log(`${USAGE}\nAlso accepts PATH after --behavior. Outputs a JSON verification manifest; exits nonzero on invalid, stale or non-reproducing evidence.\n${VERIFICATION_CAVEAT}`);
    } else {
      const flags = args.filter(arg => arg.startsWith('--'));
      const paths = args.filter(arg => !arg.startsWith('--'));
      if (paths.length !== 1 || flags.some(flag => flag !== '--behavior') || flags.length > 1) throw new Error(USAGE);
      console.log(JSON.stringify(await verifyReportFile(paths[0], { behavior: flags.includes('--behavior') }), null, 2));
    }
  } catch (error) {
    console.error(JSON.stringify({ schemaVersion: 'hbl-helios-report-verification.v1', status: 'failed', error: error.message, caveat: VERIFICATION_CAVEAT }, null, 2));
    process.exitCode = 1;
  }
}
