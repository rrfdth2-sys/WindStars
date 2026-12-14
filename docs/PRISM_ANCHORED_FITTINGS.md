# 折光大矿厅 · 原装卸栈与木架锚固
Branch: `feature/p1-prism-structure-support` (B19 source `e5cead861578319b20fa98b5e6c0c572146c9b8f`). No APK, key, merge or content update. The project fixture is the exact published B19 map input; the separate authoring recipe opts in only two old fittings. Removing their flags produces the exact original cooked data.

- `loading-bay`: short timber connection from existing deck to north rock, and fixed iron hanger from far existing upright to actual roof. No column in the old track path.
- `entry-collar`: two diagonals take load from the feet of the existing elevated wood collar into actual sidewall. Keep old shelf geometry; the additional nearby crate brace is not installed because it occupied a legacy upper foothold.
- One 144-triangle trim mesh, using original geology shader, no new texture, lights or physical body. A bounded Three.js shell ray and matching Rapier geometry contact measure the connection, holding an extra 0.16 m penetration behind the contact. Intermediate spans must be out of old high stand points and higher than the 2.25 m protected band above legacy floor. If the geometry changes outside the surveyed ranges, re-survey before using this recipe.
- A continuous real Chromium/Rapier dry traversal reached 星泉密殿 in 3,723 simulation frames from 折光大矿厅 via the original corridor; six old anchors and isolated tab reload (0.9 mm) passed. The normal Playwright verification does not exercise a real Android handset or alter real player saves.
- Same-position capture near the portal: 21:28, fixed viewing position `[-124,-7.7,-91]` facing `[-111,-7.1,-91]`. The two tighter frames use the same pose in before and after tests, unlike the original player's hand-held view.

Run from the repo root with the standard runtime asset closure and Playwright/Chromium:
```sh
mkdir -p .studio-build/prism
# use a fresh selected.json output path
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/selected.json
node tools/forge.mjs trial .studio-build/prism/selected.json studio/examples/s6b-continuous-tour.json .studio-build/prism/production
node tests/prism-support-live.mjs /path/to/exact/b19/districts.json .studio-build/prism/production/districts.json .studio-build/prism/comparison
```
Orig cooked map SHA `ad7bb3427d72304143adcfbce78909a860276620c29c92d761e58e528d0363b9`; revised cooked map SHA `2b336efc2ff67077f9af5365503913d7af53ff78b31cee733ba5f45e1e788811`. No C06 change.

## Grounded revision (right-side only)
The parked loading bay remains exactly as before. At the right entry, 416 original floor/drill candidates around the two wood feet were screened and free-standing posts in these prospective areas would consume old footholds. The revised visual uses two existing colliding piers at (-119, -85) and (-107, -85). Their lower barrels become stone plinths and thick timber legs, with load-bearing caps joining each old elevated jamb. The old cylindrical collider and path remain unchanged: 0.62 m radius and 9.5 m height; footing corners remain under 0.61 m from center. The floor and old jamb underside are ray-tested against real meshes, and the ground is also checked against Rapier.

Pass `grounded` as final argument to the candidate test to generate the revised project, and to the live test using the previous four-anchor candidate as baseline. Revised cooked SHA `eee6802f888cfe09ccff37a0ed794d289a8b3697bad703a64cc532e0b87c9691`. This independent checkpoint is pending paired visual and old-space regression after environment recovery.

## Roof-bearing revision (right-hand rock support)
`prism-roof-v3` extends the two grounded wooden legs to a full-width roof header. Three roof packing braces span the short gap between the header and the dipping central rock. Each pad is fitted against four actual underside triangles and checked against the corresponding Rapier ray, not a rectangular tunnel of guessed height. Short upper knees support each end of the header. The prior right fixture can still be seen behind the new bearing frame. The left metal hanger and deck bracket are not altered.

The old column cylinders and lower path do not change. New reachable overhead components share one static trimesh with their exact drawn faces. The central opening and known raised foothold are checked alongside physical upward/sideways move, retreat and floor transit. No new light, feature ID, Android code, package signing, water data or external map changes.

Use the `roof` variant of the existing candidate and live test commands; compare to the prior `grounded` cooked map. Final roof candidate data SHA `2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d`.

Verified on the non-luminous roof runtime source `409a05ed1d5295533b821219c5df2109cbb62515`: 12 fitted roof contacts and two old ground contacts; center opening 3.895 m against the character's 1.72 m capsule. One collider added (836 → 837), exactly the overhead new wood mesh. A vertical capsule sweep stops under the beam; the original center passage and 750 ground, 63 raised, 384 pier-perimeter and five water samples stay unchanged. A 3,723-frame Chromium/Rapier route from the west mine to 星泉密殿 and a 1.4 mm isolated reload passed, no real Android or actual player save used. At the near roof camera, the structural rail and three footed wedges visibly meet the rock.

Paired side-flight recipe x=-109.3, foot y=-7, z=-83.92, toward the rafter: old specimen travels 1.220 m; roof specimen travels 0.108 m and can immediately pull back 0.700 m. Vertical ascent stops at foot y=-7.537, below the measured beam underside y=-5.805.
