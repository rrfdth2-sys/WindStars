# V01 · 溪风村：隔离生产实验

Status: STARTED, not a playable map. 2026-12-14 UTC+08:00.

## Locked baseline and authorizations
- Exact shipped B24 runtime: `9f32f9c7f71ad661cac8a64403fdf3426cf46636`; [extracted-appassets regression](https://github.com/rrfdth2-sys/WindStars/blob/ed706f22e0df80ebd5506942cee58c217ed0c8e2/checks/b24/unsigned-extracted-production.json); [B24 private delivery receipt](https://github.com/rrfdth2-sys/WindStars/blob/06439e6c4e6809bd63a088455435e854e2986297/docs/R01_ANDROID_B24_PRIVATE_UPDATE.md).
- Isolated map candidate only. No change to production world, main/release, signing, public release, player saves, formal mountain, six elements or Snow Mountain DLC. Future APK requires explicit authorization and versionCode ≥25. Preserve B24 and export/recovery behavior.
- The validated mine beam track remains independent; do not absorb mine, M01 or mountain experiment into this branch.

## Sequence and ownership
| Lane | Disposition | First evidence |
| --- | --- | --- |
| A boundary/terrain | Running; owns exterior-site selection in isolation | Actual B24 natural boundary, road and river cross sections; compare real locations, note measured vs generated data. |
| D cartography | Running; owns existing map extent/coordinates | Existing map transforms, old pin positions, clipping, exterior mask and real UI fixture; coordinate contract shared with A. |
| C hydro | Isolated interface prep only | Map W11 outputs to existing S4 without duplicate current, buoyancy, storage, or runtime effects. Audit water candidates without selecting site. |
| B houses/mechanisms | Wait for Gemini's actual deliverables | Archive actual source/license/hash/units, then verify fit, two enterable interiors, load paths and mill anchors. Temporary host test placeholders never satisfy final art. |
| E roads/bridge/ecology | After measured candidate and shared coordinates | Main path, two optional spurs and loop, existing approved assets, grounded structure/habitat and a bridge that does not obstruct flow. |
| F integrated validation | Wait for verified inputs; run incremental gates | Existing Forge, actual game entry, old→new→old continuous exploration, cold saves, and repeatable candidate. |

Claude M01-A2 and Gemini V01-B are external work assigned by project owner; no duplicate full engine/generator. W11 intake: original 39 PASS, isolated snapshot v2 candidate 42 PASS. S4/Forge in-game integration NOT RUN.

## Proposed interface (not yet a measured or ratified schema)
- Same B24 world space, meters, Y up; retain old IDs, positions, world ordering and map scale. Versioned, stable region/chunk/feature IDs tied to content identity, not list position. Calibrate axis/origin from exact runtime before publishing sample data.
- Distinguish old active polygon/mask, extensible irregular candidate footprint, and a bounded shared seam strip. Bounding boxes for calculations are not explorable extents. Geometry, collision, navigation, map overlays, and load slices use shared approved world data. Immutable old samples outside designated seam; preserve save behavior with extension disabled.
- Common seam anchors: exact source identity, ordered world points/elevation/terrain normals, adjoining roads/width/slopes, actual wet surface/bed/range where present, local measurement tolerances, and before/after evidence. Data unavailable is UNKNOWN, not invented historic topography. Select land only after actual spatial evidence.
- Data consumers distinguish terrain, route/bridge, buildings, rooted ecology, hydro network, and map tiles; no cycle between rendering and truth. Water authority stays S4; W11 supplies validated bulk outputs, not a new application of force.
- Encode geometry where material and colliders derive from same surface. Map bounds/zoom may extend, but don't stretch old landmarks or implement painted rectangular proxies. Budget tiles/working sets and incremental content digests.

## Gate 0 / Gate 1
Gate 0 (current): exact B24 baseline preserved, actual boundary and map limits identified, stable shared proposal and independent negatives. Gate 1: one irregular exterior seam in existing game, real two-way walking and shared map proof; zero unexpected old geometry/save drift. Remaining village art/play, bridge/hydro, real W11, second seed, measured mobile performance and Android: NOT RUN until evidence. Target about 18,000 m² is reference, not a fixed rectangle or acceptance quota.

Record actual production choices as A (direct Forge), B (parameterized Forge), C (manual), D (generic gap). Keep handoff entry, JSON/site/source hashes, repeatable real tests and safe rollback on each meaningful batch.
