#!/usr/bin/env python3
"""Serve a checked game build on this machine only; never serve the evidence,
source directory or arbitrary files. Requires the Python standard library."""
import argparse
import hashlib
import json
import mimetypes
import re
import sys
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parent
delivery = json.loads((root / "delivery.json").read_text("utf8"))
web = (root / "web").resolve()
if delivery.get("kind") != "standalone-core-web":
    raise RuntimeError("Not a WindStars web showcase")
manifest = delivery["compiled"]["tree"]
if {p.relative_to(web).as_posix() for p in web.rglob("*") if p.is_file()} != set(manifest):
    raise RuntimeError("File list differs from the verified build")
cache = {}
for path, expected in manifest.items():
    file = (web / path).resolve()
    if web not in file.parents or not file.is_file():
        raise RuntimeError("Blocked path: " + path)
    content = file.read_bytes()
    if hashlib.sha256(content).hexdigest() != expected:
        raise RuntimeError("SHA-256 mismatch: " + path)
    cache["/" + path] = content
study = next((d for d in delivery["showcase"] if d.get("study") is True), None)
fragment = (study or delivery["showcase"][0])["hash"]
if not re.fullmatch(r"#showcase=[a-z][a-z0-9-]{0,38}", fragment):
    raise RuntimeError("Bad display target")
print("PASS:", len(cache), "shipped files", delivery["districts"], flush=True)
parser = argparse.ArgumentParser()
parser.add_argument("--check", action="store_true")
parser.add_argument("--no-browser", action="store_true")
parser.add_argument("--showcase", action="store_true", help="Open isolated Studio trial instead of the normal game")
default_port = {"selenite-west-study":41664,"windstars-underground-review":41666}.get(study["id"],41663) if study else 41319
parser.add_argument("--port", type=int, default=default_port)
args = parser.parse_args()
if args.check:
    sys.exit(0)

class Game(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") != addr:
            return self.send_error(403)
        key = urlsplit(self.path).path
        if key == "/":
            key = "/index.html"
        if key == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        data = cache.get(key)
        if data is None:
            return self.send_error(404)
        media = {".js":"text/javascript",".wasm":"application/wasm",".glb":"model/gltf-binary",
                 ".ktx2":"image/ktx2"}.get(Path(key).suffix, mimetypes.guess_type(key)[0])
        self.send_response(200)
        self.send_header("Content-Type", media or "application/octet-stream")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def log_message(self, *_):
        pass

with ThreadingHTTPServer(("127.0.0.1", args.port), Game) as server:
    addr = "127.0.0.1:" + str(server.server_port)
    url = "http://" + addr + "/" + (fragment if study or args.showcase else "")
    print("WindStars  |  " + url + "  |  Ctrl+C to stop", flush=True)
    if not args.no_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
