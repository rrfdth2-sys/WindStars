# V01-A / isolated terrain intake (B24 → Creekwind)
**Checkpoint f6adb8bb285e1af59ad1fc96742c4efe0926a5ee**, runtime b74e0f4b1d5adee65c5fe48718587892db5e1fae; base 9f32f9c7f71ad661cac8a64403fdf3426cf46636. No merge or APK. Read docs/evidence/v01-a-* alongside this file. This is a terrain slice, not an inhabited village or a release gate. D owns the map, C S4/W11, E layout and access, B buildings, F joint entry.

## Contract / source
* East was chosen because it has the measured S4 ravine receiver as well as a dry shoulder. All four sides were sampled on B24 (497 integer posts per edge, see survey). +X east, +Z south, Y up, m. Old playable boundary ±248 inclusive; rendered apron ±260. At x=248,z=132 the local old 8m x 4m dry strip is as steep as 25.24%; the route was tested in Rapier, not declared walkable from this statistic. Old ravine bed at x=256,z=15.301 is −2.45. Beyond ±260 **no old survey exists**.
* studio/examples/creekwind-boundary.json is an ordinary Forge schema-2 recipe, exterior.version=1 in studio/forge/exterior.ts. Authored seam endpoints and bank/ridge parameters are B/C; A = Forge field, mask, indexed collider cells and run-time IDs. Boundary selection / hand-tuned profile and route are C. A genuinely automatic site-selection/legacy obstacle-aware approach planner is D (not implemented). No new engine. Channel points and sections are generated/excavated dry geometry only; no new S4 water, W11 or turbines are claimed. The shared port must remain distinct from the old analytic end cap. Do not change the legacy lake level.
* src/cartography/exterior.ts: ring is open, integer absolute XZ. Only the first–last edge is shared. Storage AABB, ghost samples and outer triangulation padding never confer movement or save ownership. src/cartography/active.ts gates data to opt-in trial/showcase, excludes Android release, preserves B24 ownership and exact heights through its 2m lighting apron. src/land.ts, src/physics.ts use the same 1m diagonal and exteriorCell; 32m mesh chunks frustum-cull, **not yet streamed out of RAM**. src/peaks.ts and src/world/scenery.ts relocate conflicting horizon layers only in opt-in worlds. Restore/camera/physics clip using the common mask. Original region IDs and progress schema stay unchanged. Undo by dropping the isolated district or reverting the feature branch, not by editing B24 saves.
* First geometric movement mask 246,016 → 264,113m². Of +18,097m², 1,838.118m² reuses old render apron and 16,258.882m² lies past +260. **Not** a claim every m² is walkable. 4,811 AABB posts outside ring including 809 guard samples. No missing interior posts. Same project twice yields same output; changing one region does not recompile jade-valley. Second relief/seed/ring 17,941.5m². West reflection compiler only.

## Evidence and holds
* v01-a-boundary.json: 22 rejected negatives, cache, shape, alternate seeds. v01-a-r3-skyline.json: 26/184 background instances relocated, 158 unchanged; 20 close rays before vs 0 after. v01-a-r3-village-ground.png is **actual terrain only**. v01-a-r3-walk.json: old [240,132] to [315,94] and back, 2,782 keyboard 60Hz ticks, 0 airborne/climb/warp/border violations, 2 crossings; cold reload 0.19mm error. v01-a-old-edge-negative / fixed: 2m quantizer lighting drift fixed; host compare 247,009 old integer posts, 256,036 mesh vertices incl shared tile edges, 100 LOD pairs, height/ownership/position/color/normal/topology equal; 159 render seam heights exactly matching. v01-a-second-walk.json post-fix real second-seed traversal 2,764 ticks, 0 airborne/climb/warp/border, cold progress matched. Raw frame counters are scene snapshots, not a mobile performance profile.
* **HOLD old Jade approach**: not the qualified 8m old shoulder crossing. tests/v01-a-jade.json from [203.723,166.411] reaches the extension and returns over both boundaries. Farther back inside the old map [189.017,132.255], the actor was airborne and restore returned null. Tree/rock proximity is a hypothesis, not a contact-ID proof. v01-a-jade-obstacles-HOLD.json: longer complete 5,883-tick alternate [199,163] route encountered 381 airborne / 21 climb ticks. v01-a-jade-steep-* HOLD: two separate steep stops 69.5mm and 58.9mm off versus 50mm gate. Do not move old trees, flatten the old mountain, bypass restore or loosen tests. Next: use directional steering to skirt actual B24 obstacles along both directions; the keyboard pilot drives diagonally to the shorter axis first, so returning the same point list does NOT guarantee the same trajectory. Verify actual touch, probe collider IDs if needed. Re-test on F's joint candidate, no need to repeat accepted dry evidence just to re-film. Buildings, bridge, connected water, world map, device performance and Android install are NOT RUN here.

## Reproduction (clean isolated checkout; Node 24, installed locked B24 dependencies + B24 assets)
```sh
mkdir -p .studio-build/prism
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/loading-bay.json loading
node tools/forge.mjs generate .studio-build/prism/loading-bay.json .studio-build/production-probe
node tools/forge.mjs generate studio/examples/creekwind-boundary.json .studio-build/creekwind-r2
node tests/v01-a-survey.mjs > .studio-build/survey.json
node_modules/.bin/tsc --noEmit
npm run test:forge
node tests/v01-a-boundary.mjs
export WS_NAV_TIMEOUT=180000 # CHROMIUM=/absolute/path/to/Chromium if needed
node tests/v01-a-protection.mjs
node tests/v01-a-ray.mjs
node tests/v01-a-walk.mjs
FAST=1 V01_RECIPE=.studio-build/v01-a-second.json V01_OUTPUT=.studio-build/v01-a-second-walk node tests/v01-a-walk.mjs
# Unresolved approach: expected non-zero until an actual route passes.
FAST=1 V01_APPROACH=tests/v01-a-jade.json V01_OUTPUT=.studio-build/v01-a-jade-check node tests/v01-a-walk.mjs
```
Canonical B24 district JSON SHA-256: 928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080; A district c747aec5fa5d5047bc411b9e68bf86057fa88ca18647a5afe61301dd869cefa8. Real host uses the existing /?studio=2 game and its tab-local trial, with both B24 districts plus the generated extension. No production assets or storage modified.
