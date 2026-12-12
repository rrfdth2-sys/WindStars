// Development-only static release server. Bind loopback and allow localhost clients.
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
export function serve(root = "updates", port = 3191) {
  return createServer((req, res) => {
    const origin = req.headers.origin;
    if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Headers", "If-Range, Range");
      res.setHeader(
        "Access-Control-Expose-Headers",
        "ETag, Content-Range, Accept-Ranges",
      );
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204).end();
      return;
    }
    const path = req.url.slice(1);
    if (!/^(?:index|windstars\.[a-z0-9.-]+\.wind)\.json$/.test(path)) {
      res.writeHead(404).end();
      return;
    }
    let b;
    try {
      b = readFileSync(join(root, path));
    } catch {
      res.writeHead(404).end();
      return;
    }
    const etag = '"' + createHash("sha256").update(b).digest("hex") + '"';
    const match = req.headers.range?.match(/^bytes=(\d+)-$/);
    res.setHeader("ETag", etag);
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Accept-Ranges", "bytes");
    if (
      match &&
      (!req.headers["if-range"] || req.headers["if-range"] === etag)
    ) {
      const offset = Number(match[1]);
      if (offset >= b.length) {
        res.writeHead(416).end();
        return;
      }
      res.setHeader(
        "Content-Range",
        "bytes " + offset + "-" + (b.length - 1) + "/" + b.length,
      );
      res.statusCode = 206;
      b = b.subarray(offset);
    }
    res.setHeader("Content-Length", b.length);
    res.end(b);
  }).listen(port, "127.0.0.1");
}
if (import.meta.main) serve(process.argv[2], Number(process.argv[3]) || 3191);
