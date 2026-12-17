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
    localStorage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, v)
    },
    document: {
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
    alert() {}
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), context);
  return expression => JSON.parse(vm.runInContext(`JSON.stringify(${expression})`, context));
}

const car = (id, ts, odo) => ({ id, name: id, vin: '', odo, ts, info: {}, logs: [], reminders: [], tires: [] });

test('mergeDb keeps edits to different cars from both devices', () => {
  const run = app();
  const local = { sel: 'miata', tab: 'home', ts: 200, vehicles: [car('miata', 200, 50000), car('sonic', 100, 90000)] };
  const remote = { sel: 'sonic', tab: 'log', ts: 300, vehicles: [car('miata', 100, 49000), car('sonic', 300, 91000)] };
  const merged = run(`mergeDb(${JSON.stringify(local)}, ${JSON.stringify(remote)})`);
  assert.equal(merged.vehicles.find(v => v.id === 'miata').odo, 50000);
  assert.equal(merged.vehicles.find(v => v.id === 'sonic').odo, 91000);
  assert.equal(merged.sel, 'miata'); // local UI state wins
});

test('mergeDb: newer edit wins per car, tombstone deletes, newer edit resurrects', () => {
  const run = app();
  const local = { sel: null, tab: 'home', ts: 500, vehicles: [], deleted: { gti: 500 } };
  const remote = { sel: 'gti', tab: 'home', ts: 400, vehicles: [car('gti', 400, 10000)] };
  assert.equal(run(`mergeDb(${JSON.stringify(local)}, ${JSON.stringify(remote)}).vehicles.length`), 0);
  const remoteNewer = { sel: 'gti', tab: 'home', ts: 600, vehicles: [car('gti', 600, 11000)] };
  const merged = run(`mergeDb(${JSON.stringify(local)}, ${JSON.stringify(remoteNewer)})`);
  assert.equal(merged.vehicles.length, 1);
  assert.equal(merged.vehicles[0].odo, 11000);
});

test('save stamps only the vehicle that changed', () => {
  const db = { sel: 'a', tab: 'home', ts: 100, vehicles: [car('a', 100, 1), car('b', 100, 2)] };
  const run = app(JSON.stringify(db));
  const out = run('(veh().odo = 999, save(), db.vehicles.map(v => [v.id, v.ts > 100]))');
  assert.deepEqual(out, [['a', true], ['b', false]]);
});

test('lastLog anchors on latest date, not highest odometer', () => {
  const run = app();
  const v = { logs: [
    { id: '1', type: 'Oil', date: '2026-01-01', odo: 999999 },
    { id: '2', type: 'Oil', date: '2026-06-01', odo: 50000 }
  ] };
  assert.equal(run(`lastLog(${JSON.stringify(v)}, 'Oil').id`), '2');
});

test('status handles a zero interval and movTire to same position is a no-op', () => {
  const db = { sel: 'a', tab: 'tires', ts: 1, vehicles: [{ ...car('a', 1, 50000),
    logs: [{ id: 'l1', type: 'Oil', date: '2026-01-01', odo: 49000 }],
    tires: [{ id: 't1', set: 'Winter', pos: 'FL', hist: [{ pos: 'FL', start: 49000, end: null }], offset: 0 }] }] };
  const run = app(JSON.stringify(db));
  assert.equal(run("status(veh(), 'Oil', 0, 0).label"), 'No interval');
  assert.equal(run("(movTire('t1', 'FL'), veh().tires[0].hist.length)"), 1);
});
