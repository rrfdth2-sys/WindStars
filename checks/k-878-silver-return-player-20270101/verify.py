"""Verify the supplied private player ZIP in place. No extraction or application launch."""
import hashlib
import json
from pathlib import Path
import sys
import zipfile

BASE = Path(__file__).resolve().parent


def check(condition, message):
    if not condition:
        raise SystemExit("FAIL " + message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main(path):
    receipt = json.loads((BASE / "package.json").read_bytes())
    recovery = json.loads((BASE / "readback.json").read_bytes())
    for field in ("zip", "source", "web", "verify"):
        check(receipt[field] == recovery[field], field)
    spec = receipt["zip"]
    check(path.stat().st_size == spec["bytes"], "ZIP size")
    check(sha(path.read_bytes()) == spec["sha256"], "ZIP SHA-256")
    manifest = (BASE / "PLAYER-SHA256SUMS").read_bytes()
    check(sha(manifest) == spec["manifestSHA"], "published manifest")
    root = Path(spec["name"]).stem + "/"
    entries = {}
    for row in manifest.decode("utf-8").splitlines():
        digest, name = row.split("  ", 1)
        check(name not in entries and name != "SHA256SUMS", "manifest duplicate")
        entries[name] = digest
    check(len(entries) == recovery["manifestLines"] == 122, "manifest size")
    entries["SHA256SUMS"] = spec["manifestSHA"]
    with zipfile.ZipFile(path) as archive:
        check(len(archive.infolist()) == spec["members"] == 123, "member count")
        check(set(archive.namelist()) == {root + name for name in entries}, "member names")
        check(sum(x.file_size for x in archive.infolist()) == receipt["expandedBytes"], "expanded size")
        check(archive.read(root + "SHA256SUMS") == manifest, "embedded manifest")
        doc = (BASE / "START.zh-CN.txt").read_text(encoding="utf-8-sig")
        check(archive.read(root + "README.zh-CN.txt") == doc.replace("\n", "\r\n").encode("utf-8-sig"), "instructions")
        for name, digest in entries.items():
            check(sha(archive.read(root + name)) == digest, name)
    print("OK", len(entries), "files", spec["sha256"])


if __name__ == "__main__":
    check(len(sys.argv) == 2, "usage: python3 verify.py ZIP")
    main(Path(sys.argv[1]))
