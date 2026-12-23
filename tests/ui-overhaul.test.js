'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function app(dbJson) {
  const elements = new Map();
  const store = new Map(dbJson ? [['garagelog.db', dbJson]] : []);
  const context = vm.createContext({
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, v) },
    document: { querySelector(sel) { if (!elements.has(sel)) elements.set(sel, {}); return elements.get(sel); }, addEventListener() {} },
    window: { addEventListener() {}, scrollTo() {} },
    navigator: {}, location: { protocol: 'file:' }, confirm: () => true, alert() {}
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), context);
  return expr => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, context));
}
const tire = (id, pos, extra = {}) => ({ id, set: 'Summer', brand: 'ECS', size: '205/50R15', dot: '', offset: 0, unk: false, pos, lastPos: pos, hist: [{ pos, start: 90000, end: null }], ...extra });
const db = tires => JSON.stringify({ sel: 'a', tab: 'tires', ts: 1, vehicles: [{ id: 'a', name: 'Miata', odo: 93466, logs: [], reminders: [], checks: [], tires }] });

test('swapCorners exchanges two mounted tires and records history', () => {
  const run = app(db([tire('t1', 'FL'), tire('t2', 'RR')]));
  const out = run("(() => { swapCorners(veh(), 'FL', 'RR'); return veh().tires.map(t => [t.id, t.pos, t.hist.length, t.hist[0].end, t.hist[1].pos, t.hist[1].start]); })()");
  assert.deepEqual(out, [['t1', 'RR', 2, 93466, 'RR', 93466], ['t2', 'FL', 2, 93466, 'FL', 93466]]);
});

test('swapCorners to an empty corner just moves the tire', () => {
  const run = app(db([tire('t1', 'FL')]));
  assert.equal(run("(() => { swapCorners(veh(), 'FL', 'RL'); return veh().tires[0].pos; })()"), 'RL');
});

test('adjTire steps tread/pressure with clamps and defaults', () => {
  const run = app(db([tire('t1', 'FL', { tread: 7, psi: null })]));
  assert.equal(run("(() => { adjTire('t1', 'tread', -1); return veh().tires[0].tread; })()"), 6);
  assert.equal(run("(() => { adjTire('t1', 'psi', 1); return veh().tires[0].psi; })()"), 33);
  assert.equal(run("(() => { for (let i = 0; i < 30; i++) adjTire('t1', 'tread', -1); return veh().tires[0].tread; })()"), 0);
});

test('normalizeDb clamps tread/psi and keeps nulls', () => {
  const run = app(db([tire('t1', 'FL', { tread: 99, psi: -5 }), tire('t2', 'FR', { tread: null, psi: null })]));
  assert.deepEqual(run("veh().tires.map(t => [t.tread, t.psi])"), [[20, 0], [null, null]]);
});

test('tires view renders diagram, chips and steppers', () => {
  const run = app(db([tire('t1', 'FL', { tread: 7, psi: 32 }), tire('t2', 'Stored', { set: 'Winter', hist: [], lastPos: 'FL' })]));
  const html = run("views.tires(veh())");
  assert.match(html, /carbody/);
  assert.match(html, /7\/32/);
  assert.match(html, /adjTire\('t1','tread',-1\)/);
  assert.match(html, /Winter · stored/);
  assert.match(html, /Put this set on the car/);
});

test('set name presets resolve, custom needs text', () => {
  const run = app(db([]));
  assert.equal(run("resolveSetName({ setpick: 'Winter Tires' })"), 'Winter Tires');
  assert.equal(run("resolveSetName({ setpick: '__custom', setcustom: '  Drag pack ' })"), 'Drag pack');
  assert.equal(run("resolveSetName({ setpick: '__custom', setcustom: ' ' })"), '');
  const html = run("views.tires(veh())");
  assert.match(html, /Summer Tires/);
  assert.match(html, /Custom name…/);
});

