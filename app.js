'use strict';
const KEY = 'garagelog.db';
const POS = ['FL', 'FR', 'RL', 'RR'];
const SET_PRESETS = ['Summer Tires', 'Winter Tires', 'All-Season Tires', 'Track Tires', 'Storage Tires'];
const POS_NAME = { FL: 'Front Left', FR: 'Front Right', RL: 'Rear Left', RR: 'Rear Right', Stored: 'Stored', Retired: 'Retired' };
const MOD_CATS = ['Cooling', 'Suspension', 'Brakes', 'Wheels/Tires', 'Engine', 'Exterior', 'Interior', 'Other'];
const TABS = [['home', 'home', 'Home'], ['log', 'wrench', 'Log'], ['tires', 'flag', 'Pit Stop'], ['miles', 'records', 'Records'], ['car', 'car', 'Garage']];
// Inline line icons (Lucide-style, stroke only) — no emoji anywhere in the UI.
const ICONS = {
  due: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="16.5" cy="16.5" r="3.5" fill="var(--bg)"/><path d="M16.5 14.5v2l1.5 1"/>',
  wrench: '<path d="M14.7 6.3a4.6 4.6 0 0 0-6.1 6.1L3 18l3 3 5.6-5.6a4.6 4.6 0 0 0 6.1-6.1L14 13l-3-3 3.7-3.7z"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6M5.6 5.6l4.2 4.2M14.2 14.2l4.2 4.2M18.4 5.6l-4.2 4.2M9.8 14.2l-4.2 4.2"/>',
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4c4-2 7 2 14 0v9c-7 2-10-2-14 0"/>',
  records: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  pencil: '<path d="M17 3.5a2.8 2.8 0 1 1 4 4L8 20.5l-5 1 1-5z"/>',
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>'
};
const icon = (name, size = 22) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

// Generic, widely-used intervals. Always confirm against the owner's manual for the specific car.
const MILESTONES = [
  { name: 'Engine oil & filter', mi: 7500, mo: 12, note: 'Check the manual for the correct oil and interval.' },
  { name: 'Tire rotation', mi: 6000, mo: 6, note: 'Rotate and check pressure and tread depth.' },
  { name: 'Engine air filter', mi: 20000, mo: 24, note: '' },
  { name: 'Cabin air filter', mi: 15000, mo: 12, note: '' },
  { name: 'Brake fluid', mi: 30000, mo: 24, note: 'Hygroscopic: time-based, change at least every 2-3 years.' },
  { name: 'Brake pads/rotors inspection', mi: 15000, mo: 12, note: 'Measure pad thickness and rotor wear.' },
  { name: 'Spark plugs', mi: 60000, mo: 0, note: 'Copper ~30k, platinum/iridium 60k-100k.' },
  { name: 'Transmission fluid', mi: 60000, mo: 0, note: 'Check the manual for the correct fluid and interval.' },
  { name: 'Coolant', mi: 60000, mo: 60, note: 'Long-life coolants: first at 100k-120k, then every 50k-60k.' },
  { name: 'Differential / transfer case oil', mi: 60000, mo: 0, note: 'AWD/4WD and RWD cars.' },
  { name: 'Serpentine/accessory belt', mi: 90000, mo: 72, note: 'Inspect for cracks at 60k.' },
  { name: 'Timing belt (+ water pump, tensioner)', mi: 90000, mo: 84, note: 'Typical 60k-105k or 7-10 yrs. Chain engines: inspect instead.' },
  { name: 'Power steering fluid', mi: 60000, mo: 48, note: 'Hydraulic systems only.' },
  { name: 'Fuel filter', mi: 60000, mo: 0, note: 'If serviceable on your car.' },
  { name: '12V battery', mi: 0, mo: 48, note: 'Test yearly after year 3.' },
  { name: 'Wiper blades', mi: 0, mo: 12, note: '' },
  { name: 'Tires replacement', mi: 50000, mo: 72, note: 'Replace at 2/32" tread or ~6-10 yrs from DOT date.' }
];

const MIATA_2001_SOURCE = 'https://www.mazdausa.com/siteassets/global-resources/vehicle-resources/owner-manuals/2001/mx-5-miata/2001-mx-5-miata-schedule-maintenance.pdf';
const SONIC_2013_SOURCE = 'https://contentdelivery.ext.gm.com/content/dam/cope/en_us/public/pdf_assets/active/owners_manuals_browse/2013/2k13sonic-6653096060511717437.pdf';
const GTI_2023_SOURCE = 'https://ownersliterature.vw.com/owners-literature-service/v1/document/7f3ce02f-ee20-4e97-8747-fb18f14b9b66';
const kmToMiles = km => Math.floor(km / 1.609344);
function is2001Miata(v) {
  const i = v.info || {};
  return String(i.year) === '2001' && /^mazda$/i.test((i.make || '').trim()) &&
    /^(mx-?5(?: miata)?|miata)$/i.test((i.model || '').trim());
}

function is2013SonicModel(v) {
  const i = v.info || {};
  return String(i.year) === '2013' && /^chevrolet$/i.test((i.make || '').trim()) && /^sonic$/i.test((i.model || '').trim());
}

function is2013Sonic(v) {
  const i = v.info || {};
  return is2013SonicModel(v) && /^1\.8\s*l\b/i.test((i.engine || '').trim()) &&
    /automatic/i.test(i.trans || '');
}

function canConfirm2023Gti(v) {
  const i = v.info || {};
  return String(i.year) === '2023' && /^volkswagen$/i.test((i.make || '').trim()) &&
    (!(i.model || '').trim() || /^(golf )?gti$/i.test(i.model.trim())) &&
    (!(i.engine || '').trim() || /^2\.0\s*l\b/i.test(i.engine.trim())) &&
    (!(i.trans || '').trim() || /dsg|dual|automatic/i.test(i.trans));
}

function sonic2013Schedule(schedule, market) {
  const severe = schedule === 'severe';
  const interval = (miles, km) => market === 'us' ? miles : kmToMiles(km);
  return [
    { name: 'Engine oil & filter', mi: 0, mo: 0, manualOnly: true, note: 'Follow the oil-life system and change the oil and filter within 600 miles (1,000 km) of the Code 82 message, at least once per year. Reset the system after service.' },
    { name: 'Tire rotation', mi: interval(7500, 12000), mo: 0, note: 'Rotate if recommended for the vehicle.' },
    { name: 'Cabin air filter', mi: interval(22500, 36000), mo: 24, note: 'Replace sooner if conditions require.' },
    { name: 'Engine air filter', mi: interval(45000, 72000), mo: 48, note: 'Replace the engine air filter.' },
    { name: 'Spark plugs', mi: interval(97500, 156000), mo: 0, note: 'For the 1.8L engine; inspect spark plug wires.' },
    { name: 'Transmission fluid', mi: interval(severe ? 45000 : 97500, severe ? 72000 : 156000), mo: 0, note: 'Automatic transmission: change the filter if serviceable.' },
    { name: 'Timing belt (+ water pump, tensioner)', mi: interval(97500, 156000), mo: 120, note: '1.8L timing belt. The table does not specify replacing the water pump or tensioner.' },
    { name: 'Coolant', mi: interval(150000, 240000), mo: 60, note: 'Drain, flush and fill. Check the manual for subsequent service.' },
    { name: 'Brake fluid', mi: interval(150000, 240000), mo: 120, note: 'Replace brake/clutch fluid.' },
    { name: 'Serpentine/accessory belt', mi: interval(150000, 240000), mo: 120, note: 'Inspect the accessory drive belt; replace if needed.' }
  ];
}

function gti2023Schedule() {
  return [
    { name: 'Engine oil & filter', mi: kmToMiles(15000), mo: 12, note: 'Canadian schedule: every 15,000 km (approximately 9,320 mi) or 1 year. VW calls for shorter intervals in some severe conditions.' },
    { name: 'Brake pads/rotors inspection', mi: kmToMiles(15000), mo: 12, note: 'Check front and rear pad thickness and rotor condition at the oil service.' },
    { name: 'Engine air filter', mi: kmToMiles(90000), mo: 72, note: 'Every 90,000 km (approximately 55,923 mi) or 6 years.' },
    { name: 'Cabin air filter', mi: kmToMiles(60000), mo: 24, note: 'Every 60,000 km (approximately 37,282 mi) or 2 years.' },
    { name: 'Spark plugs', mi: kmToMiles(120000), mo: 72, note: 'GTI: every 120,000 km (approximately 74,564 mi) or 6 years.' },
    { name: 'Transmission fluid', mi: kmToMiles(120000), mo: 0, note: '0GC seven-speed DSG: every 120,000 km (approximately 74,564 mi). Verify transmission code and service procedure.' },
    { name: 'Brake fluid', mi: 0, mo: 24, note: 'Canada: first change 2 years after registration, then every 2 years. An active reminder requires a service record.' },
    { name: 'Front axle differential lock fluid', mi: 0, mo: 0, manualOnly: true, note: 'Every 3 years where applicable. Confirm the vehicle is equipped with this lock before setting a custom reminder.' }
  ];
}

function miata2001Schedule(schedule) {
  const severe = schedule !== 'normal';
  return [
    { name: 'Engine oil & filter', mi: schedule === 'puerto-rico' ? 3000 : severe ? 5000 : 7500,
      mo: schedule === 'puerto-rico' ? 3 : severe ? 4 : 6,
      note: schedule === 'puerto-rico' ? 'Mazda specifies 3,000 miles or 3 months for oil in Puerto Rico; the filter follows the Schedule 2 table.' : 'Replace engine oil and filter.' },
    { name: 'Timing belt (+ water pump, tensioner)', mi: 60000, mo: 0, note: 'Mazda specifies replacing the timing belt every 60,000 miles. Water pump and tensioner are not specified here.' },
    { name: 'Engine air filter', mi: 30000, mo: 24, note: severe ? 'Replace at 30,000 miles or 24 months; inspect additionally at 15,000 and 45,000 miles.' : 'Replace the air filter.' },
    { name: 'Spark plugs', mi: 30000, mo: 24, note: 'Replace spark plugs.' },
    { name: 'Coolant', mi: 0, mo: 0, manualOnly: true, note: 'First replacement at 45,000 miles or 36 months; then every 30,000 miles or 24 months. Check history and the manual before setting a custom reminder.' },
    { name: 'Transmission fluid', mi: severe ? 30000 : 60000, mo: severe ? 24 : 48, note: 'Manual transmission oil only. Confirm your transmission before using this interval.' },
    { name: 'Differential / transfer case oil', mi: severe ? 30000 : 60000, mo: severe ? 24 : 48, note: 'Rear differential oil. The manual does not specify a transfer case for this vehicle.' },
    { name: 'Brake pads/rotors inspection', mi: severe ? 15000 : 30000, mo: severe ? 12 : 24, note: 'Inspect disc brakes; repair or replace if necessary.' }
  ];
}

// Adapts the generic list to the decoded VIN data (powertrain, transmission, drivetrain).
function getMilestones(v) {
  if (is2001Miata(v)) return v.miataUSMarket && v.serviceSchedule ? miata2001Schedule(v.serviceSchedule) : [];
  if (is2013Sonic(v)) return ['us', 'canada'].includes(v.sonicMarket) && ['normal', 'severe'].includes(v.sonicSchedule) ? sonic2013Schedule(v.sonicSchedule, v.sonicMarket) : [];
  if (canConfirm2023Gti(v)) return v.confirm2023Gti ? gti2023Schedule() : [];
  let L = MILESTONES.map(m => ({ ...m }));
  const i = v.info || {};
  if (!i.make) return L;
  const f = (n, fn) => { const m = L.find(x => x.name === n); if (m) fn(m); };
  const drop = (...ns) => { L = L.filter(m => !ns.includes(m.name)); };
  const ev = /electric/i.test(i.fuel || '') && !/gasoline|diesel/i.test(i.fuel || '');
  const diesel = /diesel/i.test(i.fuel || '');
  const hybrid = /hybrid|PHEV|HEV/i.test(i.elec || '');
  const trans = i.trans || '';
  if (ev) {
    drop('Engine oil & filter', 'Spark plugs', 'Timing belt (+ water pump, tensioner)', 'Serpentine/accessory belt', 'Fuel filter', 'Power steering fluid', 'Engine air filter', 'Transmission fluid', 'Differential / transfer case oil');
    L.push({ name: 'Reduction gear oil', mi: 100000, mo: 0, note: 'Single-speed drive unit; many makers say lifetime, 100k is conservative.' });
    f('Coolant', m => { m.note = 'Covers battery/inverter loop - follow the OEM spec closely.'; });
    f('Brake pads/rotors inspection', m => { m.note = 'Regen braking lowers wear, but rust builds up - clean/lube slides yearly.'; });
  } else {
    if (diesel) {
      f('Engine oil & filter', m => { m.mi = 7500; m.note = 'Use low-ash (CK-4/C3) oil per OEM spec.'; });
      f('Fuel filter', m => { m.mi = 20000; m.mo = 12; m.note = 'Diesel fuel filter + drain water separator.'; });
      drop('Spark plugs');
      L.push({ name: 'DPF / EGR inspection', mi: 60000, mo: 0, note: 'Check DPF soot load, EGR valve and intake cleanliness.' });
    }
    if (i.turbo || i.gdi) f('Engine oil & filter', m => { m.mi = 5000; m.mo = 6; m.note = (i.turbo ? 'Turbo' : 'Direct-injection') + ' engine: shorter interval protects the turbo/valves.'; });
    if (i.turbo) f('Spark plugs', m => { m.mi = 40000; m.note = 'Turbo engines wear plugs faster.'; });
    if (i.gdi) L.push({ name: 'Intake valve carbon cleaning', mi: 80000, mo: 0, note: 'Direct injection has no fuel washing the valves - walnut blasting if rough idle.' });
  }
  if (hybrid) {
    f('Brake pads/rotors inspection', m => { m.mi = 30000; m.note = 'Regen braking extends pad life.'; });
    L.push({ name: 'Hybrid battery / inverter coolant', mi: 100000, mo: 120, note: 'Separate loop on most hybrids.' });
  }
  if (!ev) {
    if (/cvt/i.test(trans)) f('Transmission fluid', m => { m.mi = 40000; m.note = 'CVT: use only the OEM fluid; do not skip.'; });
    else if (/dual|dct|dsg/i.test(trans)) f('Transmission fluid', m => { m.mi = 40000; m.note = 'DCT: fluid (and often filter) at 40k.'; });
    else if (/manual/i.test(trans)) f('Transmission fluid', m => { m.mi = 45000; m.note = 'Manual gear oil: 30k-60k depending on OEM.'; });
    if (/manual/i.test(trans)) L.push({ name: 'Clutch inspection', mi: 60000, mo: 0, note: 'Check pedal feel, slip, and fluid.' });
  }
  const drive = (i.drive || '').toUpperCase();
  if (/FWD|FRONT/.test(drive) && !/ALL|4/.test(drive)) drop('Differential / transfer case oil');
  else if (/AWD|4WD|ALL|4X4/.test(drive)) f('Differential / transfer case oil', m => { m.mi = 40000; m.note = 'AWD/4WD: front + rear diff and transfer case.'; });
  const cyl = +i.cyl || 0;
  if (cyl >= 6) f('Spark plugs', m => { m.note += ' ' + cyl + '-cyl: more plugs, check for hard-to-reach rear bank.'; });
  return L;
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}
let db = readJson(KEY, null) || { vehicles: [], sel: null, tab: 'home' };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
// Encode a string for safe interpolation into an inline onclick='...' argument.
const encArg = s => encodeURIComponent(String(s)).replace(/'/g, '%27');
const fmt = n => Number(n).toLocaleString();
const mileageValue = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const parseMileage = value => Number(value.replace(/,/g, ''));
function formatMileage(input) {
  const value = input.value;
  if (!/^[\d,]*$/.test(value)) return;
  const digitsBeforeCaret = value.slice(0, input.selectionStart).replace(/,/g, '').length;
  const digits = value.replace(/,/g, '');
  input.value = mileageValue(digits);
  let caret = 0, seen = 0;
  while (caret < input.value.length && seen < digitsBeforeCaret) {
    if (input.value[caret] !== ',') seen++;
    caret++;
  }
  input.setSelectionRange(caret, caret);
}
let storageWarned = false;
function saveLocal() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
    storageWarned = false;
    return true;
  } catch {
    if (!storageWarned) {
      storageWarned = true;
      toast('Could not save locally (storage full). Remove a large car photo or export a backup.');
    }
    return false;
  }
}
// Per-vehicle sync: each vehicle carries v.ts, stamped here when its data changes,
// so two devices editing different cars merge instead of overwriting each other.
// Keep photo outside JSON.stringify in hot diffs (string === is O(1) when unchanged).
let vehSnapshot = new Map();
const vehicleCore = v => JSON.stringify({ ...v, ts: 0, photo: '' });
function snapshotVehicles() { vehSnapshot = new Map(db.vehicles.map(v => [v.id, [vehicleCore(v), v.photo || '']])); }
function stampChangedVehicles(now) {
  for (const v of db.vehicles) {
    const prev = vehSnapshot.get(v.id);
    if (!prev || prev[1] !== (v.photo || '') || prev[0] !== vehicleCore(v)) v.ts = now;
  }
}
const save = () => { const now = Date.now(); stampChangedVehicles(now); db.ts = now; const ok = saveLocal(); snapshotVehicles(); scheduleCloud(); return ok; };

