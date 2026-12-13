"""Read-only inventory. Network mode retrieves repository METADATA, never new asset packs."""
from argparse import ArgumentParser
from collections import Counter
from hashlib import sha256
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit, unquote
from urllib.request import urlopen, Request
from zipfile import ZipFile
from struct import unpack_from, error as struct_error
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
REPO = "rrfdth2-sys/WindStars"
PINS = json.loads((ROOT / "tools/e09-pins.json").read_text())
AUX = {"bgm": "9a5e49eb6ab1f59a990b391f08688a78d8cce5b2c4ed39053f379c541e0ab4e4",
       "bundle": "af0f875356ebc1eacd8f0a37c9d17db9793e7e4880249b8ae5a257adeaacf0f8"}
EXTENSIONS = {s: name for name, exts in [
    ("model", ".glb .gltf"), ("texture", ".png .jpg .jpeg .webp .ktx2 .basis .exr"),
    ("material", ".mtl .mat .mtlx"), ("animation", ".bvh .anim"),
    ("audio", ".mp3 .ogg .m4a .wav .flac .aac"), ("archive", ".zip .7z .tar .gz")]
              for s in exts.split()}


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(path):
    h = sha256()
    with path.open("rb") as f:
        for data in iter(lambda: f.read(1 << 20), b""):
            h.update(data)
    return h.hexdigest()


def load_json(url):
    with urlopen(Request(url, headers={"User-Agent": "WindStars-E09-Metadata"}), timeout=30) as r:
        raw = r.read(10_000_001)
        check(len(raw) <= 10_000_000, "metadata size limit")
        return json.loads(raw)


def remote(snapshot):
    if snapshot:
        return [json.loads((snapshot / name).read_text()) for name in
                ("releases.json", "handoff-tree.json", "CODEX_RESOURCE_INDEX.json", "audio_candidates.json")]
    api = "https://api.github.com/repos/"+REPO
    releases = []
    for page in range(1, 11):
        batch = load_json(api+"/releases?per_page=100"+(f"&page={page}" if page > 1 else ""))
        releases.extend(batch)
        if len(batch) < 100:
            break
    else:
        raise ValueError("release page limit; incomplete inventory")
    tree = load_json(api+"/git/trees/handoff%2Fai-resources?recursive=1")
    raw = "https://raw.githubusercontent.com/"+REPO+"/"+tree["sha"]+"/assets/"
    return releases, tree, load_json(raw+"CODEX_RESOURCE_INDEX.json"), load_json(raw+"audio_candidates.json")


def cached(name, sha, places, size):
    check(Path(name).name == name and "\\" not in name, "non-local filename")
    wrong = False
    for root in places:
        f = root/name
        if f.is_symlink() or not f.is_file():
            continue
        if f.stat().st_size == size and digest(f) == sha:
            return "verified", f
        wrong = True
    return ("mismatch" if wrong else "missing"), None


def inspect_inventory(places, snapshot):
    releases, tree, index, audio = remote(snapshot)
    check(not tree.get("truncated") and index["repository"] == REPO, "incomplete or foreign metadata")
    handoff = {a["id"]: a for a in index["assets"]}
    listings = [{"tag": r["tag_name"], "name": a["name"], "bytes": a["size"], "digest": a.get("digest"),
                 "url": a["browser_download_url"]} for r in releases for a in r["assets"]]
    out = {"handoffTree": tree["sha"], "releaseTags": len(releases), "releaseFiles": listings,
           "sources": {}, "auxiliary": {}, "items": [], "issues": []}
    for key, pin in PINS.items():
        synced = all(handoff.get(key,{}).get(k) == pin[k] for k in ("url","filename","size","sha256"))
        hit = [a for a in listings if a["url"] == pin["url"] and a["name"] == pin["filename"]
               and a["bytes"] == pin["size"] and a["digest"] == "sha256:"+pin["sha256"]]
        state, _ = cached(pin["filename"], pin["sha256"], places, pin["size"])
        out["sources"][key] = {"handoff": synced, "release": len(hit) == 1, "cache": state}
        if not synced or len(hit) != 1 or state != "verified":
            out["issues"].append(key + ": pin, release or local bytes unavailable/mismatched")
    groups = Counter()
    for ent in tree["tree"]:
        parts = PurePosixPath(ent["path"]).parts
        if len(parts) < 3 or parts[0] != "candidates" or ent["type"] != "blob":
            continue
        groups[parts[1]] += 1
        kind = EXTENSIONS.get(PurePosixPath(ent["path"]).suffix.lower())
        if kind:
            out["items"].append({"id": "candidate:"+ent["path"], "kind":kind, "title":parts[-1],
                                 "status":"candidate", "source":"handoff/ai-resources",
                                 "gitBlob":ent["sha"], "license":"待复核"})
    out["candidateFolders"] = dict(groups)
    for key, pin in AUX.items():
        entry = handoff.get(key, {})
        if entry.get("sha256") != pin:
            out["issues"].append(key+": unknown archive pin")
            continue
        name = entry.get("filename") or entry["path"]
        status, path = cached(name, pin, places, entry["size"])
        summary = out["auxiliary"][key] = {"cache":status, "sha256":pin}
        if not path:
            out["issues"].append(key+": "+status)
            continue
        with ZipFile(path) as z:
            check(z.testzip() is None, "auxiliary archive CRC")
            summary["files"] = len(z.namelist())
            summary["types"] = dict(Counter(Path(n).suffix.lower() for n in z.namelist()))
            if key == "bgm":
                for t in json.loads(z.read("MANIFEST.json"))["tracks"]:
                    data = z.read(t["file"])
                    check(data.startswith(b"OggS") and len(data) == t["bytes"] and
                          sha256(data).hexdigest() == t["sha256"], "BGM metadata mismatch")
                    out["items"].append({"id":"audio:"+t["id"],"title":t["id"],"kind":"audio",
                                         "source":"项目候选曲包","license":"仅项目候选，非开放授权",
                                         "status":"candidate","sha256":t["sha256"],"bytes":len(data),
                                         "durationDeclared":t["duration_seconds"]})
    for item in audio["sources"]:
        # A filename match alone is not authorization; no network calls to candidate sites.
        found = next((d/item["filename"] for d in places
                      if Path(item["filename"]).name == item["filename"] and "\\" not in item["filename"]
                      and (d/item["filename"]).is_file() and not (d/item["filename"]).is_symlink()), None)
        out["items"].append({"id":"sfx:"+item["id"], "title":item["filename"], "kind":"audio",
                             "source":item["page"], "license":"来源声明 "+item["license"]+"，待复核",
                             "status":"candidate" if found else "missing",
                             **({"sha256":digest(found),"bytes":found.stat().st_size} if found else {})})
        if not found:
            out["issues"].append("sfx:"+item["id"]+": file not present in scanned cache")
    return out


