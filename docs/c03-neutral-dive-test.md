# C03 hold-to-dive and hold-to-surface candidate

Runtime source: `a30ca7691dccea5e596171602e4bcfe8423c0268` on the stable B23 parent `2142576754003ea47c76735ac68ed9f2026e1978`. This patch reconstructs the accepted behavior from existing evidence; the prior unarchived source was not recovered byte-for-byte.

- The current Traversal/WaterField/Rapier path remains the sole motion owner. Vertical inputs are momentary; both cancel each other; neutral submerged motion uses a transient depth anchor. Collision can move that anchor to the resolved position, and dry transitions clear it. Natural resting float near the surface, authored lateral flow and the save schema are unchanged.
- PASS: `node_modules/.bin/tsc --noEmit`; `node tests/c03-math.mjs` (23/23); diff whitespace check.
- PASS: `CHROMIUM=/path/to/chromium node tests/c03-neutral-dive.mjs` (generate the standard assets first with `npm run assets`). Actual headless Chromium mobile-viewport/CDP touch, actual game host, drowned-river S4 current and Rapier mover, with fixed 60 Hz simulation. Test placement uses the diagnostic warp; it is not a continuous route traversal.
- Hold dive for 35 fixed steps: −1.90555 m. Releasing settles within 0.006 mm of its anchor at 240 fixed steps, while moving 0.448 m laterally under authored current. Dual-input pressure held at the same depth. Hold rise for 20 fixed steps: +0.97287 m. Releasing settles within 0.004 mm at 180 fixed steps. The short post-release motion is damped, not a position snap.
- Android device, integrated candidate, APK and existing live save reinstall: NOT RUN. No APK generated. No mainline merge or release.
