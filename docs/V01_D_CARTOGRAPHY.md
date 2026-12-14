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
