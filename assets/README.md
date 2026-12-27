# GarageLog Fitment Asset Library

All Fitment visualizer assets live in this folder (`assets/`) as **text-encoded base64 `.js` modules** (`assets/<name>.js`). App icons and PWA manifest files (`manifest.json`, `icon*.svg`, `icon*.png`, `apple-touch-icon.png`) stay in the repository root.

Storing fitment images as base64 `.js` modules allows agents and contributors to commit and push new or updated visual assets through text-only connectors with zero manual binary uploads. No asset modules are loaded on initial page load: when Fitment opens (Experimental enabled), `app.js` dynamically injects `<script src="assets/<name>.js">` only for the modules needed by the active car and wheel/brake selection, caches their data URIs in `window.GL_ASSETS`, and `sw.js` runtime-caches fetched `assets/*.js` modules for offline use.

## Module format

Each `assets/<name>.js` file registers a single WebP data URI under `window.GL_ASSETS['<name>']`:

```js
// GarageLog fitment asset: <name>.webp (base64 WebP, generated - do not hand-edit)
window.GL_ASSETS=window.GL_ASSETS||{};
window.GL_ASSETS['<name>']='data:image/webp;base64,'+
'<base64 wrapped at 120 chars per line>';
```

Do not commit raw `.webp` files into `assets/` — only the generated `.js` modules belong in git.

## Naming convention

The filename stem `<name>` must match the `window.GL_ASSETS['<name>']` key exactly.

| Asset type | Module file | `GL_ASSETS` key examples |
| --- | --- | --- |
| Car body cutout | `body-<car>.js` | `body-miata`, `body-gti`, `body-sonic` |
| Body paint mask | `mask-<car>.js` | `mask-miata`, `mask-gti`, `mask-sonic` |
| Wheel + tire photo | `wheel-<style>-<finish>.js` | `wheel-6spoke-bronze`, `wheel-split5-bronze`, `wheel-5spoke-silver`, `wheel-mesh-gunmetal`, `wheel-multi-white` |
| Brake rotor | `rotor[-style].js` | `rotor-blank`, `rotor-slotted`, `rotor` (drilled) |
| Brake caliper | `caliper-<color>.js` | `caliper-only-white` (neutral white/light gray base tinted dynamically via CSS multiply + mask) |

## Source image specs (before encoding)

Prepare each source image as an RGBA WebP with alpha transparency before generating its `.js` module.

### Wheels, rotors, and calipers (520 x 520 px)
- **Perspective:** Straight-on orthographic view, centered on the hub.
- **Canvas & alpha:** Square `520 x 520 px` with circular alpha silhouette (clipped to `border-radius: 50%` in the stage) and fully transparent exterior background.
- **Wheels (`wheel-<style>-<finish>.js`):**
  - Punch clean transparent windows between spokes (no baked-in rotor or caliper) so the dynamic brake layers render behind the spokes.
  - Ideally the outer tire tread reaches the full `520 px` diameter (`scale: 1.0`). If the opaque tire bounding box is smaller (e.g. `490 / 520 px`), record the compensation factor (`scale: 520 / bboxPx`, e.g. `1.061`) in `WHEEL_PHOTO_MAP` so the tire sits flush on the ground line.
  - Use a clean native finish color matching one of the `wheelFinishFilter` base finishes (`#b08d57`, `#c0c6ce`, `#4a5058`, `#f2f2f2`) so alternate finish dots tint predictably.
- **Rotors (`rotor[-style].js`):**
  - Metallic silver disc + dark hat, circular alpha, centered in `520 x 520 px`.
  - Rendered behind the caliper and wheel; never tinted and never mirrored.
- **Calipers (`caliper-<color>.js`):**
  - Caliper body only (no rotor) on a transparent `520 x 520 px` canvas, positioned at **3 o'clock (right / rear leading)** to match `CALIPER_ASSET_SIDE = 'right'`. Front wheels automatically mirror via `scaleX(-1)` for trailing (9 o'clock) placement.
  - Neutral white/light gray shading (`caliper-only-white`) so `mix-blend-mode: multiply` + `mask-image` tints cleanly to any caliper color.

