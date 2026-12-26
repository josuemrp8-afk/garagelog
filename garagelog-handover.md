# GarageLog — Agent Handover

Written 2026-12-23 at Josue's request, after the Fitment visualizer hit the
limits of the previous agent's approach. This file is the state of the project
and the rules for continuing it.

## The app

GarageLog is a vanilla-JS PWA maintenance tracker (no framework, no build
step): `index.html`, single-file `app.js`, `sw.js`, `manifest.json`, icons,
`tests/` (36 tests, `node --test tests/*.test.js`). Data in localStorage,
optional private-Gist sync with per-vehicle merge (`v.ts` timestamps,
tombstones for deletions). Live at https://josuemrp8-afk.github.io/garagelog/
(GitHub Pages, deploys from `main`, ~1 min). Josue runs it as an iOS
home-screen app.

Tabs: Home / Log / Pit Stop (Tires | Brakes | Fitment) / Records / Garage.
Cars: 2001 Mazda Miata NB (white, bronze 6-spoke wheels), 2013 Chevy Sonic
1.8 auto, 2023 VW GTI. OEM service schedules for those three are built in
behind confirmation gates; other cars get generic estimates.

## Non-negotiable rules (Josue's, verbatim intent)

1. **Self-service, offline-first.** The app must work on its own with no
   service and never depend on an AI agent to function. New features
   local-first; online bits (VIN decode, recalls) degrade gracefully.
2. **No gamification, no emoji.** No level/credits/health scores/percentages
   anywhere. Icons are inline Lucide-style line SVG; a test fails if emoji
   re-enter `app.js`/`index.html`.
3. **Anti-bloat:** every expansion ships behind the "Experimental" toggle in
   Garage, default off. If a direction flops, delete the flagged code in one
   PR and continue with the simple app.
4. **Design language:** Cars & Bids / iRacing look, dark mode default,
   near-black charcoal `#0d0f12`, cyan→violet→magenta gradient used
   sparingly, bold condensed italic headings.
5. **Cadence:** audit/report first, mockup before code on visual work, fixes
   on a branch with tests, push/PR/merge only at Josue's word, then verify
   the live deploy and hand him the link saying what changed visibly.
   He steers by reference, veto, and screenshots of the live app. He is
   direct and brief; match that. Verify before reporting numbers.

## Fitment visualizer — where it stands (the hard part)

Goal (ROADMAP.md): Gran Turismo-style configurator — photoreal car, swap
wheels/tires by brand/model/size/color, suspension drop, caliper color,
body color, eventually engine bay/interior. Phases: 1) 2D fitment,
2) stylized 3D, 3) curated asset packs, 4) affiliate commerce, 5) dream.

What was tried, in order:
- Hand-drawn SVG body profiles: **rejected** ("that's not how a miata
  looks", "not representative or usable"). Do not go back to vector bodies.
- Generated photoreal side-profile body assets (wheels removed, empty
  arches, near-black background) + generated straight-on wheel assets
  masked circular, composited in-app with CSS absolute positioning scaled
  by tire diameter / car length; drop translates the body. This is current.
  Assets in repo root (GitHub web upload can't target new folders easily,
  and the previous agent's GitHub connector pushed text only — binaries
  were uploaded manually by Josue):
  `body-miata.jpg` (white NB), `body-gti.jpg` (Moonstone Mk8),
  `body-sonic.jpg` (silver), `wheel-split5-bronze.png`,
  `wheel-6spoke-bronze.png` (current wheel for all cars).
- Calibration lives in `BODY_ASSETS` in `app.js`: per car, arch-center x %
  (rear/front), center y %, wheel diameter % of frame width at stock tire
  diameter, stock diameter mm, car length mm. Wheel scale was ~25%
  oversize on first attempt; fixed by deriving diameter fraction from
  tire Ø / car length in-frame (Miata 13.8%). Verify against Josue's real
  driveway photo (white NB, bronze 6-spokes, 15" wheels, ~25 mm drop,
  205/50R15) before trusting any calibration.
- Known rough edges: one wheel asset for every car/style (style chips and
  finish/caliper/body color dots only affect the vector fallback, not the
  asset stage); body color can't change on asset stage (factory palette
  chips + hero-photo sampling exist but only drive the fallback); sliders
  update on release (`onchange`), not live; poke baseline is approximate;
  service-worker cache can serve stale `app.js` after rapid merges — bump
  `const C` in `sw.js` when iterating fast (currently `garagelog-v3`).

What Josue actually wants next from this feature, in his words' spirit:
assets generated from the real car that look like the GTI concept render —
representative enough to judge caliper color and fitment for real-life
decisions. If you can do better (real 3D, better compositing, per-style
wheel assets, body recolor), that's the assignment. Keep it behind
Experimental until he says otherwise.

## Other open threads

- Setup pending on Josue's side: per-car colors, miles/year per car
  (gates projected due dates), delete + re-add home-screen app if the
  wrench icon hasn't replaced the old tile.
- Miata oil reminder interval (7,500 mi/12 mo) vs Mazda Records interval
  (7,500 mi/6 mo): in-app flag + one-tap fix exists; his choice pending.
- Unbuilt, only if he asks: parts basket, bundles/budget, spend totals,
  timeline. TPRT (private C# iRacing app) untouched; next only at his word.

## Practical notes

- Tests must pass before any PR; add a regression test per fix.
- `normalizeDb` clamps/validates everything from storage/import — new
  fields need normalization there.
- After merging, curl the live `app.js`/assets to confirm Pages deployed
  before telling Josue to reopen; iOS may need close/reopen twice.
