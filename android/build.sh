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
"$b/aapt2" link -I "$jar" --manifest AndroidManifest.xml -A ../dist -o "$out/app.apk" "$out/res.zip"
(cd "$out"; zip -q app.apk classes.dex)
"$b/zipalign" -f 4 "$out/app.apk" "$out/aligned.apk"
apk=../WindStars-review.apk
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
