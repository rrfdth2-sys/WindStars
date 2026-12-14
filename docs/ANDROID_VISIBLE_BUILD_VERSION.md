# Installed build in game settings

The original Android game gets a small line under 世界设置 such as `版本 0.4.0 · B24`. Android's system app list may still show only the human versionName. The settings line does not use a release counter embedded in JavaScript or in the save, and needs no new rollout flag or asset whenever a new build is produced.

Game.java takes the current app's own `versionName` and `getLongVersionCode()` (API 28+; `versionCode` on older Android) from PackageManager at Activity creation. It serves only these two fields, read-only, as an exact-URL GET within the existing private appassets origin with `Cache-Control: no-store`. No arbitrary query/method, permission, outgoing connection, or JavaScript bridge is added. A game page asks for the metadata only when opening settings. Missing/invalid information is shown explicitly. Web and development say `网页版` and `开发预览`, never an inferred Android version.

No game save, application ID, versionName policy, signing, or gameplay input state was changed. Integrators must carry the Java host and game assets together into the next signed update; this change does not patch an already installed B24.

## Evidence and reuse

- [Two-package regression evidence](../checks/android-visible-build/native-version-settings.json). Two genuine SDK 35 compiled, 16 KiB-aligned unsigned APKs with the permanent app ID and distinct test versionName/versionCode supply real extracted appassets bytes. Chromium plays through the Settings button; the native PackageManager response is emulated from each APK's verified manifest. The alternate package values are test fixtures, not releases.
- Edge cases: malformed and missing metadata, ordinary Web with zero private endpoint requests, settings panel width 320px with controls preserved, and normal settings close. Java host APK compile and browser UI are independent checks. Native Android execution, signing, device installation, and coverage of real player saves are NOT RUN.
- To repeat: follow [the existing B24 packaging pipeline](B24_SIX_PROVEN_RC.md) in independent build directories. Make a second unsigned test copy with different versionName/versionCode in that copy's manifest generation and badging assertion only; do not change the production branch or the device. Then run `BUILD_TOOLS_DIR=/sdk/build-tools/35.0.0 CHROMIUM=/path/to/chromium node tests/android-installed-build.mjs /tmp/first.apk /tmp/second.apk`. The harness checks that both manifests have the original package ID and differ in both fields before launching.