// Cloud backup: private GitHub Gist, written by the user's own token (stored only on this device).
const CK = 'garagelog.cloud';
const cloud = () => readJson(CK, {});
const setCloud = c => { try { localStorage.setItem(CK, JSON.stringify(c)); } catch {} };
let cloudTimer;
function scheduleCloud() {
  if (!cloud().token) return;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => { cloudTimer = null; backupNow(true); }, 4000);
}
async function gh(path, opt = {}) {
  const r = await fetch('https://api.github.com' + path, { ...opt, headers: { Authorization: 'Bearer ' + cloud().token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } });
  if (!r.ok) { const e = new Error(r.status === 401 ? 'Invalid token' : 'GitHub error ' + r.status); e.status = r.status; throw e; }
  return r.json();
}
// Merge two databases vehicle-by-vehicle: newer v.ts wins per car, deletions
// travel as tombstones (db.deleted: id -> timestamp) so they are not resurrected.
function mergeDb(local, remote) {
  const deleted = { ...(local.deleted || {}) };
  for (const [id, ts] of Object.entries(remote.deleted || {})) deleted[id] = Math.max(deleted[id] || 0, +ts || 0);
  const byId = new Map();
  for (const v of remote.vehicles) byId.set(v.id, v);
  const vehicles = [];
  for (const v of local.vehicles) {
    const r = byId.get(v.id);
    vehicles.push(r && (r.ts || 0) > (v.ts || 0) ? r : v);
    byId.delete(v.id);
  }
  for (const v of byId.values()) vehicles.push(v);
  const kept = vehicles.filter(v => !(deleted[v.id] > 0 && deleted[v.id] >= (v.ts || 0)));
  const ts = Math.max(local.ts || 0, remote.ts || 0, ...kept.map(v => v.ts || 0), ...Object.values(deleted));
  return { ...local, vehicles: kept, deleted, ts,
    sel: local.sel === 'all' || kept.some(v => v.id === local.sel) ? local.sel : kept[0]?.id || null };
}
const dataJson = d => JSON.stringify({ vehicles: d.vehicles, deleted: d.deleted || {} });
async function fetchRemote() {
  const g = await gh('/gists/' + cloud().gist), f = g.files['garagelog.json'];
  return normalizeDb(JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content));
}
function adoptDb(next) {
  const changed = dataJson(next) !== dataJson(db);
  db = next; saveLocal(); snapshotVehicles();
  if (changed && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) render();
  return changed;
}
let syncing = false, cloudOverwriteNext = false;
async function writeCloud(retried) {
  const c = cloud();
  db.ts = db.ts || Date.now();
  const body = { files: { 'garagelog.json': { content: JSON.stringify(db) } } };
  try {
    if (c.gist) await gh('/gists/' + c.gist, { method: 'PATCH', body: JSON.stringify(body) });
    else c.gist = (await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'GarageLog backup', public: false, ...body }) })).id;
    c.last = new Date().toLocaleString(); c.err = ''; setCloud(c);
  } catch (e) {
    if (e.status === 404 && c.gist && !retried) { c.gist = ''; setCloud(c); return writeCloud(true); }
    throw e;
  }
}
// Push = fetch, merge per-vehicle, then write, so a push never clobbers another
// device's edits. Explicit overwrites (import, declining a restore) skip the merge.
async function backupNow(quiet, overwrite) {
  const c = cloud(); if (!c.token || syncing) return;
  syncing = true;
  try {
    if (c.gist && !overwrite && !cloudOverwriteNext) adoptDb(mergeDb(db, await fetchRemote()));
    cloudOverwriteNext = false;
    await writeCloud();
  } catch (e) {
    const n = cloud(); n.err = e.message; setCloud(n); if (!quiet) toast(e.message);
  }
  syncing = false;
  if (db.tab === 'car' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) render();
}
function connectCloud(e) {
  e.preventDefault();
  const token = new FormData(e.target).get('token').trim();
  const prev = cloud(); setCloud({ ...prev, token });
  gh('/gists?per_page=100').then(async list => {
    const found = list.find(g => g.description === 'GarageLog backup' && g.files['garagelog.json']);
    const nc = cloud();
    let overwrite = false;
    if (found) {
      nc.gist = found.id; setCloud(nc);
      if (confirm('An existing cloud backup was found. Restore it onto this device? (Cancel keeps this device\'s data and overwrites the backup.)')) return restoreCloud(true);
      overwrite = true;
    }
    await backupNow(false, overwrite); render();
  }).catch(err => { setCloud(prev); toast(err.message); });
}
// Validate/normalize an imported or restored database so malformed data can't crash render() or smuggle unsafe ids.
function normalizeDb(d) {
  if (!d || !Array.isArray(d.vehicles)) throw new Error('Backup is invalid');
  const safeId = id => /^[A-Za-z0-9_-]+$/.test(id || '') ? id : uid();
  const seen = new Set();
  d.vehicles = d.vehicles.filter(v => v && typeof v === 'object').map(v => {
    v.id = safeId(v.id); while (seen.has(v.id)) v.id = uid(); seen.add(v.id);
    v.name = String(v.name || 'Car'); v.vin = String(v.vin || ''); v.odo = +v.odo || 0; v.ts = +v.ts || 0;
    if (!v.info || typeof v.info !== 'object') v.info = {};
    for (const k of ['logs', 'reminders', 'tires', 'checks', 'mods']) if (!Array.isArray(v[k])) v[k] = [];
    v.color = CAR_COLORS.includes(v.color) ? v.color : CAR_COLORS[0];
    v.notes = String(v.notes || ''); v.milesPerYear = Math.max(0, +v.milesPerYear || 0);
    v.photo = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v.photo || '') && v.photo.length < 700000 ? v.photo : '';
    const b = v.brakes && typeof v.brakes === 'object' ? v.brakes : {};
    const mm = x => x == null || x === '' || isNaN(+x) ? null : Math.max(0, Math.min(60, +x));
    v.brakes = { corners: {}, front: {}, rear: {}, fluid: {} };
    for (const pos of POS) {
      const c = b.corners?.[pos] || {};
      v.brakes.corners[pos] = { mode: c.mode === 'pair' ? 'pair' : 'worst', pad: mm(c.pad), inner: mm(c.inner), outer: mm(c.outer), rotor: mm(c.rotor) };
    }
    for (const ax of ['front', 'rear']) {
      const a = b[ax] || {};
      v.brakes[ax] = { name: String(a.name || ''), date: String(a.date || ''), odo: +a.odo || 0 };
    }
    v.brakes.fluid = { type: String(b.fluid?.type || ''), date: String(b.fluid?.date || '') };
    const fitDflt = is2001Miata(v) ? MIATA_REF_FIT : null;
    const normFit = (raw, useDflt = true) => {
      const f = raw && typeof raw === 'object' ? raw : {};
      const df = useDflt && fitDflt ? fitDflt : null;
      const num = (x, lo, hi, dflt) => isNaN(+x) || x == null ? dflt : Math.max(lo, Math.min(hi, +x));
      const optNum = (x, lo, hi) => x == null || x === '' || isNaN(+x) ? null : Math.max(lo, Math.min(hi, +x));
      const hex = (x, dflt) => /^#[0-9a-f]{6}$/i.test(x || '') ? x : dflt;
      return {
        profile: ['coupe', 'hatch', 'sedan'].includes(f.profile) ? f.profile : (df ? df.profile : 'coupe'),
        style: ['five', 'six', 'split5', 'mesh', 'multi', 'dish'].includes(f.style) ? f.style : (df ? df.style : 'split5'),
        wheelMode: f.wheelMode === 'proc' ? 'proc' : 'photo',
        rotorStyle: ROTOR_STYLES.includes(f.rotorStyle) ? f.rotorStyle : (df ? df.rotorStyle : 'blank'),
        finish: hex(f.finish, df ? df.finish : '#b08d57'), caliper: hex(f.caliper, df ? df.caliper : '#d7263d'), body: f.body === '' ? '' : hex(f.body, ''),
        dia: num(f.dia, 13, 22, df ? df.dia : 15), width: num(f.width, 5, 12, df ? df.width : 8), offset: num(f.offset, -20, 70, df ? df.offset : 35),
        tireW: num(f.tireW, 155, 355, df ? df.tireW : 205), tireA: num(f.tireA, 25, 80, df ? df.tireA : 50), drop: num(f.drop, -20, 80, df ? df.drop : 25),
        pinchF: optNum(f.pinchF, 50, 260), pinchR: optNum(f.pinchR, 50, 260)
      };
    };
    v.fitment = normFit(v.fitment, true);
    v.fitmentPresets = (Array.isArray(v.fitmentPresets) ? v.fitmentPresets : [])
      .filter(p => p && typeof p === 'object' && String(p.name || '').trim())
      .slice(0, 12)
      .map(p => ({ id: safeId(p.id), name: String(p.name).trim().slice(0, 40), fit: normFit(p.fit, false) }));
    for (const l of v.logs) { l.id = safeId(l.id); l.type = String(l.type || ''); l.date = String(l.date || ''); l.odo = +l.odo || 0; }
    for (const r of v.reminders) { r.id = safeId(r.id); r.name = String(r.name || ''); r.mi = +r.mi || 0; r.mo = +r.mo || 0; r.guide = /^https?:\/\//i.test(r.guide || '') ? String(r.guide) : ''; }
    v.checks = v.checks.filter(c => c && typeof c === 'object').map(c => ({ id: safeId(c.id), text: String(c.text || ''), done: !!c.done })).filter(c => c.text);
    v.mods = v.mods.filter(m => m && typeof m === 'object' && String(m.name || '').trim()).map(m => ({
      id: safeId(m.id), name: String(m.name).trim().slice(0, 120),
      cat: MOD_CATS.includes(m.cat) ? m.cat : 'Other',
      part: String(m.part || '').trim().slice(0, 120),
      url: normalizeModUrl(m.url) || '',
      date: /^\d{4}-\d{2}-\d{2}$/.test(m.date || '') ? m.date : '',
      odo: Math.max(0, +m.odo || 0),
      notes: String(m.notes || '').slice(0, 1000)
    }));
    for (const t of v.tires) { t.id = safeId(t.id); t.set = String(t.set || ''); if (!Array.isArray(t.hist)) t.hist = []; if (!['Stored', 'Retired', ...POS].includes(t.pos)) t.pos = 'Stored'; t.tread = t.tread == null ? null : Math.max(0, Math.min(20, +t.tread || 0)); t.psi = t.psi == null ? null : Math.max(0, Math.min(80, +t.psi || 0)); }
    return v;
  });
  const rawDeleted = (d.deleted && typeof d.deleted === 'object' && !Array.isArray(d.deleted)) ? d.deleted : {};
  d.deleted = {};
  for (const [id, ts] of Object.entries(rawDeleted)) if (/^[A-Za-z0-9_-]+$/.test(id) && +ts > 0) d.deleted[id] = +ts;
  d.vehicles = d.vehicles.filter(v => !(d.deleted[v.id] > 0 && d.deleted[v.id] >= (v.ts || 0)));
  if (!TABS.some(([k]) => k === d.tab)) d.tab = 'home';
  if (d.sel !== 'all' && !d.vehicles.some(v => v.id === d.sel)) d.sel = d.vehicles[0]?.id || null;
  d.experimental = !!d.experimental;
  d.ts = +d.ts || 0;
  return d;
}
async function restoreCloud(skipConfirm) {
  if (!skipConfirm && !confirm('Restore the cloud backup onto this device? This replaces the data currently on this device.')) return;
  try {
    const g = await gh('/gists/' + cloud().gist);
    const f = g.files['garagelog.json'];
    const d = JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content);
    db = normalizeDb(d); saveLocal(); snapshotVehicles(); render(); toast('Restored from cloud.');
  } catch (e) { toast(e.message); }
}
// Cross-device sync: merge per-vehicle (see mergeDb). Runs on open and on focus.
async function syncCloud() {
  const c = cloud(); if (!c.token || !c.gist || syncing || cloudTimer) return;
  syncing = true;
  try {
    const remote = await fetchRemote();
    const merged = mergeDb(db, remote);
    adoptDb(merged);
    if (dataJson(merged) !== dataJson(remote)) await writeCloud();
    const n = cloud(); n.last = new Date().toLocaleString(); n.err = ''; setCloud(n);
  } catch (e) { const n = cloud(); n.err = e.message; setCloud(n); }
  syncing = false;
}
document.addEventListener('visibilitychange', () => {
  heroRotation();
  if (document.visibilityState === 'visible') syncCloud();
});
window.addEventListener && window.addEventListener('focus', syncCloud);

function disconnectCloud() { if (confirm('Disconnect cloud backup? The backup copy stays in your GitHub account.')) { setCloud({}); render(); } }
const veh = () => db.vehicles.find(v => v.id === db.sel);
const addMonths = (d, m) => { const x = new Date(d + 'T12:00:00'); const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + m); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x; };
const utcDay = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
const daysTo = d => Math.round((utcDay(d) - utcDay(new Date())) / 864e5);

function lastLog(v, name) {
  return v.logs.filter(l => l.type.toLowerCase() === name.toLowerCase())
    .sort((a, b) => b.date.localeCompare(a.date) || b.odo - a.odo)[0];
}

