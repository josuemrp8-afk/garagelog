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

const car = (id, extra) => ({ id, name: id, vin: '', odo: 50000, ts: 1, info: {}, logs: [], reminders: [], tires: [], checks: [], ...extra });

test('dueInfo projects mileage interval with miles/year and takes the earlier date', () => {
  const run = app();
  const v = car('a', { milesPerYear: 12000, logs: [{ id: 'l', type: 'Oil', date: '2026-01-01', odo: 48000 }] });
  // 5000 mi interval -> due 53000, 3000 mi to go at 12k/yr = ~91 days from now
  const d = run(`dueInfo(${JSON.stringify(v)}, { name: 'Oil', mi: 5000, mo: 0 })`);
  assert.equal(d.dueOdo, 53000);
  assert.ok(d.days > 80 && d.days < 100, `days=${d.days}`);
  // 1-month time interval is earlier than the mileage projection
  const d2 = run(`dueInfo(${JSON.stringify(v)}, { name: 'Oil', mi: 5000, mo: 1 })`);
  assert.ok(d2.days < 0);
  // no miles/year and no time interval -> no projected date
  const v2 = car('a', { milesPerYear: 0, logs: v.logs });
  assert.equal(run(`dueInfo(${JSON.stringify(v2)}, { name: 'Oil', mi: 5000, mo: 0 }).dueDate`), null);
});

test('nextUp merges all cars sorted by due date', () => {
  const db = { sel: 'a', tab: 'home', ts: 1, vehicles: [
    car('a', { milesPerYear: 12000, logs: [{ id: 'l1', type: 'Oil', date: '2026-12-01', odo: 49000 }],
      reminders: [{ id: 'r1', name: 'Oil', mi: 5000, mo: 0 }] }),
    car('b', { odo: 90000, logs: [{ id: 'l2', type: 'Brakes', date: '2025-01-01', odo: 80000 }],
      reminders: [{ id: 'r2', name: 'Brakes', mi: 0, mo: 12 }] })
  ] };
  const run = app(JSON.stringify(db));
  const up = run('nextUp().map(x => x.v.id + ":" + x.r.name)');
  assert.deepEqual(up, ['b:Brakes', 'a:Oil']); // overdue brakes first
});

test('normalizeDb sanitizes color, checks, notes, miles/year and guide links', () => {
  const run = app();
  const d = { vehicles: [car('a', { color: 'red;evil', notes: 42, milesPerYear: -5,
    checks: [{ id: 'c1', text: 'Check clutch', done: 1 }, { id: 'c2', text: '' }, 'junk'],
    reminders: [{ id: 'r1', name: 'Oil', mi: 5000, mo: 6, guide: 'javascript:alert(1)' },
                { id: 'r2', name: 'Brakes', mi: 0, mo: 24, guide: 'https://example.com/video' }] })] };
  const v = run(`normalizeDb(${JSON.stringify(d)}).vehicles[0]`);
  assert.ok(v.color.startsWith('#'));
  assert.equal(v.notes, '42');
  assert.equal(v.milesPerYear, 0);
  assert.deepEqual(v.checks, [{ id: 'c1', text: 'Check clutch', done: true }]);
  assert.equal(v.reminders[0].guide, '');
  assert.equal(v.reminders[1].guide, 'https://example.com/video');
});

test('pending checks toggle and delete', () => {
  const db = { sel: 'a', tab: 'home', ts: 1, vehicles: [car('a', { checks: [{ id: 'c1', text: 'Measure pinch weld', done: false }] })] };
  const run = app(JSON.stringify(db));
  assert.equal(run("(toggleCheck('a', 'c1'), veh().checks[0].done)"), true);
  assert.equal(run("(delCheck('a', 'c1'), veh().checks.length)"), 0);
});

test("'all' selection survives normalize and merge", () => {
  const run = app();
  const d = { sel: 'all', tab: 'home', ts: 1, vehicles: [car('a', {}), car('b', {})] };
  assert.equal(run(`normalizeDb(${JSON.stringify(d)}).sel`), 'all');
  const remote = { sel: 'b', tab: 'log', ts: 2, vehicles: [car('a', { ts: 2 }), car('b', { ts: 2 })] };
  assert.equal(run(`mergeDb(${JSON.stringify(d)}, ${JSON.stringify(remote)}).sel`), 'all');
  const bad = { sel: 'nope', tab: 'home', ts: 1, vehicles: [car('a', {})] };
  assert.equal(run(`normalizeDb(${JSON.stringify(bad)}).sel`), 'a');
});

test('reminderCard carries car-aware actions for All Cars use', () => {
  const db = { sel: 'all', tab: 'home', ts: 1, vehicles: [
    car('a', { logs: [{ id: 'l1', type: 'Oil', date: '2026-12-01', odo: 49000 }],
      reminders: [{ id: 'r1', name: 'Oil', mi: 5000, mo: 6, guide: '' }] }),
    car('b', { logs: [{ id: 'l2', type: 'Brakes', date: '2026-01-01', odo: 80000 }], reminders: [{ id: 'r2', name: 'Brakes', mi: 0, mo: 24, guide: '' }] })
  ] };
  const run = app(JSON.stringify(db));
  const html = run("nextUpCards(nextUp())");
  assert.match(html, /quickLog\('a','Oil'\)/);
  assert.match(html, /delRem\('b','r2'\)/);
  assert.match(html, /setGuide\('a','r1'\)/);
  // removing another car's reminder works while All Cars is selected
  assert.equal(run("(delRem('b', 'r2'), db.vehicles[1].reminders.length)"), 0);
  assert.equal(run('db.sel'), 'all');
});
