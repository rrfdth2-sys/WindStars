#!/usr/bin/env bash
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); R=$(dirname "$D")
BT="$R/sdk/bt/android-15"; K="$R/m02-lite-credential"; O="$D/out"
A="$O/WindStars-M02-Railway-Android-Mini-Preview.apk"
"$BT/zipalign" -f -P 16 4 "$O/unsigned.apk" "$O/aligned.apk"
"$BT/apksigner" sign --ks "$K/preview-only.p12" --ks-type PKCS12 --ks-key-alias m02lite --ks-pass "file:$K/store.pass" --key-pass "file:$K/key.pass" --min-sdk-version 28 --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out "$A" "$O/aligned.apk"
"$BT/apksigner" verify --min-sdk-version 24 --verbose --print-certs "$A" | tee "$O/signature.txt"
"$BT/zipalign" -c -P 16 4 "$A"
"$BT/aapt" dump badging "$A" > "$O/badging.txt"
"$BT/aapt" dump xmltree "$A" AndroidManifest.xml > "$O/manifest-readback.txt"
"$BT/aapt" dump permissions "$A" > "$O/permissions.txt"
test "$(wc -l < "$O/permissions.txt")" -eq 1
grep -q 'Verified using v2 scheme.*true' "$O/signature.txt"
grep -q 'Verified using v3 scheme.*true' "$O/signature.txt"
python - "$A" "$O/aligned.apk" <<'PY'
import hashlib,json,pathlib,sys,zipfile
p=pathlib.Path(sys.argv[1]);a,u=map(zipfile.ZipFile,sys.argv[1:]);assert a.namelist()==u.namelist()
assert not a.testzip() and all(a.read(n)==u.read(n) for n in a.namelist())
assert not any(n.startswith('lib/') for n in a.namelist())
assert a.read('classes.dex').startswith(b'dex\n')
for m in ['yard','shaft']:
 i=a.read(f'assets/preview/{m}-inventory.json'); rows=json.loads(i)
 for r in rows:
  b=a.read('assets/objects/'+r['sha256'])
  assert len(b)==r['bytes'] and hashlib.sha256(b).hexdigest()==r['sha256']
 print(m,len(rows),hashlib.sha256(i).hexdigest())
assert p.stat().st_size < 20*1024*1024
print(p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
PY
