#!/usr/bin/env python3
"""Read known CC0 archives without executing or restoring their contents.

Evidence is separate from art approval and from shipping. Optional development
cache contains only verified content-addressed JSON/buffers/textures. No fetch.
"""
import argparse
from collections import Counter, defaultdict
from contextlib import ExitStack
import hashlib
from functools import lru_cache
import json
from pathlib import Path, PurePosixPath
import re
import stat
import time
from urllib.parse import unquote
import zipfile

ROOT = Path(__file__).resolve().parent.parent
PINS = json.loads((ROOT / "tools/e10b-pins.json").read_text(encoding="utf-8"))
HEX = re.compile(r"[0-9a-f]{64}")
SAFE_COMPONENT = re.compile(r"[A-Za-z0-9_.() !+,-]{1,150}")
MAX_ENTRY = 64 * 1024 * 1024
MAX_TOTAL = 640 * 1024 * 1024

def need(flag, why):
    if not flag:
        raise ValueError(why)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def hashfile(path):
    with path.open("rb") as r:
        return hashlib.file_digest(r, "sha256").hexdigest()

def encoded(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()

def read_json(data):
    def unique_pairs(pairs):
        result = {}
        for k, v in pairs:
            need(isinstance(k, str) and k not in result, "duplicate JSON key")
            result[k] = v
        return result

    def bad_constant(_):
        raise ValueError("non-finite JSON numeric value")

    return json.loads(data, object_pairs_hook=unique_pairs, parse_constant=bad_constant)

def relative_uri(text):
    need(isinstance(text, str) and 0 < len(text) < 512, "invalid asset URI")
    name = unquote(text, errors="strict")
    pieces = name.split("/")
    need(
        "%" not in name and all(SAFE_COMPONENT.fullmatch(p) and p not in {".", ".."} for p in pieces),
        "unsupported asset URI: use local asset names only",
    )
    return PurePosixPath(name)

class Source:
    def __init__(self, path, pin, stack):
        self.pin = pin
        need(path.is_file() and not path.is_symlink() and path.stat().st_size == pin["bytes"],
             f"source missing/wrong size: {path.name}")
        need(hashfile(path) == pin["sha256"], f"source SHA256 mismatch: {path.name}")
        self.z = stack.enter_context(zipfile.ZipFile(path))
        names = set()
        entries = self.z.infolist()
        need(len(entries) <= 9000 and sum(e.file_size for e in entries) <= MAX_TOTAL,
             f"archive budget exceeded: {path.name}")
        for e in entries:
            n = e.filename.rstrip("/")
            need(n and not n.startswith("/") and "\\" not in n and ":" not in n
                 and all(k not in {"", ".", ".."} for k in n.split("/"))
                 and n not in names and not stat.S_ISLNK(e.external_attr >> 16)
                 and not e.flag_bits & 1 and e.file_size <= MAX_ENTRY,
                 f"bad ZIP entry in {path.name}")
            names.add(n)
        need(self.z.testzip() is None, f"CRC failure: {path.name}")
        self.paths = {e.filename for e in entries if not e.is_dir()}

    @lru_cache(maxsize=128)
    def read(self, name):
        need(name in self.paths, f"missing archive dependency: {name}")
        return self.z.read(name)

    def license_record(self):
        pin = self.pin
        data = self.read(pin["license"])
        strict = data.decode("utf-8-sig", errors="strict").lower()
        need(sha(data) == pin["licenseSha"] and "creativecommons.org/publicdomain/zero" in strict
             and pin["author"].lower() in strict, f"license not verified: {pin['key']}")
        return {"spdx": "CC0-1.0", "file": pin["license"], "sha256": sha(data),
                "author": pin["author"], "origin": pin["origin"]}

def inventory_model(source, path):
    raw = source.read(path)
    need(len(raw) <= 2_000_000, "glTF JSON budget exceeded")
    j = read_json(raw)
    need(j.get("asset", {}).get("version") == "2.0", "requires glTF 2.0")
    resources = {}
    for group in ("buffers", "images"):
        for v in j.get(group, []):
            u = v.get("uri")
            if u is None:
                need(group == "images" and isinstance(v.get("bufferView"), int),
                     "missing local URI")
                continue
            name = str(PurePosixPath(path).parent / relative_uri(u))
            data = source.read(name)
            if group == "buffers":
                need(isinstance(v.get("byteLength"), int) and v["byteLength"] == len(data),
                     f"buffer length mismatch: {name}")
            else:
                need(
                    data.startswith(b"\x89PNG\r\n\x1a\n") or
                    data.startswith(b"\xff\xd8\xff") or
                    (data.startswith(b"RIFF") and data[8:12] == b"WEBP"),
                    f"unsupported texture header: {name}",
                )
            item = {"uri": u, "path": name, "bytes": len(data), "sha256": sha(data), "kind": group}
            need(u not in resources or resources[u] == item, "ambiguous resource role")
            resources[u] = item
    deps = sorted(resources.values(), key=lambda x: x["uri"])
    return raw, deps

def lookup(file, dirs):
    found = [d / file for d in dirs if (d / file).is_file()]
    need(found, f"missing local archive {file}; reuse supplied/approved bytes, do not substitute")
    return found[0]

def prepare_cache(out):
    out = out.resolve()
    for bad in [ROOT / n for n in ("src", "public", "dist", "android", "studio", ".git", "node_modules")]:
        need(not (out == bad or out.is_relative_to(bad)), "development cache must stay out of game and source folders")
    out.mkdir(parents=True, exist_ok=True)
    return out

def blob(store, key, data):
    if store is None:
        return
    need(HEX.fullmatch(key) and sha(data) == key, "wrong content address")
    path = store / key
    if path.exists():
        need(not path.is_symlink() and hashfile(path) == key, "noncanonical existing cache object")
        return
    with path.open("xb") as file:
        file.write(data)

def inspect(dirs, cache=None, proof_required=False):
    registry = json.loads((ROOT / "src/resources/e09-data.json").read_text(encoding="utf-8"))
    pack_results, rows, rejected = [], [], []
    proof_count = 0
    alternate = []
    known = set()
    with ExitStack() as stack:
        proof_pin = PINS["proof"]
        present = any((d / proof_pin["file"]).is_file() for d in dirs)
        need(not proof_required or present, "pinned E10 candidate archive required but missing")
        proof = Source(lookup(proof_pin["file"], dirs), proof_pin, stack) if present else None
        manifest = read_json(proof.read("manifest.json")) if proof else {}
        sources = {x["id"]: x for x in manifest.get("packs", [])}
        if proof:
            need(manifest.get("schema") == "windstars-e10-candidate-staging-1"
                 and len(sources) == 2, "wrong E10 manifest schema")
        for p in PINS["packs"]:
            src = Source(lookup(p["file"], dirs), p, stack)
            license_info = src.license_record()
            for alt in PINS.get("alsoOwned", []):
                if alt["key"] != p["key"] or not any((d / alt["file"]).is_file() for d in dirs):
                    continue
                owned = Source(lookup(alt["file"], dirs), alt, stack)
                prefix = alt["prefix"]
                subset = sorted(n for n in src.paths if n.startswith(p["models"]+"/"))
                owned_members = {n for n in owned.paths if n.startswith(prefix+p["models"]+"/")}
                ignored = sorted(n for n in owned_members if PurePosixPath(n).name == "desktop.ini")
                need(set(prefix+n for n in subset) == owned_members.difference(ignored),
                     "Standard model/resource list differed")
                need(all(src.read(n) == owned.read(prefix+n) for n in subset) and
                     sha(owned.read(prefix+p["license"])) == p["licenseSha"],
                     "Standard files/CC0 license differed")
                alternate.append({"key":p["key"], "file":alt["file"], "sha256":alt["sha256"],
                                  "identicalFiles":len(subset), "models":p["expect"], "ignoredNonModelFiles":ignored,
                                  "status":"all-glTF-bytes-and-license-identical"})
            leaf = p["key"].split(":")[1]
            info = {k: p[k] for k in ("key","file","bytes","sha256","expect")}
            pack_results.append({**info, "license": license_info,
                                 "crcAndArchiveDigestVerified": True})
            rows_from_manifest = {}
            if proof and p.get("staged"):
                man = sources[leaf]
                need(man["archive"] == p["file"] and man["archive_sha256"] == p["sha256"]
                     and man["license"] == "CC0-1.0" and man["source_page"] == p["origin"]
                     and man["license_sha256"] == p["licenseSha"]
                     and sha(proof.read(man["license_path"])) == p["licenseSha"],
                     f"staging provenance mismatch: {leaf}")
                rows_from_manifest = {x["id"]: x for x in man["models"]}
                need(len(rows_from_manifest) == p["expect"], "incorrect E10 staged entry count")
            e09 = {x["name"]: x for x in registry.get(leaf, {}).get("models", [])}
            e09_files = registry.get(leaf, {}).get("files", {})
            prefix = p["models"] + "/"
            locations = sorted(x for x in src.paths if x.startswith(prefix) and x.endswith(".gltf"))
            need(len(locations) == p["expect"], f"incorrect glTF count: {leaf}")
            for path in locations:
                stem = PurePosixPath(path).stem
                key = p["key"] + ":" + stem
                need(key not in known and re.fullmatch(r"[A-Za-z0-9_:.-]+", key), "duplicate/invalid stable ID")
                known.add(key)
                try:
                    raw, deps = inventory_model(src, path)
                    model_sha = sha(raw)
                    if e09:
                        prior = e09[stem]
                        need(e09_files[stem+".gltf"]["sha256"] == model_sha and
                             set(prior["dependencies"]) == {x["uri"] for x in deps} and
                             all(e09_files[x["uri"]]["sha256"] == x["sha256"] and
                                 e09_files[x["uri"]]["bytes"] == x["bytes"] for x in deps),
                             f"E09 source/index mismatch: {stem}")
                    if rows_from_manifest:
                        candidate = rows_from_manifest[key]
                        want = p["staged"] + "/" + path.split("/", 1)[1]
                        need(candidate["approved"] is False and candidate["path"] == want and
                             candidate["sha256"] == model_sha == sha(proof.read(want)) and candidate["bytes"] == len(raw),
                             f"E10 staged model mismatch: {stem}")
                        stage_deps = {x["path"]: (x["sha256"], x["bytes"]) for x in candidate["dependencies"]}
                        verified = {}
                        for x in deps:
                            name = p["staged"] + "/" + x["path"].split("/", 1)[1]
                            binary = proof.read(name)
                            verified[name] = (sha(binary), len(binary))
                            need(verified[name] == (x["sha256"], x["bytes"]), "staged dependency changed")
                        need(verified == stage_deps, "staging dependency manifest mismatch")
                        proof_count += 1
                    blob(cache, model_sha, raw)
                    for x in deps:
                        blob(cache, x["sha256"], src.read(x["path"]))
                    source_digest = sha(encoded([model_sha, [(x["uri"], x["sha256"], x["bytes"]) for x in deps]]))
                    rows.append({
                        "id": key, "name": stem, "pack": p["key"], "path": path,
                        "sourceSha256": model_sha, "sourceBytes": len(raw), "sourceSetSha256": source_digest,
                        "license": "CC0-1.0", "dependencies": deps,
                        "technicalStage": "source-verified",
                        # Authorization applies exclusively to the original adapted E09
                        # route, not to the raw or normalized model in this dev library.
                        "artReview": "existing-e09-adapter" if e09.get(stem, {}).get("approved") else "pending",
                        "runtimeApproved": False,
                    })
                except (ValueError, KeyError, TypeError) as e:
                    rejected.append({"id": key, "stage": "intake", "reason": str(e)})
        groups = defaultdict(list)
        for row in rows:
            groups[row["sourceSetSha256"]].append(row["id"])
        return {"schema": "windstars.e10b.intake.1", "base": PINS["base"],
                "packs": pack_results, "alsoOwned": alternate, "listed": len(known), "verified": len(rows),
                "stagedArchiveProof": {"included": bool(proof),"verified": proof_count},
                "existingE09ApprovedAdapters": sum(r["artReview"] == "existing-e09-adapter" for r in rows),
                "exactSourceSets": len(groups),
                "exactDuplicates": [v for v in groups.values() if len(v)>1],
                "sourceDependencies": len({d["sha256"] for r in rows for d in r["dependencies"]}),
                "rows": rows, "rejects": rejected, "excluded": PINS["excluded"]}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, action="append", required=True)
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--require-proof", action="store_true")
    parser.add_argument("--summary", action="store_true")
    args = parser.parse_args()
    start = time.perf_counter()
    res = inspect(args.source, prepare_cache(args.cache) if args.cache else None, args.require_proof)
    out = {k:v for k,v in res.items() if k != "rows"} if args.summary else res
    print(encoded(out).decode())
    print(f"intake {res['verified']}/{res['listed']} verified; {len(res['rejects'])} reject(s); "
          f"elapsed {time.perf_counter()-start:.3f}s", file=__import__("sys").stderr)
    return bool(res["rejects"] or (args.require_proof and res["stagedArchiveProof"]["verified"] != PINS["proof"]["expect"]))

if __name__ == "__main__":
    raise SystemExit(main())
