# B25 preparation | Web integration review, not an update

**HOLD.** This branch has not approved Creekwind, a rail ride, a save protocol, any signing or distribution. Keep two different tests distinct: (1) the SDK identity probe is the exact B24 world with the version reader; (2) the private F05a Web overlay is a separate, non-distributable village test. No package or signing material is checked in. No changes to the B24 branch.

## Frozen inputs

- [B24 release receipt](R01_ANDROID_B24_PRIVATE_UPDATE.md), source `9f32f9c7f71ad661cac8a64403fdf3426cf46636`, release notes `06439e6c4e6809bd63a088455435e854e2986297`. Reconstructing the [Forge recipe](B24_SIX_PROVEN_RC.md) before the UI change matched 33/33 assets extracted from the SHA-pinned signed B24. Host package, one v2/v3 signer digest, and baseline Forge district hash: [SDK evidence](../checks/b25/identity.json).
- Version feature `72ef384e60f8aee27e9c3d35cd77caafeaa27b53` ported together (host, settings, style, reader), with the old static title/splash numbers removed. [Control source](https://github.com/rrfdth2-sys/WindStars/commit/294264c3788ac6511e1318cb859633afb8957daf). Android supplies installed package metadata; no guessed number in the UI. The unsigned control compiles for the same package with versionCode 25, no permissions, 16 KiB alignment. Its four changed assets are the entry HTML, index JS/CSS and regenerated SW. It is destroyed after extraction checks. This is **not** installation or update testing.
- [Real browser trace](../checks/b25/replay.json): clean signed-B24 production assets → unsigned control's extracted assets → cold control reopening, three Chromium processes sharing the same temporary profile. Playwright touch entered via the normal joystick, picked up star 001, changed three options, opened the map, swung once, walked again, and exported through the UI each time. Old/new regions, layer, progress, options, frozen clock, position and export checksums verified. The first restore error was 0.866 mm; second 17.529 mm, both below 50 mm. No save was injected, no user file was read. [Storage checks](../checks/b25/storage.json) are separate regression tests.
- On a virtual 844×390 CSS-pixel viewport, the app used WebGL2 via Chromium SwiftShader. HTTPS appassets **transport**, aapt2-derived metadata and the message sink are test substitutes. Performance samples cover the grassland only, with real unthrottled game clocks but variable machine load. Raw frame intervals are software-renderer diagnostics, not handheld FPS, handset memory, haptic force or performance approval. Android OS, WebView install/upgrade, native export, real vibration and the player's own save: **NOT RUN**.

## Reproduce from a clean checkout of this checkpoint

Use x86-64 Linux, Node 24.24.0/npm 11.21.3 with the locked dependencies, JDK 21, Android SDK 35 Build Tools 35.0.0, ECJ and android.jar pinned by the probe, zip/unzip, and Playwright Chromium (trace has exact version). Set `WS_B24_SIGNED` to the immutable private B24 artifact and `CHROMIUM`, `ANDROID_JAR`, `BUILD_TOOLS_DIR`, `ECJ_JAR` to local paths. Do not supply a signer. Restore the production public assets via the original B24 recipe or extract the **six untracked** generated files from that verified package as below. New runs have different save/timing hashes. Future changes to runtime sources must not be represented by these control receipts.

```sh
set -eu
test "$(sha256sum "$WS_B24_SIGNED" | cut -d ' ' -f1)" = 7450f311861139f418a50fd06a62f0dab7ad19bb8cda4a19b3cb13f4c8e68658
for f in basis/basis_transcoder.js basis/basis_transcoder.wasm liora.glb pavilion-far.glb pavilion.glb scenery.glb; do
  test ! -e "public/$f" || exit 1
  unzip -p "$WS_B24_SIGNED" "assets/$f" >"public/$f"
done
mkdir -p .studio-build/prism
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/loading-bay.json loading
node tools/forge.mjs generate .studio-build/prism/loading-bay.json .studio-build/production-probe
NODE_ENV=production node tests/prism-bay-bundle.mjs
node tools/offline.mjs .studio-build/production-probe/web
./node_modules/.bin/tsc --noEmit
npm run test:storage
node tests/b25-package-probe.mjs
```

`--sdk-only` skips browser replay. A successful SDK-only repeat produced the identical unsigned SHA-256. The only SDK inputs to apksigner are for **verification**. Output receipts live under ignored `.studio-build/b25-review/`; compare both Web and package hashes before reusing a prior replay.

## External private set

[Source audit](../checks/b25/sources.json) independently hashed both original ZIPs/notice entries and revalidated the 38 selected local files (767,702 bytes) through F's pinned private-set contract. An upstream CC0 declaration and a byte match do not override **HOLD** on gameplay or authorize raw uploads. In a separate F checkout with the private manifest restored according to its own procedure, set `WS_V01_F` to that checkout, `WS_B_ARCHIVE` and `WS_G_ARCHIVE` to the two original local ZIPs, `WS_B_PROOF` and `WS_G_PROOF` to the checks/v01b/provenance.json and checks/v01g/private-budget.json receipts. Run `node tests/b25-origin-audit.mjs`. Mismatches invalidate the source review. Do not put these files in public/.

## F05a incoming gate | historical HOLD

[First F05a screen](../checks/b25/f05a-scope.json), exact [donor](https://github.com/rrfdth2-sys/WindStars/commit/49de70ae96217fb7c356bb05e28964af78568383). This receipt evaluates F's *own* Web output, not the version-integrated control. It checks the immutable production inventory, pinned archive and declaration bytes, B24 base districts, absence of DEV entry points, support records, raw browser runs, and screenshot hashes. The in-memory negative cases mutate copies of those records. All sixteen were rejected. Missing or malformed inputs fail closed.

- 71 local files, 19,784,056 B. Of these, 29 are identical to the signed B24 payload (28 invariant assets plus its CSS); 38 B/G objects match the local-use contract. Both homes and the grassland/creek crossing ran at the real WebView URL in Chromium with synthetic **test** v2 slots. Missing B or G GLBs produced explicit loading failures, not silent fallback.
- Two separately controlled host passes have 955/817 floor observations, with maximum floor error 13.09/14.23 mm. The DEV-only ground survey has 320 samples under twelve supports. Neither is counted as full production physics proof.
- The first map replay matched all sampled minimap and atlas anchors, but a repeated pan with immediate zoom produced unequal pixels. Close/restore was **NOT RUN** on that attempt. Keep the original failure; require a distinct, measured corrective receipt. F's standalone output lacks the installed-build reader. Do not use the separate identity control as a substitute or extend these proofs to unreleased items.

Reproduce from the private F run directory with the variables above. F's own `tests/v01-f-production.mjs` writes unique run directories below its `.studio-build/f/production/<id>/`. The four lane arguments correspond to edge, rooms, missing-asset and map receipts. This historical snapshot uses `f03 edge-r1 rooms-r1 broken-r1 map-r1`. It needs the original private screenshots to verify the image evidence. No screenshots, ZIPs or mesh blobs are copied into this branch. Expected initial result: exit 2 with HOLD; exit 1 means the evidence itself is invalid or missing.

```sh
node tests/b25-f-scope.mjs f03 edge-r1 rooms-r1 broken-r1 map-r1
```

### Isolated version overlay

`node tests/b25-f-stage.mjs <new-run-id>` uses the *immutable* Git objects for B24 `9f32f9c`, the F05a donor `49de70a` and the wrapper control [68d391d](https://github.com/rrfdth2-sys/WindStars/commit/68d391d4a4cf95286cb4b298fdbf66c57d35bd23). A shallow checkout must fetch those exact full commit IDs first. Supply the same private variables, B24 districts generated above and F05a source-side local sets, `.studio-build/f/roads/project.json` and `.studio-build/f/production/f03/` produced by the F procedure. The stage lives under ignored `.studio-build/b25-review/<new-run-id>/` with unique names. Nothing in the tracked world, registry or platform save protocol is rewritten.

The reviewed F delta is screened against 58 paths; a donor change requires a fresh review. The projected entry file must reproduce the donor byte-for-byte except the version reader import and hook. The Android host, metadata, identity, lock and save/library paths stay frozen. The 21 storage tests run before the Web build (the ephemeral test server skips its background dependency scan). No production runtime code is patched to enable DEV. The original APK contributes the reference Web root and the six generated public assets; it is never modified.

[Actual initial overlay build](../checks/b25/f05a-build.json): TypeScript and 21 storage regressions passed. 71 Web files, 19,785,138 B, 67 exactly unchanged from F05a. Only entry HTML, entry JS, CSS, and precisely one content-hash import in the 50,395-byte scene module differ. The first comparison correctly refused that fourth change until a byte comparison isolated the one exact import. A subsequent staging retry failed before extraction when its parent folder was missing. Both issues are handled by the checked-in script. No `sw.js` was added to this Web comparison; Android's origin does not register it. No APK is produced.

### Old meadow touch save → F05a Web overlay → overlay cold reopen

[First integrated trace](../checks/b25/f05a-touch.json), [runner at e668c61](https://github.com/rrfdth2-sys/WindStars/commit/e668c611d8f92fa00db02e68b42e220ab120d484). Same temporary browser profile over three cold processes. B24 first-party assets created a **new** v2 save via actual touch play (11.979 m displacement, star 001 collected, automatic clock, adaptive graphics and camera shake turned off); no storage injection. The second boot served the exact 71-file overlay. Position error 0.952 mm. Settings requested installed metadata once and showed `版本 0.4.0 · B25` on screen, from the separate SDK probe manifest, not an installed app. Original view → 全域 → 原图 produced an exact original-view pixel match. Attack produced the expected haptic message and touch movement added 4.177 m. The third boot restored that save within 17.573 mm. Both restores retained progress and preferences, and all three UI exports matched their payload SHA-256. No missing assets or page errors.

The 33 signed B24 Web assets measured 18,760,805 B uncompressed. The overlay measures +1,024,333 B (+5.46%, **not** APK size), including +1,082 B versus F05a Web. Both overlay boots in the old meadow fetched all 38 B/G objects (767,702 B) and reported 932 colliders instead of 805. The same 25 rigid bodies were observed. Frame intervals and heap samples are recorded, but the camera positions and shared-host loads differ. **This is not a paired benchmark or a performance pass.** Old-region eager loading needs review. The ordinary chart toggle above is not the rapid drag/zoom test. This run does not yet exercise a village save, buildings or the bridge, and does not grant Android or distribution approval.

### Boundary and map checks on the joint Web overlay

Fetch [F05b](https://github.com/rrfdth2-sys/WindStars/commit/1ce9f62249587b4e2c3118aa60f15470d2640a5f) to reuse its reviewed browser harness. The runtime is byte-identical to F05a. The isolated test launcher compares the complete Web inventory and both control roots against the pinned stage, and adds **only** the verified SDK probe's local metadata response to F's test transport. No production-script edits. Each run ID is unique; a stale or mutated tree is rejected before boot.

```sh
# Use the same candidate-control directory produced by b25-f-stage; use fresh IDs for reruns.
node tests/b25-boundary-upgrade.mjs candidate-control edge2
node tests/b25-projection-run.mjs candidate-control quick direct1
```

The first test imports a **synthetic** edge slot through B24's file picker in a disposable profile, not through storage writes. It checks the pre-import backup on each cold start, walks into Creekwind and back, and reopens B24 only after the character is back on original ground. Never use an actual player profile. The second uses F's separate synthetic chart fixture, detached 1:1 canvas sampling and trusted input timings. It preserves the direct-read failure as a distinct observation. Neither recipe itself proves a pass. A failed run retains its local trace. The F05a world and the earlier matched B24 identity probe are not interchangeable.

[Quick chart replay](../checks/b25/f05a-quick.json) passed on **the label-enhanced Web build**, using a separate seeded village profile. In the real touch and WebGL2 session on Chromium, both maps located two homes; the three absent facilities remained absent. All three pan gestures ended at the same screen coordinate. A delayed zoom (3,409.1 ms) and a queued one (0.1 ms measured gap between trusted touch events) produced identical 1,040,400-pixel RGBA SHA-256 and identical PNG SHA-256. Touch cancel did not move the chart. Closing the chart preserved the local position to within 4.248 mm. The observer copies 1:1 before reading and never changes rendering. The direct-canvas readback counterexample stays recorded; no pixels are masked, rounded or ignored. [F05c](https://github.com/rrfdth2-sys/WindStars/commit/4190857bbff8c97d56f05f3bc74bb2abba9ef8df) has the same F runtime and test tree as F05b, with its own reference quick and paired-camera traces. These are not proofs of Android throughput or old-device WebView behavior.

[First cross-version HOLD](../checks/b25/f05a-edge-frame-hold.json) was a measurement defect: the old meadow save stores Z **relative** to its site, but the Creekwind network stores Z in world space. Raw comparison mixed 16.9995 m with approximately 132 m. The original failed expression was `Math.abs(after.position.xyz[2] - seed.xyz[2]) < 1`. The correction uses the immutable, surveyed old-world start and site origin, 115 m. The 1 m cross-track bound and 50 mm cold restore limits are unchanged. The new run records both raw positions and normalized Z. No change to movement, collision, regional identities or storage protocol.

## Combined checkpoint: boundary round trip passed; candidate on HOLD

[Runner](https://github.com/rrfdth2-sys/WindStars/commit/a3f243c1037daa1f88a9d30f40ae1cda0ffd4ed7) • [four-process trace](../checks/b25/f05a-boundary.json) • [joint review](../checks/b25/f05a-joint-review.json)

- **Measured on this exact overlay:** The original B24 UI imported the synthetic v2 slot via the file picker and created a recovery backup. At the same HTTPS origin, the F05a + version build restored the slot and a touch drag crossed from meadow X 239.997 m into Creekwind X 251.391 m. An independent cold process restored inside the village (0.645 mm error) and walked back to meadow X 244.549 m. Measured cross-track deviation at the two crossing saves peaked at 24.235 mm (rounded up); no teleport or new storage protocol. The B24 Web runtime reopened the returned meadow save with 0.614 mm error. Across all four phases the highest restoration error was 0.879 mm, the pre-import backup stayed unchanged, and the browser exported a hash-checked save. This **does not** test a downgrade in Android or restoring a village-only position in B24. No actual user save was read.
- **Measured separately on F05c, without the version overlay:** [same-pose control](https://github.com/rrfdth2-sys/WindStars/blob/4190857bbff8c97d56f05f3bc74bb2abba9ef8df/checks/v01-f/private/paired.json) and [rapid chart control](https://github.com/rrfdth2-sys/WindStars/blob/4190857bbff8c97d56f05f3bc74bb2abba9ef8df/checks/v01-f/private/quick.json) have the F05a runtime hashes. The old meadow's last static HUD sampled during a 24-frame capture changed from 595 to 614 draws, 860,978 to 906,193 triangles and 785 to 912 colliders. These are not averages or phone frame rates. F's [field gate and bridge round trip](https://github.com/rrfdth2-sys/WindStars/blob/4190857bbff8c97d56f05f3bc74bb2abba9ef8df/checks/v01-f/private/field.json) and [two rooms](https://github.com/rrfdth2-sys/WindStars/blob/4190857bbff8c97d56f05f3bc74bb2abba9ef8df/checks/v01-f/private/rooms.json) are donor evidence, not a substitute for the definitive combined regression.
- **Upgrade preflight, not a signature match:** The joint review rereads the exact signed B24 APK and verifies alignment, one v2/v3 signer, package and SDK. The *separate* unsigned B24-map SDK control has matching `art.windstars.realm.release`, no added permissions, and 24 → 25. The B25 village APK, its actual signer, OS-level update, native version display and Android performance are **NOT RUN**. After release approval, a changed payload must have its own exact inventory, signed package with this same single certificate, strictly newer version code, and install/save replay. Retain the B24 APK and a pre-update independent export. Do not infer Android rollback from browser replay.
- **Scope decision:** Local Web inspection only. Both original declarations were checked; 38 private objects remain local-test-only, loaded at old-region startup. The floor, decoration, player path, active hydrology, performance and full original-world regressions need their own final scope evidence; no simulated uphill flow or functioning mill is claimed. The straight-rail ride has no production gate here. No track, machine or A2 features are included, and no signing or distribution is requested.

With F05c fetched, retain the exact read-only B24 reference, SDK tools and local replay directory from the commands above. The review rehashes both payloads, the signed B24 reference and local image samples; it checks the effective coordinate frames, timing of trusted events, and thirteen rejection cases. It never reads a signing key. `2` means valid evidence with release still on HOLD; `1` means invalid or missing evidence. There is no pass override.

```sh
# WS_B24_SIGNED=<absolute B24 APK>; BUILD_TOOLS_DIR=<build-tools 35.0.0>; both exported
node tests/b25-joint-review.mjs candidate-control edge2 direct1
```

## Next release gates: exact uses; no release shortcut

Audit [38-file use matrix](../checks/b25/release-blockers.json) using the sealed B25 checkpoint plus exact B11, G12/G14, F05c/F07 and the 83 approved E09/E10-B entries. It checks file fingerprints, derives actual mesh and atlas closure from the held manifest, and rejects six mutated inputs. No game rerun, APK build, approval change or asset upload.

| Keep for scoped first village stage | Needed before any install handoff |
|---|---|
| F05: outer terrain, continuous road, bridge, basic creek, map; B11: two accessible homes | Review and approve 4 exact house files and their two lot uses. Recheck the original loft approach cold-start case of **60.003 mm** vs **50 mm**, not just the two good room poses. Preserve region IDs, back-up and genuine supports. Check threshold/door clearance, touch camera and room appearance on the joint production stage. |
| Optional G12 dry crop plot, fences and working gate; dry trough if included | If retained, review and approve the exact 34-file closure for 14 uses (two beds, eight plants, one gate, two fence sections, one dry trough): 28 GLB, 5 PNG, 1 manifest. Keep stable instances; retest shared textures, fence and gate collision/sweep, placement and old-map startup/near/far budgets. Neither per-frame software traces nor the 274,834 B disk closure measures phone headroom. |
| Exclude for now | G14's B09/G8 cupboards are **not** among the 38 files; their step-4,588 floor/identity miss remains HOLD despite 61,878 repeat route steps without reproducing it. Leave well, working irrigation, watermill, W11 and complex rail out of this scope. G13 still shows ≥3.198 m supply deficit even with ideal velocity head, zero passing lower plots under its tested geometry, and unconnected ends. No claim of running water to the crops. |

**Authority is separate from content.** The exact source notices declare CC0-1.0/project use and the ZIP, selected files and notices were hashed. This is not an independent rights ruling, and the current signed-off scope remains **local unsigned testing only**. G's releaseAllowed is false. A replacement that changes use, hash, collision or behavior needs its own gate; do not reinterpret the original declaration or flip a status bit.

**There is no approved drop-in shortcut.** The approved E09 wood fence is a static prop, not the farm's validated hinge/gate. The approved E10-B wooden/brick doorframes, railings, wall covers and shutters are bounded static uses (no moving leaf, load-bearing support or usable whole room). Existing terrain/bridge and decorative art can remain. Removing B/G as-is stops the production root before restore, as verified by both missing-class tests. A reduced terrain/road-only excursion would require a separate, explicit candidate scope and build/save/UI gates; it does not meet the current two-room village scope. The F06 on-demand variant starts with zero B/G requests in the old region, but uses the same held 38 files. [F07](https://github.com/rrfdth2-sys/WindStars/blob/3fb4e2d886461f02ca77559f4eba2f298baa86ec/docs/V01_F_PROXIMITY.md) missed the prefetch-strip stop by 0.838 m against 0.255 m. Long route and device were not run; root cause was not assigned. Do not switch off the F05 startup path to claim this win.

**Next legitimate test:** After content scope/admission, lock one exact versioned production build. Replay B24 → village → both homes/doorway saves → farm/bridge if in scope → B24-side return with real touch, restarts and the old-map regression. On comparable device/settings and repeated cold/warm runs record time to interactive, p50/p95 frame time, slow frames, WebView process peak memory and GPU pressure, input lag and stability; judge against the project's mobile limits and measured B24 baseline, not a software frame-rate estimate.

SDK 35 Build Tools and platform are present for offline packaging inspection. On this execution environment adb, emulator, their installed SDK/system-image tooling, /dev/kvm and a connected Android device were not available for the audit; no install was attempted. Cloud software rendering is not [Android hardware/device performance](https://developer.android.com/studio/run/emulator-acceleration). A separately authorized lab install on a dedicated Android device or test profile can use synthetic data and a separate package if needed; that is not cover-install validation. Before an owner-facing install, require explicit permission on the exact artifact/scope and prove the installed B24 can update on the test target, with original backups untouched. Keep the exact original app ID and certificate and a strictly increasing versionCode per this project's rule; verify with SDK metadata and real OS installation, not Web replay. [Android update compatibility](https://developer.android.com/google/play/app-updates). If no managed device becomes available, ask only to arrange a device/owner test window when the prior gates are ready. No public release is authorized. This checklist needs no signing material and leaves B24 alone.

Recheck without a build. Fetch the exact Git refs in the matrix and retain the same local stage from above. Set BUILD_TOOLS_DIR and ANDROID_JAR for the read-only capability probe. Exit 2 is a valid HOLD; exit 1 means the proof is stale or missing.

```sh
node tests/b25-release-blockers.mjs candidate-control
```

## Threshold restore: first exposed buffer and settled pose

[Production-root receipt](../checks/b25/rendered-restore.json), not a build or a new release. The frozen F05a + version overlay has B11's bitmap and same-generation mount ownership. It **does not** have the test-only [bare-contact restoration](https://github.com/rrfdth2-sys/WindStars/commit/ef65e7a0124b9aa4d20ae90ed0833ee5688ac7a4), a changed Game.warp, or F06. F05c and the combined stage's existing 71-file manifest are unchanged.

Three synthetic v2 payloads were imported by the shipped UI with matching SHA-256 on the original B24 assets and the exact B25 Web overlay. Those were the common meadow pose, the flat approach to the loft, and the nearest documented edge witness (about 9 mm from the historic failure point; not the identical save). The observer was armed before the first draw. It tracked the actual Liora scene-root pose at main WebGL submission, in the buffer exposed when the loading overlay went away, and on the next uncovered render. The late pose comes from three subsequent natural frames; the final saved position is measured separately. This is a browser rendering observation, not display scanout, an internal WorldCore.restore return value, or a clock/step override. Each file triggers a cold **document** reload in a disposable browse profile, not an Android restart.

| Runtime / file | First exposed buffer (mm) | Next uncovered render (mm) | Last 3 max error (mm) | Position written by save (mm) |
|---|---:|---:|---:|---:|
| B24 / old meadow | 37.830 | 0.126 | 0.506 | 0.879 |
| B25 / old meadow | 37.830 | 0.126 | 0.599 | 0.998 |
| B25 / loft flat approach | 44.919 | 0.031 | 0.124 | 0.266 |
| B25 / loft edge | 3.427 | 0.284 | 2.222 | 3.398 |

B24 does not own Creekwind: both loft imports showed the original safe meadow fallback, not a position pass at the loft. All six imports backed up the exact value present at confirmation before replacing it, kept exploration data, and did not overwrite the backup during the subsequent save. The [initial setup failure](../checks/b25/rendered-restore-setup-hold.json) compared an earlier read while the import UI saves again on confirmation. The rerun observed the actual preimage and backup through the native write, with no storage injection.

The 50 mm rendered-frame/save gate held for these observed poses without loosening it: the highest first exposed error was 44.919 mm, plus at most 0.866 mm for millimetre-rounded loft reference coordinates. The historical raw restore miss and the earlier variable DEV first-frame failure **remain distinct evidence**. This one run does not prove all loft poses or startup timings pass, fix the raw resolver, or justify promoting the contact patch. Preserve the release HOLD and independent asset admission, full route and Android gates. No APK, signing or Android install.

Reproduce with the unchanged local stage, pinned Chromium, and the exact donor refs in the receipt. No new bundle or copy of private resources is needed. Use a fresh run ID. Exit 2 retains any observed gate failure; exit 1 indicates the test itself did not finish.

```sh
node tests/b25-rendered-restore.mjs candidate-control frame-r2
```
