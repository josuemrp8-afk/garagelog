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
