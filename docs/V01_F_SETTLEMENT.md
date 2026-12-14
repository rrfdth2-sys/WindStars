# V01-F04c · joint assembly (DEV only, NOT admission)

Base/rollback: F04b 1a1e6133565c58e5a6e31f78c8832a8cd34b81d2; disable the query to remove this assembly. No enrollment of any candidate, no persistent-format or production-map edit. A clean clone does **not** contain the private models or generated batch.

- B06 b3a7c9adb187d4b1cd7f41d30805ea7a9176c2c5: probe, seats, clearance and lots. Only lots' approved *test footprint* list changed to additionally accept the exact bridge district F03 (not an arbitrary map that resembles it). F03's last Way removed → F02 byte match in tests/v01-f-bridge.mjs. Real B06 contact proxies required before drawing both footprint faces per house.
- G6a 0970598d1b6d4cdcba4b444e6cf780b1e1cff52b two-layer scatter. G6b ae2c105c7baf1bedb73cef78131cbd370902e274 rural-contact, frame, section, cultivation and garden-layout.json (renamed evidence path), no asset generation. One small fixture only: one gate, two short wings, two beds, one **dry** channel, eight socket-bound plants. No well, furniture, powered mill or irrigation simulation. Assembly data, units, hash pointers and upstream contact contracts in checks/v01-f/lots, studio/forge/rustic-*.json and checks/v01-f/e/layout.json.
- Single DEV switch in the real main.ts, before the normal restore: /?studio=2&creekTrial=1 plus a valid F03 studio trial in session storage. Existing doors, gate and railings share the same non-climbable classifier. One host tick per frame, old interaction first. No warp, second runtime, duplicate water forces or synthetic hits.
- Initial live boot failed **unsupported/buried** in groundContact → contactFit → mountGarden, despite six isolated field fits. The unstreamed Rapier ray was 0.680 m below the field. Preload the ordinary 3×3 window (without stepping or moving the character) before mounting; restore that window in finally before native save restore. Measured 19.20199916 vs 19.202 m at the check point; all 6 real structure fits, 8 root probes and the original local filters then ran.
- Assembly scoped only: two mounts (76 colliders), 6 rigs, 5 crop proxies, 3 seedling exclusions, 4 footprint faces; 38 checked private files. Duplicate mount and changed terrain rejected. Unmount removed 118 colliders and 16 scene roots. Teardown retry unchanged. Full walk/interaction/actual map pixels require a separate route receipt; no Android run.

Recreate after F03: see docs/V01_F_BRIDGE.md. Supply only the four B06 files and G6b content-addressed cache generated in their original isolated labs. Use a loopback-only local DEV server, never expose those directories; no redistributable asset set is being created here.

```
node tests/v01-f-stage-private.mjs "$PRIVATE_V01B_DIR" "$PRIVATE_V01G_CACHE"
export V01_OUTPUT=.studio-build/f/lots/recheck
node tests/v01-f-plot-survey.mjs
node tests/v01-f-mount.mjs
```

The six-place static survey only checks the height field; the mount test checks actual streaming, probes and teardown. Public receipts in checks/v01-f/lots; private cache, hashes of binaries and screenshot archives are distinct. Retain the F01–03 open holds, arbitrary stair-edge saves, candidate art review, and release gates.
