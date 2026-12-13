#!/usr/bin/env python3
import importlib.util
import sys
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
s = importlib.util.spec_from_file_location("e10b_intake", root / "tools/e10b-intake.py")
m = importlib.util.module_from_spec(s)
s.loader.exec_module(m)

assert str(m.relative_uri("tex%20stone.png")) == "tex stone.png"
for uri in ("../outside.png", "/foo", "https://example.invalid/a", "a/%2e%2e/x", "a\\t", "data:stuff", "abc?x=1"):
    try:
        m.relative_uri(uri)
        raise AssertionError("accepted illegal resource reference")
    except ValueError:
        pass
for payload in ('{"id": 1, "id": 2}', '{"value": Infinity}'):
    try:
        m.read_json(payload)
        raise AssertionError("accepted malformed JSON")
    except ValueError:
        pass
assert m.PINS["base"].startswith("27247fb") and sum(p["expect"] for p in m.PINS["packs"]) == 531
with tempfile.TemporaryDirectory() as d:
    folder = Path(d)
    body = "测试".encode()
    key = m.sha(body)
    m.blob(folder, key, body)
    m.blob(folder, key, body)
    assert len(list(folder.iterdir())) == 1
    (folder / key).write_bytes(b"wrong")
    try:
        m.blob(folder, key, body)
        raise AssertionError("trusted corrupt cache")
    except ValueError:
        pass
for path in ["public/check-cache", "src/check-cache", "android/assets/test"]:
    try:
        m.prepare_cache(root / path)
        raise AssertionError("accepted game source or asset folder")
    except ValueError:
        pass
print("PASS exact hash CAS, ZIP URI grammar, invalid JSON/cache and protected build folders")
