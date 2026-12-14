# B25 preparation | identity-only control, not an update

**HOLD.** This branch has not approved Creekwind, a rail ride, a save protocol, any signing or distribution. The control is the exact B24 world with the settings version reader, not a B25 gameplay build. No package or signing material is checked in. No changes to the B24 branch.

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