test('applyTireEdit updates whole set or single tire', () => {
  const run = app(db([tire('t1', 'FL'), tire('t2', 'FR'), tire('t3', 'Stored', { set: 'Winter', hist: [] })]));
  const whole = run("(() => { const v = veh(); applyTireEdit(v, v.tires[0], { setpick: 'Winter Tires', brand: 'Blizzak WS90', size: '205/55R16', dot: '2423', offset: '1685', wholeset: true }); return v.tires.map(t => [t.set, t.brand, t.size, t.dot, t.offset]); })()");
  assert.deepEqual(whole, [
    ['Winter Tires', 'Blizzak WS90', '205/55R16', '2423', 1685],
    ['Winter Tires', 'Blizzak WS90', '205/55R16', '2423', 0],
    ['Winter', 'ECS', '205/50R15', '', 0]]);
  const single = run("(() => { const v = veh(); applyTireEdit(v, v.tires[0], { setpick: '__custom', setcustom: 'Drag pack', brand: 'X', size: 'Y', dot: '', offset: '', unk: true }); return [v.tires[0].set, v.tires[1].set, v.tires[0].unk, v.tires[0].offset]; })()");
  assert.deepEqual(single, ['Drag pack', 'Winter Tires', true, 0]);
  assert.equal(run("applyTireEdit(veh(), veh().tires[0], { setpick: '__custom', setcustom: ' ' })"), false);
});

test('no emoji in the UI; nav uses line icons', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8')
    + fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.doesNotMatch(src, /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{270F}\u{FE0F}]/u);
  const run = app(db([]));
  assert.match(run("icon('wheel')"), /<svg/);
  assert.deepEqual(run("TABS.map(t => t[1])"), ['home', 'wrench', 'flag', 'records', 'car']);
});

