'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function loadApp(dbObj, promptVal = 'Track 15x8') {
  const elements = new Map();
  const store = new Map(dbObj ? [['garagelog.db', JSON.stringify(dbObj)]] : []);
  const context = vm.createContext({
    localStorage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, v)
    },
    document: {
      visibilityState: 'visible',
      querySelector(sel) { if (!elements.has(sel)) elements.set(sel, {}); return elements.get(sel); },
      addEventListener() {}
    },
    window: { addEventListener() {}, scrollTo() {} },
    navigator: {},
    location: { protocol: 'file:' },
    confirm: () => true,
    prompt: () => promptVal,
    alert() {},
    setTimeout: () => 0,
    clearTimeout() {}
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), context);
  return {
    run: expr => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, context)),
    raw: expr => vm.runInContext(expr, context)
  };
}

const makeCar = (id, name, info, fitment = {}) => ({
  id, name, odo: 50000, info, logs: [], reminders: [], tires: [], checks: [], fitment
});

test('all 3 cars have cutout + mask WebP assets on disk and render wheels BEHIND body for fender tuck', () => {
  const cars = [
    makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' }, { body: '#a6192e', style: 'six' }),
    makeCar('g', 'GTI', { year: '2023', make: 'VOLKSWAGEN', model: 'Golf GTI' }, { body: '#1d4e79', dia: 18, width: 8, offset: 45, tireW: 225, tireA: 40 }),
    makeCar('s', 'Sonic', { year: '2013', make: 'CHEVROLET', model: 'Sonic', engine: '1.8L', trans: 'Automatic' }, { body: '#d95d14', dia: 16, width: 7, offset: 40, tireW: 205, tireA: 55 })
  ];
  for (const car of cars) {
    const app = loadApp({ sel: car.id, tab: 'tires', experimental: true, ts: 1, vehicles: [car] });
    const a = app.run('BODY_ASSETS.find(x => x.match(veh()))');
    assert.ok(fs.existsSync(path.join(ROOT, a.file)), `missing ${a.file}`);
    assert.ok(fs.existsSync(path.join(ROOT, a.mask)), `missing ${a.mask}`);
    const html = app.run("(pitSection = 'fitment', views.tires(veh()))");
    const wrIdx = html.indexOf('id="fit-wr"');
    const wfIdx = html.indexOf('id="fit-wf"');
    const bodyIdx = html.indexOf('id="fit-body"');
    assert.ok(wrIdx > 0 && wfIdx > wrIdx && bodyIdx > wfIdx, `${car.name}: wheels must render before #fit-body so fenders tuck over tires`);
    assert.match(html, /mix-blend-mode:multiply/);
    assert.ok(html.includes(a.mask), `${car.name}: paint mask missing`);
  }
});

test('stageGeometry keeps tire bottom anchored on ground line when tire diameter changes', () => {
  const app = loadApp();
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' });
  const g15 = app.run(`(() => { const v = ${JSON.stringify(miata)}; const f = { profile: 'coupe', dia: 15, width: 8, offset: 35, tireW: 205, tireA: 50, drop: 0 }; const m = fitMetrics(v, f); return stageGeometry(m.a, m); })()`);
  const g17 = app.run(`(() => { const v = ${JSON.stringify(miata)}; const f = { profile: 'coupe', dia: 17, width: 8, offset: 35, tireW: 215, tireA: 45, drop: 0 }; const m = fitMetrics(v, f); return stageGeometry(m.a, m); })()`);
  // Bottom of tire = wheelTop + wH must stay pinned to groundY
  assert.ok(Math.abs((g15.wheelTop + g15.wH) - g15.groundY) < 0.001);
  assert.ok(Math.abs((g17.wheelTop + g17.wH) - g17.groundY) < 0.001);
  assert.ok(Math.abs(g15.groundY - g17.groundY) < 0.001);
  // Larger tire lifts body upward (negative bodyShiftPct) relative to stock 0 drop
  assert.ok(g17.bodyShiftPct < g15.bodyShiftPct);
});

