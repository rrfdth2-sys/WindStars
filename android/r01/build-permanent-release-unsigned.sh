#!/usr/bin/env bash
# Build only an aligned UNSIGNED S6-B input for a distinct, permanent release lane. Never signs.
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${WS_DELIVERY:?Choose verified S6-B Android delivery directory}"
: "${WS_OFFICIAL_OUTDIR:?Choose an existing output directory outside game source}"
root=$(pwd -P)
dest=$(cd "$WS_OFFICIAL_OUTDIR" && pwd -P)
[[ $dest != "$root" && $dest != "$root/"* ]] || { echo 'Output must be outside the game source.' >&2; exit 1; }
name=WindStars-0.4.0-B14-S6B-NewLine-INPUT-UNSIGNED.apk
[[ ! -e "$dest/$name" ]] || { echo 'Output exists; stop instead of overwriting.' >&2; exit 1; }
delivery=$(cd "$WS_DELIVERY" && pwd -P)
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
b=${BUILD_TOOLS_DIR:-"$sdk/build-tools/35.0.0"}
jar=${ANDROID_JAR:-"$sdk/platforms/android-35/android.jar"}
[[ -f "$jar" && -x "$b/d8" && -x "$b/aapt2" && -x "$b/zipalign" ]] || { echo 'Android SDK 35 + compatible Build Tools required.' >&2; exit 1; }
node tools/verify-delivery.mjs "$delivery"
node --input-type=module - "$delivery/delivery.json" <<'JS_EOF'
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const receipt=JSON.parse(fs.readFileSync(process.argv[2]));
assert.deepEqual(receipt.tests.map(t=>t.id).sort(), ['jade-valley','windstars-underground-review']);
assert.equal(receipt.core,'0.4.0');
assert.equal(receipt.contentABI,'0.3.5');
assert.equal(Object.keys(receipt.compiled.tree).length,24);
assert.equal(Object.keys(receipt.compiled.approvedDecor).length,3);
assert(fs.readFileSync('src/cartography/active.ts','utf8').includes('location.origin === "https://appassets.androidplatform.net"'));
for(const [p,h] of Object.entries({
 "android/Game.java":"6b887436f3ce1a147ed7f891df4cbe1c18c8a098b754660156494819f70dd973",
 "android/AndroidManifest.xml":"a23474c5faebf6ccdd0d4e1ec488b61bda4804057a1667cb28f7dd0f9a7611ad",
 "android/res/drawable/star.xml":"c58748df05b28a2aa5924bbff23beae7ca8e16c7b16b59f64975127181594910",
})) assert.equal(sha(fs.readFileSync(p)),h,p);
JS_EOF
tmp=$(mktemp -d "$dest/.r01-unsigned.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/classes"
if [[ -n ${ECJ_JAR:-} ]]; then
  java -jar "$ECJ_JAR" -8 -bootclasspath "$jar" -d "$tmp/classes" android/Game.java
else
  javac -source 8 -target 8 -bootclasspath "$jar" -d "$tmp/classes" android/Game.java
fi
"$b/d8" --lib "$jar" --min-api 26 --output "$tmp" "$tmp"/classes/art/windstars/realm/*.class
"$b/aapt2" compile --dir android/res -o "$tmp/res.zip"
sed -e 's/package="art.windstars.realm"/package="art.windstars.realm.release"/' \
    -e 's/android:versionCode="11"/android:versionCode="14"/' \
    -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' \
    -e 's/android:label="风与群星之境"/android:label="风与群星之境 · 新版"/' \
    android/AndroidManifest.xml > "$tmp/manifest.xml"
"$b/aapt2" link -I "$jar" --manifest "$tmp/manifest.xml" -A "$delivery/web" -o "$tmp/raw.apk" "$tmp/res.zip"
(cd "$tmp"; TZ=UTC touch -t 200901010000 classes.dex; zip -X -q raw.apk classes.dex)
"$b/zipalign" -f -P 16 4 "$tmp/raw.apk" "$tmp/aligned.apk"
"$b/zipalign" -c -P 16 4 "$tmp/aligned.apk"
"$b/aapt2" dump badging "$tmp/aligned.apk" | grep -F "package: name='art.windstars.realm.release' versionCode='14' versionName='0.4.0'"
ln "$tmp/aligned.apk" "$dest/$name"
echo 'S6-B B14 separate release input. UNSIGNED, not installable. Await a recoverable stable signer, never a test key.'
sha256sum "$dest/$name" | cut -d' ' -f1
