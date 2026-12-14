#!/usr/bin/env bash
# Isolated unsigned B24 RC only. Does not read signing material.
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${WS_B24_WEB:?Built production payload (prism-bay-bundle + offline manifest)}"
: "${WS_B24_OUT:?An existing dedicated inspection directory}"
: "${BUILD_TOOLS_DIR:?Android build-tools directory}"
: "${ANDROID_JAR:?Android SDK 35 platform jar}"
web="$(cd "$WS_B24_WEB" && pwd -P)"
out="$(cd "$WS_B24_OUT" && pwd -P)"
apk="$out/WindStars-0.4.0-B24-INPUT-UNSIGNED.apk"
[[ ! -e "$apk" && -r "$web/sw.js" && -r "$web/index.html" ]]
bt="$BUILD_TOOLS_DIR"
tmp="$(mktemp -d "$out/.b24-unsigned.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/classes"
grep -q 'package="art.windstars.realm" android:versionCode="11" android:versionName="0.4.0"' android/AndroidManifest.xml
sed -e 's/package="art.windstars.realm"/package="art.windstars.realm.release"/' \
    -e 's/android:versionCode="11"/android:versionCode="24"/' \
    -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' \
    android/AndroidManifest.xml > "$tmp/manifest.xml"
if [[ -n ${ECJ_JAR:-} ]]; then
  java -jar "$ECJ_JAR" -8 -bootclasspath "$ANDROID_JAR" -d "$tmp/classes" android/Game.java
else
  javac -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d "$tmp/classes" android/Game.java
fi
"$bt/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$tmp" "$tmp"/classes/art/windstars/realm/*.class
"$bt/aapt2" compile --dir android/res -o "$tmp/res.zip"
"$bt/aapt2" link -I "$ANDROID_JAR" --manifest "$tmp/manifest.xml" -A "$web" -o "$tmp/raw.apk" "$tmp/res.zip"
(cd "$tmp"; TZ=UTC touch -t 200901010000 classes.dex; zip -X -q raw.apk classes.dex)
"$bt/zipalign" -f -P 16 4 "$tmp/raw.apk" "$tmp/aligned.apk"
"$bt/zipalign" -c -P 16 4 "$tmp/aligned.apk"
badging="$("$bt/aapt2" dump badging "$tmp/aligned.apk")"
grep -F "package: name='art.windstars.realm.release' versionCode='24' versionName='0.4.0'" <<<"$badging"
grep -F "launchable-activity: name='art.windstars.realm.Game'" <<<"$badging"
ln "$tmp/aligned.apk" "$apk"
sha256sum "$apk"