test('procedural wheel SVG reflects lug count, caliper color, spoke styles, and rim/sidewall ratio', () => {
  const app = loadApp();
  const base = { style: 'six', finish: '#b08d57', caliper: '#f5c518', dia: 15, tireW: 205, tireA: 50 };
  const svg4 = app.run(`buildWheelSvg(${JSON.stringify(base)}, { id: 'f', axle: 'front', lug: 4, rotorMm: 255 })`);
  const svg5 = app.run(`buildWheelSvg(${JSON.stringify({ ...base, dia: 18, tireW: 225, tireA: 40 })}, { id: 'r', axle: 'rear', lug: 5, rotorMm: 310 })`);
  assert.match(svg4, /#f5c518/);
  assert.equal((svg4.match(/fill="#8d96a3"/g) || []).length, 4);
  assert.equal((svg5.match(/fill="#8d96a3"/g) || []).length, 5);
  for (const style of ['five', 'six', 'split5', 'mesh', 'multi', 'dish']) {
    const s = app.run(`buildWheelSvg(${JSON.stringify({ ...base, style })}, { id: '${style}' })`);
    assert.match(s, /<svg viewBox="0 0 200 200"/);
  }
});

test('pinch-weld heights override drop slider and compute rake and inner clearance', () => {
  const app = loadApp();
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' });
  // Miata stockPinchMm = 140. Front 115mm -> 25mm drop, Rear 125mm -> 15mm drop => positive nose-down rake
  const m = app.run(`fitMetrics(${JSON.stringify(miata)}, { profile: 'coupe', dia: 15, width: 8, offset: 35, tireW: 205, tireA: 50, drop: 0, pinchF: 115, pinchR: 125 })`);
  assert.equal(m.dropF, 25);
  assert.equal(m.dropR, 15);
  assert.equal(m.dropAvg, 20);
  assert.ok(m.rakeDeg > 0 && m.rakeDeg < 2);
  assert.equal(m.poke, 30);
  // Inner clearance: stock 6" ET40 = 116.2mm backspace; 8" ET35 = 136.6mm -> -20mm inner clearance
  assert.equal(m.inner, -20);
  assert.equal(Math.round(m.sidewallMm), 103);
});

test('compare stock toggles reference overlay without mutating user fitment', () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' }, { dia: 16, width: 8, offset: 30, drop: 35 });
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata] });
  app.raw("pitSection = 'fitment'; toggleFitCompare()");
  const html = app.run('views.tires(veh())');
  assert.match(html, /Stock reference/);
  assert.match(html, /15x6 ET40/);
  assert.equal(app.run('veh().fitment.dia'), 16);
  assert.equal(app.run('veh().fitment.drop'), 35);
});

test('fitment presets save, load, delete, and normalize cleanly', () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' }, { dia: 15, width: 8, offset: 35, style: 'six', drop: 25 });
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata] }, 'Summer 15x8');
  app.raw('saveFitPreset()');
  assert.equal(app.run('veh().fitmentPresets.length'), 1);
  const pid = app.run('veh().fitmentPresets[0].id');
  app.raw("saveFit('dia', 17)");
  assert.equal(app.run('veh().fitment.dia'), 17);
  app.raw(`loadFitPreset('${pid}')`);
  assert.equal(app.run('veh().fitment.dia'), 15);
  assert.equal(app.run('veh().fitment.style'), 'six');
  app.raw(`delFitPreset('${pid}')`);
  assert.equal(app.run('veh().fitmentPresets.length'), 0);
});

