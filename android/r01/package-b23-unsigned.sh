#!/usr/bin/env bash
# B23 release candidate: no credentials and no signing.
set -euo pipefail
umask 077
: "${BUILD_TOOLS_DIR:?}" "${ANDROID_JAR:?}"
cd "$(dirname "$0")/../.."
base=$(realpath "$1")
web=$(realpath "$2")
out=$(realpath -m "$3")
[[ "$out" == *-UNSIGNED.apk && ! -e "$out" ]]
[[ "$(sha256sum "$base" | cut -d' ' -f1)" = 16186e9efc4a49c3e3473a98976c500ae94ba75df8c42044c4b5c08ac2b97809 ]]
git diff --exit-code 409a05ed1d5295533b821219c5df2109cbb62515 -- android/Game.java android/AndroidManifest.xml android/res src/core src/cartography/active.ts
d=$(mktemp -d "$(dirname "$out")/.pack-b23.XXXXXX")
trap 'rm -rf "$d"' EXIT
sed -e 's/package="art.windstars.realm"/package="art.windstars.realm.release"/' \
    -e 's/android:versionCode="11"/android:versionCode="23"/' \
    -e 's/android:name=".Game"/android:name="art.windstars.realm.Game"/' \
    -e 's/android:label="风与群星之境"/android:label="风与群星之境 · 新版"/' \
    android/AndroidManifest.xml > "$d/AndroidManifest.xml"
unzip -p "$base" classes.dex > "$d/classes.dex"
"$BUILD_TOOLS_DIR/aapt2" compile --dir android/res -o "$d/res.zip"
"$BUILD_TOOLS_DIR/aapt2" link -I "$ANDROID_JAR" --manifest "$d/AndroidManifest.xml" -A "$web" -o "$d/raw.apk" "$d/res.zip"
(cd "$d"; TZ=UTC touch -t 200901010000 classes.dex; zip -X -q raw.apk classes.dex)
"$BUILD_TOOLS_DIR/zipalign" -f -P 16 4 "$d/raw.apk" "$d/aligned.apk"
"$BUILD_TOOLS_DIR/zipalign" -c -P 16 4 "$d/aligned.apk"
python3 - "$base" "$d/aligned.apk" "$web" "$BUILD_TOOLS_DIR/aapt" <<'PY'
from pathlib import Path
from subprocess import check_output
from zipfile import ZipFile
import re,sys
base,candidate,web,aapt=map(Path,sys.argv[1:])
xml=lambda p:check_output([aapt,'dump','xmltree',p,'AndroidManifest.xml'],text=True)
x=xml(base)
old='android:versionCode(0x0101021b)=(type 0x10)0x16'
assert x.count(old)==1
assert x.replace(old,old[:-2]+'17')==xml(candidate),'Android manifest differs beyond versionCode'
with ZipFile(base) as a, ZipFile(candidate) as b:
 assert a.testzip() is None and b.testzip() is None
 expected={'assets/'+p.relative_to(web).as_posix():p for p in web.rglob('*') if p.is_file()}
 native={'AndroidManifest.xml','resources.arsc','res/drawable/star.xml','classes.dex'}
 assert len(b.namelist())==len(expected)+len(native) and set(b.namelist())==set(expected)|native
 assert len(expected)==33
 for k in native-{'AndroidManifest.xml'}: assert a.read(k)==b.read(k),k
 for k,p in expected.items(): assert p.read_bytes()==b.read(k),k
 only_changed=lambda k:k in {'assets/index.html','assets/sw.js'} or re.fullmatch(r'assets/assets/index-[A-Za-z0-9_-]+\.js',k)
 old={k for k in a.namelist() if k.startswith('assets/') and not only_changed(k)}
 new={k for k in expected if not only_changed(k)}
 assert old==new and len(old)==30
 for k in old: assert a.read(k)==b.read(k),k
 assert 'assets/sw.js' in expected and a.read('assets/index.html')!=b.read('assets/index.html')
 print('PASS B22->B23 manifest only versionCode; exact DEX/resources, 30 unchanged web files, 33 expected web files')
PY
ln "$d/aligned.apk" "$out"
sha256sum "$out"