test('app icon matches the dark gradient theme', () => {
  for (const f of ['icon.svg', 'icon-maskable.svg']) {
    const svg = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert.match(svg, /#0d0f12/);
    assert.match(svg, /#22d3ee/);
    assert.match(svg, /#ec4899/);
    assert.doesNotMatch(svg, /f59e0b|111827/);
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  assert.equal(manifest.theme_color, '#0d0f12');
});

test('iOS gets a PNG touch icon, not the letter fallback', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /apple-touch-icon" href="apple-touch-icon\.png"/);
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  assert.ok(manifest.icons.some(i => i.type === 'image/png' && i.sizes === '512x512'));
});

test('home landing: hero, stats, shortcuts, full Next up; checks live on Log', () => {
  const run = app(db([tire('t1', 'FL')]));
  run("(() => { veh().photo = 'data:image/jpeg;base64,AAAA'; veh().reminders = [{ id: 'r1', name: 'Oil', mi: 5000, mo: 6, guide: '' }]; veh().logs = [{ id: 'l1', type: 'Oil', date: '2026-01-01', odo: 90000 }]; veh().checks = [{ id: 'c1', text: 'Pinch weld', done: false }]; return 1; })()");
  const home = run("views.home(veh())");
  assert.match(home, /class="hero"/);
  assert.match(home, /data:image\/jpeg/);
  assert.match(home, /Next due/);
  assert.match(home, /Log service/);
  assert.match(home, /Next up — Miata/);
  assert.doesNotMatch(home, /Pending checks/);
  const log = run("views.log(veh())");
  assert.match(log, /Pending checks/);
  assert.match(log, /Odometer/);
  assert.deepEqual(run("TABS.map(t => t[2])"), ['Home', 'Log', 'Pit Stop', 'Records', 'Garage']);
});

test('heroPick rotates among photo cars and normalizeDb caps photo size', () => {
  const run = app(db([]));
  assert.equal(run("heroPick([{ id: 'a', photo: 'x' }, { id: 'b', photo: '' }], 'a')?.id"), 'a');
  assert.equal(run("heroPick([{ id: 'a', photo: 'x' }, { id: 'b', photo: 'y' }], 'a', () => 0.9)?.id"), 'b');
  assert.equal(run("heroPick([{ id: 'a', photo: '' }], null)"), null);
  const ok = run("normalizeDb({ vehicles: [{ id: 'a', photo: 'data:image/jpeg;base64,AAAA' }] }).vehicles[0].photo");
  assert.match(ok, /^data:image/);
  const big = run("normalizeDb({ vehicles: [{ id: 'a', photo: 'data:image/jpeg;base64,' + 'A'.repeat(800000) }] }).vehicles[0].photo");
  assert.equal(big, '');
  const evil = run("normalizeDb({ vehicles: [{ id: 'a', photo: 'https://example.com/x.jpg' }] }).vehicles[0].photo");
  assert.equal(evil, '');
});

test('reminder cards: two lines + progress bar, detail on expand', () => {
  const run = app(db([]));
  const frac = run("(() => { const v = veh(); v.odo = 1000; v.logs = [{ id: 'l', type: 'Oil', date: new Date().toISOString().slice(0, 10), odo: 0 }]; return intervalProgress(v, { name: 'Oil', mi: 2000, mo: 0 }); })()");
  assert.equal(frac, 0.5);
  const over = run("(() => { const v = veh(); v.odo = 3000; return intervalProgress(v, { name: 'Oil', mi: 2000, mo: 0 }); })()");
  assert.equal(over, 1);
  const html = run("(() => { const v = veh(); return reminderCard(v, { id: 'r1', name: 'Oil', mi: 2000, mo: 0, guide: '' }, status(v, 'Oil', 2000, 0)); })()");
  assert.match(html, /class="pbar"/);
  assert.match(html, /<details/);
  assert.doesNotMatch(html, /Miata · Oil/);
  const all = run("(() => { const v = veh(); db.sel = 'all'; return reminderCard(v, { id: 'r1', name: 'Oil', mi: 2000, mo: 0, guide: '' }, status(v, 'Oil', 2000, 0)); })()");
  assert.match(all, /Miata · Oil/);
});

test('home flags reminder intervals that differ from Records', () => {
  const run = app(db([]));
  run("(() => { const v = veh(); v.info = { year: '2001', make: 'MAZDA', model: 'MX-5' }; v.miataUSMarket = true; v.serviceSchedule = 'normal'; v.reminders = [{ id: 'r1', name: 'Engine oil & filter', mi: 7500, mo: 12, guide: '' }]; v.logs = [{ id: 'l1', type: 'Engine oil & filter', date: '2026-11-14', odo: 93466 }]; return 1; })()");
  const home = run("views.home(veh())");
  assert.match(home, /Records recommends every/);
  assert.match(home, /Use Records interval/);
});

test('interval mismatch flag covers Sonic, GTI and generic cars too', () => {
  const run = app(db([]));
  const setup = (info, extra, job = 'Engine oil & filter') => run(`(() => { const v = veh(); v.info = ${JSON.stringify(info)}; ${extra}
    v.reminders = [{ id: 'r1', name: '${job}', mi: 10000, mo: 24, guide: '' }];
    v.logs = [{ id: 'l1', type: '${job}', date: '2026-01-01', odo: 90000 }]; return views.home(v); })()`);
  assert.match(setup({ year: '2013', make: 'CHEVROLET', model: 'Sonic', engine: '1.8L', trans: 'Automatic' },
    "v.sonicMarket = 'us'; v.sonicSchedule = 'normal';", 'Tire rotation'), /Records recommends every/);
  assert.match(setup({ year: '2023', make: 'VOLKSWAGEN', model: 'Golf GTI' },
    "v.confirm2023Gti = true;"), /Records recommends every/);
  assert.match(setup({ year: '2018', make: 'SUBARU', model: 'Outback' }, ''), /Records estimate is every/);
});

test('pit stop brakes: worst-only or inner+outer per corner, user decides', () => {
  const run = app(db([]));
  run("pitSection = 'brakes'");
  let html = run("views.tires(veh())");
  assert.match(html, /Worst pad only/);
  assert.match(html, /Inner \+ outer/);
  run("(() => { const c = veh().brakes.corners.FL; c.mode = 'pair'; c.inner = 8.5; c.outer = 7; return 1; })()");
  html = run("views.tires(veh())");
  assert.match(html, /8\.5 \/ 7/);
  assert.equal(run("brakeWorst(veh().brakes.corners.FL)"), 7);
  const norm = run("(() => { const d = JSON.parse(JSON.stringify(db)); d.vehicles[0].brakes.corners.FL = { mode: 'bogus', pad: 999, inner: 'x' }; return normalizeDb(d).vehicles[0].brakes.corners.FL; })()");
  assert.equal(norm.mode, 'worst');
  assert.equal(norm.pad, 60);
  assert.equal(norm.inner, null);
});

test('fitment visualizer is experimental-only and true-scale', () => {
  const run = app(db([]));
  run("pitSection = 'fitment'");
  assert.doesNotMatch(run("views.tires(veh())"), /Fitment —/);
  run("db.experimental = true");
  const html = run("views.tires(veh())");
  assert.match(html, /Fitment —/);
  assert.match(html, /Caliper/);
  assert.match(html, /overall Ø/);
  const norm = run("(() => { const d = JSON.parse(JSON.stringify(db)); d.vehicles[0].fitment = { style: 'bogus', caliper: 'red', dia: 99 }; return normalizeDb(d).vehicles[0].fitment; })()");
  assert.equal(norm.style, 'split5');
  assert.equal(norm.caliper, '#d7263d');
  assert.equal(norm.dia, 22);
});