test('photo wheel is default mode, maps styles to photo assets (dish stays procedural), and tints finishes', () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' });
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata] });
  // Photo wheel is default; explicit proc survives normalize
  assert.equal(app.run('veh().fitment.wheelMode'), 'photo');
  assert.equal(app.run("normalizeDb({ vehicles: [{ id: 'x', fitment: { wheelMode: 'proc' } }] }).vehicles[0].fitment.wheelMode"), 'proc');
  // Style -> asset mapping
  const expected = {
    six: 'assets/wheel-6spoke-bronze.webp',
    split5: 'assets/wheel-split5-bronze.webp',
    five: 'assets/wheel-5spoke-silver.webp',
    mesh: 'assets/wheel-mesh-gunmetal.webp',
    multi: 'assets/wheel-multi-white.webp',
    dish: null
  };
  for (const [style, file] of Object.entries(expected)) {
    assert.equal(app.run(`wheelAssetFor({ style: '${style}' })`), file);
  }
  // Finish filter: native finish -> 'none', alternate finish -> CSS filter
  assert.equal(app.run("wheelFinishFilter('six', '#b08d57')"), 'none');
  assert.equal(app.run("wheelFinishFilter('five', '#c0c6ce')"), 'none');
  assert.equal(app.run("wheelFinishFilter('mesh', '#4a5058')"), 'none');
  assert.equal(app.run("wheelFinishFilter('multi', '#f2f2f2')"), 'none');
  assert.match(app.run("wheelFinishFilter('six', '#15181d')"), /brightness\(/);
  assert.match(app.run("wheelFinishFilter('five', '#b08d57')"), /sepia\(/);
  assert.equal(app.run("wheelFinishFilter('dish', '#15181d')"), 'none');
  // Dish stays procedural SVG even when wheelMode is photo
  app.raw("pitSection = 'fitment'; saveFit('style', 'dish')");
  const dishHtml = app.run('views.tires(veh())');
  assert.match(dishHtml, /id="fit-wr"[^>]*><svg viewBox="0 0 200 200"/);
});

