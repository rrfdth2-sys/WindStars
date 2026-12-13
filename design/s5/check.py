"""Run with Python 3.10+: python3 -B design/s5/check.py (stdlib/offline)."""
import json
import os
import sqlite3
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from spike import (ENGINE, MAX_CHUNK, MAX_META, READ_WINDOW, Closure, Interrupted,
                   Rejected, Response, Store, digest, encode, manifest, ref, resolve)

SAVE = b'{"region":"windstars.fixture.reed.entry","layer":"L0","xyzMm":[1200,-245,1630],"visits":["windstars.fixture.keep"]}'
PLACE = {key: value for key, value in json.loads(SAVE).items() if key != "visits"}
ALT = {**PLACE, "xyzMm": [1200, -245, 1950]}


def ok(label):
    print("PASS", label, flush=True)


def reject(fn, message, exc=Rejected):
    try:
        fn()
    except exc as e:
        assert message in str(e), (message, str(e))
    else:
        raise AssertionError("expected refusal: " + message)


def bytes_for(tag, size):
    raw = bytearray()
    for i in range((size + 31) // 32):
        raw.extend(bytes.fromhex(digest(("%s:%s" % (tag, i)).encode())))
    return bytes(raw[:size])


def manifest_bytes(pack, revision, objects=(), deps=(), anchors=(), **overrides):
    return encode(dict(kind="s5.spike", world="windstars", protocol=2, engine=ENGINE,
                       id=pack, revision=revision, requires=list(deps), objects=list(objects),
                       anchors=list(anchors)) | overrides)


class Fixture:
    def __init__(self):
        self.files = {}
        self.manifests = {}
        self.faults = {}
        self.calls = []
        self.served = 0
        self.shared = self.data(bytes_for("stone-texture", 11231))
        self.scenery = self.data(bytes_for("reed-card", 5019))
        self.old_height = self.data(bytes_for("heightfields-1", 13214))
        self.new_height = self.data(bytes_for("heightfields-2", 13214))
        self.new_mesh = self.data(bytes_for("cave-entry-collider", 8230))
        self.base_id = "windstars.fixture.assets"
        common = self.release(self.base_id, 1, [self.shared, self.scenery])
        self.dep = {"id": self.base_id, "manifest": common}
        self.pack_id = "windstars.fixture.reed"
        # Root and its dependency both list the shared bytes. They must occupy
        # only one CAS record; even unchanged manifests are reused by SHA.
        self.r1 = self.release(self.pack_id, 1, [self.shared, self.old_height],
                               [self.dep], [PLACE])
        self.r2 = self.release(self.pack_id, 2, [self.shared, self.new_height, self.new_mesh],
                               [self.dep], [PLACE])
        self.a, self.b = (resolve(r, self.manifests.get) for r in [self.r1, self.r2])

    def data(self, data):
        r = ref(data)
        self.files[r["sha256"]] = data
        return r

    def add_manifest(self, raw):
        r = self.data(raw)
        self.manifests[r["sha256"]] = raw
        return r

    def release(self, *args, **kwargs):
        return self.add_manifest(manifest_bytes(*args, **kwargs))

    def get(self, h, offset, if_range):
        data = self.files[h]
        self.calls.append((h, offset, if_range))
        headers = {"etag": '"sha-' + h[:24] + '"',
                   "range": f"bytes {offset}-{len(data) - 1}/{len(data)}",
                   "length": str(len(data) - offset)}
        fault = self.faults.get(h, [])
        config = fault.pop(0) if fault else {}
        headers.update(config.get("headers", {}))
        status = config.get("status", 206 if offset else 200)
        if status == 200 and offset:
            headers["length"] = str(len(data))
            offset = 0
        body = config.get("data", data[offset:])

        def read():
            mark = config.get("interrupt")
            for at in range(0, len(body), READ_WINDOW):
                if mark is not None and at >= mark:
                    raise Interrupted("synthetic disconnect")
                packet = body[at:at + READ_WINDOW]
                self.served += len(packet)
                yield packet
        return Response(status, headers, read())

    def stage(self, s, c):
        return sum(s.fetch_block(r, self.get) for r in c.refs)


def active_is(s, r):
    a = s.head()["active"]
    assert (a["root"] if a else None) == r


def isolated(root, name, seeded=False, fixture=None):
    s = Store(root / f"{name}.sqlite")
    s.bookmark(SAVE)
    if seeded:
        assert fixture is not None
        fixture.stage(s, fixture.a)
        s.finish(s.mounting(s.queued(fixture.a, 0, PLACE)), True)
        active_is(s, fixture.r1)
    return s


def bounds(f):
    total = sum(r["bytes"] for r in f.a.refs)
    assert len(f.a.refs) == 5
    assert total == sum(r["bytes"] for r in [f.shared, f.scenery, f.old_height, f.r1, f.dep["manifest"]])
    reject(lambda: resolve(f.r2, {}.get), "missing or corrupt manifest")
    reject(lambda: resolve(f.r2, f.manifests.get, "old-engine"), "incompatible core")
    reject(lambda: manifest(b"{" + b" " * MAX_META + b"}"), "byte limit")
    reject(lambda: manifest(b"[" * 14 + b"]" * 14), "nesting")
    reject(lambda: manifest(b'{"id":1,"id":2}'), "duplicate key")
    reject(lambda: manifest(b'{"x":1e300}'), "non-integer")
    reject(lambda: resolve(f.release(f.pack_id, 4, protocol=3), f.manifests.get), "unsupported protocol")
    reject(lambda: resolve(f.release(f.pack_id, 4, permissions=[]), f.manifests.get), "unknown or missing field")
    reject(lambda: resolve(f.release(f.pack_id, 4, [{"sha256": "x" * 64, "bytes": 4}]),
                           f.manifests.get), "invalid sha256")
    reject(lambda: resolve(f.release(f.pack_id, 4, [{**f.shared, "bytes": MAX_CHUNK + 1}]),
                           f.manifests.get), "invalid byte count")
    reject(lambda: resolve(f.release(f.pack_id, 4, deps=[{"id": f.pack_id, "manifest": f.r1}]),
                           f.manifests.get), "dependency identity")
    reject(lambda: resolve(f.release(f.pack_id, 4, deps=[{"id": f.base_id + ".other", "manifest": f.dep["manifest"]}]),
                           f.manifests.get), "dependency id mismatch")
    new_shared = f.release(f.base_id, 2, [f.shared])
    hop = f.release("windstars.fixture.next", 1,
                    deps=[{"id": f.base_id, "manifest": new_shared}])
    reject(lambda: resolve(f.release(f.pack_id, 4, deps=[f.dep, {"id": "windstars.fixture.next", "manifest": hop}]),
                           f.manifests.get), "conflicting revisions")
    rogue = f.release(f.pack_id, 4, objects=[f.shared, f.shared], anchors=[PLACE])
    reject(lambda: resolve(rogue, f.manifests.get), "duplicate object")
    bulk = [f.data(bytes_for("bulk" + str(k), MAX_CHUNK)) for k in range(12)]
    reject(lambda: resolve(f.release(f.pack_id, 4, objects=bulk), f.manifests.get), "closure byte")
    node = f.dep
    for k in range(6):
        pid = f"windstars.fixture.step{k}"
        node = {"id": pid, "manifest": f.release(pid, 1, deps=[node])}
    reject(lambda: resolve(f.release(f.pack_id, 4, deps=[node]), f.manifests.get), "closure depth")
    ok("bounded metadata, strict fields and numbers, fixed dependency closure, duplicate/ABI rejection")


def resume_and_fallback(root, f):
    r = f.new_height
    h, n = r["sha256"], r["bytes"]
    s = isolated(root, "strong")
    f.faults[h] = [{"interrupt": 4096}]
    reject(lambda: s.fetch_block(r, f.get), "synthetic disconnect", Interrupted)
    assert not s.cached(r)
    s.close()
    s = isolated(root, "strong")  # reopen DB, pending survives process/connection
    assert s.fetch_block(r, f.get) == n - 4096
    assert f.calls[-1][1:] == (4096, '"sha-' + h[:24] + '"')
    assert s.cached(r) and not s.db.execute("SELECT * FROM staging").fetchall()
    s.close()
    ok(f"strong ETag interrupted after 4096 B, reopened DB, resumed {n - 4096} B and rechecked full SHA")
    for i, c in enumerate([
        {"status": 416},
        {"headers": {"range": "bytes 0-1/2"}},
        {"headers": {"etag": '"changed"'}},
        {"headers": {"encoding": "gzip"}},
        {"headers": {"etag": 'W/"same"'}},
        {"status": 200},
    ]):
        s = isolated(root, f"fallback-{i}")
        f.faults[h] = [{"interrupt": 3072}, c]
        reject(lambda: s.fetch_block(r, f.get), "synthetic disconnect", Interrupted)
        mark = len(f.calls)
        assert s.fetch_block(r, f.get) == n
        assert [x[1] for x in f.calls[mark:]] == ([3072] if c.get("status") == 200 else [3072, 0])
        assert s.cached(r)
        s.close()
    for weak in ('W/"weak"', ""):
        s = isolated(root, "weak" + str(len(weak)))
        f.faults[h] = [{"interrupt": 3072, "headers": {"etag": weak}}]
        reject(lambda: s.fetch_block(r, f.get), "synthetic disconnect", Interrupted)
        assert not s.db.execute("SELECT * FROM staging").fetchall()
        assert s.fetch_block(r, f.get) == n and f.calls[-1][1:] == (0, "")
        s.close()
    s = isolated(root, "origin")
    f.faults[h] = [{"interrupt": 3072}]
    reject(lambda: s.fetch_block(r, f.get), "synthetic disconnect", Interrupted)
    assert s.fetch_block(r, f.get, "another-fixture") == n and f.calls[-1][1:] == (0, "")
    s.close()
    ok("200/416, wrong 206 range, changed/weak/missing ETag, origin/encoding changes safely restart just that block")
    s = isolated(root, "length-fault")
    f.faults[h] = [{"data": bytes_for("other", n)}, {"data": f.files[h] + b"_"}, {"data": f.files[h][:-1]}]
    reject(lambda: s.fetch_block(r, f.get), "hash mismatch")
    reject(lambda: s.fetch_block(r, f.get), "overlong response")
    reject(lambda: s.fetch_block(r, f.get), "short response", Interrupted)
    assert not s.cached(r)
    s.close()
    ok("bad-hash, overlong and truncated data never become verified objects")


def transactions(root, f):
    s = isolated(root, "transactions", True, f)
    filename = root / "transactions.sqlite"
    original = s.head()
    before = f.served
    reject(lambda: s.storage_check(f.b, 4096), "capacity")
    assert s.head() == original and f.served == before
    budget = s.storage_check(f.b, 200000)
    reused = sum(r["bytes"] for r in f.b.refs) - budget["missing"]
    assert f.stage(s, f.b) == budget["missing"] == f.served - before
    assert reused == sum(r["bytes"] for r in [f.shared, f.scenery, f.dep["manifest"]])
    assert s.bookmark() == SAVE and s.head() == original
    ok(f"delta {budget['missing']} B transferred of {budget['missing'] + reused} B closure, reused {reused} B; original unchanged")

    reject(lambda: s.queued(f.b, original["gen"], ALT), "location not preserved")
    fake = Closure(f.r2, f.b.pack, f.b.revision, tuple(r for r in f.b.refs if r != f.new_mesh), f.b.anchors)
    reject(lambda: s.queued(fake, original["gen"], PLACE), "closure does not match")
    other = Store(filename)
    queued = s.queued(f.b, original["gen"], PLACE)
    reject(lambda: other.queued(f.b, original["gen"], PLACE), "stale plan")
    indigestible = f.data(b"unused fixture")
    s.fetch_block(indigestible, f.get)
    assert s.gc() == 1
    assert s.cached(f.new_mesh) and s.cached(f.old_height)
    active_is(s, f.r1)
    gen = s.mounting(queued)
    other.bookmark(SAVE + b"\n")
    reject(lambda: s.finish(gen, True), "bookmark changed")
    assert s.recovery()["candidate"] is None
    other.bookmark(SAVE)
    queued = s.queued(f.b, s.head()["gen"], PLACE)
    gen = s.mounting(queued)
    s.finish(gen, False)
    assert s.head()["candidate"] is None and s.bookmark() == SAVE
    active_is(s, f.r1)
    ok("quota refusal, anchor mismatch, false closure, stale generation, GC pins and mount rejection protected previous bytes")

    checkpoint = s.mounting(s.queued(f.b, s.head()["gen"], PLACE))
    other.close()
    s.close()
    code = subprocess.run([sys.executable, "-B", __file__, "--powercut",
                           str(filename), str(checkpoint), "before"], check=False)
    assert code.returncode == 81
    s = Store(filename)
    active_is(s, f.r1)
    assert s.head()["gen"] == checkpoint and s.head()["candidate"]["phase"] == "mounting"
    assert s.bookmark() == SAVE
    assert s.recovery()["candidate"] is None
    assert s.bookmark() == SAVE
    ok("actual abrupt subprocess exit after head SQL update but before COMMIT; reopening uses unchanged active revision")
    checkpoint = s.mounting(s.queued(f.b, s.head()["gen"], PLACE))
    s.close()
    code = subprocess.run([sys.executable, "-B", __file__, "--powercut",
                           str(filename), str(checkpoint), "after"], check=False)
    assert code.returncode == 82
    s = Store(filename)
    active_is(s, f.r2)
    assert s.head()["previous"]["root"] == f.r1 and all(s.cached(r) for r in f.a.refs + f.b.refs)
    before_rollback = s.head()
    s.rollback(before_rollback["gen"], PLACE)
    active_is(s, f.r1)
    assert s.bookmark() == SAVE and s.head()["previous"]["root"] == f.r2
    reject(lambda: s.rollback(before_rollback["gen"], PLACE), "stale rollback")
    s.close()
    ok("actual abrupt exit after COMMIT preserves complete new view; previous closure and original bookmark bytes remain, explicit rollback passes")


def disk_full_and_partial(root, f):
    s = isolated(root, "capacity", True, f)
    initial = s.head()
    reject(lambda: s.queued(f.b, initial["gen"], PLACE), "missing verified object")
    # Ask SQLite to refuse allocating *any* new page. Treat this as a local
    # forced failure mode, not a report about Android free storage.
    pages = s.db.execute("PRAGMA page_count").fetchone()[0]
    s.db.execute(f"PRAGMA max_page_count={pages}")
    reject(lambda: s.fetch_block(f.new_mesh, f.get), "database or disk is full", sqlite3.OperationalError)
    assert s.head() == initial and s.bookmark() == SAVE and not s.cached(f.new_mesh)
    s.close()
    ok("actual SQLite disk-full write abort (page cap); previous head and bytes unchanged")


def test():
    f = Fixture()
    bounds(f)
    with TemporaryDirectory(prefix="windstars-s5-fixture-") as tmp:
        root = Path(tmp)
        resume_and_fallback(root, f)
        transactions(root, f)
        disk_full_and_partial(root, f)
    print("COMPLETE offline synthetic spike; no runtime mount, signature, WebView/phone or real HTTP claims")


def entry(args):
    if len(args) == 4 and args[0] == "--powercut":
        # Only the direct test process makes these child calls, all inside its
        # private TemporaryDirectory. Calling this guarded fixture branch with
        # any other pathname fails before opening/writing.
        tmp, gen, stage = Path(args[1]).resolve(), int(args[2]), args[3]
        from tempfile import gettempdir
        assert tmp.parent.parent == Path(gettempdir()).resolve()
        assert tmp.parent.name.startswith("windstars-s5-fixture-")
        assert tmp.name == "transactions.sqlite" and tmp.is_file()
        assert stage in ("before", "after")
        store = Store(tmp)
        if stage == "before":
            store.finish(gen, True, lambda: os._exit(81))
        else:
            store.finish(gen, True)
            os._exit(82)
        raise AssertionError("abrupt exit was not triggered")
    if args:
        raise SystemExit("usage: python3 -B design/s5/check.py")
    test()


if __name__ == "__main__":
    entry(sys.argv[1:])
