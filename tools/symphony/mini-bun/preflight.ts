type PreflightOptions = {
  repo: string;
  base: string;
  run?: (args: string[]) => { exitCode: number | null; stderr: string; stdout: string };
};

/** Fail before a coordinator claims work if trusted Git access is unavailable. */
export function ensureCoordinatorReady(options: PreflightOptions) {
  const run = options.run ?? (args => {
    const result = Bun.spawnSync(['git', '-C', options.repo, ...args], { stdout: 'pipe', stderr: 'pipe' });
    return { exitCode: result.exitCode, stderr: result.stderr.toString(), stdout: result.stdout.toString() };
  });
  const result = run(['fetch', '--no-tags', 'origin', `refs/heads/${options.base}`]);
  if (result.exitCode !== 0) {
    const permissionFailure = /operation not permitted|permission denied|read-only file system/i.test(result.stderr);
    const reason = permissionFailure
      ? 'shared Git metadata is not writable in this execution context'
      : 'remote base fetch failed';
    throw Error(`Mini Symphony preflight stopped before task attempts: ${reason}. Start the coordinator from the trusted host Terminal; no task attempts were started.`);
  }
  return { base: options.base };
}
