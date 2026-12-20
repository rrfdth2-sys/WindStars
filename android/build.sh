#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${WS_DELIVERY:?Set WS_DELIVERY to the verified core directory reported by forge build}"
delivery=$(cd "$WS_DELIVERY" && pwd -P)
node tools/verify-delivery.mjs "$delivery"
web="$delivery/web"
cd android
# A review key must never be used with the original application identity.
WS_PREVIEW=${WS_PREVIEW:-1}
if [[ $WS_PREVIEW == 0 && ${WS_UNSIGNED_ONLY:-0} != 1 ]]; then
  echo 'Original package: only an unsigned file for the owner is allowed.' >&2
  exit 1
fi
[[ $WS_PREVIEW == 0 || $WS_PREVIEW == 1 ]] || exit 1
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
b=${BUILD_TOOLS_DIR:-"$sdk/build-tools/35.0.0"}
jar=${ANDROID_JAR:-"$sdk/platforms/android-35/android.jar"}
[[ -f "$web/index.html" && -f "$jar" && -x "$b/d8" ]] || { echo "Check the verified delivery and Android SDK paths" >&2; exit 1; }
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
if [[ ${WS_PREVIEW:-0} == 1 ]]; then
  # Install next to the original instead of colliding with its private signer.
  # Keep the fully qualified activity class, not an alternate game runtime.
  manifest="$out/preview.xml"
  sed -e 's/package="art.windstars.realm"/package="art.windstars.realm.v040"/' \
      -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' \
      -e 's/android:label="风与群星之境"/android:label="风与群星 0.4.0 体验"/' AndroidManifest.xml > "$manifest"
fi
"$b/aapt2" link -I "$jar" --manifest "$manifest" -A "$web" -o "$out/app.apk" "$out/res.zip"
(cd "$out"; zip -q app.apk classes.dex)
"$b/zipalign" -f 4 "$out/app.apk" "$out/aligned.apk"
if [[ ${WS_UNSIGNED_ONLY:-0} == 1 ]]; then
  [[ ${WS_PREVIEW:-0} != 1 ]] || { echo "Unsigned output is for the original identity only" >&2; exit 1; }
  "$b/zipalign" -c 4 "$out/aligned.apk"
  [[ ! -e ../WindStars-0.4.0-B11-aligned-unsigned.apk ]] || exit 1
  cp "$out/aligned.apk" ../WindStars-0.4.0-B11-aligned-unsigned.apk
  echo 'Original identity, deliberately unsigned. Not installable until signed by the original owner.'
  exit 0
fi
apk=../WindStars-0.4.0-B11-preview.apk
[[ ! -e "$apk" ]] || { echo "Keep existing APK; first move it to your archive." >&2; exit 1; }
if [[ -z ${WS_KEYSTORE:-} ]]; then
  export WS_STORE_PASS=$(openssl rand -hex 24)
  WS_KEYSTORE="$out/test.p12"
  keytool -genkeypair -keystore "$WS_KEYSTORE" -alias review -storepass:env WS_STORE_PASS -keyalg RSA -keysize 3072 -validity 3650 -dname CN=WindStarsReview
  echo 'Temporary signature, unsuitable for updates.' >&2
fi
: "${WS_STORE_PASS:?Set WS_STORE_PASS for your keystore}"
"$b/apksigner" sign --ks "$WS_KEYSTORE" --ks-pass env:WS_STORE_PASS --out "$apk" "$out/aligned.apk"
"$b/apksigner" verify --verbose --print-certs "$apk"
"$b/zipalign" -c 4 "$apk"
