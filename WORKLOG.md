# GarageLog — Work Log & Next Investigations

Living log so no agent (Muse, Antigravity, or otherwise) duplicates work.
Update this file in the same PR as any change it describes. Rules and
context: `garagelog-handover.md`. Vision/phases: `ROADMAP.md`.

## Done

### Dec 27, 2026 (Mods section, branch `feat/mods-section`)
- Per-car **Mods** section in the Garage tab (below the car card, above
  backup): record installed parts so reordering/maintenance questions
  answer at a glance. Prompted by the Miata's Supermiata QMAX reroute
  changing which thermostat to order.
- Each mod: name (required), category (Cooling/Suspension/Brakes/
  Wheels-Tires/Engine/Exterior/Interior/Other), brand/part #, optional
  product link (user pastes where they got it; bare domains normalized
  to https, non-http schemes rejected), installed date/miles, reorder
  notes shown prominently on the card. Card shows store domain +
  "Product page" button (new tab) only when a link is saved.
- Search (name/part/notes/category/domain) + category filter chips;
  add/edit/delete forms follow existing patterns; all user text escaped.
- Local-first: `vehicle.mods` in the existing db, so localStorage, Gist
  sync, and export/import include it automatically. No seeded sample
  mods — empty state prompts for the first one. Not behind Experimental
  (core records feature, Josue-approved mockup).
- `sw.js` cache bumped to `garagelog-v9`; `tests/mods.test.js` added
  (normalize/sanitize, URL rules, build/filter, render/link-button,
  empty state, XSS escaping, delete/export shape). **70/70 passing**
  (was 62).

### Through Dec 23, 2026 (Muse, PRs #1–26)
- Audit + bug fixes, per-vehicle merge sync, SW hardening, All Cars,
  UI overhaul (dark gradient, no gamification/emoji), tire corner diagram,
  Home landing with hero photos, reminder cards, Pit Stop brakes,
  interval-mismatch flag, Experimental toggle (anti-bloat rule).
- Fitment Phase 1 first cut: generated body/wheel assets composited
  true-scale; vector bodies rejected by Josue. Factory color palettes +
  hero-photo color sampling (drove fallback only at that point).

### Dec 26, 2026 (Josue + Antigravity, direct commits to main)
- `9549dfb` Audit bugs fixed, wheel assets PNG→WebP (~10x smaller), perf
  improvements, `tests/audit-and-perf.test.js`.
- `d556462` Handover doc added (as `garagelog-handover.md`).
- `04153d3` **Phase 1 fitment, substantially advanced:**
  - Calibrated arch cutouts per body asset.
  - Paint masks (`mask-miata/gti/sonic.webp`) + multiply-blend tint, so
    body color now drives the asset stage.
  - Procedural wheels with caliper rendering (front trailing / rear
    leading placement, shaded caliper colors) — style/finish/caliper
    controls now affect the stage, not just the fallback.
  - Pinch-weld height inputs (front/rear, mm) deriving drop per axle.
  - Fitment presets (save/load/delete per car).
  - Body assets JPG→WebP; `tests/phase1-fitment.test.js`.
  - Test suite: **55/55 passing** (was 36).

### Dec 27, 2026 (Text-encoded base64 `.js` asset modules + lazy loader)
- **Switched fitment asset library from binary `.webp` files to text-encoded base64 `.js` modules (`assets/*.js`):**
  - Committed all 15 generated modules (`body-miata/gti/sonic.js`, `mask-miata/gti/sonic.js`, 5 `wheel-*.js`, `rotor-blank.js`, `rotor-slotted.js`, `rotor.js`, `caliper-only-white.js`), each setting `window.GL_ASSETS['<name>'] = 'data:image/webp;base64,...'`, and removed all local `assets/*.webp` binary copies so agents can push asset changes through text-only git connectors with zero manual uploads.
