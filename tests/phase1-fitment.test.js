'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function loadApp(dbObj, { promptVal = 'Track 15x8', preloadAssets = true } = {}) {
  const elements = new Map();
  const store = new Map(dbObj ? [['garagelog.db', JSON.stringify(dbObj)]] : []);
  const scripts = [];
  const winListeners = {};
  const head = {
    appendChild(el) {
      el.parentNode = head;
      scripts.push(el);
      return el;
    },
    removeChild(el) { el.parentNode = null; }
  };
  const context = vm.createContext({
    localStorage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, v)
    },
    document: {
      visibilityState: 'visible',
      head,
      createElement(tag) { return { tagName: tag.toUpperCase(), dataset: {}, style: {} }; },
      querySelector(sel) { if (!elements.has(sel)) elements.set(sel, {}); return elements.get(sel); },
      addEventListener() {}
    },
    window: {
      addEventListener(ev, fn) { (winListeners[ev] ||= []).push(fn); },
      scrollTo() {}
    },
    navigator: {},
    location: { protocol: 'file:' },
    confirm: () => true,
    prompt: () => promptVal,
    alert() {},
    setTimeout: () => 0,
    clearTimeout() {}
  });
  if (preloadAssets) {
    for (const f of fs.readdirSync(path.join(ROOT, 'assets')).filter(f => f.endsWith('.js'))) {
      vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets', f), 'utf8'), context);
    }
  }
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), context);
  const flushScripts = async ({ fail = [] } = {}) => {
    const failSet = new Set(fail);
    const batch = scripts.splice(0, scripts.length);
    for (const s of batch) {
      const name = s.dataset?.glAsset || path.basename(s.src, '.js');
      if (failSet.has(name) || failSet.has(s.src)) {
        if (s.onerror) s.onerror();
      } else {
        vm.runInContext(fs.readFileSync(path.join(ROOT, s.src), 'utf8'), context);
        if (s.onload) s.onload();
      }
    }
    await new Promise(r => setImmediate(r));
    return batch;
  };
  return {
    run: expr => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, context)),
    raw: expr => vm.runInContext(expr, context),
    scripts,
    elements,
    winListeners,
    flushScripts
  };
}

const makeCar = (id, name, info, fitment = {}) => ({
  id, name, odo: 50000, info, logs: [], reminders: [], tires: [], checks: [], fitment
});