const CAR_COLORS = ['#f59e0b', '#38bdf8', '#34d399', '#f472b6', '#a78bfa', '#fb7185', '#facc15', '#94a3b8'];
const carColor = v => CAR_COLORS.includes(v.color) ? v.color : CAR_COLORS[0];
const dot = v => `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${carColor(v)};margin-right:6px"></span>`;
const fmtDate = d => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
// Projected due date: time interval vs. mileage interval at the car's miles/year, whichever comes first.
function dueInfo(v, r) {
  const last = lastLog(v, r.name);
  if (!last || (!r.mi && !r.mo)) return null;
  const dueOdo = r.mi ? last.odo + r.mi : null;
  const dates = [];
  if (r.mo) dates.push(addMonths(last.date, r.mo));
  if (dueOdo != null && v.milesPerYear > 0) dates.push(new Date(Date.now() + (dueOdo - v.odo) / v.milesPerYear * 365.25 * 864e5));
  const dueDate = dates.length ? new Date(Math.min(...dates)) : null;
  return { last, dueOdo, dueDate, days: dueDate ? daysTo(dueDate) : null };
}
function dueLine(v, r) {
  const d = dueInfo(v, r);
  if (!d) return '';
  const parts = [d.dueDate && fmtDate(d.dueDate), d.dueOdo != null && fmt(d.dueOdo) + ' mi'].filter(Boolean);
  return parts.length ? `<div><b>${parts.join(' · ')}</b>${d.days != null ? ` <span class="mu">(${d.days < 0 ? -d.days + ' days overdue' : d.days === 0 ? 'due today' : 'in ' + d.days + ' days'})</span>` : ''}</div>` : '';
}
function nextUp() {
  const items = [];
  for (const v of db.vehicles) for (const r of v.reminders) {
    const d = dueInfo(v, r);
    if (d) items.push({ v, r, d, s: status(v, r.name, r.mi, r.mo) });
  }
  return items.sort((a, b) => (a.d.days ?? 1e9) - (b.d.days ?? 1e9));
}
function addCheck(e, carId) {
  e.preventDefault();
  const text = new FormData(e.target).get('text').trim();
  const v = db.vehicles.find(x => x.id === carId) || veh();
  if (!text || !v) return;
  (v.checks ||= []).push({ id: uid(), text, done: false });
  save(); render();
}
function toggleCheck(carId, id) { const v = db.vehicles.find(x => x.id === carId); const c = v?.checks.find(c => c.id === id); if (c) c.done = !c.done; save(); render(); }
function delCheck(carId, id) { const v = db.vehicles.find(x => x.id === carId); if (v) v.checks = v.checks.filter(c => c.id !== id); save(); render(); }
function checksCard(v) {
  const checks = v.checks || [];
  return `<div class="card" style="border-left:4px solid ${carColor(v)}"><div class="row"><h3>Pending checks — ${esc(v.name)}</h3><span class="mu">${checks.filter(c => !c.done).length} open</span></div>
      ${checks.map(c => `<div class="row"><label style="flex:1"><input type="checkbox" style="width:auto" ${c.done ? 'checked' : ''} onchange="toggleCheck('${v.id}','${c.id}')"> <span style="${c.done ? 'text-decoration:line-through;color:var(--mu)' : ''}">${esc(c.text)}</span></label><button class="del" onclick="delCheck('${v.id}','${c.id}')">✕</button></div>`).join('')}
      <form class="row" onsubmit="addCheck(event,'${v.id}')"><input name="text" placeholder="Something to check or decide…" required><button class="sec">Add</button></form></div>`;
}
function intervalProgress(v, r) {
  const last = lastLog(v, r.name);
  if (!last || (!r.mi && !r.mo)) return null;
  const fracs = [];
  if (r.mi) fracs.push((v.odo - last.odo) / r.mi);
  if (r.mo) {
    const start = new Date(last.date + 'T12:00:00'), end = addMonths(last.date, r.mo);
    fracs.push((Date.now() - start) / (end - start));
  }
  return Math.max(0, Math.min(1, Math.max(...fracs)));
}
function reminderCard(cv, r, s, note) {
  const d = dueInfo(cv, r);
  const prog = intervalProgress(cv, r);
  const line = !d ? s.text
    : [d.dueDate && fmtDate(d.dueDate), d.dueOdo != null && fmt(d.dueOdo) + ' mi',
       d.days != null && (d.days < 0 ? -d.days + ' days overdue' : d.days === 0 ? 'due today' : 'in ' + d.days + ' days')]
      .filter(Boolean).join(' · ');
  const title = db.sel === 'all' ? `${dot(cv)}${esc(cv.name)} · ${esc(r.name)}` : esc(r.name);
  return `<details class="card rem" style="border-left:4px solid ${carColor(cv)}">
    <summary><div class="row"><h3>${title}</h3><span class="tag ${s.cls}">${s.label}</span></div>
    <div class="mu">${line}</div>
    ${prog != null ? `<div class="pbar"><i style="width:${Math.round(prog * 100)}%;${s.cls === 'over' ? 'background:var(--bad)' : ''}"></i></div>` : ''}</summary>
    <div class="mu" style="margin-top:8px">${s.text} · every ${[r.mi && fmt(r.mi) + ' mi', r.mo && r.mo + ' mo'].filter(Boolean).join(' or ')}</div>
    ${note || ''}
    <div class="row" style="margin-top:8px"><span><button class="sec" onclick="quickLog('${cv.id}','${encArg(r.name)}')">Log it now</button> ${r.guide ? `<a href="${esc(r.guide)}" target="_blank" rel="noopener noreferrer"><button class="sec">Guide ↗</button></a>` : ''} <button class="sec" onclick="setGuide('${cv.id}','${r.id}')">${r.guide ? 'Edit guide' : 'Add guide'}</button></span><button class="del" onclick="delRem('${cv.id}','${r.id}')">Remove</button></div></details>`;
}
function nextUpCards(items) {
  return items.map(({ v: cv, r, s }) => reminderCard(cv, r, s)).join('');
}
function pickCar(id) { db.sel = id; saveLocal(); render(); }
function setCarColor(c) { veh().color = c; save(); render(); }
function setMilesPerYear(e) {
  e.preventDefault();
  const n = +new FormData(e.target).get('mpy');
  if (!(n >= 0)) return toast('Miles per year cannot be negative.');
  veh().milesPerYear = n; save(); render();
}
function setCarNotes(el) { veh().notes = el.value; save(); }
function setGuide(carId, id) {
  const r = db.vehicles.find(x => x.id === carId)?.reminders.find(r => r.id === id);
  if (!r) return;
  const url = prompt('Guide link (video or manual URL), blank to remove:', r.guide || '');
  if (url === null) return;
  if (url.trim() && !/^https?:\/\//i.test(url.trim())) return toast('Enter a full http(s) link.');
  r.guide = url.trim(); save(); render();
}

function status(v, name, mi, mo) {
  const last = lastLog(v, name);
  if (!last) return { cls: 'none', label: 'No record', sort: -1e9, text: 'Never logged' };
  if (!mi && !mo) return { cls: 'none', label: 'No interval', sort: 1e9, text: `Last ${last.date} @ ${fmt(last.odo)} mi` };
  const parts = []; let cls = 'ok', sort = 1e9;
  if (mi) {
    const left = last.odo + mi - v.odo; sort = Math.min(sort, left);
    parts.push(left < 0 ? `${fmt(-left)} mi overdue` : `${fmt(left)} mi left`);
    if (left < 0) cls = 'over'; else if (left <= Math.max(500, mi * 0.1)) cls = 'soon';
  }
  if (mo) {
    const days = daysTo(addMonths(last.date, mo)); sort = Math.min(sort, days * 40);
    parts.push(days < 0 ? `${-days} days overdue` : `${days} days left`);
    if (days < 0) cls = 'over'; else if (days <= 30 && cls === 'ok') cls = 'soon';
  }
  return { cls, sort, label: cls === 'over' ? 'Overdue' : cls === 'soon' ? 'Soon' : 'OK', text: `${parts.join(' / ')} · last ${last.date} @ ${fmt(last.odo)} mi` };
}

function tireMiles(v, t) {
  return (t.offset || 0) + t.hist.reduce((s, h) => s + Math.max(0, (h.end ?? v.odo) - h.start), 0);
}

function setPos(v, t, pos) {
  if (t.pos === pos) return;
  const open = t.hist.find(h => h.end == null);
  if (open) open.end = v.odo;
  t.pos = pos;
  if (POS.includes(pos)) t.hist.push({ pos, start: v.odo, end: null, date: today() });
}

function toast(m) { alert(m); }
function render() {
  const sel = $('#veh');
  sel.innerHTML = db.vehicles.length
    ? `<option value="all" ${db.sel === 'all' ? 'selected' : ''}>All Cars</option>` + db.vehicles.map(v => `<option value="${esc(v.id)}" ${v.id === db.sel ? 'selected' : ''}>${esc(v.name)}</option>`).join('')
    : '<option>No cars yet</option>';
  $('#nav').innerHTML = TABS.map(([k, i, l]) => `<button class="${db.tab === k ? 'on' : ''}" onclick="go('${k}')"><b>${icon(i)}</b>${l}</button>`).join('');
  const v = veh();
  $('#main').innerHTML = !db.vehicles.length
    ? `<div class="card"><h2>Welcome</h2><p>Add your first car with <b>+ Car</b>. Enter a VIN to auto-fill its specs.</p></div>${backupCards()}`
    : db.sel === 'all' ? views.all()
    : views[db.tab](v);
  heroRotation();
}
function go(t) { db.tab = t; saveLocal(); render(); window.scrollTo(0, 0); }
$('#veh').onchange = e => { db.sel = e.target.value; saveLocal(); render(); };
$('#addveh').onclick = addVehicle;

function addVehicle() {
  const name = prompt('Car nickname (e.g. "Miata"):');
  if (!name) return;
  const v = { id: uid(), name, vin: '', odo: 0, info: {}, logs: [], reminders: [], tires: [], checks: [], mods: [], color: CAR_COLORS[db.vehicles.length % CAR_COLORS.length], notes: '', milesPerYear: 0 };
  db.vehicles.push(v); db.sel = v.id; db.tab = 'car'; save(); render();
}


// ---- Home landing: hero photo per car ----
let heroCarId = null, heroTimer = null;
function heroPick(cars, currentId, rand = Math.random) {
  const pool = cars.filter(v => v.photo);
  if (!pool.length) return null;
  if (pool.length === 1) return pool[0];
  let next;
  do { next = pool[Math.floor(rand() * pool.length)]; } while (next.id === currentId);
  return next;
}
function shuffleHero() {
  if (document.visibilityState === 'hidden') return;
  const n = heroPick(db.vehicles, heroCarId);
  if (!n) return;
  heroCarId = n.id;
  const slot = $('#hero-slot');
  if (slot && typeof slot.nodeType === 'number') slot.innerHTML = heroCard(n, { shuffle: true }) + statStrip(n);
  else render();
}
function heroRotation() {
  if (typeof clearInterval === 'function') clearInterval(heroTimer); heroTimer = null;
  if (document.visibilityState !== 'hidden' && db.tab === 'home' && db.sel === 'all' && db.vehicles.filter(v => v.photo).length > 1)
    if (typeof setInterval === 'function') heroTimer = setInterval(shuffleHero, 10000);
}
function setPhoto(carId, input) {
  const file = input.files?.[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    const v = db.vehicles.find(x => x.id === carId);
    if (v) {
      const prev = v.photo;
      v.photo = cv.toDataURL('image/jpeg', 0.72);
      if (!save()) { v.photo = prev; saveLocal(); snapshotVehicles(); }
      render();
    }
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
}
function removePhoto(carId) {
  const v = db.vehicles.find(x => x.id === carId);
  if (v && confirm('Remove the photo for ' + v.name + '?')) { v.photo = ''; save(); render(); }
}
function mountedSetOf(v) { return v.tires.find(t => POS.includes(t.pos))?.set; }
function heroCard(v, opts = {}) {
  const set = mountedSetOf(v);
  const title = [v.info?.year, v.info?.make, v.info?.model].filter(Boolean).join(' ') || v.name;
  return `<div class="hero" ${opts.shuffle ? 'onclick="shuffleHero()" title="Tap for another car"' : ''}>
    ${v.photo ? `<img src="${esc(v.photo)}" alt="${esc(v.name)}">` : `<div class="heroempty">${icon('camera', 34)}<div>No photo yet for ${esc(v.name)}</div></div>`}
    <div class="herofade"></div>
    <div class="herotext"><div class="herotitle">${esc(title)}</div>
    <div class="mu" style="color:#d6dbe2">${fmt(v.odo)} mi${set ? ' · ' + esc(set) + ' on car' : ''}</div></div>
    <label class="herobtn" onclick="event.stopPropagation()">${icon('camera', 15)} ${v.photo ? 'Change' : 'Add photo'}
      <input type="file" accept="image/*" style="display:none" onchange="setPhoto('${v.id}',this)"></label>
    ${v.photo && !opts.shuffle ? `<button class="herobtn herodel" onclick="removePhoto('${v.id}')">✕</button>` : ''}
  </div>`;
}
function nextUpFor(v) {
  let best = null;
  for (const r of v.reminders) {
    const d = dueInfo(v, r);
    if (d && (!best || (d.days ?? 1e9) < (best.d.days ?? 1e9))) best = { v, r, d };
  }
  return best;
}
function statStrip(v) {
  const up = nextUpFor(v);
  const last = [...v.logs].sort((a, b) => b.date.localeCompare(a.date))[0];
  const open = (v.checks || []).filter(c => !c.done).length;
  const cell = (k, a, b) => `<div class="stat"><div class="statk">${k}</div><div class="statv">${a}</div><div class="mu">${b}</div></div>`;
  return `<div class="card stats">
    ${cell('Next due', up ? esc(up.r.name) : '—', up?.d.dueDate ? fmtDate(up.d.dueDate) : up ? fmt(up.d.dueOdo) + ' mi' : 'No reminders')}
    ${cell('Last service', last ? esc(last.type) : '—', last ? last.date : 'Nothing logged')}
    ${cell('Checks', open ? open + ' pending' : 'All clear', open ? 'in the Log tab' : '')}
  </div>`;
}
function shortcutRow() {
  const b = (tab, ic, label) => `<button class="shortcut" onclick="go('${tab}')">${icon(ic, 24)}<span>${label}</span></button>`;
  return `<div class="shortcuts">${b('log', 'wrench', 'Log service')}${b('tires', 'flag', 'Pit Stop')}${b('miles', 'records', 'Records')}${b('car', 'car', 'Garage')}</div>`;
}

let pitSection = 'tires', selBrakePos = 'FL';
function setPit(sec) { pitSection = sec; render(); }
function tapBrake(pos) { selBrakePos = pos; render(); }
function brakeMode(mode) { veh().brakes.corners[selBrakePos].mode = mode; save(); render(); }
function stepBrake(field, delta) {
  const c = veh().brakes.corners[selBrakePos];
  c[field] = Math.round(Math.max(0, Math.min(60, (c[field] ?? (field === 'rotor' ? 22 : 10)) + delta)) * 10) / 10;
  save(); render();
}
function saveBrakeAxle(ax, field, val) { const a = veh().brakes[ax]; a[field] = field === 'odo' ? +val || 0 : val; save(); }
function saveFluid(field, val) { veh().brakes.fluid[field] = val; save(); }
function brakeWorst(c) {
  const vals = c.mode === 'pair' ? [c.inner, c.outer].filter(x => x != null) : [c.pad].filter(x => x != null);
  return vals.length ? Math.min(...vals) : null;
}
function brakesView(v) {
  const b = v.brakes;
  const corner = pos => {
    const c = b.corners[pos], w = brakeWorst(c);
    const col = w == null ? '#4b5563' : w >= 5 ? 'var(--ok)' : w >= 3 ? 'var(--warn)' : 'var(--bad)';
    const label = c.mode === 'pair'
      ? `${c.inner ?? '—'} / ${c.outer ?? '—'}<small> mm in/out</small>`
      : `${c.pad ?? '—'}<small> mm pad</small>`;
    return `<button class="corner c${pos} ${selBrakePos === pos ? 'sel' : ''}" onclick="tapBrake('${pos}')">
      <b>${pos} · ${POS_NAME[pos].split(' ')[0]}</b>
      <span class="big">${label}</span>
      <span class="tbar" style="display:block"><i style="width:${w == null ? 0 : Math.min(100, w / 12 * 100)}%;background:${col}"></i></span>
      ${c.rotor != null ? `<span class="mi">rotor ${c.rotor} mm</span>` : ''}</button>`;
  };
  const c = b.corners[selBrakePos];
  const stepper = (label, field, step) => `<div class="row"><span>${label}</span><span class="stepper">
    <button class="sec" onclick="stepBrake('${field}',${-step})">−</button>
    <b>${c[field] ?? '—'} mm</b>
    <button class="sec" onclick="stepBrake('${field}',${step})">+</button></span></div>`;
  const axle = (ax, title) => `<div class="card"><h3>${title} pads</h3>
    <label class="mu">Brand / compound<input value="${esc(b[ax].name)}" placeholder="e.g. Hawk HPS 5.0" onchange="saveBrakeAxle('${ax}','name',this.value)"></label>
    <div class="grid"><label class="mu">Installed date<input type="date" value="${esc(b[ax].date)}" onchange="saveBrakeAxle('${ax}','date',this.value)"></label>
    <label class="mu">Installed at (mi)<input type="number" inputmode="numeric" value="${b[ax].odo || ''}" onchange="saveBrakeAxle('${ax}','odo',this.value)"></label></div></div>`;
  return `<div class="card"><h2 style="margin:0">Brakes</h2>
    <div class="stage"><div class="carbody"></div>${POS.map(corner).join('')}</div>
    <div class="mu" style="text-align:center">Tap a corner to measure. Bar fills toward a new pad (~12 mm); red under 3 mm.</div></div>
    <div class="card"><h3>${POS_NAME[selBrakePos]} corner</h3>
    <div class="chips"><button class="chip ${c.mode === 'worst' ? 'on' : ''}" onclick="brakeMode('worst')">Worst pad only</button>
    <button class="chip ${c.mode === 'pair' ? 'on' : ''}" onclick="brakeMode('pair')">Inner + outer</button></div>
    ${c.mode === 'pair' ? stepper('Inner pad', 'inner', 0.5) + stepper('Outer pad', 'outer', 0.5) : stepper('Worst pad', 'pad', 0.5)}
    ${stepper('Rotor thickness', 'rotor', 0.1)}
    <div class="mu">Drum brakes: record shoe thickness the same way.</div></div>
    ${axle('front', 'Front')}${axle('rear', 'Rear')}
    <div class="card"><h3>Brake fluid</h3>
    <div class="grid"><label class="mu">Type<input value="${esc(b.fluid.type)}" placeholder="e.g. DOT 4" onchange="saveFluid('type',this.value)"></label>
    <label class="mu">Last changed<input type="date" value="${esc(b.fluid.date)}" onchange="saveFluid('date',this.value)"></label></div></div>`;
}
// ---- Phase 1 fitment visualizer (experimental, opt-in) ----
const FITMENT_ASSET_DIR = 'assets/';
const assetModulePath = name => `${FITMENT_ASSET_DIR}${name}.js`;
const assetStore = () => (window.GL_ASSETS = window.GL_ASSETS || {});
const assetUrl = name => {
  if (!name) return null;
  const u = assetStore()[name];
  return typeof u === 'string' && u.startsWith('data:image/') ? u : null;
};
const GL_ASSET_PENDING = new Map();
const GL_ASSET_FAILED = new Set();
const MIATA_REF_FIT = {
  profile: 'coupe', style: 'six', wheelMode: 'photo', rotorStyle: 'slotted',
  finish: '#b08d57', caliper: '#d7263d', body: '',
  dia: 15, width: 7.5, offset: 35, tireW: 205, tireA: 50, drop: 30,
  pinchF: null, pinchR: null
};
const DEFAULT_FIT_PRESETS = [
  { id: 'miata-ref', match: v => is2001Miata(v), name: 'NB ref · 15x7.5 ET35', fit: MIATA_REF_FIT }
];
const WHEEL_PHOTO_MAP = {
  six:    { asset: 'wheel-6spoke-bronze', baseFinish: '#b08d57', scale: 1.061 },
  split5: { asset: 'wheel-split5-bronze', baseFinish: '#b08d57', scale: 1.061 },
  five:   { asset: 'wheel-5spoke-silver', baseFinish: '#c0c6ce', scale: 1.0 },
  mesh:   { asset: 'wheel-mesh-gunmetal', baseFinish: '#4a5058', scale: 1.0 },
  multi:  { asset: 'wheel-multi-white',   baseFinish: '#f2f2f2', scale: 1.0 }
};
const ROTOR_STYLES = ['blank', 'slotted', 'drilled'];
const ROTOR_ASSETS = {
  blank: 'rotor-blank',
  slotted: 'rotor-slotted',
  drilled: 'rotor'
};
const rotorAssetFor = f => ROTOR_ASSETS[f?.rotorStyle] || ROTOR_ASSETS.blank;
const CALIPER_ASSET = 'caliper-only-white';
const CALIPER_ASSET_SIDE = 'right'; // 'right' (3 o'clock): mirror front (trailing=9), keep rear (leading=3)
function neededFitmentAssets(v, f) {
  if (!v || !f) return [];
  const a = BODY_ASSETS.find(x => x.match(v));
  if (!a) return [];
  const names = [a.asset, a.mask];
  const wAsset = f.wheelMode !== 'proc' ? wheelAssetFor(f) : null;
  if (wAsset) names.push(wAsset, rotorAssetFor(f), CALIPER_ASSET);
  return names;
}
function loadAssetModule(name) {
  if (!name) return Promise.resolve(null);
  const cached = assetUrl(name);
  if (cached) return Promise.resolve(cached);
  if (GL_ASSET_PENDING.has(name)) return GL_ASSET_PENDING.get(name);
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return Promise.resolve(null);
  const p = new Promise(resolve => {
    const s = document.createElement('script');
    s.src = assetModulePath(name);
    s.async = true;
    if (s.dataset) s.dataset.glAsset = name;
    let done = false;
    const finish = ok => {
      if (done) return;
      done = true;
      GL_ASSET_PENDING.delete(name);
      const url = ok ? assetUrl(name) : null;
      if (url) GL_ASSET_FAILED.delete(name);
      else GL_ASSET_FAILED.add(name);
      if (s.parentNode && typeof s.parentNode.removeChild === 'function') s.parentNode.removeChild(s);
      resolve(url);
    };
    s.onload = () => finish(true);
    s.onerror = () => finish(false);
    const host = document.head || document.documentElement || document.body;
    if (host && typeof host.appendChild === 'function') host.appendChild(s);
    else finish(false);
  });
  GL_ASSET_PENDING.set(name, p);
  return p;
}
function ensureFitmentAssets(v, f) {
  if (!db.experimental || pitSection !== 'fitment') return null;
  const missing = neededFitmentAssets(v, f).filter(n => !assetUrl(n) && !GL_ASSET_PENDING.has(n) && !GL_ASSET_FAILED.has(n));
  if (!missing.length) return null;
  return Promise.all(missing.map(loadAssetModule)).then(() => {
    if (db.experimental && db.tab === 'tires' && pitSection === 'fitment' && veh()) render();
  });
}
window.addEventListener('online', () => {
  if (GL_ASSET_FAILED.size) {
    GL_ASSET_FAILED.clear();
    if (db.experimental && db.tab === 'tires' && pitSection === 'fitment' && veh()) render();
  }
});
let fitCompareStock = false;
function setExperimental(on) { db.experimental = on; saveLocal(); render(); }
function toggleFitCompare() { fitCompareStock = !fitCompareStock; render(); }
function saveFit(field, val) {
  fitCompareStock = false;
  const f = veh().fitment;
  if (field === 'pinchF' || field === 'pinchR') {
    f[field] = val === '' || val == null || isNaN(+val) ? null : Math.max(50, Math.min(260, +val));
  } else if (field === 'rotorStyle') {
    if (ROTOR_STYLES.includes(val)) f.rotorStyle = val;
  } else {
    f[field] = isNaN(+val) || ['profile', 'style', 'wheelMode', 'rotorStyle', 'finish', 'caliper', 'body'].includes(field) ? val : +val;
  }
  save(); render();
}
function saveFitPreset() {
  const v = veh(); if (!v) return;
  const name = prompt('Setup name (e.g. "15x8 +35 summer"):');
  if (!name || !name.trim()) return;
  v.fitmentPresets = (v.fitmentPresets || []).slice(0, 11);
  v.fitmentPresets.push({ id: uid(), name: name.trim().slice(0, 40), fit: { ...v.fitment } });
  save(); render();
}
function loadFitPreset(id) {
  const v = veh(), p = (v?.fitmentPresets || []).find(x => x.id === id);
  if (!p) return;
  fitCompareStock = false;
  v.fitment = { ...v.fitment, ...p.fit };
  save(); render();
}
function loadDefaultFitPreset(id) {
  const v = veh(), p = DEFAULT_FIT_PRESETS.find(x => x.id === id && x.match(v));
  if (!p) return;
  fitCompareStock = false;
  v.fitment = { ...v.fitment, ...p.fit };
  save(); render();
}
function delFitPreset(id) {
  const v = veh(); if (!v) return;
  v.fitmentPresets = (v.fitmentPresets || []).filter(x => x.id !== id);
  save(); render();
}
function shadeHex(hex, amt) {
  const h = (hex || '#b08d57').replace('#', '');
  const n = parseInt(h.length === 6 ? h : 'b08d57', 16);
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function buildWheelSvg(f, opts = {}) {
  const id = opts.id || 'w', axle = opts.axle || 'front';
  const lug = opts.lug || 5;
  const rotorMm = opts.rotorMm || (axle === 'front' ? 280 : 250);
  const tireDiaMm = f.dia * 25.4 + 2 * f.tireW * f.tireA / 100;
  const rimMm = f.dia * 25.4;
  const rimR = Math.max(42, Math.min(88, (rimMm / tireDiaMm) * 100));
  const rotorR = Math.max(rimR * 0.44, Math.min(rimR * 0.84, (rotorMm / rimMm) * rimR));
  const hubR = rimR * 0.24;
  const finHi = shadeHex(f.finish, 46), finLo = shadeHex(f.finish, -48);
  const calHi = shadeHex(f.caliper, 38), calLo = shadeHex(f.caliper, -42);
  // Front caliper sits on trailing (left) side; rear caliper sits on leading (right) side.
  const calAngle = axle === 'front' ? 180 : 0;
  const calOuter = rotorR * 1.04, calInner = rotorR * 0.62;
  const polar = (r, deg) => [100 + Math.cos(deg * Math.PI / 180) * r, 100 + Math.sin(deg * Math.PI / 180) * r];
  const [c1x, c1y] = polar(calOuter, calAngle - 27), [c2x, c2y] = polar(calOuter, calAngle + 27);
  const [c3x, c3y] = polar(calInner, calAngle + 23), [c4x, c4y] = polar(calInner, calAngle - 23);
  const calPath = `M${c1x.toFixed(1)},${c1y.toFixed(1)} A${calOuter.toFixed(1)},${calOuter.toFixed(1)} 0 0 1 ${c2x.toFixed(1)},${c2y.toFixed(1)} L${c3x.toFixed(1)},${c3y.toFixed(1)} A${calInner.toFixed(1)},${calInner.toFixed(1)} 0 0 0 ${c4x.toFixed(1)},${c4y.toFixed(1)} Z`;

  // Spokes by style family
  let spokes = '';
  const spokeCount = { five: 5, six: 6, split5: 5, mesh: 10, multi: 10, dish: 0 }[f.style] ?? 6;
  if (f.style === 'dish') {
    const holes = [0, 72, 144, 216, 288].map(d => {
      const [hx, hy] = polar(rimR * 0.56, d - 90);
      return `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="${(rimR * 0.14).toFixed(1)}" fill="#0d1014" stroke="${finLo}" stroke-width="1.5"/>`;
    }).join('');
    spokes = `<circle cx="100" cy="100" r="${(rimR * 0.90).toFixed(1)}" fill="url(#${id}-fin)" stroke="${finLo}" stroke-width="1.5"/>${holes}`;
  } else if (f.style === 'split5') {
    for (let i = 0; i < 5; i++) {
      const base = i * 72 - 90;
      for (const side of [-1, 1]) {
        const [x1, y1] = polar(hubR * 0.95, base + side * 6);
        const [x2, y2] = polar(rimR * 0.92, base + side * 14);
        spokes += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="url(#${id}-fin)" stroke-width="${(rimR * 0.095).toFixed(1)}" stroke-linecap="round"/>`;
      }
    }
  } else if (f.style === 'mesh') {
    for (let i = 0; i < 10; i++) {
      const base = i * 36 - 90;
      const [x1, y1] = polar(hubR * 0.9, base);
      const [x2, y2] = polar(rimR * 0.92, base + 12);
      const [x3, y3] = polar(rimR * 0.92, base - 12);
      spokes += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="url(#${id}-fin)" stroke-width="${(rimR * 0.052).toFixed(1)}" stroke-linecap="round"/>
        <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x3.toFixed(1)}" y2="${y3.toFixed(1)}" stroke="url(#${id}-fin)" stroke-width="${(rimR * 0.052).toFixed(1)}" stroke-linecap="round"/>`;
    }
  } else {
    const wIn = f.style === 'multi' ? rimR * 0.055 : f.style === 'five' ? rimR * 0.145 : rimR * 0.125;
    const wOut = f.style === 'multi' ? rimR * 0.045 : wIn * 0.82;
    for (let i = 0; i < spokeCount; i++) {
      const ang = i * (360 / spokeCount) - 90;
      const perp = (ang + 90) * Math.PI / 180;
      const [ix, iy] = polar(hubR * 0.85, ang), [ox, oy] = polar(rimR * 0.93, ang);
      const dx1 = Math.cos(perp) * wIn, dy1 = Math.sin(perp) * wIn;
      const dx2 = Math.cos(perp) * wOut, dy2 = Math.sin(perp) * wOut;
      spokes += `<polygon points="${(ix-dx1).toFixed(1)},${(iy-dy1).toFixed(1)} ${(ix+dx1).toFixed(1)},${(iy+dy1).toFixed(1)} ${(ox+dx2).toFixed(1)},${(oy+dy2).toFixed(1)} ${(ox-dx2).toFixed(1)},${(oy-dy2).toFixed(1)}" fill="url(#${id}-fin)" stroke="${finLo}" stroke-width="0.7"/>`;
    }
  }

  // Lug nuts (accurate 4-lug or 5-lug pattern)
  let lugs = '';
  for (let i = 0; i < lug; i++) {
    const [lx, ly] = polar(hubR * 0.62, i * (360 / lug) - 90);
    lugs += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${(hubR * 0.16).toFixed(1)}" fill="#0b0d10"/>
      <circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${(hubR * 0.10).toFixed(1)}" fill="#8d96a3"/>`;
  }

  // Rotor surface detail by style (blank / slotted / drilled)
  const rotorDetail = rotorDetailSvg(f.rotorStyle || 'blank', rotorR * 0.56, rotorR * 0.90, 1.2);

  const swMid = (100 + rimR) / 2;
  return `<svg viewBox="0 0 200 200" style="width:100%;height:100%;display:block" aria-hidden="true">
    <defs>
      <radialGradient id="${id}-tire" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="#14181e"/><stop offset="${Math.max(40, rimR - 2).toFixed(0)}%" stop-color="#0b0d10"/>
        <stop offset="${Math.min(92, swMid).toFixed(0)}%" stop-color="#20252d"/><stop offset="96%" stop-color="#13161b"/><stop offset="100%" stop-color="#080a0c"/>
      </radialGradient>
      <radialGradient id="${id}-rot" cx="42%" cy="38%" r="65%">
        <stop offset="0%" stop-color="#b8c0ca"/><stop offset="55%" stop-color="#7c8591"/><stop offset="100%" stop-color="#4c535d"/>
      </radialGradient>
      <linearGradient id="${id}-fin" x1="15%" y1="10%" x2="85%" y2="90%">
        <stop offset="0%" stop-color="${finHi}"/><stop offset="48%" stop-color="${f.finish}"/><stop offset="100%" stop-color="${finLo}"/>
      </linearGradient>
      <linearGradient id="${id}-cal" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${calHi}"/><stop offset="55%" stop-color="${f.caliper}"/><stop offset="100%" stop-color="${calLo}"/>
      </linearGradient>
    </defs>
    <circle cx="100" cy="100" r="99" fill="url(#${id}-tire)"/>
    <circle cx="100" cy="100" r="${swMid.toFixed(1)}" fill="none" stroke="rgba(255,255,255,.05)" stroke-width="1.2"/>
    <circle cx="100" cy="100" r="98" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="1.2"/>
    <circle cx="100" cy="100" r="${rimR.toFixed(1)}" fill="#0b0d11"/>
    <circle cx="100" cy="100" r="${rotorR.toFixed(1)}" fill="url(#${id}-rot)" stroke="#3e454e" stroke-width="1"/>
    ${rotorDetail}
    <circle cx="100" cy="100" r="${(rotorR * 0.44).toFixed(1)}" fill="#252a32" stroke="#181c22" stroke-width="1"/>
    <path d="${calPath}" fill="url(#${id}-cal)" stroke="rgba(0,0,0,.45)" stroke-width="1"/>
    ${spokes}
    <circle cx="100" cy="100" r="${(rimR * 0.94).toFixed(1)}" fill="none" stroke="${finLo}" stroke-width="${(rimR * 0.05).toFixed(1)}" opacity=".75"/>
    <circle cx="100" cy="100" r="${rimR.toFixed(1)}" fill="none" stroke="url(#${id}-fin)" stroke-width="${(rimR * 0.065).toFixed(1)}"/>
    <circle cx="100" cy="100" r="${hubR.toFixed(1)}" fill="url(#${id}-fin)" stroke="${finLo}" stroke-width="1.2"/>
    ${lugs}
    <circle cx="100" cy="100" r="${(hubR * 0.34).toFixed(1)}" fill="#16191f" stroke="${finHi}" stroke-width="1"/>
  </svg>`;
}
function wheelSvg(cx, cy, f, scale) {
  const tireDiaMm = f.dia * 25.4 + 2 * f.tireW * f.tireA / 100;
  const R = tireDiaMm / 2 * scale;
  return `<g transform="translate(${(cx - R).toFixed(1)},${(cy - R).toFixed(1)}) scale(${(R / 100).toFixed(4)})">${buildWheelSvg(f, { id: 'fb-' + Math.round(cx) })}</g>`;
}
const FACTORY_COLORS = [
  { match: v => is2001Miata(v), label: '2001 MX-5 factory colors', colors: [['Classic Red', '#a6192e'], ['Brilliant Black', '#0d0d0f'], ['Sunlight Silver', '#c8ccd2'], ['Emerald Mica', '#14453d'], ['Sapphire Blue', '#1d3a6e'], ['Crystal Blue', '#7fa8c9'], ['Midnight Blue', '#101d33'], ['Vivid Yellow', '#f2c500']] },
  { match: v => is2013SonicModel(v), label: '2013 Sonic factory colors', colors: [['Summit White', '#f2f2f2'], ['Black Granite', '#17191c'], ['Silver Ice', '#c9ced4'], ['Cyber Gray', '#565d63'], ['Crystal Red', '#8e1f2f'], ['Blue Topaz', '#1d4e6e'], ['Inferno Orange', '#d95d14']] },
  { match: v => canConfirm2023Gti(v), label: '2023 GTI factory colors', colors: [['Deep Black Pearl', '#101216'], ['Pure White', '#f4f4f4'], ['Kings Red', '#9e1b32'], ['Moonstone Gray', '#8b9299'], ['Atlantic Blue', '#1d4e79'], ['Pomelo Yellow', '#e8c832']] }
];
function samplePhotoColor() {
  const v = veh();
  if (!v.photo) return toast('Add a hero photo on Home first.');
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement('canvas'); cv.width = 80; cv.height = 80;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, 80, 80);
    const d = ctx.getImageData(0, 0, 80, 80).data, buckets = {};
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx < 35 || mx > 245) continue; // skip shadows and blown highlights
      const key = [r >> 4, g >> 4, b >> 4].join(',');
      const sat = mx - mn;
      buckets[key] = buckets[key] || { n: 0, r: 0, g: 0, b: 0, w: 0 };
      const w = 1 + sat / 40; // favor saturated paint over grey background
      buckets[key].n += w; buckets[key].r += r * w; buckets[key].g += g * w; buckets[key].b += b * w; buckets[key].w += w;
    }
    const best = Object.values(buckets).sort((a, b) => b.n - a.n)[0];
    if (!best) return toast('Could not read a color from that photo.');
    const hex = '#' + [best.r, best.g, best.b].map(x => Math.round(x / best.w).toString(16).padStart(2, '0')).join('');
    saveFit('body', hex); toast('Body color sampled from photo: ' + hex);
  };
  img.src = v.photo;
}
// Arch centers & wheel scale calibrated from 1100x622 studio cutouts + real Miata reference (wb + arch-fill method).
const BODY_ASSETS = [
  { match: v => is2001Miata(v), asset: 'body-miata', mask: 'mask-miata', baseColor: '#f4f4f4',
    rear: 20.95, front: 80.55, cy: 65.80, dia: 15.65, stockDia: 586, len: 3945, wb: 2265,
    stockW: 6, stockET: 40, stockTireW: 195, stockTireA: 50, stockWheelDia: 15,
    lug: 4, frontRotorMm: 255, rearRotorMm: 251, stockPinchMm: 140 },
  { match: v => canConfirm2023Gti(v), asset: 'body-gti', mask: 'mask-gti', baseColor: '#8b9299',
    rear: 20.98, front: 78.64, cy: 67.59, dia: 14.04, stockDia: 637, len: 4287, wb: 2631,
    stockW: 7.5, stockET: 51, stockTireW: 225, stockTireA: 40, stockWheelDia: 18,
    lug: 5, frontRotorMm: 340, rearRotorMm: 310, stockPinchMm: 145 },
  { match: v => is2013SonicModel(v), asset: 'body-sonic', mask: 'mask-sonic', baseColor: '#1d4e6e',
    rear: 26.60, front: 76.72, cy: 68.33, dia: 12.82, stockDia: 634, len: 4397, wb: 2525,
    stockW: 6, stockET: 39, stockTireW: 195, stockTireA: 65, stockWheelDia: 15,
    lug: 5, frontRotorMm: 276, rearRotorMm: 230, stockPinchMm: 155 }
];
const PROFILE_SPECS = {
  coupe: { len: 3945, hgt: 1225, wb: 2265, frontOver: 830, stockDia: 586, stockW: 6, stockET: 40, stockTireW: 195, stockTireA: 50, stockWheelDia: 15, lug: 4, frontRotorMm: 255, rearRotorMm: 251, stockPinchMm: 140 },
  hatch: { len: 4287, hgt: 1475, wb: 2630, frontOver: 860, stockDia: 637, stockW: 7.5, stockET: 50, stockTireW: 225, stockTireA: 40, stockWheelDia: 18, lug: 5, frontRotorMm: 340, rearRotorMm: 310, stockPinchMm: 145 },
  sedan: { len: 4520, hgt: 1460, wb: 2700, frontOver: 920, stockDia: 650, stockW: 7, stockET: 45, stockTireW: 215, stockTireA: 55, stockWheelDia: 17, lug: 5, frontRotorMm: 300, rearRotorMm: 270, stockPinchMm: 150 }
};
const wheelAssetFor = f => WHEEL_PHOTO_MAP[f?.style]?.asset || null;
function wheelFinishFilter(style, finish) {
  const meta = WHEEL_PHOTO_MAP[style];
  if (!meta || !finish) return 'none';
  const fin = finish.toLowerCase(), base = meta.baseFinish.toLowerCase();
  if (fin === base) return 'none';
  const table = {
    '#b08d57': {
      '#c0c6ce': 'saturate(0.08) brightness(1.22) contrast(1.05)',
      '#15181d': 'saturate(0.12) brightness(0.45) contrast(1.32)',
      '#4a5058': 'saturate(0.12) brightness(0.76) contrast(1.12)',
      '#f2f2f2': 'saturate(0.05) brightness(1.55) contrast(0.95)',
      '#7a1f2b': 'hue-rotate(-36deg) saturate(1.55) brightness(0.78)'
    },
    '#c0c6ce': {
      '#b08d57': 'sepia(0.75) saturate(1.60) hue-rotate(-10deg) brightness(0.88)',
      '#15181d': 'saturate(0.12) brightness(0.45) contrast(1.32)',
      '#4a5058': 'saturate(0.12) brightness(0.68) contrast(1.15)',
      '#f2f2f2': 'saturate(0.05) brightness(1.30) contrast(0.95)',
      '#7a1f2b': 'sepia(1) hue-rotate(-52deg) saturate(3.0) brightness(0.68)'
    },
    '#4a5058': {
      '#b08d57': 'sepia(0.78) saturate(1.75) hue-rotate(-10deg) brightness(1.18)',
      '#c0c6ce': 'saturate(0.10) brightness(1.38) contrast(1.02)',
      '#15181d': 'saturate(0.10) brightness(0.62) contrast(1.25)',
      '#f2f2f2': 'saturate(0.05) brightness(1.75) contrast(0.92)',
      '#7a1f2b': 'sepia(1) hue-rotate(-52deg) saturate(3.2) brightness(0.88)'
    },
    '#f2f2f2': {
      '#b08d57': 'sepia(0.78) saturate(1.65) hue-rotate(-10deg) brightness(0.76)',
      '#c0c6ce': 'saturate(0.08) brightness(0.84) contrast(1.08)',
      '#15181d': 'saturate(0.12) brightness(0.42) contrast(1.32)',
      '#4a5058': 'saturate(0.10) brightness(0.56) contrast(1.20)',
      '#7a1f2b': 'sepia(1) hue-rotate(-52deg) saturate(3.0) brightness(0.58)'
    }
  };
  return table[base]?.[fin] || 'none';
}
function rotorSizePct(f, rotorMm) {
  const tireDiaMm = f.dia * 25.4 + 2 * f.tireW * f.tireA / 100;
  return Math.max(44, Math.min(68, (rotorMm / tireDiaMm) * 116));
}
function caliperMirrorFor(axle) {
  // Front caliper sits trailing (left / 9 o'clock); rear sits leading (right / 3 o'clock).
  return (axle === 'front' ? 'left' : 'right') !== CALIPER_ASSET_SIDE;
}
function rotorDetailSvg(style, rIn, rOut, strokeW = 1.2) {
  const polar = (r, deg) => [100 + Math.cos(deg * Math.PI / 180) * r, 100 + Math.sin(deg * Math.PI / 180) * r];
  if (style === 'slotted') {
    let slots = '';
    for (let i = 0; i < 6; i++) {
      const [s1x, s1y] = polar(rIn, i * 60 + 18), [s2x, s2y] = polar(rOut, i * 60 + 32);
      slots += `<line x1="${s1x.toFixed(1)}" y1="${s1y.toFixed(1)}" x2="${s2x.toFixed(1)}" y2="${s2y.toFixed(1)}" stroke="rgba(25,30,36,.48)" stroke-width="${strokeW}"/>`;
    }
    return slots;
  }
  if (style === 'drilled') {
    let holes = '';
    const span = rOut - rIn;
    const hr = Math.max(1.2, span * 0.068).toFixed(1);
    for (let i = 0; i < 6; i++) {
      for (const [frac, off] of [[0.18, 16], [0.50, 24], [0.82, 32]]) {
        const [hx, hy] = polar(rIn + span * frac, i * 60 + off);
        holes += `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="${hr}" fill="rgba(20,24,30,.62)"/>`;
      }
    }
    return holes;
  }
  return '';
}
function buildRotorSvg(axle, rotorStyle = 'blank') {
  const detail = rotorDetailSvg(rotorStyle, 52, 86, 2);
  const gid = 'rot-' + axle;
  return `<svg viewBox="0 0 200 200" style="width:100%;height:100%;display:block" aria-hidden="true">
    <defs>
      <radialGradient id="${gid}-rot" cx="42%" cy="38%" r="65%"><stop offset="0%" stop-color="#c4ccd6"/><stop offset="55%" stop-color="#848d99"/><stop offset="100%" stop-color="#505862"/></radialGradient>
    </defs>
    <circle cx="100" cy="100" r="90" fill="url(#${gid}-rot)" stroke="#3e454e" stroke-width="2"/>
    ${detail}
    <circle cx="100" cy="100" r="42" fill="#252a32" stroke="#181c22" stroke-width="2"/>
  </svg>`;
}
function buildCaliperSvg(caliperHex, axle) {
  const cal = caliperHex || '#d7263d';
  const calHi = shadeHex(cal, 38), calLo = shadeHex(cal, -42);
  const calAngle = axle === 'front' ? 180 : 0;
  const polar = (r, deg) => [100 + Math.cos(deg * Math.PI / 180) * r, 100 + Math.sin(deg * Math.PI / 180) * r];
  const [c1x, c1y] = polar(96, calAngle - 30), [c2x, c2y] = polar(96, calAngle + 30);
  const [c3x, c3y] = polar(58, calAngle + 25), [c4x, c4y] = polar(58, calAngle - 25);
  const calPath = `M${c1x.toFixed(1)},${c1y.toFixed(1)} A96,96 0 0 1 ${c2x.toFixed(1)},${c2y.toFixed(1)} L${c3x.toFixed(1)},${c3y.toFixed(1)} A58,58 0 0 0 ${c4x.toFixed(1)},${c4y.toFixed(1)} Z`;
  const gid = 'cal-' + axle;
  return `<svg viewBox="0 0 200 200" style="width:100%;height:100%;display:block" aria-hidden="true">
    <defs>
      <linearGradient id="${gid}-cal" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${calHi}"/><stop offset="55%" stop-color="${cal}"/><stop offset="100%" stop-color="${calLo}"/></linearGradient>
    </defs>
    <path d="${calPath}" fill="url(#${gid}-cal)" stroke="rgba(0,0,0,.45)" stroke-width="2"/>
  </svg>`;
}
function rotorImgFallback(img, axle) {
  const wrap = img && img.parentElement;
  if (!wrap) return;
  const v = veh();
  const f = v ? (fitCompareStock ? stockFitFor(v, v.fitment) : v.fitment) : {};
  wrap.innerHTML = buildRotorSvg(axle, f.rotorStyle);
}
function caliperImgFallback(img, axle) {
  const wrap = img && img.parentElement;
  if (!wrap) return;
  wrap.style.transform = '';
  const f = veh()?.fitment || {};
  wrap.innerHTML = buildCaliperSvg(f.caliper || '#d7263d', axle);
}
function wheelImgFallback(img, axle) {
  const wrap = img && img.parentElement;
  const v = veh();
  if (!wrap || !v) return;
  const f = fitCompareStock ? stockFitFor(v, v.fitment) : v.fitment;
  const a = BODY_ASSETS.find(x => x.match(v));
  wrap.innerHTML = buildWheelSvg(f, { id: wrap.id || axle, axle, lug: a?.lug || 5, rotorMm: axle === 'front' ? a?.frontRotorMm : a?.rearRotorMm });
}
function bodyImgFallback(img) {
  const v = veh();
  const stage = img && img.parentElement && img.parentElement.parentElement;
  if (!stage || !v) return;
  const f = fitCompareStock ? stockFitFor(v, v.fitment) : v.fitment;
  const m = fitMetrics(v, f);
  stage.innerHTML = `<div id="fit-svg-wrap">${fitSvgMarkup(f, m.tireDiaMm)}</div>`;
}
function rotorLayerHtml(f, axle) {
  const src = assetUrl(rotorAssetFor(f));
  const inner = src
    ? `<img src="${src}" alt="" style="position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:50%" onerror="rotorImgFallback(this,'${axle}')">`
    : buildRotorSvg(axle, f.rotorStyle);
  return `<div class="fit-rotor" data-axle="${axle}" style="position:absolute;inset:0;pointer-events:none">${inner}</div>`;
}
function caliperLayerHtml(f, axle) {
  const src = assetUrl(CALIPER_ASSET);
  if (!src) {
    return `<div class="fit-cal" data-axle="${axle}" style="position:absolute;inset:0;pointer-events:none">${buildCaliperSvg(f.caliper || '#d7263d', axle)}</div>`;
  }
  const tf = caliperMirrorFor(axle) ? 'transform:scaleX(-1);' : '';
  const showTint = f.caliper && f.caliper.toLowerCase() !== '#e8e8e8';
  return `<div class="fit-cal" data-axle="${axle}" style="position:absolute;inset:0;isolation:isolate;${tf}pointer-events:none">
    <img src="${src}" alt="" style="position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:50%" onerror="caliperImgFallback(this,'${axle}')">
    <div class="fit-cal-tint" style="position:absolute;inset:0;background:${showTint ? f.caliper : 'transparent'};mix-blend-mode:multiply;opacity:${showTint ? 0.92 : 0};-webkit-mask-image:url('${src}');mask-image:url('${src}');-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat"></div>
  </div>`;
}
function brakeLayersHtml(f, axle, rotorMm) {
  const pct = rotorSizePct(f, rotorMm);
  const off = ((100 - pct) / 2).toFixed(2);
  return `<div class="fit-brake" data-axle="${axle}" style="position:absolute;left:${off}%;top:${off}%;width:${pct.toFixed(2)}%;height:${pct.toFixed(2)}%;pointer-events:none">
    ${rotorLayerHtml(f, axle)}
    ${caliperLayerHtml(f, axle)}
  </div>`;
}
function stockFitFor(v, f) {
  const base = BODY_ASSETS.find(x => x.match(v)) || PROFILE_SPECS[f.profile] || PROFILE_SPECS.coupe;
  return { ...f, dia: base.stockWheelDia, width: base.stockW, offset: base.stockET, tireW: base.stockTireW, tireA: base.stockTireA, drop: 0, pinchF: null, pinchR: null, body: '' };
}
function fitMetrics(v, f) {
  const a = BODY_ASSETS.find(x => x.match(v));
  const base = a || PROFILE_SPECS[f.profile] || PROFILE_SPECS.coupe;
  const tireDiaMm = f.dia * 25.4 + 2 * f.tireW * f.tireA / 100;
  const sidewallMm = f.tireW * f.tireA / 100;
  const speedoPct = ((tireDiaMm - base.stockDia) / base.stockDia) * 100;
  const poke = Math.round((f.width * 25.4 / 2 - f.offset) - (base.stockW * 25.4 / 2 - base.stockET));
  const inner = Math.round((base.stockW * 25.4 / 2 + base.stockET) - (f.width * 25.4 / 2 + f.offset));
  const dropF = f.pinchF != null ? base.stockPinchMm - f.pinchF : f.drop;
  const dropR = f.pinchR != null ? base.stockPinchMm - f.pinchR : f.drop;
  const dropAvg = (dropF + dropR) / 2;
  const wbMm = a ? a.wb : base.wb;
  const rakeDeg = Math.max(-3, Math.min(3, Math.atan2(dropF - dropR, wbMm) * 180 / Math.PI));
  const archGapDelta = Math.round(-dropAvg - (tireDiaMm - base.stockDia) / 2);
  return { a, base, tireDiaMm, sidewallMm, speedoPct, poke, inner, dropF, dropR, dropAvg, rakeDeg, archGapDelta };
}
function fitReadoutText(f, m) {
  const sp = `${m.speedoPct >= 0 ? '+' : ''}${m.speedoPct.toFixed(1)}%`;
  const dr = m.dropF !== m.dropR ? `drop F ${Math.round(m.dropF)} / R ${Math.round(m.dropR)} mm` : `drop ${Math.round(m.dropAvg)} mm`;
  return `${f.dia}x${f.width} ET${f.offset} · ${f.tireW}/${f.tireA}R${f.dia} (sidewall ${Math.round(m.sidewallMm)} mm, overall Ø ${Math.round(m.tireDiaMm)} mm, speedo ${sp}) · ${dr} · poke ${m.poke >= 0 ? '+' : ''}${m.poke} mm · inner ${m.inner >= 0 ? '+' : ''}${m.inner} mm · arch gap ${m.archGapDelta >= 0 ? '+' : ''}${m.archGapDelta} mm`;
}
function stageGeometry(a, m) {
  const aspect = 1100 / 622;
  const wPct = a.dia * m.tireDiaMm / a.stockDia;
  const wH = wPct * aspect;
  const groundY = a.cy + (a.dia * aspect) / 2;
  const wheelTop = groundY - wH;
  const bodyShiftMm = m.dropAvg - (m.tireDiaMm - a.stockDia) / 2;
  const bodyShiftPct = bodyShiftMm * (a.dia / a.stockDia) * aspect;
  return { wPct, wH, groundY, wheelTop, bodyShiftPct };
}
function fitmentStage(v, f, m) {
  const a = m.a;
  if (!a) return null;
  const bodyUrl = assetUrl(a.asset);
  if (!bodyUrl) {
    if (GL_ASSET_FAILED.has(a.asset)) return null;
    return `<div data-fit-loading="1" style="position:relative;aspect-ratio:1100/622;background:radial-gradient(ellipse at 50% 45%,#1a1e25,#0b0d10 75%);border-radius:12px;overflow:hidden;display:flex;align-items:center;justify-content:center"><span class="mu">Loading fitment assets…</span></div>`;
  }
  const g = stageGeometry(a, m);
  const wMeta = WHEEL_PHOTO_MAP[f.style] || null;
  const wheelUrl = f.wheelMode !== 'proc' && wMeta ? assetUrl(wMeta.asset) : null;
  const usePhoto = !!wheelUrl;
  const wFilter = usePhoto ? wheelFinishFilter(f.style, f.finish) : 'none';
  const wheelNode = (id, cx, axle) => {
    const pos = `position:absolute;width:${g.wPct.toFixed(3)}%;aspect-ratio:1/1;left:${(cx - g.wPct / 2).toFixed(3)}%;top:${g.wheelTop.toFixed(3)}%;border-radius:50%;overflow:hidden`;
    const rotorMm = axle === 'front' ? a.frontRotorMm : a.rearRotorMm;
    if (usePhoto) {
      const scaleCss = wMeta.scale !== 1 ? `transform:scale(${wMeta.scale});` : '';
      const filterCss = wFilter !== 'none' ? `filter:${wFilter};` : '';
      return `<div id="${id}" style="${pos}">
        <div style="position:absolute;inset:12%;border-radius:50%;background:radial-gradient(circle,#11151b 0%,#080a0d 85%)"></div>
        ${brakeLayersHtml(f, axle, rotorMm)}
        <img src="${wheelUrl}" alt="" style="position:relative;width:100%;height:100%;display:block;border-radius:50%;${scaleCss}${filterCss}" onerror="wheelImgFallback(this,'${axle}')">
      </div>`;
    }
    return `<div id="${id}" style="${pos}">${buildWheelSvg(f, { id, axle, lug: a.lug, rotorMm })}</div>`;
  };
  const maskUrl = assetUrl(a.mask);
  const showPaint = !!maskUrl && f.body && f.body.toLowerCase() !== a.baseColor.toLowerCase();
  const floorTop = Math.max(0, g.groundY - 2).toFixed(2);
  return `<div style="position:relative;aspect-ratio:1100/622;background:radial-gradient(ellipse at 50% 45%,#1a1e25,#0b0d10 75%);border-radius:12px;overflow:hidden">
    <div style="position:absolute;left:0;right:0;top:${floorTop}%;bottom:0;background:linear-gradient(180deg,#161a21,#0b0d10)"></div>
    <div style="position:absolute;left:10%;right:10%;top:${(g.groundY - 1.5).toFixed(2)}%;height:5%;border-radius:50%;background:radial-gradient(ellipse,rgba(0,0,0,.85),transparent 72%)"></div>
    ${wheelNode('fit-wr', a.rear, 'rear')}${wheelNode('fit-wf', a.front, 'front')}
    <div id="fit-body" style="position:absolute;inset:0;isolation:isolate;transform:translateY(${g.bodyShiftPct.toFixed(3)}%) rotate(${m.rakeDeg.toFixed(2)}deg);transform-origin:50% 65%;pointer-events:none">
      <img src="${bodyUrl}" alt="${esc(v.name)} side profile" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="bodyImgFallback(this)">
      ${maskUrl ? `<div id="fit-paint" style="position:absolute;inset:0;background:${showPaint ? f.body : 'transparent'};mix-blend-mode:multiply;opacity:${showPaint ? 0.92 : 0};-webkit-mask-image:url('${maskUrl}');mask-image:url('${maskUrl}');-webkit-mask-size:100% 100%;mask-size:100% 100%"></div>` : ''}
    </div>
    ${fitCompareStock ? '<div style="position:absolute;top:8px;left:10px;background:rgba(10,12,15,.78);border:1px solid var(--line);border-radius:99px;padding:3px 10px;font-size:12px;font-weight:700">Stock reference</div>' : ''}</div>`;
}
function fitSvgMarkup(f, tireDiaMm) {
  const P = PROFILE_SPECS[f.profile] || PROFILE_SPECS.coupe;
  const scale = 720 / P.len, ground = 258;
  const x0 = 40, frontX = x0 + (P.len - P.frontOver) * scale, rearX = frontX - P.wb * scale;
  const R = tireDiaMm / 2 * scale, cy = ground - R;
  const dropPx = f.drop * scale;
  const archR = R + Math.max(3, (30 - f.drop) * scale);
  const roofY = ground - P.hgt * scale + dropPx, sillY = ground - 130 * scale + dropPx;
  const L = x0, Rt = x0 + P.len * scale;
  const shapes = {
    coupe: {
      body: `M${L + 6},${sillY - 26} C${L + 30},${sillY - 52} ${L + 90},${sillY - 66} ${rearX + 40},${sillY - 74}
        C${rearX + 120},${roofY + 34} ${frontX - 150},${roofY + 6} ${frontX - 60},${roofY + 10}
        C${frontX + 30},${roofY + 40} ${frontX + 70},${sillY - 78} ${Rt - 60},${sillY - 62}
        C${Rt - 18},${sillY - 52} ${Rt - 4},${sillY - 34} ${Rt - 2},${sillY - 12}`,
      glass: `M${rearX + 118},${sillY - 76} C${rearX + 150},${roofY + 40} ${frontX - 140},${roofY + 16} ${frontX - 72},${roofY + 20}
        C${frontX - 30},${roofY + 44} ${frontX + 6},${sillY - 80} ${frontX + 20},${sillY - 76} Z`
    },
    hatch: {
      body: `M${L + 6},${sillY - 30} C${L + 24},${sillY - 96} ${L + 70},${roofY + 26} ${rearX + 60},${roofY + 8}
        C${frontX - 170},${roofY} ${frontX - 90},${roofY + 16} ${frontX - 30},${sillY - 92}
        C${Rt - 70},${sillY - 80} ${Rt - 16},${sillY - 60} ${Rt - 2},${sillY - 16}`,
      glass: `M${rearX + 40},${sillY - 92} C${rearX + 70},${roofY + 34} ${frontX - 160},${roofY + 14} ${frontX - 96},${roofY + 26}
        C${frontX - 60},${roofY + 52} ${frontX - 38},${sillY - 92} ${frontX - 20},${sillY - 92} Z`
    },
    sedan: {
      body: `M${L + 6},${sillY - 28} C${L + 40},${sillY - 62} ${L + 110},${sillY - 72} ${rearX + 30},${sillY - 76}
        C${rearX + 110},${roofY + 22} ${frontX - 190},${roofY + 4} ${frontX - 90},${roofY + 12}
        C${frontX - 10},${roofY + 44} ${frontX + 40},${sillY - 84} ${Rt - 70},${sillY - 70}
        C${Rt - 20},${sillY - 58} ${Rt - 4},${sillY - 36} ${Rt - 2},${sillY - 14}`,
      glass: `M${rearX + 96},${sillY - 78} C${rearX + 140},${roofY + 34} ${frontX - 180},${roofY + 16} ${frontX - 104},${roofY + 22}
        C${frontX - 50},${roofY + 48} ${frontX - 8},${sillY - 84} ${frontX + 6},${sillY - 78} Z`
    }
  }[f.profile];
  const bodyPath = `${shapes.body} L${Rt - 2},${sillY} L${frontX + archR},${sillY} A ${archR} ${archR} 0 0 0 ${frontX - archR},${sillY}
    L${rearX + archR},${sillY} A ${archR} ${archR} 0 0 0 ${rearX - archR},${sillY} L${L + 4},${sillY} Z`;
  return `<svg viewBox="0 0 800 280" style="width:100%;background:radial-gradient(ellipse at 50% 85%,#1c2129,#0d0f12);border-radius:12px">
    <ellipse cx="400" cy="${ground + 4}" rx="350" ry="10" fill="#000" opacity=".55"/>
    <line x1="10" y1="${ground}" x2="790" y2="${ground}" stroke="#333a44" stroke-width="2"/>
    <path d="${bodyPath}" fill="${f.body || '#3a4149'}" stroke="rgba(255,255,255,.28)" stroke-width="1.5"/>
    <path d="${shapes.glass}" fill="#10141a" opacity=".92"/>
    <path d="M${(rearX + frontX) / 2 + 30},${sillY - 74} L${(rearX + frontX) / 2 + 26},${sillY - 6}" stroke="rgba(0,0,0,.35)" stroke-width="2"/>
    <ellipse cx="${Rt - 26}" cy="${sillY - 48}" rx="17" ry="6" fill="#f5e9c8" opacity=".9" transform="rotate(-14 ${Rt - 26} ${sillY - 48})"/>
    <rect x="${L + 6}" y="${sillY - 44}" width="16" height="7" rx="3" fill="#c22" opacity=".9"/>
    ${wheelSvg(rearX, cy, f, scale)}${wheelSvg(frontX, cy, f, scale)}
  </svg>`;
}
function previewFit(field, val, unit = '') {
  const v = veh(); if (!v) return;
  fitCompareStock = false;
  const f = v.fitment;
  f[field] = isNaN(+val) || ['profile', 'style', 'wheelMode', 'rotorStyle', 'finish', 'caliper', 'body'].includes(field) ? val : +val;
  if (field === 'drop') { f.pinchF = null; f.pinchR = null; }
  const valEl = $('#fit-val-' + field);
  if (valEl) valEl.textContent = f[field] + unit;
  const m = fitMetrics(v, f);
  const ro = $('#fit-readout');
  if (ro) ro.textContent = fitReadoutText(f, m);
  if (m.a) {
    const a = m.a, g = stageGeometry(a, m);
    const body = $('#fit-body'), wr = $('#fit-wr'), wf = $('#fit-wf');
    if (body && body.style) body.style.transform = `translateY(${g.bodyShiftPct.toFixed(3)}%) rotate(${m.rakeDeg.toFixed(2)}deg)`;
    const posWheel = (el, cx, axle) => {
      if (!el) return;
      if (el.style) {
        el.style.width = g.wPct.toFixed(3) + '%';
        el.style.left = (cx - g.wPct / 2).toFixed(3) + '%';
        el.style.top = g.wheelTop.toFixed(3) + '%';
      }
      const rotorMm = axle === 'front' ? a.frontRotorMm : a.rearRotorMm;
      const brake = el.querySelector && el.querySelector('.fit-brake');
      const isPhoto = f.wheelMode !== 'proc' && !!assetUrl(wheelAssetFor(f));
      if (brake && ['dia', 'tireW', 'tireA'].includes(field)) {
        if (brake.style) {
          const pct = rotorSizePct(f, rotorMm);
          const off = ((100 - pct) / 2).toFixed(2) + '%';
          brake.style.width = pct.toFixed(2) + '%';
          brake.style.height = pct.toFixed(2) + '%';
          brake.style.left = off;
          brake.style.top = off;
        }
      } else if (!isPhoto && ['dia', 'tireW', 'tireA'].includes(field) && 'innerHTML' in el) {
        el.innerHTML = buildWheelSvg(f, { id: el.id || axle, axle, lug: a.lug, rotorMm });
      }
    };
    posWheel(wr, a.rear, 'rear');
    posWheel(wf, a.front, 'front');
  } else {
    const wrap = $('#fit-svg-wrap');
    if (wrap) wrap.innerHTML = fitSvgMarkup(f, m.tireDiaMm);
  }
}
function commitFit(field, val, unit = '') { previewFit(field, val, unit); save(); }
function fitmentView(v) {
  const f = v.fitment;
  const shown = fitCompareStock ? stockFitFor(v, f) : f;
  ensureFitmentAssets(v, shown);
  const m = fitMetrics(v, shown);
  const slider = (label, field, min, max, step, unit) => `<label class="mu">${label}: <b id="fit-val-${field}">${f[field]}${unit}</b>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${f[field]}" oninput="previewFit('${field}',this.value,'${unit}')" onchange="commitFit('${field}',this.value,'${unit}')"></label>`;
  const colors = (field, list) => `<div class="row"><span class="mu">${field === 'caliper' ? 'Caliper' : field === 'body' ? 'Body' : 'Wheel finish'}</span><span>${list.map(c =>
    `<button onclick="saveFit('${field}','${c}')" style="background:${c};width:26px;height:26px;border-radius:50%;padding:0;margin-left:4px;${f[field] === c ? 'outline:2px solid var(--tx)' : ''}" aria-label="${field} ${c}"></button>`).join('')}</span></div>`;
  const stage = fitmentStage(v, shown, m);
  const presets = v.fitmentPresets || [];
  const defaultPresets = DEFAULT_FIT_PRESETS.filter(p => p.match(v));
  const usePhoto = f.wheelMode !== 'proc' && !!wheelAssetFor(f);
  return `<div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">Fitment — ${esc(v.name)}</h2>
    <button class="sec" onclick="toggleFitCompare()">${fitCompareStock ? 'Show setup' : 'Compare stock'}</button></div>
    ${stage || `<div id="fit-svg-wrap">${fitSvgMarkup(shown, m.tireDiaMm)}</div>`}
    <div id="fit-readout" class="mu" style="margin:8px 0">${fitReadoutText(shown, m)}</div>
    <div class="chips">
      ${!m.a ? ['coupe', 'hatch', 'sedan'].map(p => `<button class="chip ${f.profile === p ? 'on' : ''}" onclick="saveFit('profile','${p}')">${p}</button>`).join('') : ''}
      ${[['five', '5-spoke'], ['six', '6-spoke'], ['split5', 'Split-5'], ['mesh', 'Mesh'], ['multi', 'Multi'], ['dish', 'Dish']].map(([s2, l]) =>
        `<button class="chip ${f.style === s2 ? 'on' : ''}" onclick="saveFit('style','${s2}')">${l}</button>`).join('')}
      ${m.a ? `<button class="chip ${usePhoto ? 'on' : ''}" onclick="saveFit('wheelMode','${f.wheelMode === 'proc' ? 'photo' : 'proc'}')">${f.wheelMode === 'proc' ? 'Parametric wheel' : 'Photo wheel'}</button>` : ''}</div>
    ${colors('finish', ['#b08d57', '#c0c6ce', '#15181d', '#4a5058', '#f2f2f2', '#7a1f2b'])}
    ${colors('caliper', ['#d7263d', '#f5c518', '#1f6fd7', '#2ea36b', '#e8e8e8', '#15181d', '#e86a17', '#7b2d8b'])}
    <div class="row" style="margin:6px 0"><span class="mu">Rotor</span><span class="chips" style="margin:0">${[['blank', 'Blank'], ['slotted', 'Slotted'], ['drilled', 'Drilled']].map(([r, l]) =>
      `<button class="chip ${f.rotorStyle === r ? 'on' : ''}" onclick="saveFit('rotorStyle','${r}')">${l}</button>`).join('')}</span></div>
    ${colors('body', ['#3a4149', '#15181d', '#e8e8e8', '#7a1f2b', '#1f3a6e', '#2e4a3a', '#c8ccd2'])}
    <div class="row" style="margin:6px 0"><span>${m.a ? `<button class="sec" onclick="saveFit('body','')">Stock paint</button> ` : ''}${v.photo ? '<button class="sec" onclick="samplePhotoColor()">Sample from hero photo</button>' : ''}</span></div>
    ${(() => { const pal = FACTORY_COLORS.find(x => x.match(v)); return pal ? `<div class="mu">${pal.label}:</div><div class="chips">${pal.colors.map(([n, c]) =>
      `<button class="chip ${f.body === c ? 'on' : ''}" onclick="saveFit('body','${c}')"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${c};vertical-align:-2px"></span> ${n}</button>`).join('')}</div>` : ''; })()}
    ${slider('Wheel diameter', 'dia', 13, 22, 1, '″')}${slider('Wheel width', 'width', 5, 12, 0.5, '″')}
    ${slider('Offset', 'offset', -20, 70, 1, ' ET')}${slider('Tire width', 'tireW', 155, 355, 5, ' mm')}
    ${slider('Tire aspect', 'tireA', 25, 80, 5, '')}${slider('Drop', 'drop', -20, 80, 5, ' mm')}
    <details style="margin-top:6px"><summary class="mu">Pinch-weld height (optional, stock ≈ ${m.base.stockPinchMm} mm)</summary>
      <div class="grid"><label class="mu">Front pinch weld (mm)<input type="number" inputmode="numeric" min="50" max="260" placeholder="${m.base.stockPinchMm}" value="${f.pinchF ?? ''}" onchange="saveFit('pinchF',this.value)"></label>
      <label class="mu">Rear pinch weld (mm)<input type="number" inputmode="numeric" min="50" max="260" placeholder="${m.base.stockPinchMm}" value="${f.pinchR ?? ''}" onchange="saveFit('pinchR',this.value)"></label></div>
      <div class="mu">Overrides the Drop slider using your real measurement (supports front/rear rake). Clear to return to slider.</div></details>
    <div class="row" style="margin-top:10px"><span class="mu">Saved setups</span><button class="sec" onclick="saveFitPreset()">+ Save setup</button></div>
    ${(defaultPresets.length || presets.length) ? `<div class="chips" style="margin-top:6px">${defaultPresets.map(p => `<button class="chip" onclick="loadDefaultFitPreset('${p.id}')">${esc(p.name)}</button>`).join('')}${presets.map(p => `<span style="display:inline-flex;align-items:center;gap:2px"><button class="chip" onclick="loadFitPreset('${p.id}')">${esc(p.name)}</button><button class="del" onclick="delFitPreset('${p.id}')" aria-label="delete ${esc(p.name)}">✕</button></span>`).join('')}</div>` : ''}
    <div class="mu" style="margin-top:6px">Calculated: diameter, sidewall, speedo %, poke, inner clearance, pinch-weld drop. Visual estimate: fender tuck, rotor/caliper appearance, finish/paint tint.</div></div>`;
}