- **On-demand dynamic `<script>` lazy loader (`app.js`):**
  - Added `assetModulePath`, `assetUrl`, `neededFitmentAssets`, `loadAssetModule`, and `ensureFitmentAssets` (with in-flight deduplication via `GL_ASSET_PENDING`, failure tracking via `GL_ASSET_FAILED`, and `online` retry).
  - Zero asset JS is loaded on initial page load or when Experimental is off; when Fitment opens, only the modules needed for the selected car (`body` + `mask`) and active wheel/brake selection (`wheel`, `rotor`, `caliper`) are injected dynamically via `<script>`, cached in `window.GL_ASSETS`, and trigger `render()` when loaded.
  - Resolved all fitment `<img>` `src` and CSS `mask-image` / `-webkit-mask-image` URLs through `GL_ASSETS` data URIs, while preserving procedural SVG fallbacks (`bodyImgFallback`, `wheelImgFallback`, `rotorImgFallback`, `caliperImgFallback`, plus immediate SVG fallback when a module fails to load).
- **Service Worker & docs:**
  - Updated `sw.js` cache to `garagelog-v8`, added runtime cache-first/SWR caching for `assets/*.js` (`ASSET_RE`), and removed `.webp` precache/warming references (`FITMENT_ASSETS`, `OPTIONAL_FITMENT_ASSETS`, `warmFitmentAssets`, and `webp` from `IMG_RE`).
  - Rewrote `assets/README.md` to document the base64 `.js` module format, Node encoding workflow, naming conventions, and how agents add and register assets.
- **Tests:** Updated `tests/audit-and-perf.test.js` and `tests/phase1-fitment.test.js` for the 15 `.js` asset modules, `GL_ASSETS` data URI resolution, lazy `<script>` injection/caching/re-render/failure fallbacks, no initial-load asset scripts, and `sw.js` `garagelog-v8` runtime caching (**62/62 passing**).

### Dec 27, 2026 (Sonic sedan recalibration + Blue Topaz paint mask)
- **Recalibrated Sonic `BODY_ASSETS` for the 2013 Sonic Sedan in Blue Topaz (`app.js`):**
  - Verified 2013 Chevrolet Sonic Sedan real-world dimensions: length `4397 mm` (173.1 in; up from 4039 mm hatchback) and wheelbase `2525 mm` (99.4 in; shared GM T300 platform wheelbase with hatchback).
  - Measured sedan arch cutouts directly from the new `1100x622` Blue Topaz sedan cutout (`lenPx = 893`, `wbPx = 551.4`, `archW = 164.0`, `apexR = 349`, `apexF = 340`, `y_top = 344.5`) using the same wheelbase + arch-fill (`0.875`) method as Miata/GTI:
    - `baseColor`: `#c9ced4` → `#1d4e6e` (matches `'Blue Topaz'` in `FACTORY_COLORS` so native sedan renders untinted).
    - `rear`: `20.00` → `26.60`, `front`: `78.14` → `76.72`, `cy`: `69.12` → `68.33`, `dia`: `14.95` → `12.82`, `len`: `4039` → `4397`, `wb`: `2525`.
- **Regenerated `assets/mask-sonic.webp` and finalized `assets/body-sonic.webp` alpha locally:**
  - Built `assets/mask-sonic.webp` (`1100x622` RGBA WebP, white RGB + anti-aliased alpha) isolating Blue Topaz painted body panels & mirror cap while excluding glass, B-pillar, chrome beltline strip, mirror base, taillight, headlight, black fog bezel, and wheel arches.
  - Also converted the new `assets/body-sonic.webp` from opaque RGB (`#0b0809` background) to RGBA with transparent exterior and clean arch cutouts (trimming dark inner wheel-well liner shadows) so wheels render behind `#fit-body` and tuck naturally under the fenders. Both local WebPs in `assets/` are ready to hand to Josue for upload.
- **Tests:** Updated `tests/phase1-fitment.test.js` for the sedan `BODY_ASSETS` calibration, `len: 4397`, `baseColor: '#1d4e6e'`, and untinted Blue Topaz rendering (**60/60 passing**).

