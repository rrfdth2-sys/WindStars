# E10-B M30: Kenney Castle 2.0 mountain shortlist

Used the exact player-provided Library archive `kenney_castle-kit.zip` (2,232,589 bytes, SHA256 `921f3f73927bb23106cae34bc21d5ab4b033a9fc120475e96f714a406e3169df`), not a substituted download. Archive CRC, bundled creator/CC0-1.0 licence and version 2.0 verified. Public publisher: [Kenney Castle Kit](https://kenney.nl/assets/castle-kit). No archive or Library identifiers are published.

## Isolated developer intake

Raw test: all 76 GLB assets safely failed the existing external-GLB-texture gate. For this structural/rock batch only, the deterministic candidate adapter declared the original `Textures/colormap.png`, separated each GLB's unchanged bin, and removed the exporter’s identity `KHR_texture_transform` (only TEXCOORD_0, no transform; rejects anything else). Existing intake, QA limits, and runtime rules are unchanged.

- **11/11** selected candidates imported in a fresh review inventory; 12 new objects (11 buffers, one shared atlas). **11/11 reused** at repeat; **0 writes**; same state hash. A second adapter run made a byte-identical candidate archive. All 11 normalized geometry hashes match original source geometry and none duplicates the existing 531-source inventory under the exact-normalized hash.
- The remaining 65 original items were not converted or qualified. The pack does not enter retail runtime or the Android build. Formal admission remains **83** (E09+E10-B), unchanged.

## Roles and what the tests actually show

- **Stairs:** `stairs-stone` / `stairs-stone-square` (104/100 triangles) both have 12 measured tread levels at ~0.05625 m rises. Their entire source widths are 0.2325 m, too narrow for the 0.6 m game capsule, and a 12-tier match exceeds the stock four-box asset lane. Not walkable as shipped. `wall-narrow-stairs` (262) has a 0.965 m overall width including its wall. Do not interpret the width of the wall as a tread clearance. G07 spiral stair gap remains.
- **Bridge:** `bridge-straight` / `bridge-straight-pillar` (192/156 triangles) gave 21/21 isolated stock Rapier source-centerline ray hits apiece, with multiple elevations including raised edge details. Author bounding extent 0.93 x 1.176 x 0.93 m. The deck/shore join, effective walking width, rails and ground or pier support are not tested; use only as a static trial source in a grounded Forge segment, not a suspended walkway or fall barrier. `bridge-draw` is only a 40-triangle static source, not a working bridge or door.
- **Arches:** `wall-doorway` (500) and `tower-square-arch` (308) admit a small foot sphere along the center but block the real 0.56 half-height/0.30 m radius walking capsule at the center approach (both source axes). Keep out of actual traversable routes until clearance is resized or redesigned and demonstrated with intended colliders.
- **Rocks and pier dressing:** `rocks-large` / `rocks-small` (150/140) and `wall-pillar` (186) are technically imported stock candidates. The rocks need actual cave/rock palette rendering and off-route placement with the established visual approval, and the pillar needs its own backing/support trial. None is climbable, a load post, or in the current production registry.

These source mesh Rapier tests are not a game walkthrough or collider authoring result. No visual stage, wall seam, supports, integrated traversal, mobile or performance verification is claimed. The next substantive Castle test is one grounded deck segment with actual width, support and both join collisions measured; keep narrow stairs and stock arches on hold rather than rescaling silently.

## Reproduce

Run `python3 -B tools/e10b-m30-castle.py <uploaded-zip> <normalized-neutral/index.json> <new-review.zip> <source-evidence.json>`. Then `python3 -B tools/e10b-incremental.py import <new-review.zip> <isolated-review-root>` twice, and `node tests/e10b-m30-castle-rapier.mjs <new-review.rapier.json> <rapier-evidence.json>`. Receipts: `checks/e10b/production-m30-castle-{source,incremental,rapier}.json`. No official map, C06, core runtime, main, or APK modifications.
