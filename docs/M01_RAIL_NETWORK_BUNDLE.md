# M01 railway network: integration and release gate

The accepted internal double-track benchmark is c6bf15e; QA6 remains the last user package until one combined successor is reviewed. Do not release the two-port checkpoint or the interim combined artifacts. This branch does not modify B25 or the formal world. The usual preview identity and its test-only certificate continue independently.

## Reproduction

- `npm run forge -- rail studio/examples/m01-network-batch.json` compiles one versioned batch of physical, fixed rail paths and identified transfer ports. It validates grade, curvature, actual 3D position/tangent at every port, role, topology and connectivity. Stable edge IDs shared where rails really coincide. The `low-loop` topology is a second deterministic batch variant, retaining four directed legs instead of six, not a decorative copy.
- `node tests/m01-rail-network-forge.mjs`: topology/controller bench (including hostile choices, auto destination, cancelled route, test obstruction and shaft/rotor continuity). Does not substitute for release.
- `CHROMIUM=... node tests/m01-rail-network-port-colliders.mjs`: real Rapier shapes matching actual generated gates. Deliberately wrong granted path cannot cross the visible closed physical return gate; all sockets close while moving; only the rotor's measured alignment opens the appropriate gate.
- `CHROMIUM=... node tests/m01-rail-lift.mjs`: standalone dimensional/geometry/occupied negatives, rising and empty-shaft reset. Runtime physically aligns the same lift before transfer. Independent source: e6c8041 + fe67644.
- The same one signed preview APK should run both `tests/m01-rail-qa7-low-touch.mjs` and `tests/m01-rail-qa7-network-touch.mjs` via Chromium AppAssets. Low loop: manual controls, occupied stop, physical route/rotor, safe arrival. High route: measured lift and return, auto destination, live change and manual takeover, all four map station markers. Include metadata/signer, exact captured APK digest, visible map/scene and any failures. No Android native claims without actual device.

## Player experience and ownership

“矿山环线” defaults to the network: parallel west outbound/return; four-port hub (west-in, west-return, east-loop, north-in); high lifted loop and low undulating loop, physically sharing the northern return throat. Named stop access: 出发站, 岔口驿站, 观景高台, 归谷站. Measured compile maximum grade 17.4%, minimum curve radius 7.23m, upper banks to 12.7°. The cart uses the existing longitudinal integrator; only the active arc advances. Turntable and lift take ownership only when safely stopped/centered with gates closed, and supply a held geometric pose. Actual collision query boundaries remain in Rapier; Rapier never drives a second integration. Intermediate stops and rejoin share actual geometric positions, not teleport interfaces.

Forward and braking occupy a centered safe-area row on directed rails, with the separate old sample retaining forward and reverse. Directions are stated on the chart, not inferred from the camera. “自动” opens a destination menu. Any genuine drive-key press cancels automatic driving; a mechanical transfer already underway still completes safely without automatically resuming traction. Map data never changes ride control or saves.

The map reads real ordered track samples and dynamically overlays cart position/orientation, accepted plan and current mechanical bridge. Four station points are from matched track locations. The scope is an isolated chart, no world-map edits.

Safety scope: this preview intentionally starts a fresh coherent run after cold boot or “回到起点”: west-in locked, lift at low port, zero velocity, no prior automatic command. It does not restore an interrupted shaft/platform trip across process death. In the live host cancel/restart of destination automation cannot override a mechanical gate; an accepted transfer continues to a locked stop, and newly requested auto traction must still pass the same guarded path. One-way motion is capped exactly at the lower lane/vehicle limit. Do not treat the R01 audit prototype as the production controller.
