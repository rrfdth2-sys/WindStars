// Prepare one ignored, loopback-only bootstrap for an existing licensed
// Vite studio. No server, alternate game runtime, APK or raw asset export.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { strict as assert } from "node:assert";
import { cfg, d, base, sha, read } from "./v01-f-bridge.mjs";
const h = (data) => createHash("sha256").update(data).digest("hex");
const id = "75ba009a823151f282af85f02a1ebdf29d5337dc874b6bdc53904e3e1164abc6";
const dir = path.resolve(".studio-build");
const checked = (local, digest) => {
  const file = path.join(dir, local);
  assert.equal(fs.realpathSync(file), file);
  const bytes = fs.readFileSync(file);
  assert.equal(
    h(bytes),
    digest,
    "unverified input; re-stage in a fresh local directory",
  );
  return bytes;
};
const rows = JSON.parse(checked("f04-inputs-" + id + ".json", id));
assert.equal(rows.length, 38);
for (const r of rows) {
  assert(
    /^(f04-private|v01b-private)\/[a-z0-9_-]+\.(png|json|glb)$/.test(r.path),
  );
  assert.equal(checked(r.path, r.sha256).length, r.bytes);
}
const original = read("checks/v01-f/lots/settlement.json");
assert(original.status === "PASS scoped only" && original.admission === "HOLD");
assert.equal(sha(base), original.base);
assert.equal(sha([d]), original.pair);
assert.deepEqual(
  original.start.filter((_, i) => i !== 1),
  [240, 132, "L0"],
);
// Read the vetted start from the previous real-host receipt, not a new map.
const input = JSON.stringify({ ...cfg, start: original.start });
const blob = Buffer.from(input).toString("base64");
const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>溪风村 · 本地试走</title><body><p id="state">独立试走准备中…</p>
<script>
(() => {
 const status=document.getElementById("state");
 if(location.hostname!=="127.0.0.1" || top!==self || opener) {
 status.textContent="请在本机新标签页直接打开。";return;
 }
 const input=new TextDecoder().decode(Uint8Array.from(atob("${blob}"),s=>s.charCodeAt(0)));
 const key="windstars.studio.trial.2";
 const slots=[key,"windstars.save.2","wind-stars-v1","windstars.backup.pre2","windstars.backup.import","windstars.rollback"];
 if(slots.some(k=>sessionStorage.getItem(k)!==null)){
 status.textContent="此标签有其他试走进度，已保留。请另开新标签页。";return;
 }
 sessionStorage.setItem(key,input);
 location.replace("/?studio=2&creekTrial=1");
})();
</script></body></html>\n`;
const digest = h(html);
export const launchPath = "/.studio-build/f04-preview-" + digest + ".html";
export const proof = {
  schema: "windstars.v01.preview/1",
  assets: id,
  files: rows.length,
  bytes: rows.reduce((n, r) => n + r.bytes, 0),
  base: sha(base),
  extension: sha([d]),
  snapshot: h(input),
  start: original.start,
  bootstrap: digest,
};
const file = path.resolve("." + launchPath);
if (!fs.existsSync(file))
  fs.writeFileSync(file, html, { flag: "wx", mode: 0o600 });
assert.equal(fs.realpathSync(file), file);
assert.equal(h(fs.readFileSync(file)), digest);
if (import.meta.main)
  console.log("DEV only, 127.0.0.1 / fresh private tab:", launchPath);
