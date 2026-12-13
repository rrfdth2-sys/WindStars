#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
b=${BUILD_TOOLS_DIR:-"$sdk/build-tools/35.0.0"}
jar=${ANDROID_JAR:-"$sdk/platforms/android-35/android.jar"}
[[ -f ../dist/index.html && -f "$jar" && -x "$b/d8" ]] || { echo "Check npm run build and Android SDK paths" >&2; exit 1; }
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir "$out/classes"
if [[ -n ${ECJ_JAR:-} ]]; then
  java -jar "$ECJ_JAR" -8 -bootclasspath "$jar" -d "$out/classes" Game.java
else
  javac -source 8 -target 8 -bootclasspath "$jar" -d "$out/classes" Game.java
fi
"$b/d8" --lib "$jar" --min-api 26 --output "$out" "$out"/classes/art/windstars/realm/*.class
"$b/aapt2" compile --dir res -o "$out/res.zip"
manifest=AndroidManifest.xml
if [[ ${WS_PREVIEW:-0} == c03 ]]; then
  manifest="$out/preview.xml"
  sed -e 's/package="art.windstars.realm"/package="art.windstars.realm.c03"/' \
      -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' \
      -e 's/android:label="风与群星之境"/android:label="风与群星 C03 动作体验"/' \
      -e 's/android:versionName="0.3.4"/android:versionName="0.3.4-C03"/' AndroidManifest.xml > "$manifest"
elif [[ ${WS_PREVIEW:-0} == 1 ]]; then
  # Install next to the original instead of colliding with its private signer.
  # Keep the fully qualified activity class, not an alternate game runtime.
  manifest="$out/preview.xml"
  sed -e 's/package="art.windstars.realm"/package="art.windstars.realm.s2x"/' \
      -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' \
      -e 's/android:label="风与群星之境"/android:label="风与群星 S2-X 体验版"/' AndroidManifest.xml > "$manifest"
fi
"$b/aapt2" link -I "$jar" --manifest "$manifest" -A ../dist -o "$out/app.apk" "$out/res.zip"
(cd "$out"; zip -q app.apk classes.dex)
"$b/zipalign" -f 4 "$out/app.apk" "$out/aligned.apk"
if [[ ${WS_UNSIGNED_ONLY:-0} == 1 ]]; then
  [[ ${WS_PREVIEW:-0} == 0 ]] || { echo "Unsigned output is for the original identity only" >&2; exit 1; }
  "$b/zipalign" -c 4 "$out/aligned.apk"
  cp "$out/aligned.apk" ../WindStars-0.3.4-B9-aligned-unsigned.apk
  echo 'Original identity, deliberately unsigned. Not installable until signed by the original owner.'
  exit 0
fi
apk=../WindStars-review.apk
if [[ ${WS_PREVIEW:-0} == 1 ]]; then apk=../WindStars-S2X-0.3.4-B9-preview.apk; fi
if [[ ${WS_PREVIEW:-0} == c03 ]]; then apk=../WindStars-C03-preview.apk; fi
if [[ -z ${WS_KEYSTORE:-} ]]; then
  export WS_STORE_PASS=$(openssl rand -hex 24)
  WS_KEYSTORE="$out/test.p12"
  keytool -genkeypair -keystore "$WS_KEYSTORE" -alias review -storepass:env WS_STORE_PASS -keyalg RSA -keysize 3072 -validity 3650 -dname CN=WindStarsReview
  echo 'Temporary signature, unsuitable for updates.' >&2
fi
: "${WS_STORE_PASS:?Set WS_STORE_PASS for your keystore}"
"$b/apksigner" sign --ks "$WS_KEYSTORE" --ks-pass env:WS_STORE_PASS --out "$apk" "$out/aligned.apk"
"$b/apksigner" verify --verbose "$apk"
"$b/zipalign" -c 4 "$apk"
