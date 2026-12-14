# V01-D | B24 surface chart compatibility audit (2026-12-14)

Scope: independent experimental branch only, based on `9f32f9c7f71ad661cac8a64403fdf3426cf46636`. This is a code survey, **not** proof of walking on an extension or a release.

## Coordinates and limits verified in B24

- World metres: +X east, +Z south, +Y up. `src/cartography/region.ts`: district bounds = [xmin,zmin,xmax,zmax], heights indexed (z−zmin)×(xmax−xmin+1)+(x−xmin); null means base terrain. The runtime uses two triangles, not bilinear interpolation.
- `src/game.ts` movement, `src/main.ts` camera and `src/world/world.ts` restore guard use ±248. Rendering apron `src/land.ts` reaches ±260 (52 m cells); `src/physics.ts` streams 3×3 32 m fields. `studio/forge/validate.ts` and `src/cartography/layout.ts` have ±240 authoring checks. `src/cartography/water/schema.ts` ±260 and `src/render.ts` 512 m visibility/shore textures are separate concerns. None of the larger visual extents establishes a legal seam.
- `src/map.ts` caches a 510×510 image of X,Z = −255…254; surface used a negative-elevation colour test, not the S4 body catalogue. Hand-positioned legacy symbols are not an extension API. Excavations use two separate surveyed masks from `cells`.
- Radar: 280×280 backing pixels, north up, centre 140,140, scale 1.75 px/m (4 underground); only arrow rotates. Icons may be clamped at radius 124 or hidden. B24 offsets some site symbols for legibility. World markers use exact X/Z.
- Atlas: 1020×1020 backing pixels / 510×510 logical units; L0 origin at logical (255,255), 1 unit/m. Underground zoom 3.65 about (−118,−96) / (−118,−170), summit 1.38 about (58,−93), sky auto-fits points. Two hit paths: guidance uses CSS-pixel distances, travel uses logical coordinates. The old pilgrimage line bypasses the projection; an extended view must apply a single transform to linework, icons, labels and hits.
- `src/main.ts` map → `showMap` → `src/exploration/wayfinding-menu.ts` navigation, or travel view. Layer switch, locate, guidance selection, travel-list focus and disabled locks are independent of map generation. `world.markers`, `world.points`, `save.visits`, unlocked site indices and stable IDs own discovery/travel. No per-cell surface fog unlock or user-controlled zoom found in this entry path. Do not add persistence, invent routes or unlock points.

## Integration contract and gates

V01-A supplies a Forge-generated `District.exterior` v1: open list `ring: [x,z][]` (implicitly closed, no duplicate final vertex), `seam: [[x,z],[x,z]]` in absolute world metres. Render the union of the unchanged ±248 legal region and the actual ring, **not** the rectangular storage box. Consume runtime fields, ways, bridges, structures, registered landmarks and S4 samples. Keep the original chart anchor available, use uniform scale and inverse hit projection, and leave layers without an exterior untouched. A temporary test district is not the village.

At this audit checkpoint all new runtime, collision, water, cross-seam traversal, cold-save, performance and Android tests are **NOT RUN**. Pass/fail for later commits belongs in dated receipts. Revert only this isolated branch's changes to restore the B24 chart; no production district, slot, world revision, APK or signing changes.

## 2026-12-14 | D host prototype and A + D dry gate

**Scope.** This is a map-coordinate and dry-crossing checkpoint in an isolated real game trial. It is not an approved village, an APK, a save migration or a new travel node. No changes to the production district files or to the world revision. A's R2 extra district contains terrain only: zero ways, buildings, features or newly registered hydrology.

