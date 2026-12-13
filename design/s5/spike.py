"""Offline design spike only: no network, Android, player data, payload execution.

A caller pins a synthetic root digest out of band. This is *not* a V2 release
parser, signature verifier, IndexedDB implementation, or game asset loader.
"""
from __future__ import annotations

import hashlib
import json
import re
import sqlite3
from contextlib import contextmanager
from dataclasses import dataclass
from typing import Iterable

MAX_CHUNK = 16 * 1024  # fixture limits lower than proposed wire limits
MAX_META = 4096
MAX_OBJECTS = 32
MAX_CLOSURE = 192 * 1024
READ_WINDOW = 1024
ENGINE = "s5-a-fixture-1"  # deliberately not a production ABI
HEX = re.compile(r"[0-9a-f]{64}")
ID = re.compile(r"windstars\.fixture\.[a-z0-9-]{1,24}(?:\.[a-z0-9-]{1,24}){0,3}")
ETAG = re.compile(r'"[\x21\x23-\x7e]{1,128}"')
LAYERS = {"L-2", "L-1", "L0", "L+1", "L+2"}


class Rejected(ValueError):
    pass


def check(ok, why):
    if not ok:
        raise Rejected(why)


def exact(value, keys):
    check(type(value) is dict and set(value) == set(keys.split()), "unknown or missing field")


def nat(x, lo, hi):
    return type(x) is int and lo <= x <= hi


def valid_id(x):
    return type(x) is str and ID.fullmatch(x) is not None


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True, allow_nan=False).encode()


def pairs(items):
    out = {}
    for k, value in items:
        check(k not in out, "duplicate key")
        out[k] = value
    return out


def parse_json(raw):
    check(type(raw) is bytes and 0 < len(raw) <= MAX_META, "manifest byte limit")
    quoted = escaped = False
    level = 0
    # Put a cheap depth limit before allocating a nested JSON tree. Full
    # syntax, including unexpected escapes and duplicate keys, is below.
    for byte in raw:
        if quoted:
            if escaped:
                escaped = False
            elif byte == 92:
                escaped = True
            elif byte == 34:
                quoted = False
        elif byte == 34:
            quoted = True
        elif byte in (91, 123):
            level += 1
            check(level <= 12, "manifest nesting limit")
        elif byte in (93, 125):
            level -= 1
            check(level >= 0, "manifest syntax")
    try:
        def incompatible(_):
            raise Rejected("non-integer manifest number")
        return json.loads(raw.decode("utf-8", "strict"), object_pairs_hook=pairs,
                          parse_float=incompatible, parse_constant=incompatible)
    except (UnicodeError, json.JSONDecodeError) as e:
        raise Rejected("invalid manifest JSON") from e


def ref_from(v):
    exact(v, "sha256 bytes")
    check(type(v["sha256"]) is str and HEX.fullmatch(v["sha256"]), "invalid sha256")
    check(nat(v["bytes"], 1, MAX_CHUNK), "invalid byte count")
    return v["sha256"], v["bytes"]


def ref(data):
    return {"sha256": digest(data), "bytes": len(data)}


def valid_bytes(data, r):
    h, n = ref_from(r)
    return type(data) is bytes and len(data) == n and digest(data) == h


def validate_anchor(a):
    exact(a, "region layer xyzMm")
    check(valid_id(a["region"]), "invalid anchor id")
    check(type(a["layer"]) is str and a["layer"] in LAYERS, "invalid anchor layer")
    p = a["xyzMm"]
    check(type(p) is list and len(p) == 3 and all(nat(v, -248000, 248000) for v in p), "anchor bounds")


def manifest(raw, core=ENGINE):
    m = parse_json(raw)
    exact(m, "kind world protocol engine id revision requires objects anchors")
    check(m["kind"] == "s5.spike" and m["world"] == "windstars"
          and type(m["protocol"]) is int and m["protocol"] == 2,
          "unsupported protocol")
    check(m["engine"] == core, "incompatible core")
    check(valid_id(m["id"]) and nat(m["revision"], 1, 10000), "invalid release identity")
    for k, n in (("requires", 4), ("objects", 12), ("anchors", 6)):
        check(type(m[k]) is list and len(m[k]) <= n, "manifest count limit")
    seen = set()
    for d in m["requires"]:
        exact(d, "id manifest")
        ref_from(d["manifest"])
        check(valid_id(d["id"]) and d["id"] != m["id"] and d["id"] not in seen, "dependency identity")
        seen.add(d["id"])
    seen.clear()
    for r in m["objects"]:
        h, _ = ref_from(r)
        check(h not in seen, "duplicate object declaration")
        seen.add(h)
    seen.clear()
    for a in m["anchors"]:
        validate_anchor(a)
        check(a["region"].startswith(m["id"] + ".") and a["region"] not in seen, "anchor namespace")
        seen.add(a["region"])
    return m


@dataclass(frozen=True)
class Closure:
    root: dict
    pack: str
    revision: int
    refs: tuple
    anchors: tuple

    def descriptor(self):
        return {"root": self.root, "pack": self.pack, "revision": self.revision,
                "refs": self.refs, "anchors": self.anchors}


