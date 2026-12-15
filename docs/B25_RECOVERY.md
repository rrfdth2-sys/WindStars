# B25 offline QA recovery after workspace loss

This is a reconstruction of the frozen local **unsigned** F05/B25 QA lane only. It is not a new admission, signing request, installation, or release. Use disposable restricted directories outside any shared/public asset tree. Keep the original B24 APK and both vendor ZIPs unchanged and never commit raw/derived assets, APKs, keys, or test profiles.

## Inputs and proof pins

| Input | Immutable reference or digest |
|---|---|
| B24 private update APK | SHA-256 `7450f311861139f418a50fd06a62f0dab7ad19bb8cda4a19b3cb13f4c8e68658` |
| B11 Rustic Village source ZIP | SHA-256 `63432d37b06271fdc75ab0b853c33f352e9b4617a61e0e901729f32f82161a4e` |
| G Rural Life source ZIP | SHA-256 `620f135b59fa9f922b4c76920ef5b67434751158947838cda4a83866a3bc5f8e` |
| As-built B24 runtime source | `9f32f9c7f71ad661cac8a64403fdf3426cf46636` |
| B24 + Android version-reader control | `68d391d4a4cf95286cb4b298fdbf66c57d35bd23` |
| F05 runtime / F05c evidence | `49de70ae96217fb7c356bb05e28964af78568383` / `4190857bbff8c97d56f05f3bc74bb2abba9ef8df` |
| B11 preparation and provenance | `127248549f710fa26256dda568e2b1487cee5792` |
| G6b generator and prototype/instance tests | `ae2c105c7baf1bedb73cef78131cbd370902e274` |
| G private budget proof | `ac4bee6`, `checks/v01g/private-budget.json`, SHA-256 `e100b836c4dd4f6c44aa5e0cda9716fce84f905442b688adca94f3c794345cf9` |
| Node and dependency versions | `24.24.0`, Vite `6.4.6`, Three `0.180.0`, Rapier `0.17.3`; lock SHA-256 `42709e94cc046b50e3cc48bd459e8b8b19d0668e77df05e8fe71bee9c64de30f` |

Exact commit objects and trees are needed by the RC preflight. If a full Git fetch is impractical, GitHub's archives for the four commits can be imported into a disposable Git object database and accepted only if their recomputed Git tree SHAs match the actual fetched commit objects. Do not substitute a tree from a nearby feature or use a mutable branch tip.

## Reconstruct and compare

1. In a clean F05c checkout, extract the six missing public runtime files from the validated original B24 APK's `assets/` prefix into `public/`: `basis/basis_transcoder.js`, `basis/basis_transcoder.wasm`, `liora.glb`, `pavilion-far.glb`, `pavilion.glb`, `scenery.glb`. Check all seven entries in `checks/v01-f/runtime-assets.sha256` (the remaining file is tracked).
2. Still in F05c, use the existing Forge and produce the B24 staging and both layout views separately:

```sh
mkdir -p .studio-build/prism
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/loading-bay.json loading
node tools/forge.mjs generate .studio-build/prism/loading-bay.json .studio-build/production-probe
V01_OUTPUT=.studio-build/f/roads V01_RECIPE=studio/examples/creekwind-s4.json node tests/v01-e-layout.mjs
V01_OUTPUT=.studio-build/f/dry-recovery node tests/v01-e-layout.mjs
node tools/forge.mjs generate .studio-build/f/dry-recovery/project.json .studio-build/f/dry-recovery/compiled
node -e 'process.stdout.write(JSON.stringify(require("./.studio-build/f/dry-recovery/compiled/districts.json")[0]))' > "$PRIVATE_RUN/dry.json"
```

   The canonical B24 districts digest is `928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080`; hash `JSON.stringify(JSON.parse(text))`, not the pretty-printed file. Wet roads `project.json` file SHA-256 is `0138ddd1fe07e0b91ddd4a6e38718069ef91973592fc5933d6be3126844ca81c`. The dry fixture is `2ef6898aa8b03c6259b0ee4a069b1fe9f5a9df4e039394588ba539a11d37f135`; the canonical **F05c default** `studio/examples/creekwind-layout.json` is `75c01bfca52bea32f7a476100f40f88d2ecefb5ea17b3f03c02072b62da6a30f`. Do not feed the older E `1eafae1` standalone defaults to the G6b check. Its dry and layout checksums differ. F05c includes `earth-v1` and the corrected housing envelopes.
3. Run B11's `python3 -B tools/v01b_prepare.py "$WS_B_ARCHIVE" "$PRIVATE_RUN/b-private"` using the unmodified B11 tools and the locked B ZIP; this emits four precise models and a private index, not new admissions. Save exact `checks/v01b/provenance.json` from B11 as `WS_B_PROOF` (SHA-256 `40eb835974d478f37a3bbf38cb25dc0fb125872f3119f076652626fe9dc3e9cd`). Save the G proof separately at `WS_G_PROOF`.
4. In the clean G6b checkout: `node tests/v01g-garden.mjs "$WS_G_ARCHIVE" "$PRIVATE_RUN/dry.json" "$F/studio/examples/creekwind-layout.json"`. The original runtime cache is `$G/.studio-build/v01g`. If the first run reports cache generation when its repeat/cache requirement expects zero, keep that receipt and rerun unchanged after confirming the generated immutable batch exists. The required 14-instance batch SHA-256 is `05f3667fc89c521396fcf5c731682adc222ecb340199fa4df7a42a099123bf58`, candidate HOLD. Any substantive mismatch stops the recovery.
5. In F05c: `node tests/v01-f-stage-private.mjs "$PRIVATE_RUN/b-private" "$G/.studio-build/v01g"`. Require 38 files, scope **local unsigned only**, manifest SHA-256 `75ba009a823151f282af85f02a1ebdf29d5337dc874b6bdc53904e3e1164abc6`. With both provenance file variables exported, run `NODE_ENV=production node tools/creekwind-build.mjs --unsigned-private-test f03`. Require **71 files / 19,784,056 B** and inventory SHA-256 `1c01fa25581b085ee9084a058897e833a0dff2983677912c9c7759b506e044df`.
6. In a disposable RC checkout, put the exact rebuilt B24 districts at `.studio-build/production-probe/districts.json`. With `WS_V01_F` naming the F05c checkout, and `WS_B24_SIGNED`, `WS_B_ARCHIVE`, `WS_G_ARCHIVE`, `WS_B_PROOF`, `WS_G_PROOF` exported, run `node tests/b25-f-stage.mjs candidate-control --build-only`. The option skips only the previously frozen browser replay, not preflight, byte checks, typecheck, or storage checks. Require **71 files / 19,785,138 B** and inventory SHA-256 `ad6dddd474e6c7fcc9b96c6bbfa19121eceb178d22dc265bb9a702d8ceab71e4`. 
7. Regenerate the 38-file review via `node tests/b25-item-review.mjs candidate-control`, and compare to `checks/b25/item-review.json`. Still HOLD. For a continuous route whose earlier recording was lost, run `CHROMIUM=/path/to/chromium node tests/b25-continuous-touch.mjs candidate-control recovery-r1 --half-dpr`, using a new run ID each time. This option changes only browser framebuffer scale (CSS viewport stays 844×390, DPR 0.5), records the actual framebuffer, and retains the no-DEV entry and every route and input threshold. It is a Chromium/Rapier actual-input test, **not an Android or mobile performance test**.

Continue at [device QA gate](B25_DEVICE_QA.md). A matching Web payload or offline envelope cannot extend its source permission or substitute for an actual signed in-place Android test.
