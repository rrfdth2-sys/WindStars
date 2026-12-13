#!/usr/bin/env bash
# Build only an aligned UNSIGNED first-formal Android input. Never signs.
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${WS_DELIVERY:?Choose verified G6 delivery directory}"
: "${WS_OFFICIAL_OUTDIR:?Choose an existing output directory outside game source}"
root=$(pwd -P)
dest=$(cd "$WS_OFFICIAL_OUTDIR" && pwd -P)
[[ $dest != "$root" && $dest != "$root/"* ]] || { echo 'Output must be outside the game source.' >&2; exit 1; }
name=WindStars-0.4.0-B12-Official-INPUT-UNSIGNED.apk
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
assert.equal(receipt.engine,'956536f97ea0251cc4b58455540ca7751ae49fb339bed78b538872920092516c');
assert.equal(sha(JSON.stringify(receipt.compiled.tree)),'fb429968a29322ba70d9c5e0fa1144c74a7b24c04382357e88cf90e01ca75dfc');
assert.equal(Object.keys(receipt.compiled.tree).length,21);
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
sed -e 's/package="art.windstars.realm"/package="art.windstars.realm.official"/' \
    -e 's/android:versionCode="11"/android:versionCode="12"/' \
    -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' \
    -e 's/android:label="风与群星之境"/android:label="风与群星之境 · 正式"/' \
    android/AndroidManifest.xml > "$tmp/manifest.xml"
"$b/aapt2" link -I "$jar" --manifest "$tmp/manifest.xml" -A "$delivery/web" -o "$tmp/raw.apk" "$tmp/res.zip"
(cd "$tmp"; TZ=UTC touch -t 200901010000 classes.dex; zip -X -q raw.apk classes.dex)
"$b/zipalign" -f -P 16 4 "$tmp/raw.apk" "$tmp/aligned.apk"
"$b/zipalign" -c -P 16 4 "$tmp/aligned.apk"
"$b/aapt2" dump badging "$tmp/aligned.apk" | grep -F "package: name='art.windstars.realm.official' versionCode='12' versionName='0.4.0'"
ln "$tmp/aligned.apk" "$dest/$name"
echo 'R01 first formal input. UNSIGNED, not installable; use owner-local stable signing.'
sha256sum "$dest/$name" | cut -d' ' -f1