def resolve(root, get_manifest, core=ENGINE):
    refs, messages, ids, anchors = {}, {}, {}, {}
    stack = set()
    total = 0

    def remember(r):
        nonlocal total
        h, n = ref_from(r)
        if h in refs:
            check(refs[h]["bytes"] == n, "hash metadata disagreement")
            return
        refs[h] = r
        total += n
        check(len(refs) <= MAX_OBJECTS and total <= MAX_CLOSURE, "closure byte/count limit")

    def visit(r, wanted_id=None, depth=0):
        h, n = ref_from(r)
        check(depth <= 5 and n <= MAX_META, "closure depth/manifest length")
        check(h not in stack, "dependency cycle")
        remember(r)
        if h in messages:
            check(messages[h]["id"] == wanted_id, "dependency id mismatch")
            return messages[h]
        raw = get_manifest(h)
        check(valid_bytes(raw, r), "missing or corrupt manifest")
        m = manifest(raw, core)
        check((wanted_id is None or m["id"] == wanted_id)
              and (m["id"] not in ids or ids[m["id"]] == h), "dependency id mismatch or conflicting revisions")
        ids[m["id"]] = h
        stack.add(h)
        for d in m["requires"]:
            visit(d["manifest"], d["id"], depth + 1)
        for entry in m["objects"]:
            remember(entry)
        for a in m["anchors"]:
            check(a["region"] not in anchors, "anchor conflict")
            anchors[a["region"]] = a
        messages[h] = m
        stack.remove(h)
        return m

    m = visit(root)
    return Closure(root, m["id"], m["revision"], tuple(refs[k] for k in sorted(refs)),
                   tuple(anchors[k] for k in sorted(anchors)))


@dataclass
class Response:
    status: int
    headers: dict[str, str]
    body: Iterable[bytes]


class Interrupted(Rejected):
    pass


def strong(tag):
    return type(tag) is str and ETAG.fullmatch(tag) is not None


