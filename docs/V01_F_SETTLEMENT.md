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

## F04d · a single connected trace, not a release

Revert this batch only to da490334d1b57d7bd12f1a893456daf03c26783f (F04c). B07 aaeb73b219e29215922a0fc804a7748a86c160b0 replaces only rustic-probe and rustic-finish from the B06 intake. For each loaded cottage: 16 coincident eave triangles removed (1,248 / 1,488 triangles after trim), 38 live colliders, envelope unchanged. Same lot contract, same private assets and same F03 geometry as F04c. No cabinet or well. This test does not need B's separate DEV hook.

Run the staging commands above, then:

```sh
export V01_OUTPUT=.studio-build/f/lots/recheck
node tests/v01-f-settlement.mjs
node tests/v01-f-settlement-verify.mjs --from-run   # includes eight private frame hash checks
node tests/v01-f-settlement-verify.mjs              # public checked-in receipt; no browser
```

Real Chromium 158.0.8127.0, SwiftShader WebGL, Playwright + Rapier via main.ts. Studio session with synthetic progress, 60 Hz controlled host stepping, keyboard walking and actual touch for doors / gate / chart. This is not free-running FPS, joystick coverage, Android, nor an end-to-end player session on a device.

- One uninterrupted host: original meadow → two cottages (open, enter, close, refuse opening in occupied sweep, move clear, reopen, leave and close) → closed garden gate physically stops capsule, touch open, walk past both beds and return, close → brook crossing both ways and return via loop to original meadow. 15,072 ticks / 15,072 move calls, 545.77 m measured 3D travel. The chunk window never exceeded 9. No air, climb, swimming, out-of-bounds, force move or wet character. Static native S4 sampled below 273 bridge steps; minimum vertical separation there 2.292 m. No duplicate hydrodynamics.
- Keep the raw vertical ray flags at cottage step edges: a vertical center ray can see the lower stair while the rounded foot rests on an upper corner. The same B06 local surface distance check ran at every flagged step. Max error at riser support 14.36 mm and on ordinary floors 29.03 mm. This does **not** certify arbitrary stair-edge cold saves. Peak door / garden collider alignment drift 0.0152 / 0.0154 mm. Two independent closed-room cold boots (not counted in route ticks): 0.158 mm / 0 mm measured offset, correct room membership, progress unchanged; 132 further ticks per exit.
- Radar, world overview and zoomed chart: 9 interior samples per live house per view; no exterior false positives or marks on the three reserved plots. Four normal touch zoom taps and reset. Keep rapid post-drag tap loss HOLD; see checks/v01-f/lots/driver-holds.json for the three earlier test interruptions. No synthetic click workaround.
- Stored settlement.json has hashes only for frames; artwork stays private. The receipt gate also rejects 15 corrupted variants. web-default.sha256 lists the 20 default Vite --base=./ output hashes; all matched F04b using identical public inputs and dependencies. Unrelated large route, water-source/shoreline art, arbitrary stair saves, touch joystick, mill, W11, Android, whole village and admission gates remain separate.

## F04e · post-pan touch input, DEV only

Rollback and failure host: 988a9197bea539612819978361481d5491110c4b. With the same F03 geometry, run `V01_OUTPUT=.studio-build/f/lots/touch node tests/v01-f-touch.mjs`. No private inputs are required for this test. It uses trusted Chromium events at 844×390, an actual chart from the game, and captures the projected transform at canvas draw, not the requested zoom. The camera and progress sentinel must not change.

