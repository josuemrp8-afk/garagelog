# GarageLog — Work Log & Next Investigations

Living log so no agent (Muse, Antigravity, or otherwise) duplicates work.
Update this file in the same PR as any change it describes. Rules and
context: `garagelog-handover.md`. Vision/phases: `ROADMAP.md`.

## Done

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

### Dec 27, 2026 (Muse)
- Antigravity CLI (`agy` 1.6.4) installed on Muse's VM and signed in
  (flexible-api scope only) at Josue's request. Muse orchestrates:
  scopes tasks, delegates to Antigravity agents in isolated branches,
  reviews diffs, runs tests, PRs only — merge only at Josue's word.
- This work log created after auditing the Dec 26 commits to avoid
  duplicating them.

## Next to investigate (by ROADMAP phase)

### Phase 1 — 2D fitment (current)
- [ ] Verify Dec 26 calibration against Josue's real Miata photo
      (white NB, bronze 6-spokes, 15", ~25 mm drop) — screenshot check
      with Josue before trusting arch/pinch numbers.
- [ ] Live slider updates (currently `onchange`, update on release).
- [ ] Poke/inner-clearance baseline accuracy per car (stock ET/width
      data for Miata/GTI/Sonic — verify sources).
- [ ] Wheel asset variety: more generated styles/finishes vs procedural;
      decide which reads better at phone size.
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
