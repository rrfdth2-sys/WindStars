import { withBrowser } from "./browser.mjs";
import { serve } from "../tools/catalog-server.mjs";
import { once } from "node:events";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync, writeFileSync, mkdtempSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const d = mkdtempSync(join(tmpdir(), "ws-index-"));
cpSync("updates", d, { recursive: true });
const { publicKey, privateKey } = generateKeyPairSync("ec", {
  namedCurve: "P-256",
});
const pub = publicKey
  .export({ type: "spki", format: "der" })
  .toString("base64");
const p = join(d, "index.json"),
  envelope = JSON.parse(readFileSync(p));
envelope.signature = sign(
  "sha256",
  Buffer.from(JSON.stringify(envelope.catalog)),
  { key: privateKey, dsaEncoding: "ieee-p1363" },
).toString("base64");
writeFileSync(p, JSON.stringify(envelope));
const srv = serve(d, 0);
await once(srv, "listening");
const url = "http://127.0.0.1:" + srv.address().port + "/index.json";
const ranges = [];
srv.on("request", (req, res) => {
  if (req.method === "GET" && req.headers.range)
    ranges.push([req.headers.range, res.statusCode]);
});
try {
  await withBrowser(async (page) => {
    await page.goto("/__blank");
    const messages = await page.evaluate(
      async ({ url, pub }) => {
        const { download, catalog } = (window.client =
          await import("/src/core/remote.ts"));
        const { AssetStore } = await import("/src/core/library.ts");
        const store = await AssetStore.open(),
          news = await catalog(url, pub);
        const messages = [];
        function ok(x, name) {
          if (!x) throw Error(name);
          messages.push("PASS " + name);
        }
        ok(
          news.signed &&
            news.items.length === 5 &&
            news.items.some((item) => item.packId === "windstars.moon-spire"),
          "remote ECDSA P-256 verified",
        );
        const garden = news.items.find(
          (item) => item.packId === "windstars.aurora-garden",
        );
        ok(
          garden?.version === "0.3.4" &&
            (await download(store, garden, news.base, () => {})).includes(
              garden.packId,
            ),
          "west garden signed catalog, verified data and release version",
        );
        const entry = news.items[0],
          key = new URL(entry.url, url).href + "#" + entry.sha256;
        const raw = await download(store, entry, news.base, () => {});
        const partial = new TextEncoder().encode(raw).slice(0, 113);
        await store.put("staging", key, {
          bytes: partial,
          etag: '"' + entry.sha256 + '"',
        });
        ok(
          (await download(store, entry, news.base, () => {})) === raw,
          "resumed content matches complete download",
        );
        await store.put("staging", key, {
          bytes: new Uint8Array(53),
          etag: '"stale"',
        });
        ok(
          (await download(store, entry, news.base, () => {})) === raw,
          "stale ETag triggers fresh transfer",
        );
        ok(
          (await store.keys("staging")).length === 0,
          "staging cleared after validation",
        );
        ok(
          await download(
            store,
            { ...entry, sha256: "f".repeat(64) },
            news.base,
            () => {},
          ).then(
            () => false,
            (e) => e.message.includes("校验失败"),
          ),
          "incorrect archive digest rejected",
        );
        ok(
          await catalog("http://untrusted.invalid/catalog").then(
            () => false,
            () => true,
          ),
          "insecure remote URL rejected",
        );
        return messages;
      },
      { url, pub },
    );
    console.log(messages.join("\n"));
    assert.deepEqual(ranges, [
      ["bytes=113-", 206],
      ["bytes=53-", 200],
    ]);
    console.log("PASS actual Range/If-Range requests", ranges);
    envelope.catalog.releases[0].name = "tampered";
    writeFileSync(p, JSON.stringify(envelope));
    const corrupt = await page.evaluate(
      async ({ url, pub }) =>
        window.client.catalog(url, pub).then(
          () => false,
          (e) => e.message.includes("签名无效"),
        ),
      { url, pub },
    );
    assert(corrupt);
    console.log("PASS tampered signed catalog rejected");
  });
} finally {
  srv.close();
}
