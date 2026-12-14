# M01-P / B2 one-segment replacement: HOLD

Only one signed-off-for-test candidate replaces the flat P proxies across s=4–8 m. It is **not accepted for production**, not a station/automatic controller test, and not part of A2. Existing physical P harness uses WindStars Physics/Rapier, fixed 1/60s, 280kg compound dynamic cart, control forces unchanged, fixed cart orientation. No poses written after construction. Rotation is +90° about Y, mounting B2 +Z longitudinal to P +X (B2 right maps to world −Z); mount x=−28, y=142, z=31; rail top 0.18m above base. The deck remains a common safety floor. Separate B2 visual and collision files are validated by SHA-256. Collision triangles are built from GLB positions/indices and their actual scene transforms, not mesh bounds. Test route and inputs are ephemeral; original files are not distributed by this commit.

- Nominal combined GLB rails independently support the four correct wheel treads. No ballast/sleepers/flanges/hull load during ordinary braking/coast on the installed 4m segment. Unperturbed coast crosses both seams including the rear axle and reaches s=10.387m vs s=11.052m in fully proxy lane. Same-force approach speeds differ (2.620 vs 2.771 m/s); stop after 900N brake is 0.894m/0.700s vs 0.997m/0.733s. This is **not** a matched-speed braking comparison.
- The 85N·s lateral perturbation with both wheels initially inside the segment fails. The corrected B2 run rises ~54.2mm over baseline rest and stops with centre still at s=8.115m, rear axle ~7.335m. Fully proxy run remains supported and coasts beyond s=11m under the same impulse sequence. The first major climb/velocity loss is near s=7.10–7.15m (front axle +.78m), correlated with the exit seam but not proof of root cause.
- Original stock slab control supports the flanges instead of bearing through the treads and stops at ~s=7.552m without the lateral perturbation. Omitting only the corrected B2 right rail leaves a distinct large lateral excursion (−.932m), with sleeper/ballast loading and missing right tread support. The unaltered base and all other colliders remain.
- No production rails/maps/saves changed. No acceptance of 8m/curve/slope/turnout/lift/riding/full pack/Android or A2, all NOT RUN here. Next isolated gate is continuous rail-end contact profile / flange transition, repeating precisely this disturbance without retuning, then speed-matched braking if the disturbed seam passes.

Reproduce from this checkout with existing WindStars browser deps and Chromium:
```sh
CHROMIUM=/path/chromium \
M01P_B2_VISUAL=/path/rail_straight_4m.glb \
M01P_B2_SLAB=/path/original/rail_straight_4m_col.glb \
M01P_B2_CORRECTED=/path/verified/rail_straight_4m_col.lab.glb \
node tests/m01p-b2-straight-swap.mjs .studio-build/m01p-b2
```
Use the author-supplied stock visual/slab privately; recreate exact corrected collider from B2 QA 18f0449d8fc2443661817e6461460abac465cfaa or successor 8322fb6. Test rejects substituted bytes. Trace rows are [s, base-relative chassis Y, centreline-relative Z, vX, contactByB2Part]; contact lists order four treads, four flanges, hull, cargo, recording count and summed normal impulse. No high-performance/mobile claim.
