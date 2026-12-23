#!/usr/bin/env bash
# Run from WindStars root after the R22 court build.
set -euo pipefail
umask 077
# For a local rebuild only. Always use a fresh directory and test identity.
dest=$(mktemp -d)
echo "Test build output: $dest"
out=$(mktemp -d "$dest/build.XXXXXX")
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
b=${BUILD_TOOLS_DIR:-"$sdk/build-tools/35.0.0"}
jar=${ANDROID_JAR:-"$sdk/platforms/android-35/android.jar"}
apk="$dest/WindStars-Court-R22.apk"
(cd dist && zip -qr "$dest/WindStars-Court-R22.zip" .)
grep -q 8f7b9a47ab4b1d26 dist/sw.js
python3 - "$dest/WindStars-Court-R22.zip" <<'PY'
from pathlib import Path
from zipfile import ZipFile
import sys
with ZipFile(sys.argv[1]) as z:
 files={str(p.relative_to('dist')):p.read_bytes() for p in Path('dist').rglob('*') if p.is_file()}
 assert len(files)==23 and files=={n:z.read(n) for n in z.namelist() if not n.endswith('/')}
 assert any(n.startswith('assets/court-') and n.endswith('.js') for n in files)
 print('Verified against R22 court archive')
PY
mkdir "$out/classes"
sed -e 's/package="art.windstars.realm"/package="art.windstars.court.r22"/' -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' -e 's/android:label="风与群星之境"/android:label="云上演武场 R22"/' -e 's/android:versionName="0.4.0"/android:versionName="0.4.0-R22"/' -e 's/android:versionCode="11"/android:versionCode="22"/' android/AndroidManifest.xml >"$out/AndroidManifest.xml"
grep -q 'package="art.windstars.court.r22"' "$out/AndroidManifest.xml"
java -jar "${ECJ_JAR:?Set ECJ_JAR to ecj-3.39.0.jar}" -8 -bootclasspath "$jar" -d "$out/classes" android/Game.java
"$b/d8" --lib "$jar" --min-api 26 --output "$out" "$out"/classes/art/windstars/realm/*.class
"$b/aapt2" compile --dir android/res -o "$out/res.zip"
"$b/aapt2" link -I "$jar" --manifest "$out/AndroidManifest.xml" -A dist -o "$out/app.apk" "$out/res.zip"
(cd "$out"; zip -q app.apk classes.dex)
"$b/zipalign" -f 4 "$out/app.apk" "$out/aligned.apk"
"$b/aapt" dump badging "$out/aligned.apk" >"$out/identity.txt"
grep -q "^package: name='art.windstars.court.r22'" "$out/identity.txt"
grep -q "^launchable-activity: name='art.windstars.realm.Game'" "$out/identity.txt"
grep -E '^(package:|application-label:|sdkVersion:|targetSdkVersion:|launchable-activity:)' "$out/identity.txt"
export WS_STORE_PASS=$(openssl rand -hex 24)
trap 'if [[ -f "$out/court.p12" ]]; then unlink "$out/court.p12"; fi' EXIT
keytool -genkeypair -keystore "$out/court.p12" -alias review -storepass:env WS_STORE_PASS -keyalg RSA -keysize 3072 -validity 3650 -dname CN=WindStarsCourtR22Review
"$b/apksigner" sign --ks "$out/court.p12" --ks-pass env:WS_STORE_PASS --v4-signing-enabled false --out "$out/signed.apk" "$out/aligned.apk"
"$b/apksigner" verify --verbose --print-certs "$out/signed.apk"
"$b/zipalign" -c 4 "$out/signed.apk"
python3 - "$out/signed.apk" <<'PY'
import sys,zipfile,pathlib
with zipfile.ZipFile(sys.argv[1]) as a:
 assert a.testzip() is None and len(a.namelist())==len(set(a.namelist()))
 assert a.read("classes.dex").startswith(b"dex\n")
 assert {n[7:]:a.read(n) for n in a.namelist() if n.startswith('assets/') and not n.endswith('/')}=={str(p.relative_to('dist')):p.read_bytes() for p in pathlib.Path('dist').rglob('*') if p.is_file()}
 print('PASS classes.dex, ZIP integrity, APK assets identical to 23 R22 files')
PY
cp "$out/signed.apk" "$apk"
(cd "$dest";sha256sum WindStars-Court-R22.apk | tee WindStars-Court-R22.sha256)
