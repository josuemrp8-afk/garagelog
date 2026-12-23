# GarageLog 3D Concept — Roadmap

_Concept by Josue, Dec 23, 2026. A direction to grow toward, not a committed build._

## The vision

Tap the hero photo on Home → transition into a photorealistic 3D render of *your* car, built from your actual spec:

- Starts as the OEM car (correct trim), then the user selects their mods Gran Turismo / BeamNG style.
- **Wheels & tires**: brand, model, size, color, offset — loaded 1:1 so fitment looks like real life.
- **Suspension**: stock springs at stock ride height; aftermarket springs/coilovers by brand with their real adjustment limits. User enters coilover measurements or pinch-weld height and the render sits exactly like the real car.
- **Cosmetics**: bumpers, wings, exhaust, underglow, OEM trim pieces, aftermarket aero — by brand.
- **Color**: factory color codes, wraps, paint previews on the actual car.
- **Engine bay**: 1:1 engine, intake, radiator, strut brace, etc. in their real positions.
- **Interior**: head units, seats, steering wheels, dash, lights.
- **Assets**: sourced from the internet where they exist, or generated from specs.
- **Commerce**: if a user configures parts they don't own, offer to buy them (direct or in-app) — revenue funds further development.

## Honest feasibility (Dec 2026)

The full vision is where the industry is heading, but three hard walls exist today:

1. **Asset library.** Photorealistic, geometrically accurate models of every car × trim × aftermarket part don't exist as a downloadable catalog. Games like Gran Turismo employ hundreds of artists for years to build theirs, under license. Scraping models raises licensing problems for a commercial app; AI-generated 3D is getting good at "looks like a Miata" but not "1:1 accurate NB engine bay with correct bolt positions."
2. **Fitment truth.** 1:1 wheel/suspension fitment needs real suspension topology (camber curves, fender clearance) per chassis — engineering data, not just meshes.
3. **Performance/offline.** GarageLog's rule is self-service and offline-first. Photoreal 3D assets are heavy; they'd have to be optional downloads that degrade gracefully, never a dependency.

None of that kills the concept — it sequences it.

## Phased roadmap

### Phase 1 — 2D fitment visualizer (feasible now, genuinely useful)
Side-profile vector render of the car with **parametric wheels/tires/stance**:
- Wheel diameter/width/offset, tire size → accurate sidewall, stretch, arch gap.
- Ride height from pinch-weld measurement or spring/coilover drop.
- Body color by paint code.
This is buildable in the current app (SVG, offline, no assets) and answers the real question users have: "how will this fit and sit?" Miata first, then Sonic/GTI profiles.

### Phase 2 — Real-time 3D viewer, stylized
Three.js viewer with a clean low-poly/stylized model per supported car, parametric wheels (diameter/width/offset/color/spokes style), stance, color/wrap, simple aero (lip, wing, exhaust tip). Tap hero photo → 3D. Optional asset download per car; app stays fully functional without it.

### Phase 3 — Curated asset packs
Hand-built or commissioned accurate models for a small set of enthusiast cars (NB Miata first), with real aftermarket parts modeled for those platforms. Community contributions with review. This is where "select by brand" becomes real — one platform at a time.

### Phase 4 — Commerce
Affiliate/partner links on configured parts the user doesn't own ("buy this exact wheel"), clearly labeled. Revenue funds asset creation. Only after the visualizer is good enough that people configure for fun.

### Phase 5 — The dream
Engine bay and interior at 1:1, suspension topology simulation, generated assets from specs as the tech matures. Revisit yearly; AI 3D generation is moving fast.

## Guardrails (from GarageLog's rules)
- Offline-first, self-service: 3D is an enhancement layer, never a dependency; no AI agent required at runtime.
- No gamification, no emoji.
- Accuracy claims stay honest: label what's measured/parametric vs. approximate/stylized.
- **Anti-bloat rule (Josue, Dec 23, 2026):** every expansion ships behind an "Experimental" toggle in Garage, default off. A new user sees only the simple app; expansions are invisible until enabled. If a direction doesn't work out, the flagged code is deleted in one PR and the simple app continues untouched.

## Asset sourcing research (Dec 23, 2026)

Importing existing 3D art is technically easy (Blender/BeamNG models convert to glTF for three.js); licensing is per-asset:

- **Blendkit**: Royalty Free/CC0, commercial use OK, but Royalty Free bars redistributing the model itself — shipping the file in-app needs their blessing.
- **Sketchfab**: per-model Creative Commons; CC0/CC BY usable (credit for BY), NC/ND not. Good wheels exist; it's a curation job.
- **BeamNG mods**: authors own their work and set licenses (mostly personal/no-redistribution); explicit permission is the route, and authors are reachable.
- **Trademark**: branded wheel designs carry trademark even when the mesh is CC0 — fine for a personal visualizer, careful once commerce flows.

**Better backbone: procedural wheel generation.** A wheel is parameters — spoke count/shape/taper, split vs single, concavity, lip, finish. Generating meshes (Phase 2) or vector art (Phase 1) from parameters gets close to a specific wheel's look with zero licensing, any size/offset, tiny footprint. Curated CC0/CC BY models and manufacturer partnerships layer on top later.
