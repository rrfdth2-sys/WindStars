#!/usr/bin/env bash
# Standalone QA only. Never loads an external keystore or an official delivery.
set -euo pipefail
cd "$(dirname "$0")/.."
root=$(pwd -P)
: "${WS_RAIL_QA_OUTDIR:?Specify an existing private output directory outside the game checkout}"
dest=$(cd "$WS_RAIL_QA_OUTDIR" && pwd -P)
[[ $dest != "$root" && $dest != "$root/"* ]] || { echo 'Output must be outside source.' >&2; exit 1; }
apk="$dest/WindStars-M01-CopperVein-QA2.apk"
[[ ! -e "$apk" && ! -L "$apk" ]] || { echo 'Existing QA package retained.' >&2; exit 1; }
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
b=${BUILD_TOOLS_DIR:-"$sdk/build-tools/35.0.0"}
jar=${ANDROID_JAR:-"$sdk/platforms/android-35/android.jar"}
for t in aapt2 d8 apksigner zipalign; do [[ -x "$b/$t" ]]; done
[[ -s "$jar" && -s public/liora.glb ]] || { echo 'SDK 35 and approved generated Liora GLB required.' >&2; exit 1; }
umask 077
tmp=$(mktemp -d "$dest/.rail-qa.XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
mkdir "$tmp/classes"
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/vite build --config vite.rail-preview.config.ts --mode windstars-rail-preview --outDir "$tmp/web"
mv "$tmp/web/rail-preview.html" "$tmp/web/index.html"
cp public/liora.glb public/THREE-LICENSE.txt "$tmp/web/"
cp -r public/licenses "$tmp/web/licenses"
grep -F 'm01-copper-railpreview-qa2' "$tmp/web/index.html" >/dev/null
# Close the diagnostic gate on the exact bytes that go into the APK.
if grep -El 'm01c-rider-v1|__m01c_sim|testBlocker|windstars\.save\.2|m01-transit-v1' "$tmp/web"/assets/*.js; then
  echo 'Found diagnostic/normal-game code in the QA production bundle.' >&2; exit 1
fi
sed -e 's/package="art.windstars.realm"/package="art.windstars.realm.railpreview2"/' \
    -e 's/android:versionCode="11"/android:versionCode="2"/' \
    -e 's/android:versionName="0.4.0"/android:versionName="0.4.0-m01-qa2"/' \
    -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' \
    -e 's/android:label="风与群星之境"/android:label="矿车试玩 2"/' \
    android/AndroidManifest.xml > "$tmp/manifest.xml"
grep -F 'package="art.windstars.realm.railpreview2"' "$tmp/manifest.xml" >/dev/null
grep -F 'android:label="矿车试玩 2"' "$tmp/manifest.xml" >/dev/null
if grep -q '<uses-permission' "$tmp/manifest.xml"; then echo 'Unexpected permission';exit 1;fi
if [[ -n ${ECJ_JAR:-} ]]; then
  java -jar "$ECJ_JAR" -8 -bootclasspath "$jar" -d "$tmp/classes" android/Game.java
else
  javac -source 8 -target 8 -bootclasspath "$jar" -d "$tmp/classes" android/Game.java
fi
"$b/d8" --lib "$jar" --min-api 26 --output "$tmp" "$tmp"/classes/art/windstars/realm/*.class
"$b/aapt2" compile --dir android/res -o "$tmp/res.zip"
"$b/aapt2" link -I "$jar" --manifest "$tmp/manifest.xml" -A "$tmp/web" -o "$tmp/unsigned.apk" "$tmp/res.zip"
(cd "$tmp"; zip -X -q unsigned.apk classes.dex)
"$b/zipalign" -f -P 16 4 "$tmp/unsigned.apk" "$tmp/aligned.apk"
# Only a named, protected QA2 key directory is accepted. No external signer env.
: "${WS_RAIL_QA2_KEYDIR:?Choose a dedicated m01-rail-qa2-signing-* directory with owner-only access}"
keydir=$(cd "$WS_RAIL_QA2_KEYDIR" && pwd -P)
[[ ${keydir##*/} == m01-rail-qa2-signing-* && "$keydir" != "$dest" && $(stat -c '%a' "$keydir") == 700 && -O "$keydir" ]] || exit 1
key="$keydir/railpreview2-only.p12"
pass="$keydir/railpreview2-only.pass"
if [[ ! -e "$key" && ! -e "$pass" ]]; then
  openssl rand -hex 24 > "$tmp/new-pass"
  keytool -genkeypair -keystore "$tmp/new-key.p12" -storetype PKCS12 -alias m01railqa2 \
    -storepass:file "$tmp/new-pass" -keyalg RSA -keysize 3072 -validity 1050 -dname CN=WindStarsRailPreview2-QA
  chmod 600 "$tmp/new-key.p12" "$tmp/new-pass"
  ln "$tmp/new-pass" "$pass"
  ln "$tmp/new-key.p12" "$key"
fi
for f in "$key" "$pass"; do [[ -f "$f" && ! -L "$f" && -O "$f" && $(stat -c '%a' "$f") == 600 ]] || exit 1; done
keytool -list -v -keystore "$key" -storetype PKCS12 -alias m01railqa2 -storepass:file "$pass" |
  grep -F "CN=WindStarsRailPreview2-QA" >/dev/null
"$b/apksigner" sign --ks "$key" --ks-key-alias m01railqa2 --ks-pass "file:$pass" \
  --v4-signing-enabled false --out "$tmp/qa.apk" "$tmp/aligned.apk"
"$b/apksigner" verify --verbose --print-certs "$tmp/qa.apk"
"$b/zipalign" -c -P 16 4 "$tmp/qa.apk"
"$b/aapt2" dump badging "$tmp/qa.apk" | grep -F "package: name='art.windstars.realm.railpreview2' versionCode='2' versionName='0.4.0-m01-qa2'"
"$b/aapt2" dump badging "$tmp/qa.apk" | grep -F "application-label:'矿车试玩 2'"
if "$b/aapt2" dump permissions "$tmp/qa.apk" | grep -q 'uses-permission:'; then exit 1; fi
python - "$tmp/web" "$tmp/qa.apk" <<'PY_ASSETS'
import hashlib,sys,pathlib,zipfile
p=pathlib.Path(sys.argv[1])
with zipfile.ZipFile(sys.argv[2]) as apk:
    assert apk.testzip() is None
    files=sorted(f.relative_to(p).as_posix() for f in p.rglob("*") if f.is_file())
    assert files==sorted(n.removeprefix("assets/") for n in apk.namelist() if n.startswith("assets/") and not n.endswith("/"))
    for n in files:
        assert hashlib.sha256((p/n).read_bytes()).digest()==hashlib.sha256(apk.read("assets/"+n)).digest(),n
    print("APK asset byte identity:",len(files))
    print("Liora GLB SHA256:",hashlib.sha256(apk.read("assets/liora.glb")).hexdigest())
PY_ASSETS
ln "$tmp/qa.apk" "$apk"
sha256sum "$apk"