### Dec 27, 2026 (Move fitment assets into `assets/` library folder)
- **Asset library folder (`assets/`):**
  - Moved tracked fitment WebPs (`body-*.webp`, `mask-*.webp`, `wheel-6spoke-bronze.webp`, `wheel-split5-bronze.webp`) into `assets/` while keeping PWA icons and `manifest.json` in repo root.
  - Updated all fitment asset references in `app.js` (`FITMENT_ASSETS`, `OPTIONAL_FITMENT_ASSETS`, `BODY_ASSETS`, `WHEEL_PHOTO_MAP`, `ROTOR_ASSETS`, `CALIPER_ASSET`, and the `mask-image` / `-webkit-mask-image` URLs driven by `CALIPER_ASSET` and `a.mask`) to `assets/...`.
  - Bumped Service Worker cache version to `garagelog-v7` in `sw.js` and `warmFitmentAssets()` in `app.js`.
  - Added `assets/README.md` documenting naming conventions, image specs (`520px` straight-on circular alpha for wheels/rotors/calipers; `1100x622` wheels-removed side profiles + paint masks for bodies), and how to add and register new assets in `app.js`.
  - **GitHub migration note:** Existing root fitment assets (including any loose optional wheel/rotor/caliper WebPs uploaded to root on GitHub) must be moved into `assets/` on GitHub — Josue drags the `assets/` folder in, and old root copies can be deleted.
- **Tests:** Updated `tests/audit-and-perf.test.js` and `tests/phase1-fitment.test.js` to assert `assets/` paths, on-disk presence of tracked assets, root location of app icons/manifest, and `garagelog-v7` cache bump (**60/60 passing**).

### Dec 27, 2026 (Rotor style selector: Blank / Slotted / Drilled)
- **Per-car rotor style selector (`app.js`):**
  - Added `rotorStyle` (`'blank' | 'slotted' | 'drilled'`) to per-car fitment state with `normalizeDb` validation (and preset save/load support), defaulting to `'slotted'` for the 2001 Miata reference setup (`MIATA_REF_FIT`) and `'blank'` for all other cars.
  - Added Blank / Slotted / Drilled chips in Fitment controls (`fitmentView`) alongside brake/caliper options.
  - Mapped rotor styles via `ROTOR_ASSETS` (`blank` → `rotor-blank.webp`, `slotted` → `rotor-slotted.webp`, `drilled` → `rotor.webp`) and added `rotor-slotted.webp` + `rotor-blank.webp` to `OPTIONAL_FITMENT_ASSETS`.
  - Updated `rotorLayerHtml`, `buildRotorSvg` / `rotorImgFallback`, and procedural `buildWheelSvg` (via shared `rotorDetailSvg`) so both photo rotor layers and `onerror`/parametric SVGs reflect the selected rotor style while keeping layer order, rotor tint isolation, sizing, and live `previewFit` `.fit-brake` updates intact.
- **Tests:** Updated and expanded `tests/phase1-fitment.test.js` with coverage for rotor style chips, asset swapping, `normalizeDb` defaults/validation, per-car persistence, presets, and style-aware procedural rotor fallbacks (**60/60 passing**).

### Dec 27, 2026 (True 3-layer wheel stack: wheel / caliper / rotor)
- **Split brake layers behind photo wheels (`app.js`):**
  - Replaced combined `caliper-white.webp` (+ polygon `clip-path` workaround) with a true 3-layer stack inside each photo wheel container:
    1. **Rotor layer (`.fit-rotor`)** — `rotor.webp` (metallic silver, never tinted, never mirrored).
    2. **Caliper layer (`.fit-cal`)** — `caliper-only-white.webp` on top of the rotor, isolated (`isolation: isolate`), tinted exclusively via `mix-blend-mode: multiply` + `mask-image: url(caliper-only-white.webp)` (skipped on `#e8e8e8` white/silver), and mirrored (`scaleX(-1)`) on front axle only (front trailing 9 o'clock / rear leading 3 o'clock).
    3. **Tire + wheel layer** — photo wheel asset (`wheel-*.webp` with transparent spoke windows) on top.
  - Both brake layers share a `.fit-brake` sizing wrapper driven by `rotorSizePct(f, rotorMm)` (and updated in-place by `previewFit` during live slider drags).
  - Updated `OPTIONAL_FITMENT_ASSETS` to warm `rotor.webp` and `caliper-only-white.webp` instead of `caliper-white.webp`.
