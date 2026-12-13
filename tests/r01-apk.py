"""Check actual R01 APK, stock previews and frozen Web bytes. Never use a key."""
import hashlib, json, os, re, subprocess, sys
from pathlib import Path
from zipfile import ZipFile
src = Path.cwd()
unsigned, preview, delivery, bin = list(map(lambda s: Path(s).resolve(), sys.argv[1:]))
unsigned_sha = "22d387866666f1c057064beb9881c5b86ce0c848dec59cfad87b12ffd00ec61d"
signed_sha = "6a61dd4076e44f782717ef8d51ebb6ead742216c3262a72ae7e2bb89d5a60e52"
sha = lambda b: hashlib.sha256(b).hexdigest()
assert sha(unsigned.read_bytes()) == unsigned_sha
assert sha(preview.read_bytes()) == signed_sha
def run(cmd, status=0):
    q = subprocess.run([str(x) for x in cmd], text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    assert (q.returncode == 0) == (status == 0), q.stdout
    return q.stdout
badging = run([bin/'aapt2', 'dump', 'badging', unsigned])
assert "package: name='art.windstars.realm' versionCode='11' versionName='0.4.0'" in badging
assert "minSdkVersion:'26'" in badging and "targetSdkVersion:'35'" in badging
assert "launchable-activity: name='art.windstars.realm.Game'" in badging
assert all(not l.startswith("uses-permission") for l in badging.splitlines())
print("PASS original app ID, newer versionCode 11, min API26, target API35, no added permissions.")
run([bin/'zipalign', '-c', '-P','16','4', unsigned])
not_signed = run([bin/'apksigner', 'verify', '--verbose', '--print-certs', unsigned], 1)
assert "DOES NOT VERIFY" in not_signed
assert "Missing META-INF/MANIFEST.MF" in not_signed
print("PASS zipalign and original APK deliberately unsigned, not installable.")
manifest = json.loads((delivery/'delivery.json').read_bytes())
assert manifest['core']=='0.4.0' and manifest['contentABI']=='0.3.5'
expected = manifest['compiled']['tree']
with ZipFile(unsigned) as a, ZipFile(preview) as p:
    assert a.testzip() is None and p.testzip() is None
    unique = set(a.namelist())
    assert len(unique) == len(a.namelist())
    suffixes = {x[7:] for x in unique if x.startswith('assets/')}
    assert len(expected) == 21 and suffixes == set(expected)
    for name, h in expected.items():
        assert sha(a.read('assets/'+name)) == h == sha((delivery/'web'/name).read_bytes())
        assert a.read('assets/'+name) == p.read('assets/'+name)
    dex = a.read('classes.dex')
    assert dex == p.read('classes.dex')
    assert b'https://appassets.androidplatform.net/' in dex
    assert b'windstars-export-v1' in dex
    assert "classes2.dex" not in unique
    assert not any(k.startswith('META-INF/') for k in unique)
    assert not any('/studio' in k or '/asset-cache' in k or '/resources/' in k for k in unique)
print("PASS all 21 Web bytes and native DEX exact against G6; unchanged appassets DOM/transfer bridge.")
print("DEX SHA-256",sha(dex))
print("UNSIGNED SHA-256",unsigned_sha)
print("NOTE: no key accessed, no Android install or device run.")

