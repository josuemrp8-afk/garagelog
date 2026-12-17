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

test('addMonths clamps to the end of shorter months', () => {
  const run = app();
  assert.equal(run("addMonths('2026-01-31', 1).toISOString().slice(0, 10)"), '2026-02-28');
  assert.equal(run("addMonths('2026-08-31', 6).toISOString().slice(0, 10)"), '2027-02-28');
  assert.equal(run("addMonths('2026-01-15', 12).toISOString().slice(0, 10)"), '2027-01-15');
});

test('today() uses the local calendar date', () => {
  const run = app();
  const d = new Date();
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  assert.equal(run('today()'), local);
});

test('encArg round-trips names with apostrophes and cannot break out of onclick', () => {
  const run = app();
  assert.equal(run("decodeURIComponent(encArg(\"Driver's side\"))"), "Driver's side");
  assert.equal(run("encArg(\"x');alert(1);//\").includes(\"'\")"), false);
});

test('normalizeDb sanitizes ids and fills missing arrays', () => {
  const run = app();
  const out = run(`normalizeDb({ tab: 'bogus', sel: 'nope', vehicles: [
    { id: '"><svg onload=alert(1)>', name: 'Miata' },
    { id: 'ok-id_1', name: 'Sonic', logs: [{ id: "a'b", type: 'Oil', odo: '100' }] }
  ] })`);
  assert.equal(out.tab, 'home');
  assert.match(out.vehicles[0].id, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(out.vehicles[0].logs, []);
  assert.deepEqual(out.vehicles[0].reminders, []);
  assert.deepEqual(out.vehicles[0].tires, []);
  assert.match(out.vehicles[1].logs[0].id, /^[A-Za-z0-9_-]+$/);
  assert.equal(out.vehicles[1].logs[0].odo, 100);
  assert.equal(out.sel, out.vehicles[0].id);
});

test('mountSet never mounts two tires on the same wheel', () => {
  const db = {
    sel: 'v1', tab: 'tires', ts: 1,
    vehicles: [{
      id: 'v1', name: 'Miata', vin: '', odo: 50000, info: {}, logs: [], reminders: [],
      tires: [
        { id: 't1', set: 'Winter', pos: 'Stored', lastPos: 'FL', hist: [], offset: 0 },
        { id: 't2', set: 'Winter', pos: 'Stored', lastPos: 'FL', hist: [], offset: 0 },
        { id: 't3', set: 'Winter', pos: 'FL', hist: [{ pos: 'FL', start: 49000, end: null }], offset: 0 }
      ]
    }]
  };
  const run = app(JSON.stringify(db));
  run("(mountSet(encArg('Winter')), true)");
  const positions = run('veh().tires.map(t => t.pos)');
  assert.equal(positions.filter(p => p === 'FL').length, 1);
});