- **Independent graceful `onerror` SVG fallbacks:**
  - Split `buildBrakeSvg` into `buildRotorSvg` (`rotorImgFallback`) and `buildCaliperSvg` (`caliperImgFallback`), so missing either asset falls back cleanly without disturbing the other layer or losing caliper tint/axle mirroring.
- **Tests:** Updated `tests/phase1-fitment.test.js` for the 3-layer stack order, rotor tint isolation, live `.fit-brake` resizing, and independent rotor/caliper/wheel fallbacks (**59/59 passing**).

### Dec 27, 2026 (Fitment proportions + photo wheels)
- **Calibrated `BODY_ASSETS` for Miata, GTI, and Sonic** against Josue's real NB Miata reference photo (white NB, 15x7.5 ET35, 205/50R15, bronze 6-spokes, ~30 mm drop):
  - **Measurement method:**
    1. Extracted arch cutout apex (`y_top`), horizontal opening width (`archW`), and horizontal center (`rear`, `front`) directly from the alpha channel of each `1100x622` studio cutout (`body-*.webp`).
    2. Computed pixel wheelbase `wbPx = frontPx - rearPx` and compared against the real photo. Both the real driveway photo (`wb/len = 0.645`) and studio cutouts (`wb/len = 0.635–0.669`) exhibit bumper foreshortening vs orthographic specs (`0.574–0.625`), which caused the earlier car-length-based `dia` calibration to undersize wheels by ~10%.
    3. Derived stock tire diameter `dia` (% of frame width) as the blend of true wheelbase scaling (`wbPx * stockDiaMm / realWbMm`) and the real-photo arch-fill ratio (`tireDia / archW = 0.875`, measured `0.900` rear / `0.851` front).
    4. Anchored stock wheel center `cy` from `y_top + stockArchGapPx + stockDiaPx / 2` (factory gap ~50 mm Miata, 40 mm GTI, 45 mm Sonic), so `drop = 0` shows factory arch gap and `drop = 30 mm` on Miata reproduces the ~22 mm (~1-finger) gap measured in the reference photo.
    5. Measured the existing 520px bronze wheel assets (`wheel-6spoke-bronze.webp`, `wheel-split5-bronze.webp`) opaque tire bbox at `490/520` (`94.23%`) and compensated via per-asset CSS `scale(1.061)` inside the circular clipped wheel box so tire edges sit flush on the ground line.
  - **Before → After (`BODY_ASSETS`):**
    - Miata: `rear 21.14→20.95`, `front 80.36→80.55`, `cy 63.92→65.80`, `dia 14.11→15.65`, added `wb: 2265`.
    - GTI: `rear 21.14→20.98`, `front 78.55→78.64`, `cy 66.88→67.59`, `dia 13.50→14.04`, added `wb: 2631`.
    - Sonic: `rear 20.18→20.00`, `front 77.95→78.14`, `cy 67.85→69.12`, `dia 13.85→14.95`, added `wb: 2525`.
- **Photo wheels default + style/finish mapping:**
  - `wheelMode` now defaults to `'photo'` in `normalizeDb` (parametric SVG remains toggleable).
  - Style chips map via `WHEEL_PHOTO_MAP`: `six` → `wheel-6spoke-bronze.webp`, `split5` → `wheel-split5-bronze.webp`, `five` → `wheel-5spoke-silver.webp`, `mesh` → `wheel-mesh-gunmetal.webp`, `multi` → `wheel-multi-white.webp`; `dish` stays procedural SVG.
  - Finish color dots apply calibrated CSS `filter` transforms (`wheelFinishFilter`) when the selected finish differs from the wheel asset's native finish (`none` on native finish).
  - Punched clean transparent spoke windows into existing `wheel-6spoke-bronze.webp` and `wheel-split5-bronze.webp` (also removing the baked-in red caliper on `split5`) so the dynamic caliper/rotor layer shows through the spokes.