// ---- Mods: per-car record of installed parts, for reordering at a glance ----
let modQuery = '', modCat = 'All', editingModId = null;
function normalizeModUrl(raw) {
  const t = String(raw ?? '').trim();
  if (!t) return '';
  if (/\s/.test(t)) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^https?:\/\//i.test(t)) return null;
  const full = /^https?:\/\//i.test(t) ? t : 'https://' + t.replace(/^\/\//, '');
  const m = full.match(/^(https?):\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?::\d+)?([/?#]\S*)?$/i);
  return m ? full : null;
}
const modDomain = url => (String(url || '').match(/^https?:\/\/(?:www\.)?([^/?#:]+)/i) || [])[1] || '';
function filterMods(mods, query, cat) {
  const q = String(query || '').trim().toLowerCase();
  return (mods || []).filter(m => (cat === 'All' || m.cat === cat) &&
    (!q || [m.name, m.part, m.notes, m.cat, modDomain(m.url)].join(' ').toLowerCase().includes(q)));
}
function buildMod(f, existing) {
  const name = String(f.name || '').trim();
  if (!name) return null;
  const url = normalizeModUrl(f.url);
  if (url === null) return null;
  return {
    id: existing?.id || uid(), name: name.slice(0, 120),
    cat: MOD_CATS.includes(f.cat) ? f.cat : 'Other',
    part: String(f.part || '').trim().slice(0, 120), url,
    date: /^\d{4}-\d{2}-\d{2}$/.test(f.date || '') ? f.date : '',
    odo: Math.max(0, parseMileage(String(f.odo || '').replace(/[^0-9,]/g, '')) || 0),
    notes: String(f.notes || '').trim().slice(0, 1000)
  };
}
function setModCat(cat) { modCat = cat; render(); }
function setModQuery(el) {
  modQuery = el.value;
  const slot = $('#modlist');
  if (slot) slot.innerHTML = modCards(veh());
}
function toggleEditMod(id) { editingModId = editingModId === id ? null : id; render(); }
function saveMod(e, id) {
  e.preventDefault();
  const v = veh(), f = Object.fromEntries(new FormData(e.target));
  if (!String(f.name || '').trim()) return toast('Give the mod a name.');
  if (normalizeModUrl(f.url) === null) return toast('That product link does not look like a web address. Paste the full link, or leave it blank.');
  const existing = id ? v.mods.find(m => m.id === id) : null;
  const mod = buildMod(f, existing);
  if (existing) Object.assign(existing, mod); else v.mods.push(mod);
  editingModId = null; save(); render();
}
function delMod(id) {
  const v = veh(), m = v.mods.find(x => x.id === id);
  if (m && confirm('Delete mod "' + m.name + '"?')) { v.mods = v.mods.filter(x => x.id !== id); save(); render(); }
}
function modForm(m) {
  const x = m || {};
  return `<form onsubmit="saveMod(event${m ? `,'${m.id}'` : ''})" style="margin-top:8px">
    <label class="mu">Name<input name="name" required placeholder="e.g. Supermiata QMAX Coolant Reroute" value="${esc(x.name || '')}"></label>
    <div class="grid"><label class="mu">Category<select name="cat">${MOD_CATS.map(c => `<option ${c === x.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="mu">Brand / part #<input name="part" placeholder="e.g. Stant 45849" value="${esc(x.part || '')}"></label></div>
    <label class="mu">Product link — paste where you got it (optional)<input name="url" inputmode="url" placeholder="https://…" value="${esc(x.url || '')}"></label>
    <div class="grid"><label class="mu">Installed date (optional)<input name="date" type="date" value="${esc(x.date || '')}"></label>
    <label class="mu">Installed at miles (optional)<input name="odo" type="text" inputmode="numeric" pattern="[0-9]+(,[0-9]{3})*" oninput="formatMileage(this)" placeholder="Mileage" value="${x.odo ? mileageValue(x.odo) : ''}"></label></div>
    <label class="mu">Reorder notes<textarea name="notes" rows="2" placeholder="Replacement part #s, gotchas…">${esc(x.notes || '')}</textarea></label>
    <div style="margin-top:6px"><button>${m ? 'Save changes' : 'Save mod'}</button>${m ? ` <button type="button" class="sec" onclick="toggleEditMod('${m.id}')">Cancel</button>` : ''}</div></form>`;
}
function modCard(m) {
  const meta = [m.part, m.date && 'installed ' + m.date, m.odo && fmt(m.odo) + ' mi', m.url && modDomain(m.url)].filter(Boolean).join(' · ');
  return `<div class="card"><div class="row"><h3>${esc(m.name)}</h3><span class="tag none">${esc(m.cat)}</span></div>
    ${meta ? `<div class="mu">${esc(meta)}</div>` : ''}
    ${m.notes ? `<div class="modnote"><b>Reorder:</b> ${esc(m.notes)}</div>` : ''}
    <div class="row" style="margin-top:8px"><span>${m.url ? `<a class="linkbtn" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${icon('link', 14)} Product page</a>` : ''}</span>
    <span><button class="sec" onclick="toggleEditMod('${m.id}')">Edit</button> <button class="del" onclick="delMod('${m.id}')">Delete</button></span></div>
    ${editingModId === m.id ? modForm(m) : ''}</div>`;
}
function modCards(v) {
  const list = filterMods(v.mods, modQuery, modCat);
  if (!v.mods.length) return '<div class="card mu">No mods yet. Add the parts already on the car — reroutes, coilovers, wheels — with the link you bought them from and any reorder notes, so the next parts order answers itself.</div>';
  return list.length ? list.map(modCard).join('') : '<div class="card mu">No mods match that search.</div>';
}
function modsSection(v) {
  return `<h2>Mods — ${esc(v.name)}</h2>
    <input type="search" placeholder="Search mods or part numbers…" value="${esc(modQuery)}" oninput="setModQuery(this)" aria-label="Search mods">
    <div class="chips" style="margin-top:8px">${['All', ...MOD_CATS].map(c => `<button class="chip ${modCat === c ? 'on' : ''}" onclick="setModCat('${c}')">${c}</button>`).join('')}</div>
    <div id="modlist">${modCards(v)}</div>
    <div class="card"><details ${v.mods.length ? '' : 'open'}><summary><b>+ Add mod</b></summary>${modForm(null)}</details></div>`;
}

const views = {
  all() {
    if (db.tab === 'home') {
      if (!db.vehicles.some(v => v.id === heroCarId && v.photo)) heroCarId = heroPick(db.vehicles, null)?.id || db.vehicles[0].id;
      const hero = db.vehicles.find(v => v.id === heroCarId) || db.vehicles[0];
      const up = nextUp();
      return `<div id="hero-slot">${heroCard(hero, { shuffle: true })}${statStrip(hero)}</div>${shortcutRow()}
        <h2>Next up — all cars</h2>
        ${up.length ? nextUpCards(up) : '<div class="card mu">No reminders with a due date yet. Add reminders per car in Log or Records.</div>'}`;
    }
    const pick = `<div class="card"><h2>Pick a car</h2><p class="mu">This tab shows one car at a time. The Home tab with All Cars selected shows everything together.</p>
      ${db.vehicles.map(v => `<button class="sec" style="margin:4px 4px 0 0" onclick="pickCar('${v.id}')">${dot(v)}${esc(v.name)}</button>`).join('')}</div>`;
    return db.tab === 'log' ? db.vehicles.map(v => checksCard(v)).join('') + pick : pick;
  },
  home(v) {
    const list = v.reminders.map(r => ({ r, s: status(v, r.name, r.mi, r.mo), d: dueInfo(v, r) }))
      .sort((a, b) => (a.d?.days ?? 1e9) - (b.d?.days ?? 1e9) || a.s.sort - b.s.sort);
    const hasGuide = is2001Miata(v) || is2013Sonic(v) || canConfirm2023Gti(v);
    const guide = getMilestones(v);
    return `${heroCard(v)}${statStrip(v)}${shortcutRow()}
      <h2>Next up — ${esc(v.name)}</h2>
      ${list.map(({ r, s }) => {
        const m = guide.find(m => m.name.toLowerCase() === r.name.toLowerCase() && !m.manualOnly);
        const note = !m ? (hasGuide && guide.length ? '<div class="mu">Not covered by the manufacturer schedule in Records.</div>' : '')
          : (m.mi !== r.mi || m.mo !== r.mo)
            ? `<div style="color:var(--warn)">${hasGuide ? 'Records recommends' : 'Records estimate is'} every ${[m.mi && fmt(m.mi) + ' mi', m.mo && m.mo + ' mo'].filter(Boolean).join(' or ')} — your reminder is set to ${[r.mi && fmt(r.mi) + ' mi', r.mo && r.mo + ' mo'].filter(Boolean).join(' or ')}.</div>
               <button class="sec" style="margin-top:6px" onclick="updateReminderInterval('${v.id}','${r.id}',${m.mi || 0},${m.mo || 0})">Use Records interval</button>`
            : '';
        return reminderCard(v, r, s, note);
      }).join('')
        || '<div class="card mu">No reminders yet. Open <b>Records</b> to add reminders, or add your own in <b>Log</b>.</div>'}`;
  },
  log(v) {
    const logs = [...v.logs].sort((a, b) => b.odo - a.odo || b.date.localeCompare(a.date));
    const names = [...new Set([...getMilestones(v).map(m => m.name), ...v.logs.map(l => l.type)])];
    return `<datalist id="types">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="card"><div class="row"><div><h3>Odometer</h3><div class="mu">Update before each task</div></div>
      <form class="row" onsubmit="setOdo(event)" style="width:55%"><input name="odo" type="text" inputmode="numeric" pattern="[0-9]+(,[0-9]{3})*" title="Enter mileage as whole numbers" oninput="formatMileage(this)" value="${mileageValue(v.odo)}" required><button>Save</button></form></div></div>
      ${checksCard(v)}
      <div class="card"><h2>Add service record</h2><form id="logform" onsubmit="addLog(event)">
        <input name="type" list="types" placeholder="What did you do? (e.g. Engine oil & filter)" required>
        <div class="grid"><input name="date" type="date" value="${today()}" required><input name="odo" type="text" inputmode="numeric" pattern="[0-9]+(,[0-9]{3})*" title="Enter mileage as whole numbers" oninput="formatMileage(this)" placeholder="Mileage" value="${v.odo ? mileageValue(v.odo) : ''}" required></div>
        <div class="grid"><input name="cost" type="number" step="0.01" inputmode="decimal" placeholder="Cost (optional)"><input name="parts" placeholder="Parts / brand"></div>
        <textarea name="notes" rows="2" placeholder="Notes"></textarea>
        <details><summary class="mu">Set repeat reminder</summary>
          <div class="grid"><input name="rmi" type="number" inputmode="numeric" placeholder="Every __ miles"><input name="rmo" type="number" inputmode="numeric" placeholder="Every __ months"></div></details>
        <button>Save record</button></form></div>
      <h2>History (${logs.length})</h2>
      ${logs.map(l => `<div class="card"><div class="row"><h3>${esc(l.type)}</h3><button class="del" onclick="delLog('${l.id}')">✕</button></div>
        <div class="mu">${l.date} · ${fmt(l.odo)} mi${l.cost ? ' · $' + Number(l.cost).toFixed(2) : ''}${l.parts ? ' · ' + esc(l.parts) : ''}</div>${l.notes ? `<div>${esc(l.notes)}</div>` : ''}</div>`).join('') || '<div class="mu">Nothing logged yet.</div>'}`;
  },
  tires(v) {
    const toggle = `<div class="chips">
      <button class="chip ${pitSection === 'tires' ? 'on' : ''}" onclick="setPit('tires')">Tires</button>
      <button class="chip ${pitSection === 'brakes' ? 'on' : ''}" onclick="setPit('brakes')">Brakes</button>
      ${db.experimental ? `<button class="chip ${pitSection === 'fitment' ? 'on' : ''}" onclick="setPit('fitment')">Fitment</button>` : ''}</div>`;
    return toggle + (pitSection === 'brakes' ? brakesView(v) : pitSection === 'fitment' && db.experimental ? fitmentView(v) : this.tiresBody(v));
  },
  tiresBody(v) {
    const sets = [...new Set(v.tires.map(t => t.set))];
    const mountedSet = v.tires.find(t => POS.includes(t.pos))?.set;
    if (!selTireId || !v.tires.some(t => t.id === selTireId)) {
      const first = v.tires.find(t => POS.includes(t.pos)) || v.tires[0];
      selTireId = first?.id || null; selPos = first && POS.includes(first.pos) ? first.pos : null;
    }
    const sel = v.tires.find(t => t.id === selTireId);
    const corner = pos => {
      const t = v.tires.find(x => x.pos === pos);
      const col = t?.tread == null ? '#4b5563' : t.tread >= 6 ? 'var(--ok)' : t.tread >= 4 ? 'var(--warn)' : 'var(--bad)';
      return `<button class="corner c${pos} ${selPos === pos ? 'sel' : ''}" onclick="tapCorner('${pos}')">
        <b>${pos} · ${POS_NAME[pos].split(' ')[0]}</b>
        ${t ? `<span class="big">${t.tread == null ? '—' : t.tread + '/32″'}</span>
        <span class="tbar" style="display:block"><i style="width:${t.tread == null ? 0 : Math.min(100, t.tread * 10)}%;background:${col}"></i></span>
        <span class="mi">${fmt(tireMiles(v, t))}${t.unk ? '+' : ''} mi</span>${t.psi != null ? `<span class="mi">${t.psi} psi</span>` : ''}`
        : '<span class="mi">empty</span>'}</button>`;
    };
    const storedSets = sets.filter(set => v.tires.some(t => t.set === set && t.pos === 'Stored'));
    const retired = v.tires.filter(t => t.pos === 'Retired');
    return `<div class="chips">${sets.map(set => {
        const on = v.tires.some(t => t.set === set && POS.includes(t.pos));
        const st = v.tires.some(t => t.set === set && t.pos === 'Stored');
        return `<button class="chip ${set === mountedSet ? 'on' : ''}" onclick="pickSet('${encArg(set)}')">${esc(set)} · ${on ? 'on car' : st ? 'stored' : 'retired'}</button>`;
      }).join('') || '<span class="mu">No tires yet — add your first set below.</span>'}</div>
      <div class="card"><div class="row"><h2 style="margin:0">${mountedSet ? esc(mountedSet) : 'Tires'}</h2>
      ${mountedSet ? `<button class="sec" onclick="storeSet('${encArg(mountedSet)}')">Take off &amp; store</button>` : ''}</div>
      <div class="stage"><div class="carbody"></div>${POS.map(corner).join('')}</div>
      <div class="mu" style="text-align:center">${swapFrom ? 'Tap another corner to swap with ' + POS_NAME[swapFrom] + ' — or tap it again to cancel.' : 'Tap a corner to inspect · Rotate swaps two corners.'}</div></div>
      ${sel ? tireDetail(v, sel) : ''}
      ${storedSets.map(set => `<div class="card"><div class="row"><h3>${esc(set)} — stored</h3>
        <button onclick="mountSet('${encArg(set)}')">Put this set on the car</button></div>
        <div class="minis">${v.tires.filter(t => t.set === set && t.pos === 'Stored').map(t =>
          `<button class="mini ${t.id === selTireId ? 'sel' : ''}" onclick="pickTire('${t.id}')"><span class="ring" style="display:block"></span>${POS_NAME[lastPosOf(t)] || '—'}<br><span class="mu">${t.tread == null ? 'tread —' : t.tread + '/32″'} · ${fmt(tireMiles(v, t))} mi</span></button>`).join('')}</div></div>`).join('')}
      ${retired.length ? `<div class="card"><h3>Retired</h3>${retired.map(t =>
        `<div class="row"><span class="mu">${esc(t.set)} · ${esc(t.brand || 'Tire')} ${esc(t.size || '')} · ${fmt(tireMiles(v, t))} mi</span>
        <span><button class="sec" onclick="pickTire('${t.id}')">Inspect</button> <button class="del" onclick="delTire('${t.id}')">Delete</button></span></div>`).join('')}</div>` : ''}
      <div class="card"><details id="addwrap"><summary><b id="addtitle">+ Add tires</b></summary>
      <form id="tireform" onsubmit="addTires(event)">
        <label class="mu">Set name<select name="setpick" onchange="setPickChanged(this)">
          ${SET_PRESETS.map(x => `<option>${x}</option>`).join('')}
          ${sets.filter(x => !SET_PRESETS.includes(x)).map(x => `<option>${esc(x)}</option>`).join('')}
          <option value="__custom">Custom name…</option></select></label>
        <input name="setcustom" placeholder="Type your set name" style="display:none">
        <div class="grid"><label class="mu">Brand / model<input name="brand" placeholder="e.g. Blizzak WS90"></label>
        <label class="mu">Size<input name="size" placeholder="225/45R17"></label></div>
        <div class="grid"><label class="mu">DOT date (optional)<input name="dot" placeholder="e.g. 2423"></label>
        <label class="mu">Tread depth /32″ (optional)<input name="tread" type="number" inputmode="numeric" min="0" max="20" placeholder="e.g. 10"></label></div>
        <label class="mu">Pressure psi (optional)<input name="psi" type="number" inputmode="numeric" min="0" max="80" placeholder="e.g. 32"></label>
        <div class="mu" style="margin-top:6px"><b>Miles already on the tires</b></div>
        <input name="offset" type="number" inputmode="numeric" placeholder="Miles before using this app (0 if brand new)">
        <label class="mu"><input type="checkbox" name="unk" style="width:auto" onchange="this.form.offset.disabled=this.checked"> I don't know - just count from today</label>
        <div class="mu" style="margin-top:8px"><b>Which wheels?</b> Enter the set once - pick a status for each wheel. Leave "—" for tires you don't have (add a single replacement by choosing just one wheel).</div>
        <div class="grid">${POS.map(pos => `<label class="mu">${POS_NAME[pos]}<select name="w_${pos}"><option value="on">On the car now</option><option value="st">Stored (was here)</option><option value="">—</option></select></label>`).join('')}</div>
        <button>Add tires</button></form>
        <div class="mu">Replacing a flat? Retire the old tire, then <b>Copy</b> any tire of the set — the form fills in; choose the wheel and leave miles at 0 for a new tire.</div>
      </details></div>`;
  },
  miles(v) {
    const ML = getMilestones(v);
    const i = v.info || {};
    const items = ML.map(m => {
      const last = lastLog(v, m.name);
      const next = m.mi && last ? last.odo + m.mi : null;
      const dueDays = !next && m.mo && last ? daysTo(addMonths(last.date, m.mo)) : null;
      const reminder = v.reminders.find(r => r.name.toLowerCase() === m.name.toLowerCase());
      return { m, last, next, dueDays, reminder };
    }).sort((a, b) => (a.next ?? 1e9) - (b.next ?? 1e9));
    const profile = [i.year, i.make, i.model, i.engine, i.trans, i.drive].filter(Boolean).join(' · ');
    const rc = v.recalls;
    const miata = is2001Miata(v), sonic = is2013Sonic(v), gti = canConfirm2023Gti(v) && v.confirm2023Gti;
    return `<h2>Records — ${esc(v.name)}</h2><div class="mu" style="margin-bottom:8px">${profile ? `Selected vehicle: ${esc(profile)}. ` : 'Load a VIN in the Garage tab to include vehicle information. '}${miata ? 'Mazda’s source is a US-market schedule; it is not verified for Canadian-market vehicles.' : sonic ? 'Selected items from Chevrolet’s 2013 Sonic owner’s manual, for the 1.8L automatic.' : gti ? 'Selected items from Volkswagen’s 2023 Canadian GTI 2.0L DSG schedule, based on your confirmation.' : 'No verified OEM schedule is available for this vehicle. The items below are general estimates, not manufacturer recommendations. Check the owner’s manual before relying on them.'}</div>
      ${miata ? `<div class="card"><h3>Mazda maintenance schedule</h3><label><input type="checkbox" style="width:auto" onchange="setMiataMarket(this.checked)" ${v.miataUSMarket ? 'checked' : ''}> I have confirmed this is a US-market 2001 MX-5 and this schedule applies.</label><div class="mu">Do not select this for a Canadian-market car without checking with Mazda. Mazda says use Schedule 2 if any of these apply: repeated short trips, dust, extended brake use, salt, rough or muddy roads, extended idling or low speeds, prolonged cold or extreme humidity. Puerto Rico residents follow Schedule 2.</div>
        ${v.miataUSMarket ? `
        <label>Driving conditions and market<select onchange="setServiceSchedule(this.value)"><option value="">Choose a schedule</option><option value="normal" ${v.serviceSchedule === 'normal' ? 'selected' : ''}>Schedule 1: normal</option><option value="severe" ${v.serviceSchedule === 'severe' ? 'selected' : ''}>Schedule 2: severe (except Puerto Rico)</option><option value="puerto-rico" ${v.serviceSchedule === 'puerto-rico' ? 'selected' : ''}>Schedule 2: Puerto Rico</option></select></label>
        ` : ''}<div class="mu">The guide covers selected items, not the complete schedule. <a href="${MIATA_2001_SOURCE}" target="_blank" rel="noopener noreferrer">Read Mazda’s US schedule (PDF, pages 8-3–8-8)</a>.</div></div>` : ''}
      ${sonic ? `<div class="card"><h3>Chevrolet maintenance schedule</h3><div class="mu">Severe includes heavy city traffic in hot weather, hilly terrain, frequent towing, high-speed or competitive driving, or taxi, police or delivery service. The oil-life system applies under both schedules.</div><label>Vehicle market<select onchange="setSonicMarket(this.value)"><option value="">Choose a market</option><option value="us" ${v.sonicMarket === 'us' ? 'selected' : ''}>United States</option><option value="canada" ${v.sonicMarket === 'canada' ? 'selected' : ''}>Canada</option></select></label><label>Driving conditions<select onchange="setSonicSchedule(this.value)"><option value="">Choose a schedule</option><option value="normal" ${v.sonicSchedule === 'normal' ? 'selected' : ''}>Normal</option><option value="severe" ${v.sonicSchedule === 'severe' ? 'selected' : ''}>Severe</option></select></label><div class="mu">Selected items only. U.S. reminders use the manual’s mileage column; Canadian kilometre limits are converted down to whole miles. <a href="${SONIC_2013_SOURCE}" target="_blank" rel="noopener noreferrer">Read the Chevrolet owner’s manual (pages 11-2–11-8)</a>.</div></div>` : ''}
      ${canConfirm2023Gti(v) && !v.confirm2023Gti ? '<div class="card"><h3>Confirm vehicle details</h3><div class="mu">The decoded model or transmission may be missing. Only confirm if this is a Canadian-market 2023 Golf GTI 2.0L with 7-speed 0GC DSG.</div><button class="sec" onclick="confirmGti()">Confirm Canadian 2023 GTI DSG</button></div>' : ''}
      ${gti ? `<div class="card"><h3>Volkswagen maintenance schedule</h3><div class="mu">Canadian 2023 GTI 2.0L, 7-speed 0GC DSG, normal conditions; severe use may require shorter intervals. Metric limits are converted down to whole miles. This is a selection of items, not the complete schedule. <a href="${GTI_2023_SOURCE}" target="_blank" rel="noopener noreferrer">Read Volkswagen’s 2023 maintenance schedule (PDF)</a>.</div><button class="sec" onclick="clearGti()">Remove vehicle confirmation</button></div>` : ''}
      ${v.vin ? `<div class="card"><div class="row"><h3>US NHTSA model/year recalls</h3><button class="sec" onclick="loadRecalls()">Refresh</button></div><div class="mu">This US model/year list does not determine whether your individual vehicle has an open recall. For Canadian vehicles, check with your manufacturer or Transport Canada.</div>${rc == null ? '<div class="mu">Not checked yet.</div>' : rc.length ? rc.map(r => `<div style="margin-top:6px"><b>${esc(r.Component)}</b> <span class="mu">${esc(r.NHTSACampaignNumber)}</span><div class="mu">${esc(r.Summary).slice(0, 220)}…</div></div>`).join('') : '<div class="mu">No US recalls found for this model/year.</div>'}</div>` : ''}
      ${(miata && (!v.miataUSMarket || !v.serviceSchedule)) || (sonic && (!v.sonicMarket || !v.sonicSchedule)) ? '<div class="card">Confirm the applicable market and choose a schedule above to see the intervals. Existing reminders are unchanged; review them after choosing.</div>' : ''}
      ${items.map(({ m, last, next, dueDays, reminder }) => `<div class="card"><div class="row"><h3>${esc(m.name)}</h3>${next != null ? `<span class="tag ${next - v.odo < 0 ? 'over' : next - v.odo < 3000 ? 'soon' : 'ok'}">${fmt(next)} mi</span>` : dueDays != null ? `<span class="tag ${dueDays < 0 ? 'over' : dueDays <= 30 ? 'soon' : 'ok'}">${dueDays < 0 ? -dueDays + ' days overdue' : dueDays + ' days left'}</span>` : !last ? '<span class="tag none">No history</span>' : ''}</div>
        <div class="mu">${m.manualOnly ? 'See schedule details below' : 'Every ' + [m.mi && fmt(m.mi) + ' mi', m.mo && m.mo + ' mo'].filter(Boolean).join(' or ')}${last ? ' · last done at ' + fmt(last.odo) + ' mi' : ' · no record'}</div>
        ${m.note ? `<div>${esc(m.note)}</div>` : ''}
        ${reminder ? `<div class="mu">Reminder active: every ${[reminder.mi && fmt(reminder.mi) + ' mi', reminder.mo && reminder.mo + ' mo'].filter(Boolean).join(' or ')}</div>${!m.manualOnly && (reminder.mi !== m.mi || reminder.mo !== m.mo) ? `<button class="sec" onclick="updateMile(${ML.indexOf(m)})">Update reminder to this interval</button>` : ''}` : m.manualOnly ? '<div class="mu">Set a custom reminder from the Log tab after checking the manual.</div>' : `<button class="sec" onclick="addMile(${ML.indexOf(m)})">Add reminder</button>`}
        <details><summary style="color:var(--ac);padding:6px 0">+ Add to history (past or present)</summary>
                  <form onsubmit="addPast(event,${ML.indexOf(m)})">
            <div class="grid"><input name="date" type="date" max="${today()}" required><input name="odo" type="text" inputmode="numeric" pattern="[0-9]+(,[0-9]{3})*" title="Enter mileage as whole numbers" oninput="formatMileage(this)" placeholder="Mileage" required></div>
            <input name="notes" placeholder="Notes / parts (optional)">
            ${!m.manualOnly ? `<label class="mu"><input type="checkbox" name="rem" ${reminder ? '' : 'checked'} style="width:auto"> Keep reminder active</label><br>` : ''}
            <button>Save to history</button></form></details>
        ${last ? `<div class="mu">${v.logs.filter(l => l.type.toLowerCase() === m.name.toLowerCase()).length} record(s) logged</div>` : ''}</div>`).join('')}`;
  },
  car(v) {
    const i = v.info || {};
    const rows = [['Year', i.year], ['Make', i.make], ['Model', i.model], ['Trim', i.trim], ['Engine', i.engine], ['Fuel', i.fuel], ['Drive', i.drive], ['Trans.', i.trans], ['Body', i.body], ['Built in', i.plant]].filter(r => r[1]);
    return `<div class="card" style="border-top:4px solid ${carColor(v)}"><h2>${dot(v)}${esc(v.name)}</h2>
      <div class="row"><span class="mu">Car color</span><span>${CAR_COLORS.map(c => `<button onclick="setCarColor('${c}')" style="background:${c};width:26px;height:26px;border-radius:50%;padding:0;margin-left:4px;${carColor(v) === c ? 'outline:2px solid var(--tx)' : ''}" aria-label="color ${c}"></button>`).join('')}</span></div>
      <form class="row" onsubmit="setMilesPerYear(event)"><label style="flex:1">Miles driven per year<input name="mpy" type="number" inputmode="numeric" min="0" value="${v.milesPerYear || ''}" placeholder="e.g. 12000"></label><button class="sec">Save</button></form>
      <div class="mu">Used to project due dates from mileage intervals. Leave blank to use time intervals only.</div>
      <label>Notes<textarea rows="3" placeholder="Anything to remember about this car…" onchange="setCarNotes(this)">${esc(v.notes || '')}</textarea></label>
      <form onsubmit="decodeVin(event)"><input name="vin" value="${esc(v.vin)}" placeholder="17-character VIN" maxlength="17" autocapitalize="characters" required><button>Load info from VIN</button></form>
      ${rows.length ? `<div class="car" style="margin-top:10px">${rows.map(([k, x]) => `<div><span>${k}</span><br>${esc(x)}</div>`).join('')}</div>` : ''}
      <label class="mu" style="display:block;margin-top:10px"><input type="checkbox" style="width:auto" ${db.experimental ? 'checked' : ''} onchange="setExperimental(this.checked)"> Experimental features (fitment visualizer in Pit Stop)</label>
      <div style="margin-top:10px"><button class="sec" onclick="renameCar()">Rename</button> <button class="del" onclick="delCar()">Delete car</button></div></div>
      ${modsSection(v)}
      ${backupCards()}`;
  }
};

function backupCards() {
  return `<div class="card"><h3>Cloud backup</h3>${cloud().token ? `<div>✔ Automatic backup on (private GitHub Gist)</div><div class="mu">Last: ${esc(cloud().last || 'not yet')}${cloud().err ? ' · <span style="color:var(--bad)">' + esc(cloud().err) + '</span>' : ''}</div>
        <button onclick="backupNow()">Back up now</button> <button class="sec" onclick="restoreCloud()">Restore</button> <button class="del" onclick="disconnectCloud()">Disconnect</button>`
        : `<div class="mu">Every change is saved automatically to a private GitHub Gist in your account. Create a token at github.com/settings/tokens (classic) with only the <b>gist</b> permission, paste it here. On a new phone or PC, enter the same token and choose Restore.</div>
        <form onsubmit="connectCloud(event)"><input name="token" type="password" placeholder="GitHub token (gist scope)" required autocomplete="off"><button>Connect</button></form>`}</div>
      <div class="card"><h3>Backup file</h3><div class="mu">Manual copy. Export regularly too.</div>
        <button class="sec" onclick="exportData()">Export</button> <button class="sec" onclick="$('#imp').click()">Import</button>
        <input id="imp" type="file" accept="application/json" hidden onchange="importData(event)"></div>`;
}

function setOdo(e) {
  e.preventDefault();
  const odo = parseMileage(new FormData(e.target).get('odo'));
  if (!Number.isFinite(odo) || odo < 0) return toast('Enter a valid mileage.');
  veh().odo = odo; save(); render();
}
function quickLog(carId, name) { name = decodeURIComponent(name); db.sel = carId; db.tab = 'log'; saveLocal(); render(); document.querySelector('[name=type]').value = name; document.querySelector('[name=notes]').focus(); }
function delRem(carId, id) { if (!confirm('Remove this reminder?')) return; const v = db.vehicles.find(x => x.id === carId); if (!v) return; v.reminders = v.reminders.filter(r => r.id !== id); save(); render(); }
function setServiceSchedule(schedule) {
  if (!is2001Miata(veh()) || !veh().miataUSMarket || !['', 'normal', 'severe', 'puerto-rico'].includes(schedule)) return toast('Invalid service schedule.');
  veh().serviceSchedule = schedule;
  save(); render();
}
function setMiataMarket(confirmed) {
  if (!is2001Miata(veh())) return toast('This Mazda schedule does not match the selected vehicle.');
  veh().miataUSMarket = confirmed;
  save(); render();
}
function setSonicSchedule(schedule) {
  if (!is2013Sonic(veh()) || !['', 'normal', 'severe'].includes(schedule)) return toast('Invalid service schedule.');
  veh().sonicSchedule = schedule;
  save(); render();
}
function setSonicMarket(market) {
  if (!is2013Sonic(veh()) || !['', 'us', 'canada'].includes(market)) return toast('Invalid vehicle market.');
  veh().sonicMarket = market;
  save(); render();
}
function confirmGti() {
  if (!canConfirm2023Gti(veh())) return toast('This Volkswagen schedule does not match the selected vehicle.');
  veh().confirm2023Gti = true;
  save(); render();
}
function clearGti() { veh().confirm2023Gti = false; save(); render(); }
function addMile(i) {
  const v = veh(), m = getMilestones(v)[i];
  if (!m || m.manualOnly) return toast('This interval needs to be set manually after checking the schedule.');
  if (v.reminders.some(r => r.name.toLowerCase() === m.name.toLowerCase())) return toast('This reminder already exists.');
  v.reminders.push({ id: uid(), name: m.name, mi: m.mi, mo: m.mo }); save(); render();
}
function updateReminderInterval(carId, remId, mi, mo) {
  const v = db.vehicles.find(x => x.id === carId);
  const r = v?.reminders.find(x => x.id === remId);
  if (!r) return;
  if (!confirm(`Update ${r.name} to ${[mi && fmt(mi) + ' miles', mo && mo + ' months'].filter(Boolean).join(' or ')}?`)) return;
  r.mi = mi; r.mo = mo; save(); render();
}
function updateMile(i) {
  const v = veh(), m = getMilestones(v)[i];
  if (!m || m.manualOnly) return toast('This interval needs to be set manually after checking the schedule.');
  const r = v.reminders.find(r => r.name.toLowerCase() === m.name.toLowerCase());
  if (!r) return toast('Reminder not found.');
  if (!confirm(`Update ${m.name} to ${[m.mi && fmt(m.mi) + ' miles', m.mo && m.mo + ' months'].filter(Boolean).join(' or ')}?`)) return;
  r.mi = m.mi; r.mo = m.mo; save(); render();
}

function addPast(e, i) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)), v = veh(), m = getMilestones(veh())[i];
  const odo = parseMileage(f.odo);
  if (!f.date || f.date > today() || !(odo >= 0)) return toast('Enter a valid date (not in the future) and mileage.');
  v.logs.push({ id: uid(), type: m.name, date: f.date, odo, cost: '', parts: '', notes: f.notes });
  if (odo > v.odo) v.odo = odo;
  if (f.rem && !m.manualOnly && !v.reminders.some(r => r.name.toLowerCase() === m.name.toLowerCase())) v.reminders.push({ id: uid(), name: m.name, mi: m.mi, mo: m.mo });
  save(); render();
}

function addLog(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)), v = veh();
  if (!f.date || f.date > today()) return toast('Service date cannot be in the future.');
  if (f.cost && !(+f.cost >= 0)) return toast('Cost cannot be negative.');
  if ((f.rmi && !(+f.rmi > 0)) || (f.rmo && !(+f.rmo > 0))) return toast('Reminder interval must be more than zero.');
  const l = { id: uid(), type: f.type.trim(), date: f.date, odo: parseMileage(f.odo), cost: f.cost, parts: f.parts, notes: f.notes };
  if (!(l.odo >= 0)) return toast('Enter a valid mileage.');
  v.logs.push(l);
  if (l.odo > v.odo) v.odo = l.odo;
  if (f.rmi || f.rmo) {
    const ex = v.reminders.find(r => r.name.toLowerCase() === l.type.toLowerCase());
    if (ex) { ex.mi = +f.rmi || 0; ex.mo = +f.rmo || 0; } else v.reminders.push({ id: uid(), name: l.type, mi: +f.rmi || 0, mo: +f.rmo || 0 });
  }
  save(); render();
}
function delLog(id) { if (confirm('Delete this record?')) { const v = veh(); v.logs = v.logs.filter(l => l.id !== id); save(); render(); } }


let selTireId = null, selPos = null, swapFrom = null, editingTireId = null;
function pickTire(id) { const t = veh().tires.find(x => x.id === id); selTireId = id; selPos = t && POS.includes(t.pos) ? t.pos : null; swapFrom = null; render(); }
function pickSet(set) { set = decodeURIComponent(set); const t = veh().tires.find(x => x.set === set && POS.includes(x.pos)) || veh().tires.find(x => x.set === set); if (t) pickTire(t.id); }
function tapCorner(pos) {
  const v = veh(), t = v.tires.find(x => x.pos === pos);
  if (swapFrom && swapFrom !== pos) { swapCorners(v, swapFrom, pos); swapFrom = null; selPos = pos; selTireId = v.tires.find(x => x.pos === pos)?.id || null; save(); render(); return; }
  swapFrom = null; selPos = pos; selTireId = t?.id || null; render();
}
function startSwap() { if (selPos) { swapFrom = swapFrom === selPos ? null : selPos; render(); } }
function swapCorners(v, pa, pb) {
  const a = v.tires.find(x => x.pos === pa), b = v.tires.find(x => x.pos === pb);
  if (!a && !b) return;
  if (a && b) {
    for (const [t, pos] of [[a, pb], [b, pa]]) {
      const open = t.hist.find(h => h.end == null); if (open) open.end = v.odo;
      t.pos = pos; t.hist.push({ pos, start: v.odo, end: null, date: today() });
    }
  } else setPos(v, a || b, a ? pb : pa);
}
function adjTire(id, field, delta) {
  const t = veh().tires.find(x => x.id === id); if (!t) return;
  const max = field === 'tread' ? 20 : 80;
  t[field] = Math.max(0, Math.min(max, (t[field] ?? (field === 'tread' ? 10 : 32)) + delta));
  save(); render();
}
function tireDetail(v, t) {
  const optsOf = ['Stored', ...POS, 'Retired'].map(pos => `<option value="${pos}" ${t.pos === pos ? 'selected' : ''}>${POS_NAME[pos]}</option>`).join('');
  const stepper = (field, label, unit) => `<div class="row" style="margin-top:8px"><span class="mu">${label}</span>
    <span class="step"><button onclick="adjTire('${t.id}','${field}',-1)" aria-label="decrease ${label}">−</button>
    <b style="min-width:64px;text-align:center">${t[field] == null ? '—' : t[field] + unit}</b>
    <button onclick="adjTire('${t.id}','${field}',1)" aria-label="increase ${label}">+</button></span></div>`;
  return `<div class="card"><div class="row"><h3>${POS.includes(t.pos) ? POS_NAME[t.pos] + ' — ' : t.pos === 'Stored' ? 'Stored — ' : 'Retired — '}${esc(t.brand || 'Tire')} ${esc(t.size || '')}</h3><b>${fmt(tireMiles(v, t))}${t.unk ? '+' : ''} mi</b></div>
    <div class="mu">${esc(t.set)} set${t.dot ? ' · DOT ' + esc(t.dot) : ''} · ${t.unk ? 'earlier miles unknown (counting from when added)' : 'started with ' + fmt(t.offset || 0) + ' mi'} · <a href="#" style="color:var(--ac)" onclick="editOffset('${t.id}');return false">edit miles</a></div>
    ${stepper('tread', 'Tread depth', '/32″')}
    ${stepper('psi', 'Pressure', ' psi')}
    ${t.pos === 'Stored' && !t.hist.length ? `<select onchange="setLastPos('${t.id}',this.value)"><option value="">Set last wheel position...</option>${POS.map(pos => `<option value="${pos}" ${t.lastPos === pos ? 'selected' : ''}>${POS_NAME[pos]}</option>`).join('')}</select>` : ''}
    ${editingTireId === t.id ? editTireForm(v, t) : ''}
    <div class="row" style="margin-top:10px;flex-wrap:wrap"><span>
      ${POS.includes(t.pos) ? `<button onclick="startSwap()">${swapFrom ? 'Cancel swap' : 'Rotate / swap'}</button> ` : ''}
      <button class="sec" onclick="toggleEditTire('${t.id}')">${editingTireId === t.id ? 'Close edit' : icon('pencil', 15) + ' Edit'}</button>
      <button class="sec" onclick="copyTire('${t.id}')">Copy</button>
      ${t.pos !== 'Retired' ? ` <button class="sec" onclick="retireTire('${t.id}')">Retire</button>` : ''}</span>
      <button class="del" onclick="delTire('${t.id}')">Delete</button></div>
    <label class="mu">Move to<select onchange="movTire('${t.id}',this.value)">${optsOf}</select></label>
    <details><summary class="mu">Position history</summary>${t.hist.map(h => `<div class="mu">${POS_NAME[h.pos]}: ${fmt(h.start)} → ${h.end == null ? 'now' : fmt(h.end)} mi (${fmt((h.end ?? v.odo) - h.start)} mi)</div>`).join('') || '<div class="mu">Never mounted</div>'}</details></div>`;
}

function setPickChanged(sel) {
  const custom = sel.form.setcustom;
  custom.style.display = sel.value === '__custom' ? '' : 'none';
  if (sel.value === '__custom') custom.focus();
}
function resolveSetName(f) { return (f.setpick === '__custom' ? (f.setcustom || '') : (f.setpick || '')).trim(); }


function toggleEditTire(id) { editingTireId = editingTireId === id ? null : id; render(); }
function editTireForm(v, t) {
  const sets = [...new Set(v.tires.map(x => x.set))];
  const known = SET_PRESETS.includes(t.set) || sets.includes(t.set);
  return `<form onsubmit="saveTireEdit(event,'${t.id}')" style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px">
    <label class="mu">Set name<select name="setpick" onchange="setPickChanged(this)">
      ${SET_PRESETS.map(x => `<option ${x === t.set ? 'selected' : ''}>${x}</option>`).join('')}
      ${sets.filter(x => !SET_PRESETS.includes(x)).map(x => `<option ${x === t.set ? 'selected' : ''}>${esc(x)}</option>`).join('')}
      <option value="__custom" ${known ? '' : 'selected'}>Custom name…</option></select></label>
    <input name="setcustom" placeholder="Type your set name" value="${known ? '' : esc(t.set)}" style="display:${known ? 'none' : ''}">
    <div class="grid"><label class="mu">Brand / model<input name="brand" value="${esc(t.brand || '')}" placeholder="e.g. Blizzak WS90"></label>
    <label class="mu">Size<input name="size" value="${esc(t.size || '')}" placeholder="225/45R17"></label></div>
    <div class="grid"><label class="mu">DOT date<input name="dot" value="${esc(t.dot || '')}" placeholder="e.g. 2423"></label>
    <label class="mu">Miles before app<input name="offset" type="number" inputmode="numeric" min="0" value="${t.unk ? '' : t.offset || 0}" ${t.unk ? 'disabled' : ''}></label></div>
    <label class="mu"><input type="checkbox" name="unk" style="width:auto" ${t.unk ? 'checked' : ''} onchange="this.form.offset.disabled=this.checked"> Earlier miles unknown</label><br>
    <label class="mu"><input type="checkbox" name="wholeset" style="width:auto" checked> Apply set name, brand, size &amp; DOT to the whole set</label>
    <div style="margin-top:8px"><button>Save changes</button> <button type="button" class="sec" onclick="toggleEditTire('${t.id}')">Cancel</button></div></form>`;
}
function applyTireEdit(v, t, f) {
  const setName = resolveSetName(f);
  if (!setName) return false;
  const targets = f.wholeset ? v.tires.filter(x => x.set === t.set) : [t];
  for (const x of targets) { x.set = setName; x.brand = f.brand || ''; x.size = f.size || ''; x.dot = f.dot || ''; }
  t.unk = !!f.unk; t.offset = t.unk ? 0 : Math.max(0, +f.offset || 0);
  return true;
}
function saveTireEdit(e, id) {
  e.preventDefault();
  const v = veh(), t = v.tires.find(x => x.id === id);
  const f = Object.fromEntries(new FormData(e.target));
  if (!applyTireEdit(v, t, f)) return toast('Type a custom set name, or pick one from the list.');
  editingTireId = null; save(); render();
}

function addTires(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)), v = veh();
  const wheels = POS.filter(p => f['w_' + p]);
  if (!wheels.length) return toast('Pick at least one wheel.');
  const setName = resolveSetName(f);
  if (!setName) return toast('Type a custom set name, or pick one from the list.');
  if (!f.unk && f.offset && !(+f.offset >= 0)) return toast('Miles already on the tires cannot be negative.');
  const mountTo = wheels.filter(p => f['w_' + p] === 'on');
  const busy = v.tires.filter(t => mountTo.includes(t.pos));
  if (busy.length && !confirm(`${busy.length} tire(s) are already on those wheels. Move them to Stored?`)) return;
  busy.forEach(t => setPos(v, t, 'Stored'));
  wheels.forEach(p => {
    const t = { id: uid(), set: setName, brand: f.brand, size: f.size, dot: f.dot, tread: f.tread === '' ? null : Math.max(0, Math.min(20, +f.tread || 0)), psi: f.psi === '' ? null : Math.max(0, Math.min(80, +f.psi || 0)), offset: f.unk ? 0 : +f.offset || 0, unk: !!f.unk, pos: 'Stored', lastPos: p, hist: [] };
    v.tires.push(t);
    if (f['w_' + p] === 'on') setPos(v, t, p);
  });
  save(); render();
}
function copyTire(id) {
  const t = veh().tires.find(x => x.id === id), form = $('#tireform');
  if ([...form.setpick.options].some(o => o.value === t.set)) { form.setpick.value = t.set; form.setcustom.style.display = 'none'; }
  else { form.setpick.value = '__custom'; form.setcustom.value = t.set; form.setcustom.style.display = ''; }
  form.brand.value = t.brand || ''; form.size.value = t.size || ''; form.dot.value = t.dot || '';
  form.offset.value = 0; form.unk.checked = false; form.offset.disabled = false;
  POS.forEach(p => form['w_' + p].value = '');
  $('#addtitle').textContent = 'Add tire (copied from ' + (t.brand || t.set) + ') - pick the wheel';
  $('#addwrap').open = true; $('#addwrap').scrollIntoView({ behavior: 'smooth' });
}
function editOffset(id) {
  const t = veh().tires.find(x => x.id === id);
  const a = prompt('Miles on this tire before using the app. Leave blank if unknown:', t.unk ? '' : t.offset || 0);
  if (a === null) return;
  if (a.trim() !== '' && !(+a >= 0)) return toast('Enter a number of miles, or leave blank if unknown.');
  t.unk = a.trim() === ''; t.offset = t.unk ? 0 : +a || 0; save(); render();
}
const lastPosOf = t => t.hist.length ? t.hist[t.hist.length - 1].pos : (t.lastPos || '');
function setLastPos(id, p) { const t = veh().tires.find(x => x.id === id); t.lastPos = p; save(); render(); }
function retireTire(id) { if (confirm('Retire this tire (flat/worn out/discarded)? Its miles are kept in the history.')) movTire(id, 'Retired'); }

// Swap sets: stores whatever is on the car, then puts each tire of this set back where it was last.
function mountSet(set) { set = decodeURIComponent(set);
  const v = veh(), tires = v.tires.filter(t => t.set === set && t.pos === 'Stored');
  const seenPos = new Set();
  const plan = tires.map(t => ({ t, p: lastPosOf(t) })).filter(x => POS.includes(x.p) && !seenPos.has(x.p) && seenPos.add(x.p));
  if (plan.length < tires.length && !confirm('Some tires have no known last position, or two share the same last position, and will stay stored. Continue?')) return;
  const targets = plan.map(x => x.p);
  v.tires.filter(t => targets.includes(t.pos) && !plan.some(x => x.t === t)).forEach(t => setPos(v, t, 'Stored'));
  plan.forEach(x => setPos(v, x.t, x.p));
  save(); render();
}
function storeSet(set) { set = decodeURIComponent(set); const v = veh(); v.tires.filter(t => t.set === set && POS.includes(t.pos)).forEach(t => setPos(v, t, 'Stored')); save(); render(); }
function movTire(id, pos) {
  const v = veh(), t = v.tires.find(x => x.id === id);
  const other = POS.includes(pos) && v.tires.find(x => x.pos === pos && x.id !== id);
  if (other) {
    if (!confirm(`${POS_NAME[pos]} is occupied by a tire from "${other.set}". Move it to Stored?`)) { render(); return; }
    setPos(v, other, 'Stored');
  }
  setPos(v, t, pos); save(); render();
}
function delTire(id) { if (confirm('Delete this tire and its history?')) { const v = veh(); v.tires = v.tires.filter(t => t.id !== id); save(); render(); } }

const vinRequests = new Map();
async function decodeVin(e) {
  e.preventDefault();
  const v = veh(), vin = new FormData(e.target).get('vin').trim().toUpperCase();
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return toast('VIN must be 17 characters (no I, O or Q).');
  const request = Symbol();
  vinRequests.set(v.id, request);
  try {
    const r = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${vin}?format=json`);
    if (!r.ok) throw new Error('VIN service returned ' + r.status);
    const d = (await r.json()).Results[0];
    if (vinRequests.get(v.id) !== request || !db.vehicles.includes(v)) return;
    if (!d || !d.Make) return toast('VIN not recognized: ' + (d?.ErrorText || 'No vehicle information returned.'));
    const turbo = /^(yes|turbo|turbocharged)$/i.test((d.Turbo || '').trim());
    const eng = [d.DisplacementL && (+d.DisplacementL).toFixed(1) + 'L', d.EngineCylinders && d.EngineCylinders + 'cyl', d.EngineHP && d.EngineHP + 'hp', turbo ? 'Turbo' : ''].filter(Boolean).join(' ');
    if (v.vin !== vin) {
      delete v.miataUSMarket;
      delete v.serviceSchedule;
      delete v.sonicSchedule;
      delete v.sonicMarket;
      delete v.confirm2023Gti;
    }
    v.vin = vin;
    v.info = { year: d.ModelYear, make: d.Make, model: d.Model, trim: d.Trim, engine: eng, fuel: d.FuelTypePrimary, drive: d.DriveType, trans: d.TransmissionStyle, body: d.BodyClass, plant: [d.PlantCity, d.PlantCountry].filter(Boolean).join(', '),
      elec: d.ElectrificationLevel, turbo, gdi: /direct/i.test(d.FuelInjectionType || ''), cyl: d.EngineCylinders };
    v.recalls = null;
    save(); render();
    loadRecalls(v);
  } catch (error) {
    if (vinRequests.get(v.id) === request && db.vehicles.includes(v)) toast('Could not load VIN information: ' + error.message);
  }
}
async function loadRecalls(v = veh()) {
  const i = v.info || {}, vin = v.vin;
  if (!i.make || !i.model || !i.year) return toast('Year, make and model are needed to check recalls. Reload the VIN information.');
  try {
    const u = `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(i.make)}&model=${encodeURIComponent(i.model)}&modelYear=${encodeURIComponent(i.year)}`;
    const response = await fetch(u);
    if (!response.ok) throw new Error('Recall service returned ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data.results)) throw new Error('Unexpected recall service response');
    if (!db.vehicles.includes(v) || v.vin !== vin) return;
    v.recalls = data.results.slice(0, 15);
    save(); render();
  } catch (error) {
    toast('Could not load recalls: ' + error.message);
  }
}
function renameCar() { const n = prompt('New name:', veh().name); if (n) { veh().name = n; save(); render(); } }
function delCar() { if (confirm('Delete this car and ALL its data?')) { (db.deleted ||= {})[db.sel] = Date.now(); db.vehicles = db.vehicles.filter(v => v.id !== db.sel); db.sel = db.vehicles[0]?.id || null; save(); render(); } }

function exportData() {
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' }));
  a.href = url;
  a.download = `garagelog-${today()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function importData(e) {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(t => {
    const d = normalizeDb(JSON.parse(t));
    if (!confirm('Import this backup? It replaces the data on this device and will be backed up to the cloud.')) return;
    db = d; cloudOverwriteNext = true; save(); snapshotVehicles(); render();
  }).catch(() => toast('Invalid backup file.'));
}

try { db = normalizeDb(db); } catch { db = { vehicles: [], sel: null, tab: 'home' }; }
for (const v of db.vehicles) if (!v.ts) v.ts = db.ts || 0;
snapshotVehicles();
render();
syncCloud();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
