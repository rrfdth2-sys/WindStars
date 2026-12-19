#!/usr/bin/env python3
"""Package a pinned private M02 Web candidate for static Android QA only.

This command never signs, installs, overwrites, uploads, or runs an APK.
The private output is intentionally not a release artifact.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from xml.etree import ElementTree
from zipfile import ZipFile

PACKAGE = "art.windstars.realm.m02test"
ACTIVITY = "art.windstars.realm.Game"
NS = "http://schemas.android.com/apk/res/android"
HERE = Path(__file__).resolve().parent


def sha(data):
    return hashlib.sha256(data).hexdigest()


def run(*argv, capture=False):
    return subprocess.run(argv, check=True, text=True, capture_output=capture).stdout


def web_files(root):
    files = {}
    for p in root.rglob("*"):
        if p.is_symlink():
            raise ValueError("Symbolic links are not allowed in the candidate")
        if p.is_file():
            files[p.relative_to(root).as_posix()] = p.read_bytes()
    return dict(sorted(files.items(), key=lambda row: row[0].encode("utf-16-be")))


def inventory(files):
    rows = [{"name": name, "bytes": len(data), "sha256": sha(data)} for name, data in files.items()]
    return {"files": len(rows), "bytes": sum(row["bytes"] for row in rows),
            "sha256": sha(json.dumps(rows, separators=(",", ":"), ensure_ascii=False).encode())}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("web", type=Path)
    p.add_argument("receipt", type=Path)
    p.add_argument("out", type=Path, help="new private output directory")
    p.add_argument("--build-tools", required=True, type=Path)
    p.add_argument("--android-jar", required=True, type=Path)
    p.add_argument("--ecj-jar", type=Path, help="optional compiler if javac is unavailable")
    p.add_argument("--code", required=True, type=int, help="monotonic M02-test-only version code")
    args = p.parse_args()
    if not 1 <= args.code <= 2_100_000_000:
        p.error("invalid Android version code")
    version = f"0.4.0-m02-test.{args.code}"
    receipt = json.loads(args.receipt.read_text())
    files = web_files(args.web)
    pin = inventory(files)
    if receipt.get("scope") != "ISOLATED WEB ONLY" or receipt.get("result") != pin:
        p.error("asset inventory differs from the private M02 build receipt")
    if not {"index.html", "v01f/return-closed.json", "v01f/ridge-tide-site.json"} <= files.keys():
        p.error("unified rail assets missing")
    if args.out.exists():
        p.error("choose a new path; existing output will not be overwritten")
    args.out.parent.mkdir(parents=True, exist_ok=True)
    b = args.build_tools.resolve()
    jar = args.android_jar.resolve()
    with tempfile.TemporaryDirectory(dir=args.out.parent) as scratch:
        root = Path(scratch)
        stage = root / "web"
        stage.mkdir()
        for name, data in files.items():
            target = stage / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        ElementTree.register_namespace("android", NS)
        manifest = ElementTree.parse(HERE / "AndroidManifest.xml")
        attr = lambda key: f"{{{NS}}}{key}"
        m = manifest.getroot()
        m.set("package", PACKAGE)
        m.set(attr("versionCode"), str(args.code))
        m.set(attr("versionName"), version)
        app = m.find("application")
        app.set(attr("label"), "风与群星 · M02 铁路测试")
        app.find("activity").set(attr("name"), ACTIVITY)
        pinned_manifest = root / "AndroidManifest.xml"
        manifest.write(pinned_manifest, encoding="utf-8", xml_declaration=True)
        classes, res, unaligned = root / "classes", root / "res.zip", root / "raw.apk"
        classes.mkdir()
        compiler = (["java", "-jar", args.ecj_jar.resolve(), "-8"] if args.ecj_jar else
                    ["javac", "-source", "8", "-target", "8"])
        run(*compiler, "-bootclasspath", jar, "-d", classes, HERE / "Game.java")
        run(b / "d8", "--lib", jar, "--min-api", "26", "--output", root, *sorted(classes.rglob("*.class")))
        run(b / "aapt2", "compile", "--dir", HERE / "res", "-o", res)
        run(b / "aapt2", "link", "-I", jar, "--manifest", pinned_manifest, "-A", stage, "-o", unaligned, res)
        with ZipFile(unaligned, "a") as z:
            z.write(root / "classes.dex", "classes.dex")
        apk = root / "WindStars-M02-unsigned-do-not-install.apk"
        run(b / "zipalign", "-f", "4", unaligned, apk)
        run(b / "zipalign", "-c", "4", apk)
        badging = run(b / "aapt2", "dump", "badging", apk, capture=True)
        identity = f"package: name='{PACKAGE}' versionCode='{args.code}' versionName='{version}'"
        if (not badging.startswith(identity + " ") or not re.search(r"^(?:minSdkVersion|sdkVersion):'26'$", badging, re.M)
                or "targetSdkVersion:'35'" not in badging or ACTIVITY not in badging
                or re.search(r"^uses-permission", badging, re.M)):
            raise RuntimeError("built package does not match M02 identity or permission policy:\n" + badging)
        with ZipFile(apk) as z:
            members = z.namelist()
            contained = {n.removeprefix("assets/"): z.read(n) for n in members
                         if n.startswith("assets/") and not n.endswith("/")}
            if z.testzip() or len(members) != len(set(members)) or "classes.dex" not in members or contained != files:
                raise RuntimeError("APK asset/dex inventory differs from source")
        verify = subprocess.run([b / "apksigner", "verify", apk], capture_output=True, text=True)
        if verify.returncode == 0 or "DOES NOT VERIFY" not in verify.stderr:
            raise RuntimeError("Expected unsigned result; APK signature status could not be established")
        report = {"status": "STATIC_ANDROID_QA_ONLY", "package": PACKAGE, "activity": ACTIVITY,
                  "versionCode": args.code, "versionName": version, "minSdk": 26, "targetSdk": 35,
                  "permissions": [], "apkSha256": sha(apk.read_bytes()), "web": pin,
                  "signing": "UNSIGNED", "physicalAndroid": "NOT RUN",
                  "sameBuildThroughRailAndTransfer": "NOT RUN",
                  "copiedLegacySaveImportAndColdReopen": "NOT RUN"}
        args.out.mkdir(mode=0o700, exist_ok=False)
        os.chmod(apk, 0o600)
        shutil.copy2(apk, args.out / apk.name)
        (args.out / "receipt.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        print(json.dumps(report, ensure_ascii=False))


if __name__ == "__main__":
    main()