test('3-layer wheel stack renders separate rotor asset + tinted caliper-only-white.webp behind photo wheel', () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' }, { style: 'six', wheelMode: 'photo', caliper: '#f5c518' });
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata] });
  const html = app.run("(pitSection = 'fitment', views.tires(veh()))");
  const wrStart = html.indexOf('id="fit-wr"');
  const wfStart = html.indexOf('id="fit-wf"');
  const bodyStart = html.indexOf('id="fit-body"');
  const wrBlock = html.slice(wrStart, wfStart);
  const wfBlock = html.slice(wfStart, bodyStart);

  // Optional asset list warms all 3 rotor variants + caliper-only-white.webp under assets/ (no combined caliper-white.webp)
  const opt = app.run('OPTIONAL_FITMENT_ASSETS');
  assert.ok(opt.includes('assets/rotor.webp'));
  assert.ok(opt.includes('assets/rotor-slotted.webp'));
  assert.ok(opt.includes('assets/rotor-blank.webp'));
  assert.ok(opt.includes('assets/caliper-only-white.webp'));
  assert.ok(!opt.includes('assets/caliper-white.webp'));
  assert.doesNotMatch(html, /caliper-white\.webp/);

  // Exact back-to-front 3-layer stack in both rear and front wheels: rotor -> caliper -> wheel photo
  // Miata defaults to slotted rotors (assets/rotor-slotted.webp)
  for (const [label, block] of [['rear', wrBlock], ['front', wfBlock]]) {
    const rotIdx = block.indexOf('assets/rotor-slotted.webp');
    const calIdx = block.indexOf('assets/caliper-only-white.webp');
    const whlIdx = block.indexOf('assets/wheel-6spoke-bronze.webp');
    assert.ok(rotIdx > 0 && calIdx > rotIdx && whlIdx > calIdx, `${label}: expected rotor < caliper < wheel order`);
    // Rotor layer has NO tint overlay, NO multiply blend, and NO mirror transform
    const rotorSection = block.slice(block.indexOf('class="fit-rotor"'), block.indexOf('class="fit-cal"'));
    assert.match(rotorSection, /src="assets\/rotor-slotted\.webp"/);
    assert.doesNotMatch(rotorSection, /mix-blend-mode:multiply/);
    assert.doesNotMatch(rotorSection, /#f5c518/);
    assert.doesNotMatch(rotorSection, /scaleX\(-1\)/);
    // Caliper layer is isolated and tints ONLY assets/caliper-only-white.webp via multiply + mask (no clip-path hack)
    const calSection = block.slice(block.indexOf('class="fit-cal"'), whlIdx);
    assert.match(calSection, /isolation:isolate/);
    assert.match(calSection, /background:#f5c518;mix-blend-mode:multiply/);
    assert.match(calSection, /mask-image:url\(assets\/caliper-only-white\.webp\)/);
    assert.match(calSection, /-webkit-mask-image:url\(assets\/caliper-only-white\.webp\)/);
    assert.doesNotMatch(calSection, /clip-path:/);
  }

  // Front trailing (mirrored scaleX(-1) on caliper only), rear leading (unmirrored)
  assert.equal(app.run("caliperMirrorFor('front')"), true);
  assert.equal(app.run("caliperMirrorFor('rear')"), false);
  const wfCal = wfBlock.slice(wfBlock.indexOf('class="fit-cal"'), wfBlock.indexOf('assets/wheel-6spoke-bronze.webp'));
  const wrCal = wrBlock.slice(wrBlock.indexOf('class="fit-cal"'), wrBlock.indexOf('assets/wheel-6spoke-bronze.webp'));
  assert.match(wfCal, /transform:scaleX\(-1\)/);
  assert.doesNotMatch(wrCal, /transform:scaleX\(-1\)/);

  // White/silver caliper (#e8e8e8) skips tint overlay cleanly
  app.raw("saveFit('caliper', '#e8e8e8')");
  const whiteHtml = app.run('views.tires(veh())');
  assert.match(whiteHtml, /class="fit-cal-tint"[^>]*background:transparent;mix-blend-mode:multiply;opacity:0;/);

  // Rotor sizing scales proportionally with rotorMm / tireDiaMm and live previewFit resizes .fit-brake
  const rMiata = app.run("rotorSizePct({ dia: 15, tireW: 205, tireA: 50 }, 255)");
  const rGti = app.run("rotorSizePct({ dia: 18, tireW: 225, tireA: 40 }, 340)");
  assert.ok(rMiata >= 48 && rMiata <= 54, `expected Miata rotor % ~50.5, got ${rMiata}`);
  assert.ok(rGti > rMiata && rGti <= 68, `expected GTI rotor % > Miata, got ${rGti}`);
  const resized = app.run(`(() => {
    const brake = { style: {} };
    const wEl = { style: {}, querySelector: sel => sel === '.fit-brake' ? brake : null };
    const orig = document.querySelector;
    document.querySelector = sel => sel === '#fit-wf' ? wEl : orig.call(document, sel);
    previewFit('dia', 17, '″');
    document.querySelector = orig;
    return brake.style;
  })()`);
  assert.ok(resized.width && resized.width.endsWith('%') && resized.height === resized.width);
  assert.ok(resized.left && resized.left === resized.top);
});

