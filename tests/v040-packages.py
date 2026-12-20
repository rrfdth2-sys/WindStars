"""Verify APK / reviewed Web parity, without accessing a device or private signing files."""
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile

if len(sys.argv) != 3:
    sys.exit("Usage: python3 tests/v040-packages.py <web.zip> <preview.apk>")
sdk = Path(os.environ["BUILD_TOOLS_DIR"])
web, apk = map(Path, sys.argv[1:])
sha = lambda data: hashlib.sha256(data).hexdigest()
for name in [web, apk]:
    print(name.name, name.stat().st_size, sha(name.read_bytes()))
with ZipFile(web) as w, ZipFile(apk) as a:
    for z in [w, a]:
        assert not z.testzip() and len(z.namelist()) == len(set(z.namelist()))
        assert not any(k.startswith("/") or ".." in Path(k).parts or "\\" in k for k in z.namelist())
    receipt = json.loads(w.read("delivery.json"))
    assert receipt["kind"] == "standalone-core-web"
    assert receipt["core"] == "0.4.0" and receipt["contentABI"] == "0.3.5"
    assert {t["id"] for t in receipt["tests"]} == {s["id"] for s in receipt["showcase"]} == {"jade-valley"}
    tree = receipt["compiled"]["tree"]
    assert {k[4:] for k in w.namelist() if k.startswith("web/")} == set(tree)
    assert {k[7:] for k in a.namelist() if k.startswith("assets/")} == set(tree)
    for k, digest in sorted(tree.items()):
        raw = a.read("assets/" + k)
        assert raw == w.read("web/" + k) and sha(raw) == digest, k
        assert not any(s in k.lower() for s in ["asset-cache", "studio", ".p12", "candidates", "node_modules", "e09-library"])
        if k.endswith(".js"):
            for s in [b"windstars.studio.project.2", b"windstars.studio.trial.2", b"window.debug=", b"debug:{cascades", b"qtn:nature:", b"e09-library"]:
                assert s not in raw, (k, s)
        print(digest, k)
    print("PASS all", len(tree), "Web and APK files exactly match the production delivery; no editor or registry")
    assert "AndroidManifest.xml" in a.namelist() and "classes.dex" in a.namelist()
    assert all(not n.endswith((".p12", ".jks", ".keystore")) for n in a.namelist())
badge = subprocess.check_output([sdk/"aapt", "dump", "badging", apk], text=True)
for token in ["package: name='art.windstars.realm.v040'", "versionCode='11'", "versionName='0.4.0'", "launchable-activity: name='art.windstars.realm.Game'", "sdkVersion:'26'", "targetSdkVersion:'35'"]:
    assert token in badge, (token, badge[:420])
for line in badge.splitlines():
    if line.startswith(("package:", "sdkVersion", "targetSdkVersion", "application-label:", "launchable-activity:", "uses-permission")):
        print(line)
assert "android.permission.INTERNET" not in badge
subprocess.run([sdk/"apksigner", "verify", "--verbose", "--print-certs", apk], check=True)
subprocess.run([sdk/"zipalign", "-c", "4", apk], check=True)
print("PASS isolated package, alignment and test signature. Android device: NOT TESTED.")
