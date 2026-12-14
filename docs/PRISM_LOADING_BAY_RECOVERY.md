# 折光大矿厅 · 左侧装卸平台承托复原

Base: B22 accepted technical checkpoint `4b636ce108f1f8f1c4d8f3f10880e16dfe660dc3` (B22 runtime `409a05ed1d5295533b821219c5df2109cbb62515`). This branch does not merge, package, sign, or re-release the game.

## Repair

The previous left wall link and right-end iron hanger were already present in B22. The current opt-in adds paired cantilever arms to the nearby load-bearing stone columns. Each arm mates to a longitudinal support saddle under the unchanged loading deck, and to its existing grounded column via a short steel shoe and diagonal knee. The right-hand rock bearing and existing piers still have their original construction. No new floor posts, lights, rail links, navigation, assets, routed volumes, or saved-world schema are introduced. The overhead timber receives one exact static Rapier trimesh so a player who reaches it cannot pass through it.

Both platforms share the existing dressing assets; no new games or rendering dependencies. Editor acceptance rejects moved fixture coordinates and restricts the loading variant to the measured district and exact legacy location. The loading variant generated district SHA-256 is `928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080`. Replacing only the new left flag restores every cooked B22 byte.

## Reproduce (isolated host)

```bash
node tools/assets.mjs
mkdir -p .studio-build/prism .studio-build/prism/b22 .studio-build/prism/bay
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/b22.json roof
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/bay.json loading
node tools/forge.mjs generate .studio-build/prism/b22.json .studio-build/prism/b22
CHROMIUM=/path/to/chromium node tools/forge.mjs trial .studio-build/prism/bay.json studio/examples/s6b-continuous-tour.json .studio-build/prism/bay
CHROMIUM=/path/to/chromium node tests/prism-support-live.mjs .studio-build/prism/b22/districts.json .studio-build/prism/bay/districts.json .studio-build/prism/comparison loading
```

The dense under-platform guard checks both measured bounds and old physical positions, not just the usual route. No installation, no Android handset or actual player save slot is used.

## Verified on an isolated rendered game

- [Paired host receipt](../checks/prism-bay/paired-host.json): 496 extra under-platform samples plus 750 floor, 63 raised, 384 pier-perimeter and 5 wet samples were identical to the recovered B22 runtime. Eight underside deck contacts agree with Rapier; both original rear pier radii are retained. Exactly one matching overhead collider is added (837 to 838); runtime does not add lights, a draw batch, or transit nodes. The paired draw sees +96 model triangles.
- Separate under-platform capsule comparison from the same start: the approach beneath the bay reaches the same position (z −98.590) on either runtime. An ascending capsule against the new arm can no longer get above its actual underside (isolated cast y −7.717); B22 without the arm reaches feet y −6.275 at the same site. The right rock support's vertical/side impact, retreat, normal floor path and 3.895m opening produce the exact same results.
- [Continuous route receipt](../checks/prism-bay/continuous-route.json): complete 3,723-step underground trial, six restore probes, guarded original slot untouched, isolated reload error 1.4 mm. This run explicitly starts the final exact source and verifies source immutability.
- [Whole-camera receipt](../checks/prism-bay/whole-camera.json): both existing stone columns and their bases, both brackets, and the original minecart fit in one native live game frame. First iteration is not eligible: the new diagonal was raised after the dense gate failed on prior floor points. That retest passed after the reversible clearance correction. The earlier route receipt rejected its own run because source changed mid-run; the final independent receipt above supersedes it.

NOT RUN: Android hardware, sustained device performance, actual player archive, a full major release or formal mountain construction.

## Additional integrated browser gate (no release)
[Production-origin smoke receipt](../checks/prism-bay/production-origin.json) was run on runtime `4101c4b`. The real production build substituted the verified Forge districts once, copied exactly the 12 approved art dependencies and disabled dev hooks. Chromium at the Android asset URL retained the synthetic L−1 Prism save in local storage, with 46 mm settling and unchanged 0.27 volume. The tab's deliberately invalid developer fixture and query did not select an alternate scene or session save. Plain Web without a fragment began in 风语草原. The normal scene and its mobile controls rendered without debug or console errors.

A real touch at the loaded Prism position generated one Web bridge cue `haptic:slash` into a local MessagePort. The next touch with feedback switched off added no cue. Android/Game.java, the action UI and `src/core/files.ts` are byte-identical to B22; the browser probe does **not** measure native vibration, Android installation, OS upgrade, signing, or real saves.

```bash
# Run from a fresh workspace with matching dependencies and generated game assets.
mkdir -p .studio-build/prism
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/loading-bay.json loading
node tools/forge.mjs generate .studio-build/prism/loading-bay.json .studio-build/production-probe
NODE_ENV=production node tests/prism-bay-bundle.mjs
CHROMIUM=/path/to/chromium node tests/prism-bay-production-origin.mjs
```