- [Unextended B24](V01_D_B24_CANVAS.json): same Vite app, same generated districts and fresh 844×390 touch context before/after; radar plus guidance and travel across five layers, 11/11 identical canvas digests. TypeScript no-emit passed on D.
- [Explicit throwaway fixture](V01_D_FIXTURE.json): a separate chart-only notch, hill, street, timber span, hall and platform. Actual map taps, touch drag, zoom, guidance destination, legacy site focus and invalid-mask cases exercised. Old marker count 36. The 65-position radar sweep is a controlled observer, not locomotion. Warm chart adds no rasters; local edit regenerates one tile. Negative probe history is retained. Neither fake buildings nor fixture roads are in the A trial.
- [A + D real runtime](V01_D_CROSSING.json): XZ (240,132) on original meadow → (314.858,94.119) inside A's 18,097 m² irregular ring → (239.941,131.990) on original meadow. Crossing at x=248 twice with the expected region IDs. Keyboard input and game tick/physics; 2,976 observed ticks including render advances after initial settle. No warp, flight, climb, swim, airborne or out-of-mask ticks. Max single displacement 0.0865 m. All 19 recorded render stops used 1.75 radar px/m, centre error 0 px. Atlas actual red pin centroid within 0.111 backing px of the independent projection. Max instantaneous locate→restore error 20.15 mm; production-slot sentinel unchanged, **not** a cold-load test.
- Same endpoint: in-game view, map panel, map canvases and a diagnostic orthographic render of the same scene without hiding scenery. Five mesh raycasts at integer grid points agree with terrain and Rapier under 0.002 mm; continuous subcell error was not inferred from those vertices. Ortho probe reprojection error < 1 mm. The map UI was opened by tapping the ordinary HUD; only the diagnostic overhead camera is test-only. Recorded counters are render samples, not GPU timings.
- **HOLD:** At this exact R2 revision background scenery occludes parts of the new field. The ortho view exposes the conflict, not proof of final visual continuity. Trial water still ends at the old visual apron. Recheck against A's scenery exclusion and C's validated registered L0 surface, then render updated data with E/B ways and footprints. Only include an L0 water column where A's ring allows it; invalidate affected 32 m tiles, do not add another swimmer or flow field. **NOT RUN:** final village, dynamic water, mill, house interactions, cold-start compatibility, native Android, GPU frame/memory budget.

### Reproduce without editing a running game

Use a disposable checkout with original game assets, existing approved dependency cache and pinned tools. Tested Node 24.24.0, TypeScript 5.9.3, Vite 6.4.6, Three 0.180.0, Rapier 0.17.3, Playwright 1.66.0, Chromium SwiftShader. Set CHROMIUM to the browser executable, WS_NAV_TIMEOUT=150000. Generate legacy inputs in a fresh output folder per [Prism recovery](PRISM_LOADING_BAY_RECOVERY.md).

```sh
mkdir -p .studio-build/prism
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/loading-bay.json loading
node tools/forge.mjs generate .studio-build/prism/loading-bay.json .studio-build/production-probe
BASE=.studio-build/production-probe/districts.json
node tests/v01-d-baseline.mjs "$BASE"
node tests/v01-d-chart.mjs "$BASE"
```

Run these first two tests in D, not a modified production tree. For crossing, make a **separate disposable copy** of A `04e0c010525059dd7f979c103493b5107c247152`, copy only D `a4162f6dd276b7100a961f01d80927b76c7421aa`'s `src/map.ts`, `src/cartography/surface-chart.ts`, `src/cartography/surface-view.ts` and this checkpoint's `tests/v01-d-crossing.mjs` into it. Use the same BASE file. Exact mounted file hashes and PNG digests are in the crossing receipt. Keep PNG files in the private V01-D evidence archive, not the app.

```sh
node tools/forge.mjs generate studio/examples/creekwind-boundary.json .studio-build/creekwind-r2
node tests/v01-d-crossing.mjs "$BASE" .studio-build/creekwind-r2/districts.json
```

The test verifies both normalized input SHA-256 values and fails closed if either changes. Outputs default to `.studio-build/v01-d/`; set V01_D_OUTPUT to a new evidence location on rerun. Rendering-dependent step counts and PNG hashes may vary; the acceptance criteria are assertions, not replay snapshots. Drop the trial and disposable assembly to roll back.
