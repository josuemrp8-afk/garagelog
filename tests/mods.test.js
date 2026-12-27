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
const mod = (id, extra = {}) => ({ id, name: 'QMAX Reroute', cat: 'Cooling', part: 'Stant 45849', url: 'https://949racing.com/product/qmax/', date: '2025-06-01', odo: 90000, notes: 'No OEM thermostat', ...extra });
const db = mods => JSON.stringify({ sel: 'a', tab: 'car', ts: 1, vehicles: [{ id: 'a', name: 'Miata', odo: 93466, logs: [], reminders: [], checks: [], tires: [], mods }] });

test('normalizeDb defaults mods to empty and sanitizes entries', () => {
  const run = app(db(undefined));
  assert.deepEqual(run('veh().mods'), []);
  const out = run(`normalizeDb({ vehicles: [{ id: 'a', mods: [
    { id: 'm1', name: ' Reroute ', cat: 'Bogus', url: 'javascript:alert(1)', date: 'junk', odo: -5 },
    { id: 'm2', name: 'Coilovers', cat: 'Suspension', url: 'example.com/coils' },
    { name: '  ' }, 'junk', null
  ] }] }).vehicles[0].mods`);
  assert.equal(out.length, 2);
  assert.deepEqual([out[0].name, out[0].cat, out[0].url, out[0].date, out[0].odo], ['Reroute', 'Other', '', '', 0]);
  assert.equal(out[1].url, 'https://example.com/coils');
});

test('normalizeModUrl accepts bare domains, rejects unsafe schemes', () => {
  const run = app(db([]));
  assert.equal(run("normalizeModUrl('949racing.com/product/qmax/')"), 'https://949racing.com/product/qmax/');
  assert.equal(run("normalizeModUrl('https://www.example.com/x?y=1')"), 'https://www.example.com/x?y=1');
  assert.equal(run("normalizeModUrl('//example.com/x')"), 'https://example.com/x');
  assert.equal(run("normalizeModUrl('')"), '');
  assert.equal(run("normalizeModUrl('javascript:alert(1)')"), null);
  assert.equal(run("normalizeModUrl('data:text/html,hi')"), null);
  assert.equal(run("normalizeModUrl('not a url')"), null);
  assert.equal(run("modDomain('https://www.949racing.com/product/qmax/')"), '949racing.com');
  assert.equal(run("modDomain('junk')"), '');
});

test('buildMod shapes add/edit payloads and keeps id on edit', () => {
  const run = app(db([]));
  const added = run("buildMod({ name: ' D2 Coilovers ', cat: 'Suspension', part: '', url: 'example.com/d2', date: '2024-01-02', odo: '85,000', notes: ' replace, do not rebuild ' })");
  assert.equal(added.name, 'D2 Coilovers');
  assert.equal(added.url, 'https://example.com/d2');
  assert.equal(added.odo, 85000);
  assert.equal(added.notes, 'replace, do not rebuild');
  assert.ok(added.id);
  const edited = run(`buildMod({ name: 'D2 Coilovers', cat: 'Suspension' }, ${JSON.stringify(mod('m9'))})`);
  assert.equal(edited.id, 'm9');
  assert.equal(run("buildMod({ name: ' ' })"), null);
  assert.equal(run("buildMod({ name: 'X', url: 'javascript:alert(1)' })"), null);
});

test('filterMods searches name/part/notes/domain and filters category', () => {
  const run = app(db([mod('m1'), mod('m2', { name: 'D2 Coilovers', cat: 'Suspension', part: '', url: '', notes: 'past service life' })]));
  assert.deepEqual(run("filterMods(veh().mods, '45849', 'All').map(m => m.id)"), ['m1']);
  assert.deepEqual(run("filterMods(veh().mods, '949racing', 'All').map(m => m.id)"), ['m1']);
  assert.deepEqual(run("filterMods(veh().mods, 'service life', 'All').map(m => m.id)"), ['m2']);
  assert.deepEqual(run("filterMods(veh().mods, '', 'Cooling').map(m => m.id)"), ['m1']);
  assert.deepEqual(run("filterMods(veh().mods, 'coil', 'Cooling').map(m => m.id)"), []);
});

test('mods section renders in Garage with link button only when url present', () => {
  const run = app(db([mod('m1'), mod('m2', { name: 'D2 Coilovers', cat: 'Suspension', part: '', url: '', notes: '' })]));
  const html = run('views.car(veh())');
  assert.match(html, /Mods — Miata/);
  assert.match(html, /Search mods or part numbers/);
  assert.match(html, /949racing\.com/);
  assert.match(html, /Product page/);
  assert.equal((html.match(/Product page/g) || []).length, 1);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /Reorder:<\/b> No OEM thermostat/);
  assert.match(html, /\+ Add mod/);
  assert.match(html, /Product link — paste where you got it/);
});

test('empty state prompts for first mod and seeds nothing', () => {
  const run = app(db([]));
  const html = run('views.car(veh())');
  assert.match(html, /No mods yet/);
  assert.deepEqual(run('veh().mods'), []);
});

test('mod cards escape user text', () => {
  const run = app(db([mod('m1', { name: '<script>alert(1)</script>', notes: '"><img src=x onerror=alert(1)>' })]));
  const html = run('modCards(veh())');
  assert.doesNotMatch(html, /<script>alert/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;script&gt;/);
});

test('delete removes a mod; mods ride along in export shape', () => {
  const run = app(db([mod('m1'), mod('m2', { name: 'Wheels' })]));
  run("(() => { delMod('m1'); return 1; })()");
  assert.deepEqual(run('veh().mods.map(m => m.id)'), ['m2']);
  assert.match(run('JSON.stringify(db)'), /"mods":\[\{"id":"m2"/);
});
