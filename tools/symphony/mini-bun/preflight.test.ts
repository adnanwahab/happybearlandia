import { test, expect } from 'bun:test';
import { ensureCoordinatorReady } from './preflight';

test('preflight fetches the configured base before work can be claimed', () => {
  const calls: string[][] = [];
  const result = ensureCoordinatorReady({ repo: '/repo', base: 'sprint/example', run: args => { calls.push(args); return { exitCode: 0, stderr: '', stdout: '' }; } });
  expect(calls).toEqual([['fetch', '--no-tags', 'origin', 'refs/heads/sprint/example']]);
  expect(result.base).toBe('sprint/example');
});

test('preflight explains shared Git metadata permission failures without exposing command output', () => {
  expect(() => ensureCoordinatorReady({ repo: '/repo', base: 'main', run: () => ({ exitCode: 128, stderr: "fatal: cannot open '.git/FETCH_HEAD': Operation not permitted", stdout: '' }) })).toThrow(/trusted host Terminal/);
  let message = '';
  try { ensureCoordinatorReady({ repo: '/repo', base: 'main', run: () => ({ exitCode: 128, stderr: 'secret-token-value', stdout: '' }) }); }
  catch (error) { message = String(error); }
  expect(message).not.toContain('secret-token-value');
});