test('BODY_ASSETS calibration matches wheelbase/arch proportions and Miata defaults to reference setup', () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' });
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata] });
  // Default Miata fitment replicates Josue's car
  const f = app.run('veh().fitment');
  assert.equal(f.dia, 15);
  assert.equal(f.width, 7.5);
  assert.equal(f.offset, 35);
  assert.equal(f.tireW, 205);
  assert.equal(f.tireA, 50);
  assert.equal(f.style, 'six');
  assert.equal(f.wheelMode, 'photo');
  assert.equal(f.rotorStyle, 'slotted');
  assert.equal(f.finish, '#b08d57');
  assert.equal(f.drop, 30);

  // Built-in default preset restores reference setup cleanly without polluting user presets
  app.raw("saveFit('dia', 17); saveFit('drop', 0); saveFit('style', 'mesh'); saveFit('rotorStyle', 'drilled')");
  assert.equal(app.run('veh().fitment.dia'), 17);
  assert.equal(app.run('veh().fitment.rotorStyle'), 'drilled');
  app.raw("loadDefaultFitPreset('miata-ref')");
  assert.equal(app.run('veh().fitment.dia'), 15);
  assert.equal(app.run('veh().fitment.width'), 7.5);
  assert.equal(app.run('veh().fitment.style'), 'six');
  assert.equal(app.run('veh().fitment.rotorStyle'), 'slotted');
  assert.equal(app.run('veh().fitment.drop'), 30);
  assert.equal(app.run('veh().fitmentPresets.length'), 0);

  // Verify calibrated wheel diameter %, arch centers, dimensions, and baseColor for all 3 cars
  const assets = app.run('BODY_ASSETS.map(a => ({ file: a.file, baseColor: a.baseColor, rear: a.rear, front: a.front, dia: a.dia, cy: a.cy, len: a.len, wb: a.wb }))');
  const byFile = Object.fromEntries(assets.map(a => [a.file, a]));
  assert.ok(byFile['assets/body-miata.webp'].dia >= 15.3 && byFile['assets/body-miata.webp'].dia <= 16.0);
  assert.ok(byFile['assets/body-gti.webp'].dia >= 13.9 && byFile['assets/body-gti.webp'].dia <= 14.5);
  assert.ok(byFile['assets/body-sonic.webp'].dia >= 12.4 && byFile['assets/body-sonic.webp'].dia <= 13.2);
  assert.ok(byFile['assets/body-sonic.webp'].rear >= 26.2 && byFile['assets/body-sonic.webp'].rear <= 27.0);
  assert.ok(byFile['assets/body-sonic.webp'].front >= 76.3 && byFile['assets/body-sonic.webp'].front <= 77.1);
  assert.equal(byFile['assets/body-sonic.webp'].baseColor, '#1d4e6e');
  assert.equal(byFile['assets/body-sonic.webp'].len, 4397);
  assert.equal(byFile['assets/body-miata.webp'].wb, 2265);
  assert.equal(byFile['assets/body-gti.webp'].wb, 2631);
  assert.equal(byFile['assets/body-sonic.webp'].wb, 2525);

  // Sonic Blue Topaz (#1d4e6e) matches baseColor so native sedan photo renders untinted
  const sonic = makeCar('s', 'Sonic', { year: '2013', make: 'CHEVROLET', model: 'Sonic', engine: '1.8L', trans: 'Automatic' }, { body: '#1d4e6e' });
  const sonicApp = loadApp({ sel: 's', tab: 'tires', experimental: true, ts: 1, vehicles: [sonic] });
  const sonicHtml = sonicApp.run("(pitSection = 'fitment', views.tires(veh()))");
  assert.match(sonicHtml, /id="fit-paint"[^>]*background:transparent;mix-blend-mode:multiply;opacity:0;/);
});

