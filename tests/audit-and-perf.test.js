'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function loadApp({ storeInit = {}, throwOnSet = false, visibilityState = 'visible', extraElements = {} } = {}) {
  const elements = new Map(Object.entries(extraElements));
  const store = new Map(Object.entries(storeInit));
  const alerts = [];
  const context = vm.createContext({
    localStorage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => {
        if (throwOnSet) { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; }
        store.set(k, v);
      }
    },
    document: {
      visibilityState,
      querySelector(selector) {
        if (!elements.has(selector)) elements.set(selector, {});
        return elements.get(selector);
      },
      addEventListener() {}
    },
    window: { addEventListener() {}, scrollTo() {} },
    navigator: {},
    location: { protocol: 'file:' },
    confirm: () => true,
    alert: msg => alerts.push(msg),
    setTimeout: () => 0,
    clearTimeout() {}
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), context);
  return {
    run: expr => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, context)),
    raw: expr => vm.runInContext(expr, context),
    elements,
    store,
    alerts
  };
}

test('fitment asset paths point under assets/ and tracked files exist on disk (icons stay in root)', () => {
  const { run } = loadApp();
  const bodyFiles = run('BODY_ASSETS.flatMap(a => [a.file, a.mask])');
  const fitAssets = run('FITMENT_ASSETS');
  const optAssets = run('OPTIONAL_FITMENT_ASSETS');
  const rotorFiles = run('Object.values(ROTOR_ASSETS)');
  const caliperFile = run('CALIPER_ASSET');
  for (const f of [...bodyFiles, ...fitAssets]) {
    assert.ok(f.startsWith('assets/'), `expected assets/ prefix: ${f}`);
    assert.ok(fs.existsSync(path.join(ROOT, f)), `missing asset file on disk: ${f}`);
  }
  for (const f of [...optAssets, ...rotorFiles, caliperFile]) {
    assert.ok(f.startsWith('assets/'), `expected assets/ prefix: ${f}`);
  }
  assert.equal(run("wheelAssetFor({ style: 'six' })"), 'assets/wheel-6spoke-bronze.webp');
  assert.equal(run("wheelAssetFor({ style: 'split5' })"), 'assets/wheel-split5-bronze.webp');
  assert.equal(run("wheelAssetFor({ style: 'five' })"), 'assets/wheel-5spoke-silver.webp');
  assert.equal(run("wheelAssetFor({ style: 'mesh' })"), 'assets/wheel-mesh-gunmetal.webp');
  assert.equal(run("wheelAssetFor({ style: 'multi' })"), 'assets/wheel-multi-white.webp');
  assert.equal(run("wheelAssetFor({ style: 'dish' })"), null);
  // App icons and manifest stay in root
  for (const f of ['manifest.json', 'icon.svg', 'icon-maskable.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), `missing root app file: ${f}`);
  }
  // Rendered stage uses assets/ WebP paths and mask-image URLs
  const db = {
    sel: 'm1', tab: 'tires', experimental: true, ts: 1,
    vehicles: [{ id: 'm1', name: 'Miata', odo: 90000, info: { year: '2001', make: 'MAZDA', model: 'MX-5' }, logs: [], reminders: [], tires: [], checks: [] }]
  };
  const html = loadApp({ storeInit: { 'garagelog.db': JSON.stringify(db) } }).run("(pitSection = 'fitment', views.tires(veh()))");
  assert.match(html, /src="assets\/body-miata\.webp"/);
  assert.match(html, /mask-image:url\(assets\/mask-miata\.webp\)/);
  assert.match(html, /-webkit-mask-image:url\(assets\/mask-miata\.webp\)/);
});

test('corrupt localStorage JSON does not crash startup', () => {
  const { run } = loadApp({
    storeInit: { 'garagelog.db': '{not-valid-json', 'garagelog.cloud': '{bad' }
  });
  assert.deepEqual(run('db.vehicles'), []);
  assert.deepEqual(run('cloud()'), {});
});

test('saveLocal catches QuotaExceededError and returns false', () => {
  const app = loadApp({ throwOnSet: true });
  const ok = app.run('saveLocal()');
  assert.equal(ok, false);
  assert.equal(app.alerts.length, 1);
  assert.match(app.alerts[0], /storage full/i);
  // Warning is not spammed on repeated failures
  assert.equal(app.run('saveLocal()'), false);
  assert.equal(app.alerts.length, 1);
});

test('normalizeDb rejects malformed base64 photo URLs and heroCard escapes src', () => {
  const { run } = loadApp();
  const xss = 'data:image/jpeg;base64," onerror="alert(1)';
  assert.equal(run(`normalizeDb({ vehicles: [{ id: 'a', photo: ${JSON.stringify(xss)} }] }).vehicles[0].photo`), '');
  assert.equal(run("normalizeDb({ vehicles: [{ id: 'a', photo: 'data:image/webp;base64,UklGR===' }] }).vehicles[0].photo"), 'data:image/webp;base64,UklGR===');
  const html = run(`heroCard({ id: 'a', name: 'Miata', odo: 1, tires: [], info: {}, photo: ${JSON.stringify(xss)} })`);
  assert.doesNotMatch(html, /onerror="alert\(1\)/);
});

test('fitMetrics calculates per-car poke baseline accurately', () => {
  const { run } = loadApp();
  // NB Miata stock is 15x6 ET40 (outer face 36.2 mm). 15x8 ET35 is 66.6 mm -> +30 mm poke.
  const miata = { info: { year: '2001', make: 'MAZDA', model: 'MX-5' } };
  const f = { profile: 'coupe', dia: 15, width: 8, offset: 35, tireW: 205, tireA: 50, drop: 25 };
  const res = run(`fitMetrics(${JSON.stringify(miata)}, ${JSON.stringify(f)})`);
  assert.equal(res.poke, 30);
  // 2023 GTI stock 18x7.5 ET51 (outer face 44.25 mm). Same 18x8.5 ET45 is 62.95 mm -> +19 mm.
  const gti = { info: { year: '2023', make: 'VOLKSWAGEN', model: 'Golf GTI' } };
  const fGti = { profile: 'hatch', dia: 18, width: 8.5, offset: 45, tireW: 235, tireA: 40, drop: 20 };
  assert.equal(run(`fitMetrics(${JSON.stringify(gti)}, ${JSON.stringify(fGti)}).poke`), 19);
});

test('2013 Sonic 1.4T matches fitment body asset and colors, not 1.8L auto service schedule', () => {
  const { run } = loadApp();
  const sonic14 = { info: { year: '2013', make: 'CHEVROLET', model: 'Sonic', engine: '1.4L Turbo', trans: 'Manual' } };
  assert.equal(run(`is2013SonicModel(${JSON.stringify(sonic14)})`), true);
  assert.equal(run(`is2013Sonic(${JSON.stringify(sonic14)})`), false);
  assert.equal(run(`BODY_ASSETS.find(x => x.match(${JSON.stringify(sonic14)}))?.file`), 'assets/body-sonic.webp');
  assert.ok(run(`FACTORY_COLORS.find(x => x.match(${JSON.stringify(sonic14)}))?.colors.length`) > 0);
});

test('daysTo normalizes to local calendar days regardless of time of day', () => {
  const { run } = loadApp();
  assert.equal(run('(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return daysTo(d); })()'), 0);
  assert.equal(run('(() => { const d = new Date(); d.setHours(23, 59, 59, 999); return daysTo(d); })()'), 0);
});

test('stampChangedVehicles tracks photo-only changes and core changes without false positives', () => {
  const db = {
    sel: 'a', tab: 'home', ts: 100,
    vehicles: [
      { id: 'a', name: 'A', odo: 100, ts: 100, photo: 'data:image/jpeg;base64,AAA=', info: {}, logs: [], reminders: [], tires: [], checks: [] },
      { id: 'b', name: 'B', odo: 200, ts: 100, photo: 'data:image/jpeg;base64,BBB=', info: {}, logs: [], reminders: [], tires: [], checks: [] }
    ]
  };
  const { run } = loadApp({ storeInit: { 'garagelog.db': JSON.stringify(db) } });
  // Unchanged save does not re-stamp either car
  assert.deepEqual(run('(save(), db.vehicles.map(v => v.ts))'), [100, 100]);
  // Photo-only edit stamps only car a
  assert.deepEqual(run("(db.vehicles[0].photo = 'data:image/jpeg;base64,CCC=', save(), db.vehicles.map(v => v.ts > 100))"), [true, false]);
});

test('previewFit patches DOM readout/transform in-place without replacing whole view', () => {
  const db = {
    sel: 'm1', tab: 'tires', experimental: true, ts: 1,
    vehicles: [{ id: 'm1', name: 'Miata', odo: 90000, info: { year: '2001', make: 'MAZDA', model: 'MX-5' }, logs: [], reminders: [], tires: [], checks: [] }]
  };
  const fitVal = {};
  const fitReadout = {};
  const fitBody = { style: {} };
  const fitWr = { style: {} };
  const fitWf = { style: {} };
  const app = loadApp({
    storeInit: { 'garagelog.db': JSON.stringify(db) },
    extraElements: {
      '#fit-val-drop': fitVal,
      '#fit-readout': fitReadout,
      '#fit-body': fitBody,
      '#fit-wr': fitWr,
      '#fit-wf': fitWf
    }
  });
  app.raw("previewFit('drop', 40, ' mm')");
  assert.equal(fitVal.textContent, '40 mm');
  assert.match(fitReadout.textContent, /drop 40 mm/);
  assert.match(fitBody.style.transform, /^translateY\(/);
  assert.ok(fitWr.style.width.endsWith('%'));
  assert.ok(fitWf.style.left.endsWith('%'));
});

test('shuffleHero skips when hidden and patches #hero-slot in-place when present', () => {
  const db = {
    sel: 'all', tab: 'home', ts: 1,
    vehicles: [
      { id: 'a', name: 'A', odo: 100, photo: 'data:image/jpeg;base64,AAA=', info: {}, logs: [], reminders: [], tires: [], checks: [] },
      { id: 'b', name: 'B', odo: 200, photo: 'data:image/jpeg;base64,BBB=', info: {}, logs: [], reminders: [], tires: [], checks: [] }
    ]
  };
  const hiddenApp = loadApp({ storeInit: { 'garagelog.db': JSON.stringify(db) }, visibilityState: 'hidden' });
  const before = hiddenApp.raw('heroCarId');
  hiddenApp.raw('shuffleHero()');
  assert.equal(hiddenApp.raw('heroCarId'), before);

  const heroSlot = { nodeType: 1, innerHTML: '' };
  const visApp = loadApp({
    storeInit: { 'garagelog.db': JSON.stringify(db) },
    extraElements: { '#hero-slot': heroSlot }
  });
  visApp.raw('shuffleHero()');
  assert.match(heroSlot.innerHTML, /class="hero"/);
  assert.match(heroSlot.innerHTML, /class="card stats"/);
});

test('nextUpFor picks earliest due reminder for a single vehicle', () => {
  const db = {
    sel: 'a', tab: 'home', ts: 1,
    vehicles: [
      { id: 'a', name: 'A', odo: 50000, milesPerYear: 12000, info: {}, tires: [], checks: [],
        logs: [{ id: 'l1', type: 'Oil', date: '2026-12-01', odo: 49000 }, { id: 'l2', type: 'Coolant', date: '2024-01-01', odo: 30000 }],
        reminders: [{ id: 'r1', name: 'Oil', mi: 5000, mo: 6 }, { id: 'r2', name: 'Coolant', mi: 0, mo: 24 }] },
      { id: 'b', name: 'B', odo: 90000, milesPerYear: 12000, info: {}, tires: [], checks: [],
        logs: [{ id: 'l3', type: 'Brakes', date: '2020-01-01', odo: 10000 }],
        reminders: [{ id: 'r3', name: 'Brakes', mi: 0, mo: 12 }] }
    ]
  };
  const { run } = loadApp({ storeInit: { 'garagelog.db': JSON.stringify(db) } });
  assert.equal(run('nextUpFor(veh()).r.name'), 'Coolant');
});

test('sw.js bumps cache to v7 with image caching and index.html has mobile-web-app-capable', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(sw, /garagelog-v7/);
  assert.match(sw, /icon-maskable-512\.png/);
  assert.match(sw, /IMG_RE/);
  const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  assert.match(appSrc, /caches\.open\('garagelog-v7'\)/);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /name="mobile-web-app-capable" content="yes"/);
});

test('setOdo rejects negative or NaN values', () => {
  const db = {
    sel: 'a', tab: 'log', ts: 1,
    vehicles: [{ id: 'a', name: 'A', odo: 12345, info: {}, logs: [], reminders: [], tires: [], checks: [] }]
  };
  const app = loadApp({ storeInit: { 'garagelog.db': JSON.stringify(db) } });
  app.raw('FormData = class { constructor(t) { this.t = t; } get(k) { return this.t[k]; } }');
  app.raw("setOdo({ preventDefault() {}, target: { odo: '-5' } })");
  assert.equal(app.run('veh().odo'), 12345);
  app.raw("setOdo({ preventDefault() {}, target: { odo: 'abc' } })");
  assert.equal(app.run('veh().odo'), 12345);
  app.raw("setOdo({ preventDefault() {}, target: { odo: '12,500' } })");
  assert.equal(app.run('veh().odo'), 12500);
});
