#!/usr/bin/env bash
# Run from WindStars root after npm run build:c03-world.
# This is an isolated playtest. No release credentials are read or retained.
set -euo pipefail
umask 077
revision=$(node -p 'require("./src/practice/field-release.json").revision')
[[ $revision =~ ^23\.[1-9][0-9]*$ ]]
id=art.windstars.explore.r${revision/./p}
code=24
hash=066c19257f5cd01f
name="WindStars-Explore-R$revision"
grep -Fq "$hash" .studio-build/c03-r23/web/sw.js
cmp public/liora.glb .studio-build/c03-r23/web/liora.glb
# For a local rebuild only. Always use a fresh directory and test identity.
dest=$(mktemp -d)
echo "Test build output: $dest"
out=$(mktemp -d "$dest/build.XXXXXX")
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
b=${BUILD_TOOLS_DIR:-"$sdk/build-tools/35.0.0"}
jar=${ANDROID_JAR:-"$sdk/platforms/android-35/android.jar"}
apk="$dest/$name.apk"
(cd .studio-build/c03-r23/web && zip -qr "$dest/$name.zip" .)
python3 - "$dest/$name.zip" <<'PY'
from pathlib import Path
from zipfile import ZipFile
import sys
with ZipFile(sys.argv[1]) as z:
 files={str(p.relative_to('.studio-build/c03-r23/web')):p.read_bytes() for p in Path('.studio-build/c03-r23/web').rglob('*') if p.is_file()}
 assert len(files)==35 and files=={n:z.read(n) for n in z.namelist() if not n.endswith('/')}
 assert any(n.startswith('assets/field-') and n.endswith('.js') for n in files)
 assert sum(n.startswith('e10b-assets/objects/') for n in files)==12
 assert not any(n.startswith('assets/court-') for n in files)
 print('Verified against', Path(sys.argv[1]).name)
PY
mkdir "$out/classes"
sed -e 's/package="art.windstars.realm"/package="'"$id"'"/' \
    -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' \
    -e 's/android:label="风与群星之境"/android:label="风与群星 · 全图探索 R'"$revision"'"/' \
    -e 's/android:versionName="0.4.0"/android:versionName="0.4.0-R'"$revision"'"/' \
    -e 's/android:versionCode="11"/android:versionCode="'"$code"'"/' \
    android/AndroidManifest.xml >"$out/AndroidManifest.xml"
grep -Fq 'package="'"$id"'"' "$out/AndroidManifest.xml"
java -jar "${ECJ_JAR:?Set ECJ_JAR to ecj-3.39.0.jar}" -8 -bootclasspath "$jar" -d "$out/classes" android/Game.java
"$b/d8" --lib "$jar" --min-api 26 --output "$out" "$out"/classes/art/windstars/realm/*.class
"$b/aapt2" compile --dir android/res -o "$out/res.zip"
"$b/aapt2" link -I "$jar" --manifest "$out/AndroidManifest.xml" -A .studio-build/c03-r23/web -o "$out/app.apk" "$out/res.zip"
(cd "$out"; zip -q app.apk classes.dex)
"$b/zipalign" -f 4 "$out/app.apk" "$out/aligned.apk"
"$b/aapt" dump badging "$out/aligned.apk" >"$out/identity.txt"
grep -Fq "package: name='$id' versionCode='$code' versionName='0.4.0-R$revision'" "$out/identity.txt"
grep -q "^launchable-activity: name='art.windstars.realm.Game'" "$out/identity.txt"
grep -E '^(package:|application-label:|sdkVersion:|targetSdkVersion:|launchable-activity:)' "$out/identity.txt"
export WS_STORE_PASS=$(openssl rand -hex 24)
trap 'if [[ -f "$out/explore.p12" ]]; then unlink "$out/explore.p12"; fi' EXIT
keytool -genkeypair -keystore "$out/explore.p12" -alias review -storepass:env WS_STORE_PASS -keyalg RSA -keysize 3072 -validity 3650 -dname "CN=WindStarsExploreR${revision}Review"
"$b/apksigner" sign --ks "$out/explore.p12" --ks-pass env:WS_STORE_PASS --v4-signing-enabled false --out "$out/signed.apk" "$out/aligned.apk"
"$b/apksigner" verify --verbose --print-certs "$out/signed.apk"
"$b/zipalign" -c 4 "$out/signed.apk"
python3 - "$out/signed.apk" <<'PY'
import sys,zipfile,pathlib
with zipfile.ZipFile(sys.argv[1]) as a:
 assert a.testzip() is None and len(a.namelist())==len(set(a.namelist()))
 assert a.read("classes.dex").startswith(b"dex\n")
 assert {n[7:]:a.read(n) for n in a.namelist() if n.startswith('assets/') and not n.endswith('/')}=={str(p.relative_to('.studio-build/c03-r23/web')):p.read_bytes() for p in pathlib.Path('.studio-build/c03-r23/web').rglob('*') if p.is_file()}
 print('PASS classes.dex, ZIP integrity, APK assets identical to 35 full-world files')
PY
cp "$out/signed.apk" "$apk"
(cd "$dest";sha256sum "$name.apk" | tee "$name.sha256")