- **Caliper layer behind photo wheels:**
  - Renders `caliper-white.webp` behind each photo wheel, sized to rotor proportion (`rotorSizePct`, clamped 44–68% of wheel Ø), mirrored (`scaleX(-1)`) for front trailing / unmirrored for rear leading (`CALIPER_ASSET_SIDE = 'right'`), and tinted via `mix-blend-mode: multiply` + `mask-image: url(caliper-white.webp)` clipped to the caliper sector so the steel rotor stays metallic.
  - Graceful `onerror` SVG fallbacks (`caliperImgFallback`, `wheelImgFallback`) render clean procedural brakes/wheels if upcoming uploaded assets aren't present yet.
- **Default Miata reference preset:**
  - Fresh 2001 Miata defaults to Josue's reference setup (`MIATA_REF_FIT`: `15x7.5 ET35`, `205/50R15`, bronze 6-spoke photo wheel, `drop: 30 mm`), plus a one-tap built-in `NB ref · 15x7.5 ET35` preset chip (`DEFAULT_FIT_PRESETS`) for existing saved Miatas.
- **SW & tests:** Bumped `sw.js` cache to `garagelog-v6` and warmed optional new asset paths; expanded `tests/phase1-fitment.test.js` & `tests/audit-and-perf.test.js` (**59/59 passing**).

### Dec 27, 2026 (Muse)
- Antigravity CLI (`agy` 1.6.4) installed on Muse's VM and signed in
  (flexible-api scope only) at Josue's request. Muse orchestrates:
  scopes tasks, delegates to Antigravity agents in isolated branches,
  reviews diffs, runs tests, PRs only — merge only at Josue's word.
- This work log created after auditing the Dec 26 commits to avoid
  duplicating them.

## Next to investigate (by ROADMAP phase)

### Phase 1 — 2D fitment (current)
- [x] Verify Dec 26 calibration against Josue's real Miata photo
      (white NB, bronze 6-spokes, 15", ~30 mm drop) — recalibrated via
      wheelbase + arch-opening method (Dec 27); screenshot check with
      Josue once upcoming wheel/caliper WebPs are uploaded.
- [ ] Live slider updates (currently `oninput` patches transform/rotor
      size; verify smooth feel on iOS Safari).
- [ ] Poke/inner-clearance baseline accuracy per car (stock ET/width
      data for Miata/GTI/Sonic — verify sources).
- [x] Wheel asset variety: mapped 5 photo wheel styles (6-spoke, split-5,
      5-spoke, mesh, multi) + caliper layer behind photo wheels + finish
      tinting (Dec 27); pending Josue uploading the 4 new WebPs.
- [ ] Body recolor quality on dark colors (multiply tint limits) —
      investigate mask + blend alternatives.
- [ ] User-uploaded wheel photo (straight-on, masked/scaled) — Phase 1.5.

### Phase 2 — Stylized real-time 3D viewer
- [ ] three.js feasibility in PWA: bundle size, offline caching,
      per-car model download as optional asset.
- [ ] Parametric wheel generation (spokes/lip/concavity/finish) in 3D.
- [ ] Stance: drop/camber rendering from pinch-weld + alignment inputs.

### Phase 3 — Curated asset packs
- [ ] Licensing-safe sourcing (CC0/CC BY, manufacturer partnerships);
      branded wheel trademark limits. NB Miata first platform.
- [ ] Community contribution pipeline + review.

### Phase 4 — Commerce
- [ ] Affiliate links for configured parts; revenue model; keep app
      usable with zero commerce (guardrail).

### Phase 5 — The dream
- [ ] Engine bay / interior 1:1, suspension topology sim, generated
      assets. Revisit yearly; do not start without Josue's word.

### App (non-fitment) open threads
- [ ] Josue setup: per-car colors, miles/year per car.
- [ ] Miata oil interval choice (12 mo reminder vs 6 mo Mazda) — his call.
- [ ] Only if asked: parts basket, bundles/budget, spend totals, timeline.
- [ ] TPRT (private C# iRacing app) — untouched, only at Josue's word.