class Store:
    def __init__(self, filename):
        self.db = sqlite3.connect(filename, isolation_level=None)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("PRAGMA synchronous=FULL")
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS objects (hash TEXT PRIMARY KEY, data BLOB NOT NULL);
        CREATE TABLE IF NOT EXISTS staging (hash TEXT PRIMARY KEY, len INTEGER NOT NULL,
          origin TEXT NOT NULL, etag TEXT NOT NULL, prefix BLOB NOT NULL);
        CREATE TABLE IF NOT EXISTS pointer (slot INTEGER PRIMARY KEY CHECK(slot=1), raw BLOB NOT NULL);
        CREATE TABLE IF NOT EXISTS saved (slot INTEGER PRIMARY KEY CHECK(slot=1), raw BLOB NOT NULL);
        """)
        self.db.execute("INSERT OR IGNORE INTO pointer VALUES (1,?)",
                        (encode({"gen": 0, "active": None, "previous": None, "candidate": None}),))

    def close(self):
        self.db.close()

    @contextmanager
    def tx(self):
        self.db.execute("BEGIN IMMEDIATE")
        try:
            yield
            self.db.execute("COMMIT")
        except BaseException:
            if self.db.in_transaction:
                self.db.execute("ROLLBACK")
            raise

    def head(self):
        return json.loads(self.db.execute("SELECT raw FROM pointer WHERE slot=1").fetchone()[0])

    def put_head(self, h):
        self.db.execute("UPDATE pointer SET raw=? WHERE slot=1", (encode(h),))

    def bookmark(self, raw=None):
        if raw is not None:
            self.db.execute("INSERT OR REPLACE INTO saved VALUES(1,?)", (raw,))
        row = self.db.execute("SELECT raw FROM saved WHERE slot=1").fetchone()
        return row[0] if row else b""

    def object(self, h):
        row = self.db.execute("SELECT data FROM objects WHERE hash=?", (h,)).fetchone()
        return row[0] if row else None

    def cached(self, r):
        h, _ = ref_from(r)
        return valid_bytes(self.object(h), r)

    def missing(self, c):
        return tuple(r for r in c.refs if not self.cached(r))

    def storage_check(self, c, quota):
        existing = self.db.execute("SELECT coalesce(sum(length(data)),0) FROM objects").fetchone()[0]
        missing = sum(r["bytes"] for r in self.missing(c))
        # Simulated quota. Reserve staging for both the persisted prefix and
        # the next chunk. No claim this estimates real IndexedDB page usage.
        peak = existing + missing + 2 * MAX_CHUNK + 4096
        check(peak <= quota, "capacity cannot preserve prior revision")
        return {"stored": existing, "missing": missing, "peak": peak}

    def fetch_block(self, r, source, origin="fixture-publisher"):
        h, total = ref_from(r)
        if self.cached(r):
            return 0
        row = self.db.execute("SELECT len,origin,etag,prefix FROM staging WHERE hash=?", (h,)).fetchone()
        offset, etag, data = 0, "", bytearray()
        if row and row[0] == total and row[1] == origin and strong(row[2]) and 0 < len(row[3]) < total:
            offset, etag = len(row[3]), row[2]
            data.extend(row[3])

        def forget():
            self.db.execute("DELETE FROM staging WHERE hash=?", (h,))

        def identity(answer):
            encoding = answer.headers.get("encoding", "identity")
            return encoding == "identity" and answer.headers.get("type") != "multipart/byteranges"

        def content_length(answer, n):
            return answer.headers.get("length") in (None, str(n))

        answer = source(h, offset, etag)
        if offset and not (answer.status == 206 and identity(answer)
                           and answer.headers.get("etag") == etag
                           and answer.headers.get("range") == f"bytes {offset}-{total - 1}/{total}"
                           and content_length(answer, total - offset)):
            forget()
            data.clear()
            offset = 0
            if answer.status != 200:
                answer = source(h, 0, "")
        check(answer.status == (206 if offset else 200) and identity(answer)
              and content_length(answer, total - offset), "unexpected representation/range response")
        actual_etag = answer.headers.get("etag", "")
        if not offset:
            forget()  # old partial state belongs to a different attempt
        counted = 0
        try:
            # Bodies are yielded by a constrained test source, never fetched
            # from a user URL. Backpressure/disk append is for a future client.
            for packet in answer.body:
                check(type(packet) is bytes and 0 < len(packet) <= READ_WINDOW, "read window limit")
                check(len(data) + len(packet) <= total, "overlong response")
                data.extend(packet)
                counted += len(packet)
            if len(data) != total:
                raise Interrupted("short response")
        except Interrupted:
            if 0 < len(data) < total and strong(actual_etag):
                self.db.execute("INSERT OR REPLACE INTO staging VALUES(?,?,?,?,?)",
                                (h, total, origin, actual_etag, bytes(data)))
            else:
                forget()
            raise
        except Rejected:
            forget()
            raise
        if digest(data) != h:
            forget()
            raise Rejected("hash mismatch")
        with self.tx():
            self.db.execute("INSERT OR REPLACE INTO objects VALUES(?,?)", (h, bytes(data)))
            forget()
        return counted

    def queued(self, c, expected_gen, desired_place):
        check(c.pack.startswith("windstars.fixture."), "fixture only")
        validate_anchor(desired_place)
        check(desired_place in c.anchors, "location not preserved")
        descriptor = c.descriptor()
        with self.tx():
            h = self.head()
            check(h["gen"] == expected_gen and h["candidate"] is None, "stale plan")
            a = h["active"]
            check(not a or (a["pack"] == c.pack and a["revision"] < c.revision), "revision must increase")
            check(all(self.cached(r) for r in c.refs), "missing verified object")
            # Re-derive the closure from the retained exact object bytes.
            verified = resolve(c.root, self.object)
            check(encode(verified.descriptor()) == encode(descriptor), "closure does not match pinned manifest")
            h["candidate"] = {"phase": "queued", "target": descriptor,
                              "bookmark": digest(self.bookmark()), "place": desired_place}
            h["gen"] += 1
            self.put_head(h)
            return h["gen"]

    def mounting(self, expected_gen):
        with self.tx():
            h = self.head()
            c = h["candidate"]
            check(h["gen"] == expected_gen and c and c["phase"] == "queued", "stale candidate")
            c["phase"] = "mounting"
            h["gen"] += 1
            self.put_head(h)
            return h["gen"]

    def finish(self, expected_gen, success, between_write_and_commit=lambda: None):
        with self.tx():
            h = self.head()
            c = h["candidate"]
            check(h["gen"] == expected_gen and c and c["phase"] == "mounting", "stale candidate")
            check(c["bookmark"] == digest(self.bookmark()), "bookmark changed during mount")
            if success:
                new = c["target"]
                check(all(self.cached(r) for r in new["refs"]), "candidate bytes unavailable")
                check(c["place"] in new["anchors"], "anchor incompatible")
                h["previous"], h["active"] = h["active"], new
            h["gen"] += 1
            h["candidate"] = None
            self.put_head(h)
            between_write_and_commit()
            return h

    def recovery(self):
        with self.tx():
            h = self.head()
            if h["candidate"] and h["candidate"]["phase"] == "mounting":
                h["candidate"] = None
                h["gen"] += 1
                self.put_head(h)
            return h

    def rollback(self, expected_gen, expected_place):
        with self.tx():
            h = self.head()
            p = h["previous"]
            check(h["gen"] == expected_gen and p and h["candidate"] is None, "stale rollback")
            check(all(self.cached(r) for r in p["refs"]), "rollback bytes unavailable")
            check(expected_place in p["anchors"], "rollback anchor unavailable")
            h["active"], h["previous"] = p, h["active"]
            h["gen"] += 1
            self.put_head(h)
            return h

    def gc(self):
        with self.tx():
            h = self.head()
            pinned = [h["active"], h["previous"]]
            if h["candidate"]:
                pinned.append(h["candidate"]["target"])
            keep = {r["sha256"] for b in pinned if b for r in b["refs"]}
            dead = {row[0] for row in self.db.execute("SELECT hash FROM objects")} - keep
            self.db.executemany("DELETE FROM objects WHERE hash=?", ((k,) for k in sorted(dead)))
            return len(dead)