test('graceful onerror fallbacks render independent procedural rotor, caliper, and wheel SVGs when assets are missing', () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' }, { style: 'five', wheelMode: 'photo', caliper: '#1f6fd7' });
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata] });
  // Rotor fallback: metallic rotor SVG only (unaffected by caliper color)
  const rotSvg = app.run(`(() => { const p = { innerHTML: '' }; rotorImgFallback({ parentElement: p }, 'front'); return p.innerHTML; })()`);
  assert.match(rotSvg, /<svg viewBox="0 0 200 200"/);
  assert.match(rotSvg, /rot-front-rot/);
  assert.doesNotMatch(rotSvg, /#1f6fd7/);
  assert.doesNotMatch(rotSvg, /<path /);
  // Caliper fallback: clears mirror transform and renders caliper-only SVG in selected color
  const calFront = app.run(`(() => { const p = { style: { transform: 'scaleX(-1)' }, innerHTML: '' }; caliperImgFallback({ parentElement: p }, 'front'); return { tf: p.style.transform, html: p.innerHTML }; })()`);
  assert.equal(calFront.tf, '');
  assert.match(calFront.html, /<svg viewBox="0 0 200 200"/);
  assert.match(calFront.html, /#1f6fd7/);
  assert.doesNotMatch(calFront.html, /<circle /);
  const calRear = app.run(`(() => { const p = { style: { transform: '' }, innerHTML: '' }; caliperImgFallback({ parentElement: p }, 'rear'); return p.innerHTML; })()`);
  assert.match(calRear, /cal-rear-cal/);
  // Front caliper sits on left (trailing, x < 100); rear sits on right (leading, x > 100)
  const frontStartX = Number(calFront.html.match(/<path d="M([0-9.]+),/)[1]);
  const rearStartX = Number(calRear.match(/<path d="M([0-9.]+),/)[1]);
  assert.ok(frontStartX < 100, `expected front trailing caliper x < 100, got ${frontStartX}`);
  assert.ok(rearStartX > 100, `expected rear leading caliper x > 100, got ${rearStartX}`);
  // Wheel fallback: complete procedural wheel SVG
  const whlHtml = app.run(`(() => { const p = { id: 'fit-wf', innerHTML: '' }; wheelImgFallback({ parentElement: p }, 'front'); return p.innerHTML; })()`);
  assert.match(whlHtml, /<svg viewBox="0 0 200 200"/);
  assert.match(whlHtml, /#1f6fd7/);
});

test('rotor style selector swaps assets, persists per car with normalizeDb defaults, and updates procedural fallback', () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' });
  const gti = makeCar('g', 'GTI', { year: '2023', make: 'VOLKSWAGEN', model: 'Golf GTI' });
  const sonic = makeCar('s', 'Sonic', { year: '2013', make: 'CHEVROLET', model: 'Sonic', engine: '1.8L', trans: 'Automatic' });
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata, gti, sonic] });

  // Defaults: 2001 Miata -> 'slotted', all other cars -> 'blank'
  assert.equal(app.run("db.vehicles.find(v => v.id === 'm').fitment.rotorStyle"), 'slotted');
  assert.equal(app.run("db.vehicles.find(v => v.id === 'g').fitment.rotorStyle"), 'blank');
  assert.equal(app.run("db.vehicles.find(v => v.id === 's').fitment.rotorStyle"), 'blank');

  // normalizeDb validation: preserves valid styles and sanitizes invalid/missing values
  assert.equal(app.run("normalizeDb({ vehicles: [{ id: 'm', info: { year: '2001', make: 'MAZDA', model: 'MX-5' }, fitment: { rotorStyle: 'bogus' } }] }).vehicles[0].fitment.rotorStyle"), 'slotted');
  assert.equal(app.run("normalizeDb({ vehicles: [{ id: 'm', info: { year: '2001', make: 'MAZDA', model: 'MX-5' }, fitment: { rotorStyle: 'blank' } }] }).vehicles[0].fitment.rotorStyle"), 'blank');
  assert.equal(app.run("normalizeDb({ vehicles: [{ id: 'x', fitment: { rotorStyle: 'bogus' } }] }).vehicles[0].fitment.rotorStyle"), 'blank');
  assert.equal(app.run("normalizeDb({ vehicles: [{ id: 'x', fitment: { rotorStyle: 'drilled' } }] }).vehicles[0].fitment.rotorStyle"), 'drilled');
  assert.equal(app.run("normalizeDb({ vehicles: [{ id: 'x', fitment: { rotorStyle: 'slotted' } }] }).vehicles[0].fitment.rotorStyle"), 'slotted');

  // Asset mapping by rotor style
  assert.equal(app.run("rotorAssetFor({ rotorStyle: 'blank' })"), 'assets/rotor-blank.webp');
  assert.equal(app.run("rotorAssetFor({ rotorStyle: 'slotted' })"), 'assets/rotor-slotted.webp');
  assert.equal(app.run("rotorAssetFor({ rotorStyle: 'drilled' })"), 'assets/rotor.webp');
  assert.equal(app.run("rotorAssetFor({ rotorStyle: 'unknown' })"), 'assets/rotor-blank.webp');

  // Fitment UI shows Blank / Slotted / Drilled chips with active chip and swaps rendered rotor layer src
  app.raw("pitSection = 'fitment'");
  for (const [style, label, file] of [['slotted', 'Slotted', 'assets/rotor-slotted.webp'], ['blank', 'Blank', 'assets/rotor-blank.webp'], ['drilled', 'Drilled', 'assets/rotor.webp']]) {
    app.raw(`saveFit('rotorStyle', '${style}')`);
    const html = app.run('views.tires(veh())');
    assert.match(html, new RegExp(`class="chip on" onclick="saveFit\\('rotorStyle','${style}'\\)">${label}<\\/button>`));
    const rotorImgs = html.match(/class="fit-rotor"[^>]*>\s*<img src="([^"]+)"/g) || [];
    assert.equal(rotorImgs.length, 2, `${style}: expected 2 rotor layers (rear + front)`);
    for (const tag of rotorImgs) assert.ok(tag.includes(`src="${file}"`), `${style}: expected ${file} in ${tag}`);
  }

  // Invalid saveFit value is ignored without corrupting state
  app.raw("saveFit('rotorStyle', 'invalid')");
  assert.equal(app.run('veh().fitment.rotorStyle'), 'drilled');

  // Persisted independently per car and round-tripped through localStorage + normalizeDb
  app.raw("db.sel = 'g'; saveFit('rotorStyle', 'slotted')");
  const saved = JSON.parse(app.run("localStorage.getItem('garagelog.db')"));
  const reloaded = loadApp(saved);
  assert.equal(reloaded.run("db.vehicles.find(v => v.id === 'm').fitment.rotorStyle"), 'drilled');
  assert.equal(reloaded.run("db.vehicles.find(v => v.id === 'g').fitment.rotorStyle"), 'slotted');
  assert.equal(reloaded.run("db.vehicles.find(v => v.id === 's').fitment.rotorStyle"), 'blank');

  // Presets persist and restore rotorStyle
  app.raw("db.sel = 'm'; saveFit('rotorStyle', 'slotted'); saveFitPreset(); saveFit('rotorStyle', 'blank')");
  assert.equal(app.run('veh().fitment.rotorStyle'), 'blank');
  const pid = app.run('veh().fitmentPresets[0].id');
  app.raw(`loadFitPreset('${pid}')`);
  assert.equal(app.run('veh().fitment.rotorStyle'), 'slotted');

  // Procedural rotor onerror fallback reflects blank / slotted / drilled styles
  app.raw("saveFit('rotorStyle', 'blank')");
  const blankSvg = app.run(`(() => { const p = { innerHTML: '' }; rotorImgFallback({ parentElement: p }, 'front'); return p.innerHTML; })()`);
  assert.doesNotMatch(blankSvg, /<line /);
  assert.equal((blankSvg.match(/<circle /g) || []).length, 2);

  app.raw("saveFit('rotorStyle', 'slotted')");
  const slottedSvg = app.run(`(() => { const p = { innerHTML: '' }; rotorImgFallback({ parentElement: p }, 'front'); return p.innerHTML; })()`);
  assert.equal((slottedSvg.match(/<line /g) || []).length, 6);
  assert.equal((slottedSvg.match(/<circle /g) || []).length, 2);

  app.raw("saveFit('rotorStyle', 'drilled')");
  const drilledSvg = app.run(`(() => { const p = { innerHTML: '' }; rotorImgFallback({ parentElement: p }, 'front'); return p.innerHTML; })()`);
  assert.doesNotMatch(drilledSvg, /<line /);
  assert.equal((drilledSvg.match(/<circle /g) || []).length, 20);
});
