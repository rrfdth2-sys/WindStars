# South Saddle → Silver: bounded intertie construction candidate
The preliminary 125.515m horizontal proposal was rejected by the real tree-410 protected-cell guard. Do not use it. Same actual endpoints, treated with a wider original-root influence before solving: 124.203457m horizontal / 124.998059m 3D / exact centerline split at 64.650335m. 50.202090m receiving arc is still a prior candidate, not new distance from this submission.
Two real controlled portals, 236 selected original half-cells with 479 unchanged-plane replacement triangles; 10,620 protected-site checks; 228 legacy cave-mouth and road rays before/after bore opening with no change. Six paired bents, 96 physical toe and cross-beam contacts; 1,787 loaded civil-envelope sweeps, no collision. A separate complete native drive crossed the three new boundaries and one historical seam, traveled 184.500149m per direction without a final blocker and stopped at zero at both ends. The fixture logged the first transient correctly-heighted non-upward head response in lookahead at s266.989m; it did not prevent completing either direction and remains an explicit optimization/review item. At the inner seam the conventional vertical ray near a 25mm ownership boundary can touch the preceding end face and adjacent rail; the independent game-axis and dense 5mm proof found zero actual gap. Production Web, landscape/visual, rain, Android, automatic-through-world and installation acceptance remain NOT RUN.
 
## Reproduce
Run from repository root with exact legacy district JSON (SHA 5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4) and original scenery GLB (SHA b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7).
 
```sh
node --test tests/m02-forge-portal-cuts.test.mjs
node tools/m02-saddle-silver-civil.mjs "$DISTRICTS" studio/examples/m02/saddle-silver-intertie-steel.candidate.json /tmp/m02-saddle-silver-civil
node tests/m02-saddle-silver-intertie-native.mjs "$DISTRICTS" studio/examples/m02/saddle-silver-intertie-steel.candidate.json /tmp/m02-saddle-silver-civil.geometry.json "$STOCK_SCENERY" /tmp/m02-saddle-silver-ride.json
```

Civil geometry generated, not duplicated into Git: SHA 5d8f631dd74b1c8e2cc9dc75cd6946565e6582fe6f1ba1cdfd0d74589fac64cd. Expected steel SHA f781bd0e331e15ca9faf8806964efd060ecb4f593f0562261e80115bc368a92f. Refuse hash/shape/true port changes. No B25, default G, published world map or runtime source modified.

The local tread continuity, old-station exact reverse stop and production test are separate stages:
```sh
node tests/m02-saddle-silver-tread-native.mjs /tmp/m02-saddle-silver-local-tread.json continuous-e12
node tests/m02-intertie-berth-native.mjs
WS_M02_INTERTIE_CIVIL=/tmp/m02-saddle-silver-civil.geometry.json node tools/m02-world-preview.mjs "$VERIFIED_FIELD" /tmp/m02-saddle-silver-web
CHROMIUM=/path/to/chromium node tests/m02-saddle-silver-intertie-web-touch.mjs /tmp/m02-saddle-silver-web /tmp/m02-saddle-silver-journey ride
```
The first Web attempt was refused by the separate sloped end-cap validator. The first journey reached Silver then entirely external SwiftShader watchdog expired while returning. The next complete same-cart physical return reached the original Saddle station under the 40mm runtime station rule but the stricter 20mm precision check stopped the test before dismount or legacy storage audit. Its original 23.853mm early-brake band was reproduced in the real-car scoped native comparison and only this isolated candidate now uses the existing exact continuous reverse stop, with both a physical stop face and foreign-occupancy rejection preserved.
