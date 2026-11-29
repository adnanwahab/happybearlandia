import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../world/universe/portal.js', import.meta.url), 'utf8');

function setup({ osReduced = false, localReduced = false } = {}) {
  const handlers = new Map(), classes = new Set(), stored = new Map();
  const link = { href: 'https://hbl.test/world?seed=42', dataset: { portalId: 'world' }, style: {}, closest: () => null };
  const document = {
    documentElement: { classList: { add: name => classes.add(name) } },
    navigationPolicy: 'auto',
    // A browser can already have begun cross-document capture before this
    // deferred script loads. Changing this policy would invalidate that capture.
    head: { append(style) { if (/navigation\s*:\s*none/.test(style.textContent)) document.navigationPolicy = 'none'; } },
    createElement: () => ({}),
    querySelector: () => null,
    querySelectorAll: () => link.dataset.portalActive ? [link] : [],
    addEventListener: (type, listener) => handlers.set(`document:${type}`, listener),
  };
  const window = { onpagereveal: null }; window.top = window;
  const history = { state: { existing: 'preserved' }, replaceState(value) { this.state = value; } };
  runInNewContext(source, {
    window, document, history, URL, Date,
    location: new URL('https://hbl.test/'), CSS: { supports: () => true },
    matchMedia: () => ({ matches: osReduced }),
    localStorage: { getItem: () => JSON.stringify({ motion: localReduced ? 'reduce' : 'auto' }) },
    sessionStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value), removeItem: key => stored.delete(key) },
    addEventListener: (type, listener) => handlers.set(type, listener),
  });
  return { document, classes, link, history, stored,
    dispatch: (type, event) => handlers.get(type)?.(event),
    click() {
      const event = { target: { closest: () => link }, button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
      handlers.get('document:click')(event); return event;
    },
  };
}

for (const preferences of [{ osReduced: true }, { localReduced: true }]) {
  test(`reduced motion preserves active navigation opt-in and skips captured animation: ${JSON.stringify(preferences)}`, async () => {
    const app = setup(preferences);
    expect(app.document.navigationPolicy).toBe('auto');
    expect(app.classes.has('portal-reduced')).toBe(true);
    expect(app.click().defaultPrevented).toBe(false);
    expect(app.link.dataset.portalActive).toBeUndefined();
    let rejectReady, resolveFinished, skipped = 0;
    const ready = new Promise((_, reject) => { rejectReady = reject; });
    const finished = new Promise(resolve => { resolveFinished = resolve; });
    app.dispatch('pagereveal', { viewTransition: { ready, finished, skipTransition() {
      skipped++; rejectReady(new Error('Native capture skipped')); resolveFinished();
    } } });
    await finished;
    expect(skipped).toBe(1);
    expect(app.document.navigationPolicy).toBe('auto');
  });
}

test('normal motion retains native links, visual naming, history and capture cleanup', async () => {
  const app = setup();
  expect(app.click().defaultPrevented).toBe(false);
  expect(app.link.href).toBe('https://hbl.test/world?seed=42');
  expect(app.link.style.viewTransitionName).toBe('hbl-portal-world');
  expect(app.history.state).toEqual({ existing: 'preserved', hblPortal: 'world' });
  expect(JSON.parse(app.stored.get('hbl-portal-v1')).to).toBe('/world?seed=42');
  let resolveFinished, skipped = 0;
  const finished = new Promise(resolve => { resolveFinished = resolve; });
  app.dispatch('pagereveal', { viewTransition: { ready: Promise.resolve(), finished, skipTransition() { skipped++; } } });
  resolveFinished(); await finished;
  expect(skipped).toBe(0);
  expect(app.link.dataset.portalActive).toBeUndefined();
  expect(app.link.style.viewTransitionName).toBe('');
  expect(app.document.navigationPolicy).toBe('auto');
});