- Prior chart: 3 missed zoom taps out of 12. The button received trusted down/up, but Chromium emitted no click in three cases (17, 64 and 429 ms after a drag ended in this run). Event timing and click suppression vary; do not treat 133 ms from the older field report as a cutoff. No timing-based workaround.
- Four surface-chart buttons only, in DEV when PointerEvent is available: act on valid primary release on the same live enabled target, cancel on capture loss or travel of 8 CSS px, ignore the matching touch compatibility click. Mouse, keyboard and accessibility activation still use native click. No effect on map painting, gestures for selecting a destination or transport. The artificial 620 ms rest in the earlier route test is gone.
- Two runs: 24/24 taps, including 4 browser-suppressed clicks in the first run and 20 with a native compatibility click. Exactly one draw and 1.5× in every case. Seven controls per run: cancellation, release outside, out-and-back, normal touch, mouse, Enter and Space. Extra 10-input sequence verifies no early action, original/full views, both limits and disabled controls. See chart-before, chart-release and chart-bounds in checks/v01-f/lots.
- TypeScript and the 20 default Web hashes matched F04d. This clears only the isolated Chromium reproduction, **not** the installed Android touch path or a production release.

## F04f · G9 image ownership in the joint fixture

Rollback: F04e 7da095bbca582c9b88b914ae895249a812f960ba. Use G9 9e0ed04620af508d512d1d34a3e49ecba8ade348's rural-contact, rural-frame, rural-cultivation and textures audit, retaining rural-section. The same G6b private fixture, same B07 homes and same F03 world. Only the DEV trial opts into the shared path. No irrigation: G10 0eefa9bcd64b57eee5509a204a24a52947469d44 found the feed higher than this stream by 3.198 m even allowing ideal velocity head. No W11 forces or host water changes.

After F04c staging, using an empty output directory:

    export V01_OUTPUT=.studio-build/f/lots/fresh-g9
    node tests/v01-f-decode.mjs
    node tests/v01-f-settlement.mjs
    node tests/v01-f-settlement-verify.mjs --from-run
    node tests/v01-f-decode-verify.mjs --from-run

The last command compares one complete live route with the F04d data and writes a reversible delta, not a new golden result. Without --from-run it verifies only the checked-in receipts and 12 rejection fixtures. Private frames are checked against the fresh route manifest in the preceding step, not committed. For the renderer/CI environment use the same browser and viewport as F04d; see tests/browser.mjs. WebGL pixels or PNGs across different GPUs or elapsed wall-clock runs are not claimed to match.

- The first assertion failed: 32 decoded PNGs vs 21 expected. It counted both dwellings as garden work. Retest traces actual material/bitmap ownership rather than subtracting a nominal constant: 11 house sources and 21 garden decodes with sharing off, 11 and 5 with sharing on. Garden RGBA decode work 1,376,256 → 327,680 bytes, not a device-memory or speed claim. Each sampler keeps its own settings. All 27 slot digests agree.
- Four actual mounts (entry, control, shared, fresh shared) × near/far/near. GPU readback of each fixed view matches its counterpart (725 × 335 × 4; 19 field draws and 1,132 / 808 / 1,132 triangles). This pixel check is separate from the unsynchronised live walk. Five shared bitmaps close on teardown. No retired source reused between new mounts. B07's own 11 inputs are still open immediately after dispose; separate ownership review, not evidence of a persistent leak.
- Wrong image hash and changed texture set fail in the warm test. One deliberately damaged loopback response fails before installation; roots, colliders and unmounted state preserved. See checks/v01-f/lots/decode.json. No persistent cross-scene image cache.
- Full 15,072-tick walk and two real reloads repeated. The replay delta reconstructs receipt a39d6713e8d07a8ade5e0c8bbe23790ec91e3ca2d387ec89d6d3cce1473cdaa8 from F04d with only new live PNG hashes and decode counters. Route, contacts, doors, maps and cold returns identical. Old chart: all 11 pixel hashes unchanged. Unsynchronised initial y differs from the F03 capture (8.1402756 vs 8.1130001 m); it equals tick 1 rather than tick 0. The direct capture and manual 45-step probe match checks/v01-f/e/base-canvas.json and startup.json byte for byte. No new default artifact: tsc passes, all 20 normal output hashes match.
- Still HOLD: production admission, incomplete art/water and continuous threshold-camera review. Android NOT RUN. This is not a distribution.
