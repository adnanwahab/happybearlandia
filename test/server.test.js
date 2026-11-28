import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('the production server keeps merged feature routes and simulation admission reachable', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hbl-server-test-'));
  const server = Bun.spawn([process.execPath, '--no-env-file', 'run', 'server.js'], {
    env: {
      PATH: process.env.PATH,
      PORT: '0',
      HBL_WORLD_DB_PATH: ':memory:',
      DECISION_STORE_DIR: join(directory, 'decision'),
      HBL_JOURNAL_ROOT: join(directory, 'journals'),
      HBL_SERVER_LOG_DIR: join(directory, 'server-logs'),
      HBL_DETECTIVE_ROOT: join(directory, 'detective'),
      HBL_SERVER_LOG_DIR: join(directory, 'server-logs'),
      NODE_ENV: 'test',
      HBL_TEST_SIMULATION_PER_CLIENT: '2',
      HBL_TEST_SIMULATION_TOTAL: '2',
    },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const startupTimer = setTimeout(() => server.kill(), 5000);
  try {
    const reader = server.stdout.getReader();
    const decoder = new TextDecoder();
    let startup = '';
    let port;
    try {
      while (!port) {
        const { value, done } = await reader.read();
        if (done) throw new Error('HappyBearLandia did not start');
        startup += decoder.decode(value, { stream: true });
        port = startup.match(/HappyBearLandia running at http:\/\/localhost:(\d+)\r?\n/)?.[1];
      }
    } finally {
      clearTimeout(startupTimer);
      reader.releaseLock();
    }
    const origin = 'http://127.0.0.1:' + port;
    const demoReady = await fetch(origin + '/api/demo/ready', { signal: AbortSignal.timeout(3000) });
    expect(demoReady.status).toBe(200);
    expect((await demoReady.json()).checks.demoAssets).toBe('ok');
    const home = await fetch(origin, { signal: AbortSignal.timeout(3000) });
    expect(home.status).toBe(200);
    expect(home.headers.get('content-type')).toContain('text/html');
    expect(await home.text()).toContain('Try Today’s Features');
    for (const path of ['/privacy', '/privacy/']) {
      const notice = await fetch(origin + path);
      expect(notice.status).toBe(200);
      expect(notice.headers.get('set-cookie')).toBeNull();
      const copy = await notice.text();
      expect(copy).toContain('Privacy &amp; cookies');
      expect(copy).toContain('no automatic expiry or visitor deletion control');
      expect(copy).toContain('hbl.onboarding.v1');
    }
    for (const path of ['/shared/media/pipeline.js', '/shared/media/preferences.js']) {
      const module = await fetch(origin + path, { signal: AbortSignal.timeout(3000) });
      expect(module.status).toBe(200);
      expect(module.headers.get('content-type')).toContain('javascript');
      expect(await module.text()).toContain('export');
    }
    for (const path of ['/shared/media/not-public.js', '/shared/not-public.js', '/.env']) {
      expect((await fetch(origin + path, { signal: AbortSignal.timeout(3000) })).status).toBe(404);
    }



    for (const path of ['/demo-gallery', '/demo-gallery/', '/tools/demo-gallery/manifest.js', '/tools/demo-gallery/gallery.js', '/tools/demo-gallery/style.css', '/demo-gallery/media/future-machine.mp4']) {
      const response = await fetch(origin + path);
      expect(response.status).toBe(200);
      if (path.endsWith('.mp4')) expect(response.headers.get('content-type')).toContain('video/mp4');
    }
    // Exercise the real dispatcher: handler-unit tests cannot detect lost wiring.
    for (const path of ['/api/session-survey', '/api/player-feedback']) {
      const response = await fetch(origin + path);
      expect(response.status).toBe(405);
      expect(response.headers.get('content-type')).toContain('application/json');
      const unconsented = await fetch(origin + path, { method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({ version: 1, consent: false }),
      });
      expect(unconsented.status).toBe(400);
    }
    const detective = await fetch(origin + '/api/detective');
    expect(detective.status).toBe(200);
    expect(await detective.json()).toMatchObject({ started: 0, submitted: 0, unit: 'saved attempts, not unique players' });
    const operations = await fetch(origin + '/api/operations-observatory');
    expect(operations.status).toBe(200);
    expect(await operations.json()).toMatchObject({ version: 1, queue: { available: false }, release: { available: false } });
    const operationsRedirect = await fetch(origin + '/tools/operations-observatory', { redirect: 'manual' });
    expect(operationsRedirect.status).toBe(302);
    expect(operationsRedirect.headers.get('location')).toBe(origin + '/tools/operations-observatory/');

    // No GitHub metadata fetch or preview provisioning is needed for route coverage.
    const githubMissing = await fetch(origin + '/api/github/not-a-route');
    expect(githubMissing.status).toBe(404);
    expect(await githubMissing.json()).toEqual({ error: 'GitHub route or method not found' });
    const preview = await fetch(origin + '/api/github/pulls/1/previews', { method: 'POST' });
    expect(preview.status).toBe(503);
    expect((await preview.json()).error).toContain('Preview creation is disabled');
    for (const path of ['/github', '/github/pulls/1', '/github/previews/' + 'a'.repeat(32), '/tools/operations-observatory/', '/world/bar', '/world/bars', '/helios-laws', '/world/helios-laws', '/world/helios-laws/', '/world/helios-laws/index.html']) {
      const response = await fetch(origin + path);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('text/html');
    }
    for (const path of ['/github-client.js', '/shared/media/pipeline.js', '/shared/media/preferences.js']) {
      const response = await fetch(origin + path);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('javascript');
    }
    expect((await fetch(origin + '/shared/media/private.js')).status).toBe(404);

    const heliosCatalog = await fetch(origin + '/world/helios-laws/catalog.json');
    expect(heliosCatalog.status).toBe(200);
    expect((await heliosCatalog.json()).goals).toHaveLength(100);
    for (const path of ['app.js', 'model.js', 'recipe.js', 'definitions.js']) {
      const module = await fetch(origin + '/world/helios-laws/' + path);
      expect(module.status).toBe(200);
      expect(module.headers.get('content-type')).toContain('javascript');
    }

    // Requests through the real dispatcher reach the redacted server log.
    const serverLogs = await fetch(origin + '/api/server-logs?since=1h&level=warn');
    expect(serverLogs.status).toBe(200);
    expect(serverLogs.headers.get('cache-control')).toBe('no-store');
    const logBody = await serverLogs.json();
    expect(logBody.schemaVersion).toBe('server-logs.v1');
    expect(logBody.summary.requests.notFound.some(item => item.path === '/shared/media/private.js')).toBe(true);
    const lifecycle = await (await fetch(origin + '/api/server-logs?type=lifecycle')).json();
    expect(lifecycle.entries[0]).toMatchObject({ type: 'lifecycle', message: 'server started' });

    // Invalid bodies consume admission but never start a simulation or write a run.
    const submit = () => fetch(origin + '/api/runs', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{',
    });
    expect((await submit()).status).toBe(400);
    expect((await submit()).status).toBe(400);
    const limited = await submit();
    expect(limited.status).toBe(429);
    expect((await limited.json()).code).toBe('simulation_rate_limited');
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);

    const missing = await fetch(origin + '/missing-release-test-page', { signal: AbortSignal.timeout(3000) });
    expect(missing.status).toBe(404);
  } finally {
    server.kill();
    await server.exited;
    await rm(directory, { recursive: true, force: true });
  }
}, 15000);
