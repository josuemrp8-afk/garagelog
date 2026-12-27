# GarageLog Fitment Asset Library

All Fitment visualizer images live in this folder (`assets/`). App icons and PWA manifest files (`manifest.json`, `icon*.svg`, `icon*.png`, `apple-touch-icon.png`) stay in the repository root.

## Naming convention

| Asset type | Pattern | Examples |
| --- | --- | --- |
| Car body cutout | `body-<car>.webp` | `body-miata.webp`, `body-gti.webp`, `body-sonic.webp` |
| Body paint mask | `mask-<car>.webp` | `mask-miata.webp`, `mask-gti.webp`, `mask-sonic.webp` |
| Wheel + tire photo | `wheel-<style>-<finish>.webp` | `wheel-6spoke-bronze.webp`, `wheel-split5-bronze.webp`, `wheel-5spoke-silver.webp`, `wheel-mesh-gunmetal.webp`, `wheel-multi-white.webp` |
| Brake rotor | `rotor[-style].webp` | `rotor-blank.webp`, `rotor-slotted.webp`, `rotor.webp` (drilled) |
| Brake caliper | `caliper-<color>.webp` | `caliper-only-white.webp` (neutral white/light gray base tinted dynamically via CSS multiply + mask) |

## Image specs

All fitment assets are WebP with alpha transparency.

### Wheels, rotors, and calipers (520 x 520 px)
- **Perspective:** Straight-on orthographic view, centered on the hub.
- **Canvas & alpha:** Square `520 x 520 px` with circular alpha silhouette (clipped to `border-radius: 50%` in the stage) and fully transparent exterior background.
- **Wheels (`wheel-<style>-<finish>.webp`):**
  - Punch clean transparent windows between spokes (no baked-in rotor or caliper) so the dynamic brake layers render behind the spokes.
  - Ideally the outer tire tread reaches the full `520 px` diameter (`scale: 1.0`). If the opaque tire bounding box is smaller (e.g. `490 / 520 px`), record the compensation factor (`scale: 520 / bboxPx`, e.g. `1.061`) in `WHEEL_PHOTO_MAP` so the tire sits flush on the ground line.
  - Use a clean native finish color matching one of the `wheelFinishFilter` base finishes (`#b08d57`, `#c0c6ce`, `#4a5058`, `#f2f2f2`) so alternate finish dots tint predictably.
- **Rotors (`rotor[-style].webp`):**
  - Metallic silver disc + dark hat, circular alpha, centered in `520 x 520 px`.
  - Rendered behind the caliper and wheel; never tinted and never mirrored.
- **Calipers (`caliper-<color>.webp`):**
  - Caliper body only (no rotor) on a transparent `520 x 520 px` canvas, positioned at **3 o'clock (right / rear leading)** to match `CALIPER_ASSET_SIDE = 'right'`. Front wheels automatically mirror via `scaleX(-1)` for trailing (9 o'clock) placement.
  - Neutral white/light gray shading (`caliper-only-white.webp`) so `mix-blend-mode: multiply` + `mask-image` tints cleanly to any caliper color.

### Car bodies and paint masks (1100 x 622 px)
- **Perspective:** Straight-on side profile facing right, studio-lit, matching `1100 x 622 px` (`aspect-ratio: 1100 / 622`).
- **Body cutout (`body-<car>.webp`):** Wheels removed with clean transparent arch cutouts and transparent ground below the sill so wheels render behind `#fit-body` and tuck naturally under the fenders when lowered.
- **Paint mask (`mask-<car>.webp`):** Exact `1100 x 622 px` alignment with `body-<car>.webp`; opaque alpha on painted body panels only, transparent everywhere else (glass, headlights/taillights, grilles, black trim, wheel arches). Used as `mask-image` for `#fit-paint` multiply tinting.

## Adding a new asset and registering it in `app.js`

Drop the new `.webp` file into `assets/` and wire it into `app.js`:

1. **New car body + paint mask**
   - Add `assets/body-<car>.webp` and `assets/mask-<car>.webp`.
   - Register a new entry in `BODY_ASSETS` with `match`, `file: 'assets/body-<car>.webp'`, `mask: 'assets/mask-<car>.webp'`, `baseColor`, calibrated arch geometry (`rear`, `front`, `cy`, `dia` measured from the cutout alpha + wheelbase `wb`), stock wheel/tire/brake specs (`stockDia`, `len`, `wb`, `stockW`, `stockET`, `stockTireW`, `stockTireA`, `stockWheelDia`, `lug`, `frontRotorMm`, `rearRotorMm`, `stockPinchMm`).
   - Add both paths to `FITMENT_ASSETS` so offline cache warming fetches them.
   - Optionally add a factory color palette in `FACTORY_COLORS`.

2. **New wheel photo**
   - Add `assets/wheel-<style>-<finish>.webp`.
   - Add or update the style key in `WHEEL_PHOTO_MAP` (`{ file: 'assets/wheel-<style>-<finish>.webp', baseFinish: '#...', scale: 1.0 }`).
   - If introducing a new style key, also add its chip in `fitmentView` and update `normalizeDb` allowed styles + `buildWheelSvg` fallback.
   - Add the path to `FITMENT_ASSETS` (if committed to the repo) or `OPTIONAL_FITMENT_ASSETS` (if loaded lazily with SVG fallback).

3. **New rotor style**
   - Add `assets/rotor-<style>.webp`.
   - Add the style key to `ROTOR_STYLES`, map it in `ROTOR_ASSETS` (`<style>: 'assets/rotor-<style>.webp'`), add its chip in `fitmentView`, add its procedural detail in `rotorDetailSvg`, and include the path in `FITMENT_ASSETS` or `OPTIONAL_FITMENT_ASSETS`.

4. **New caliper asset**
   - Add `assets/caliper-<color>.webp`.
   - Update `CALIPER_ASSET` (and `CALIPER_ASSET_SIDE` if its orientation differs from `'right'`) and update `FITMENT_ASSETS` / `OPTIONAL_FITMENT_ASSETS`.

5. **Service Worker cache & tests**
   - Bump the cache version constant `C` in `sw.js` and the matching `caches.open(...)` name in `warmFitmentAssets()` (`app.js`) whenever assets move or change.
   - Run `node --test tests/*.test.js` and update/add test assertions in `tests/phase1-fitment.test.js` and `tests/audit-and-perf.test.js`.