test('all 3 cars have cutout + mask .js asset modules on disk and render wheels BEHIND body for fender tuck', () => {
  const cars = [
    makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' }, { body: '#a6192e', style: 'six' }),
    makeCar('g', 'GTI', { year: '2023', make: 'VOLKSWAGEN', model: 'Golf GTI' }, { body: '#1d4e79', dia: 18, width: 8, offset: 45, tireW: 225, tireA: 40 }),
    makeCar('s', 'Sonic', { year: '2013', make: 'CHEVROLET', model: 'Sonic', engine: '1.8L', trans: 'Automatic' }, { body: '#d95d14', dia: 16, width: 7, offset: 40, tireW: 205, tireA: 55 })
  ];
  for (const car of cars) {
    const app = loadApp({ sel: car.id, tab: 'tires', experimental: true, ts: 1, vehicles: [car] });
    const a = app.run('BODY_ASSETS.find(x => x.match(veh()))');
    assert.ok(fs.existsSync(path.join(ROOT, 'assets', a.asset + '.js')), `missing assets/${a.asset}.js`);
    assert.ok(fs.existsSync(path.join(ROOT, 'assets', a.mask + '.js')), `missing assets/${a.mask}.js`);
    const bodyUri = app.run(`window.GL_ASSETS[${JSON.stringify(a.asset)}]`);
    const maskUri = app.run(`window.GL_ASSETS[${JSON.stringify(a.mask)}]`);
    assert.ok(bodyUri.startsWith('data:image/webp;base64,'));
    assert.ok(maskUri.startsWith('data:image/webp;base64,'));
    const html = app.run("(pitSection = 'fitment', views.tires(veh()))");
    const wrIdx = html.indexOf('id="fit-wr"');
    const wfIdx = html.indexOf('id="fit-wf"');
    const bodyIdx = html.indexOf('id="fit-body"');
    assert.ok(wrIdx > 0 && wfIdx > wrIdx && bodyIdx > wfIdx, `${car.name}: wheels must render before #fit-body so fenders tuck over tires`);
    assert.match(html, /mix-blend-mode:multiply/);
    assert.ok(html.includes(bodyUri), `${car.name}: body data URI missing`);
    assert.ok(html.includes(maskUri), `${car.name}: paint mask data URI missing`);
    assert.doesNotMatch(html, /assets\/[^"']*\.webp/);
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
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata] }, { promptVal: 'Summer 15x8' });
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
  // Style -> asset key mapping
  const expected = {
    six: 'wheel-6spoke-bronze',
    split5: 'wheel-split5-bronze',
    five: 'wheel-5spoke-silver',
    mesh: 'wheel-mesh-gunmetal',
    multi: 'wheel-multi-white',
    dish: null
  };
  for (const [style, asset] of Object.entries(expected)) {
    assert.equal(app.run(`wheelAssetFor({ style: '${style}' })`), asset);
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

test('3-layer wheel stack renders separate rotor + tinted caliper GL_ASSETS data URIs behind photo wheel', () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' }, { style: 'six', wheelMode: 'photo', caliper: '#f5c518' });
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata] });
  const html = app.run("(pitSection = 'fitment', views.tires(veh()))");
  const wrStart = html.indexOf('id="fit-wr"');
  const wfStart = html.indexOf('id="fit-wf"');
  const bodyStart = html.indexOf('id="fit-body"');
  const wrBlock = html.slice(wrStart, wfStart);
  const wfBlock = html.slice(wfStart, bodyStart);

  const rotorUri = app.run("window.GL_ASSETS['rotor-slotted']");
  const calUri = app.run("window.GL_ASSETS['caliper-only-white']");
  const whlUri = app.run("window.GL_ASSETS['wheel-6spoke-bronze']");
  assert.ok(rotorUri.startsWith('data:image/webp;base64,'));
  assert.ok(calUri.startsWith('data:image/webp;base64,'));
  assert.ok(whlUri.startsWith('data:image/webp;base64,'));
  assert.doesNotMatch(html, /caliper-white/);
  assert.doesNotMatch(html, /assets\/[^"']*\.webp/);

  // Exact back-to-front 3-layer stack in both rear and front wheels: rotor -> caliper -> wheel photo
  // Miata defaults to slotted rotors (rotor-slotted)
  for (const [label, block] of [['rear', wrBlock], ['front', wfBlock]]) {
    const rotIdx = block.indexOf(rotorUri);
    const calIdx = block.indexOf(calUri);
    const whlIdx = block.indexOf(whlUri);
    assert.ok(rotIdx > 0 && calIdx > rotIdx && whlIdx > calIdx, `${label}: expected rotor < caliper < wheel order`);
    // Rotor layer has NO tint overlay, NO multiply blend, and NO mirror transform
    const rotorSection = block.slice(block.indexOf('class="fit-rotor"'), block.indexOf('class="fit-cal"'));
    assert.ok(rotorSection.includes(`src="${rotorUri}"`));
    assert.doesNotMatch(rotorSection, /mix-blend-mode:multiply/);
    assert.doesNotMatch(rotorSection, /#f5c518/);
    assert.doesNotMatch(rotorSection, /scaleX\(-1\)/);
    // Caliper layer is isolated and tints ONLY caliper-only-white via multiply + mask (no clip-path hack)
    const calSection = block.slice(block.indexOf('class="fit-cal"'), whlIdx);
    assert.match(calSection, /isolation:isolate/);
    assert.match(calSection, /background:#f5c518;mix-blend-mode:multiply/);
    assert.ok(calSection.includes(`mask-image:url('${calUri}')`));
    assert.ok(calSection.includes(`-webkit-mask-image:url('${calUri}')`));
    assert.doesNotMatch(calSection, /clip-path:/);
  }

  // Front trailing (mirrored scaleX(-1) on caliper only), rear leading (unmirrored)
  assert.equal(app.run("caliperMirrorFor('front')"), true);
  assert.equal(app.run("caliperMirrorFor('rear')"), false);
  const wfCal = wfBlock.slice(wfBlock.indexOf('class="fit-cal"'), wfBlock.indexOf(whlUri));
  const wrCal = wrBlock.slice(wrBlock.indexOf('class="fit-cal"'), wrBlock.indexOf(whlUri));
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
  const assets = app.run('BODY_ASSETS.map(a => ({ asset: a.asset, baseColor: a.baseColor, rear: a.rear, front: a.front, dia: a.dia, cy: a.cy, len: a.len, wb: a.wb }))');
  const byAsset = Object.fromEntries(assets.map(a => [a.asset, a]));
  assert.ok(byAsset['body-miata'].dia >= 15.3 && byAsset['body-miata'].dia <= 16.0);
  assert.ok(byAsset['body-gti'].dia >= 13.9 && byAsset['body-gti'].dia <= 14.5);
  assert.ok(byAsset['body-sonic'].dia >= 12.4 && byAsset['body-sonic'].dia <= 13.2);
  assert.ok(byAsset['body-sonic'].rear >= 26.2 && byAsset['body-sonic'].rear <= 27.0);
  assert.ok(byAsset['body-sonic'].front >= 76.3 && byAsset['body-sonic'].front <= 77.1);
  assert.equal(byAsset['body-sonic'].baseColor, '#1d4e6e');
  assert.equal(byAsset['body-sonic'].len, 4397);
  assert.equal(byAsset['body-miata'].wb, 2265);
  assert.equal(byAsset['body-gti'].wb, 2631);
  assert.equal(byAsset['body-sonic'].wb, 2525);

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
  // Body fallback: procedural vector car SVG
  const bodyHtml = app.run(`(() => { const stage = { innerHTML: '' }; bodyImgFallback({ parentElement: { parentElement: stage } }); return stage.innerHTML; })()`);
  assert.match(bodyHtml, /id="fit-svg-wrap"/);
  assert.match(bodyHtml, /<svg viewBox="0 0 800 280"/);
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
  assert.equal(app.run("rotorAssetFor({ rotorStyle: 'blank' })"), 'rotor-blank');
  assert.equal(app.run("rotorAssetFor({ rotorStyle: 'slotted' })"), 'rotor-slotted');
  assert.equal(app.run("rotorAssetFor({ rotorStyle: 'drilled' })"), 'rotor');
  assert.equal(app.run("rotorAssetFor({ rotorStyle: 'unknown' })"), 'rotor-blank');

  // Fitment UI shows Blank / Slotted / Drilled chips with active chip and swaps rendered rotor layer data URI
  app.raw("pitSection = 'fitment'");
  for (const [style, label, key] of [['slotted', 'Slotted', 'rotor-slotted'], ['blank', 'Blank', 'rotor-blank'], ['drilled', 'Drilled', 'rotor']]) {
    app.raw(`saveFit('rotorStyle', '${style}')`);
    const html = app.run('views.tires(veh())');
    const uri = app.run(`window.GL_ASSETS[${JSON.stringify(key)}]`);
    assert.match(html, new RegExp(`class="chip on" onclick="saveFit\\('rotorStyle','${style}'\\)">${label}<\\/button>`));
    const rotorImgs = html.match(/class="fit-rotor"[^>]*>\s*<img src="([^"]+)"/g) || [];
    assert.equal(rotorImgs.length, 2, `${style}: expected 2 rotor layers (rear + front)`);
    for (const tag of rotorImgs) assert.ok(tag.includes(`src="${uri}"`), `${style}: expected ${key} data URI`);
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

test('lazy loader injects no scripts on initial load/experimental-off, loads only needed modules when Fitment opens, caches, and re-renders', async () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' });
  const gti = makeCar('g', 'GTI', { year: '2023', make: 'VOLKSWAGEN', model: 'Golf GTI' });
  const generic = makeCar('o', 'Outback', { year: '2018', make: 'SUBARU', model: 'Outback' });
  const app = loadApp({ sel: 'm', tab: 'home', experimental: false, ts: 1, vehicles: [miata, gti, generic] }, { preloadAssets: false });

  // Initial page load + Experimental off: zero scripts injected
  assert.equal(app.scripts.length, 0);
  // Turning Experimental on while on Home does NOT eagerly load or warm asset modules
  app.raw('setExperimental(true)');
  assert.equal(app.scripts.length, 0);
  // Navigating to Pit Stop (Tires / Brakes) still loads zero asset scripts
  app.raw("go('tires')");
  assert.equal(app.scripts.length, 0);
  app.raw("setPit('brakes')");
  assert.equal(app.scripts.length, 0);

  // Opening Fitment injects ONLY the 5 modules needed for Miata's active setup
  app.raw("setPit('fitment')");
  assert.deepEqual(
    app.scripts.map(s => s.src).sort(),
    [
      'assets/body-miata.js',
      'assets/caliper-only-white.js',
      'assets/mask-miata.js',
      'assets/rotor-slotted.js',
      'assets/wheel-6spoke-bronze.js'
    ]
  );
  // Before scripts resolve, stage renders loading placeholder (no broken img or .webp URL)
  const mainEl = app.elements.get('#main');
  assert.match(mainEl.innerHTML, /data-fit-loading="1"/);
  assert.doesNotMatch(mainEl.innerHTML, /\.webp/);

  // Executing injected scripts populates window.GL_ASSETS and triggers automatic re-render
  await app.flushScripts();
  const cachedKeys = Object.keys(app.run('window.GL_ASSETS')).sort();
  assert.deepEqual(cachedKeys, ['body-miata', 'caliper-only-white', 'mask-miata', 'rotor-slotted', 'wheel-6spoke-bronze']);
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['body-miata']")));
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['mask-miata']")));
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['wheel-6spoke-bronze']")));
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['rotor-slotted']")));
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['caliper-only-white']")));

  // Re-opening Fitment reuses cached GL_ASSETS with zero additional script injections
  app.raw("setPit('brakes'); setPit('fitment')");
  assert.equal(app.scripts.length, 0);

  // Switching wheel style injects ONLY the newly needed wheel module
  app.raw("saveFit('style', 'five')");
  assert.deepEqual(app.scripts.map(s => s.src), ['assets/wheel-5spoke-silver.js']);
  await app.flushScripts();
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['wheel-5spoke-silver']")));

  // Switching rotor style injects ONLY the newly needed rotor module
  app.raw("saveFit('rotorStyle', 'drilled')");
  assert.deepEqual(app.scripts.map(s => s.src), ['assets/rotor.js']);
  await app.flushScripts();
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['rotor']")));

  // Switching to procedural wheel or dish loads zero extra wheel/brake scripts
  app.raw("saveFit('style', 'dish')");
  assert.equal(app.scripts.length, 0);

  // Switching to GTI loads only GTI's missing modules (body-gti, mask-gti, wheel-split5-bronze, rotor-blank; caliper already cached)
  app.raw("pickCar('g')");
  assert.deepEqual(
    app.scripts.map(s => s.src).sort(),
    ['assets/body-gti.js', 'assets/mask-gti.js', 'assets/rotor-blank.js', 'assets/wheel-split5-bronze.js']
  );
  await app.flushScripts();
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['body-gti']")));

  // Switching to a generic car (no BODY_ASSETS match) loads zero scripts
  app.raw("pickCar('o')");
  assert.equal(app.scripts.length, 0);
});

test('lazy loader deduplicates concurrent loads, falls back to procedural SVGs on module failure, and retries on online', async () => {
  const miata = makeCar('m', 'Miata', { year: '2001', make: 'MAZDA', model: 'MX-5' });
  const gti = makeCar('g', 'GTI', { year: '2023', make: 'VOLKSWAGEN', model: 'Golf GTI' });
  const app = loadApp({ sel: 'm', tab: 'tires', experimental: true, ts: 1, vehicles: [miata, gti] }, { preloadAssets: false });

  // Deduplication: two concurrent calls for the same asset inject only one <script>
  const p1 = app.raw("loadAssetModule('rotor')");
  const p2 = app.raw("loadAssetModule('rotor')");
  assert.equal(app.scripts.length, 1);
  await app.flushScripts();
  const [u1, u2] = await Promise.all([p1, p2]);
  assert.ok(u1 && u1 === u2 && u1.startsWith('data:image/webp;base64,'));

  // Partial failure: wheel + rotor-slotted + caliper fail while body + mask succeed -> procedural wheel fallback, no retry loop
  app.raw("setPit('fitment')");
  await app.flushScripts({ fail: ['wheel-6spoke-bronze', 'rotor-slotted', 'caliper-only-white'] });
  const mainEl = app.elements.get('#main');
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['body-miata']")));
  assert.match(mainEl.innerHTML, /id="fit-wr"[^>]*><svg viewBox="0 0 200 200"/);
  assert.equal(app.scripts.length, 0, 'failed modules must not trigger infinite retry loop');

  // Wheel loads while rotor & caliper fail -> photo wheel + procedural rotor & caliper SVGs in 3-layer stack
  app.raw("saveFit('style', 'five')");
  await app.flushScripts();
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['wheel-5spoke-silver']")));
  assert.match(mainEl.innerHTML, /class="fit-rotor"[^>]*><svg viewBox="0 0 200 200"/);
  assert.match(mainEl.innerHTML, /class="fit-cal"[^>]*><svg viewBox="0 0 200 200"/);

  // Body module failure: falls back cleanly to procedural vector car SVG
  app.raw("pickCar('g')");
  await app.flushScripts({ fail: ['body-gti', 'mask-gti', 'wheel-split5-bronze', 'rotor-blank'] });
  assert.match(mainEl.innerHTML, /id="fit-svg-wrap"/);
  assert.match(mainEl.innerHTML, /<svg viewBox="0 0 800 280"/);
  assert.equal(app.scripts.length, 0);

  // Coming back online clears GL_ASSET_FAILED and retries missing modules for active Fitment car
  for (const fn of app.winListeners.online || []) fn();
  assert.ok(app.scripts.some(s => s.src === 'assets/body-gti.js'));
  await app.flushScripts();
  assert.ok(mainEl.innerHTML.includes(app.run("window.GL_ASSETS['body-gti']")));
});