def metadata(path, root):
    kind = EXTENSIONS[path.suffix.lower()]
    rel = path.relative_to(root).as_posix()
    item = {"id":"local:"+rel, "kind":kind, "title":rel,"sha256":digest(path),
            "bytes":path.stat().st_size, "source":"指定本地目录", "status":"candidate", "license":"待复核"}
    if kind == "model":
        with path.open("rb") as f:
            if path.suffix.lower() == ".glb":
                magic, version, size, n, chunk = unpack_from("<4sIIII", f.read(20))
                check(magic == b"glTF" and version == 2 and size == item["bytes"] and chunk == 0x4E4F534A,
                      "bad GLB header")
            else:
                n = item["bytes"]
            check(0 < n <= 16_000_000, "glTF JSON size limit")
            doc = json.loads(f.read(n))
        check(doc["asset"]["version"] == "2.0", "unsupported glTF")
        item["animations"] = [a.get("name",str(i)) for i,a in enumerate(doc.get("animations",[]))]
        item["materials"] = [m.get("name",str(i)) for i,m in enumerate(doc.get("materials",[]))]
        deps = []
        for ref in doc.get("buffers",[])+doc.get("images",[]):
            if "uri" not in ref or ref["uri"].startswith("data:"):
                continue
            parsed = urlsplit(ref["uri"])
            uri = unquote(parsed.path)
            parts = PurePosixPath(uri).parts
            check(not parsed.scheme and not parsed.netloc and not parsed.query and not parsed.fragment
                  and uri and not uri.startswith("/") and "\\" not in uri and ":" not in uri and ".." not in parts
                  and Path(uri).suffix.lower() in {".bin",".jpg",".jpeg",".webp",".png",".ktx2",".basis"},
                  "external or unsafe glTF reference")
            p = path.parent
            for part in parts:
                p = p/part
                check(not p.is_symlink(), "symlink dependency")
            deps.append({"path":uri,"sha256":digest(p)} if p.is_file() else {"path":uri,"missing":True})
        item["dependencies"] = deps
        if any(d.get("missing") for d in deps):
            item["status"] = "missing"
    elif path.suffix.lower() == ".ktx2":
        with path.open("rb") as f:
            header = f.read(28)
        check(header[:12] == b"\xabKTX 20\xbb\r\n\x1a\n","bad KTX2")
        item["pixels"] = list(unpack_from("<II",header,20))
    return item


def main():
    p = ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--online", action="store_true", help="read GitHub metadata")
    mode.add_argument("--snapshot", type=Path, help="offline metadata folder")
    p.add_argument("--cache", type=Path, action="append", default=[])
    p.add_argument("--candidate", type=Path, action="append", default=[], help="explicit local folder; no implicit home scan")
    p.add_argument("--out", type=Path)
    args = p.parse_args()
    out = inspect_inventory(args.cache+[Path.home()/".cache/windstars"], args.snapshot) if args.online or args.snapshot else {"items":[],"issues":[]}
    public = ROOT / "public"
    for name in ("liora.glb","pavilion.glb","pavilion-far.glb","scenery.glb","strokes.ktx2"):
        if not (public/name).is_file():
            out["issues"].append("missing core:"+name)
            continue
        row = metadata(public/name,public)
        row.update(id="core:"+name,status="reference",source="public/"+name,
                   license="Quaternius CC0-1.0" if name=="scenery.glb" else "WindStars 项目自制")
        out["items"].append(row)
    for idx,folder in enumerate(args.candidate):
        if not folder.is_dir() or folder.is_symlink():
            out["issues"].append(f"candidate {idx}: inaccessible folder")
            continue
        for path in sorted(folder.rglob("*")):
            if (not path.is_file() or path.is_symlink() or path.suffix.lower() not in EXTENSIONS
                    or any(part.startswith(".") for part in path.relative_to(folder).parts)):
                continue
            try:
                item = metadata(path,folder)
                item["id"] = f"local{idx}:"+item["title"]
                out["items"].append(item)
            except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError, OverflowError, RecursionError, struct_error) as exc:
                out["issues"].append(f"candidate {idx}: {path.relative_to(folder)}: rejected ({type(exc).__name__})")
    data = json.dumps(out,ensure_ascii=False,indent=2,sort_keys=True)+"\n"
    if args.out:
        args.out.write_text(data)
    else:
        print(data,end="")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(str(exc))