### Car bodies and paint masks (1100 x 622 px)
- **Perspective:** Straight-on side profile facing right, studio-lit, matching `1100 x 622 px` (`aspect-ratio: 1100 / 622`).
- **Body cutout (`body-<car>.js`):** Wheels removed with clean transparent arch cutouts and transparent ground below the sill so wheels render behind `#fit-body` and tuck naturally under the fenders when lowered.
- **Paint mask (`mask-<car>.js`):** Exact `1100 x 622 px` alignment with `body-<car>.js`; opaque alpha on painted body panels only, transparent everywhere else (glass, headlights/taillights, grilles, black trim, wheel arches). Used as `mask-image` for `#fit-paint` multiply tinting.

## Generating a `.js` module from a WebP

Encode any prepared `<name>.webp` into `assets/<name>.js` with Node (120-character wrapped lines) and delete the temporary `.webp` afterward:

```bash
node -e '
const fs = require("fs");
const [src, name] = process.argv.slice(1);
const b64 = fs.readFileSync(src).toString("base64");
const lines = b64.match(/.{1,120}/g).map(s => JSON.stringify(s).replace(/^"|"$/g, "\x27"));
const out = [
  `// GarageLog fitment asset: ${name}.webp (base64 WebP, generated - do not hand-edit)`,
  `window.GL_ASSETS=window.GL_ASSETS||{};`,
  `window.GL_ASSETS[\x27${name}\x27]=\x27data:image/webp;base64,\x27+`,
  lines.join("+\n") + ";"
].join("\n") + "\n";
fs.writeFileSync(`assets/${name}.js`, out);
' path/to/<name>.webp <name>
```

Keep encoded WebPs compact (typically 8–55 KB as `.js`) so lazy-loaded modules stay fast on mobile connections.

## How agents add a new asset

1. **Generate and encode the module**
   - Prepare the RGBA WebP matching the specs above (in a scratch/temp location), run the encoder above to write `assets/<name>.js`, and remove any local `.webp` file before committing.
   - Verify the module executes cleanly and sets `window.GL_ASSETS['<name>']` to a `data:image/webp;base64,...` string.

2. **Register the `<name>` key in `app.js`**
   - **New car body + paint mask:** Add a new entry in `BODY_ASSETS` with `match`, `asset: 'body-<car>'`, `mask: 'mask-<car>'`, `baseColor`, calibrated arch geometry (`rear`, `front`, `cy`, `dia`), and stock wheel/tire/brake specs (`stockDia`, `len`, `wb`, `stockW`, `stockET`, `stockTireW`, `stockTireA`, `stockWheelDia`, `lug`, `frontRotorMm`, `rearRotorMm`, `stockPinchMm`). Optionally add a factory color palette in `FACTORY_COLORS`.
   - **New wheel photo:** Add or update the style key in `WHEEL_PHOTO_MAP` (`{ asset: 'wheel-<style>-<finish>', baseFinish: '#...', scale: 1.0 }`). If adding a new style key, also add its chip in `fitmentView` and update `normalizeDb` allowed styles + `buildWheelSvg` fallback.
   - **New rotor style:** Add the style key to `ROTOR_STYLES`, map it in `ROTOR_ASSETS` (`<style>: 'rotor-<style>'`), add its chip in `fitmentView`, and add its procedural detail in `rotorDetailSvg`.
   - **New caliper asset:** Update `CALIPER_ASSET` (and `CALIPER_ASSET_SIDE` if orientation differs from `'right'`).

3. **Service Worker cache & tests**
   - New `assets/*.js` files are automatically runtime-cached by `sw.js` (`ASSET_RE`). Bump the cache version constant `C` in `sw.js` whenever replacing existing asset modules so installed PWAs pick up the updated data.
   - Do **not** add `<script src="assets/...">` tags to `index.html` — all fitment modules must stay lazy-loaded via `ensureFitmentAssets`.
   - Run `node --test tests/*.test.js` and update/add test assertions in `tests/phase1-fitment.test.js` and `tests/audit-and-perf.test.js`.
