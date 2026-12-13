// Ensure that the AI's stable-ID input compiles to the exact same world
// as the old local names, both in Vite SSR and in the browser editor.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { digest, example } from "../tools/forge.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { withBrowser } from "./browser.mjs";
import { requireApproved } from "../src/resources/registry.ts";
import { buildPack } from "../tools/e09-pack.mjs";
const db = JSON.parse(readFileSync(example));
const api = await loadForge();
const { edit } = await loadForge("/studio/forge/edit.ts");
const { area, actions } = JSON.parse(readFileSync("studio/examples/jade-edit.json"));
const source = edit(db, area, actions);
const compile = (doc) => api.assertReady(api.compiler()(doc));
const expected = digest(compile(source));
const stable = structuredClone(source);
const a = stable.areas[0];
for (const t of a.templates) if (t.models)
  t.models = t.models.map((key) => requireApproved(key).id);
for (const o of a.objects) o.model = requireApproved(o.model).id;
assert.equal(a.objects[0].model, "qtn:village:Prop_Crate");
assert.equal(digest(compile(stable)), expected);
assert.equal(a.objects[0].model, "qtn:village:Prop_Crate", "must not mutate source IDs");
const restricted = structuredClone(stable);
const forest = (p) => p.areas[0].templates.find((t) => t.id === "jade-pines");
forest(restricted).assetQuery = { category: "植被", text: "阔叶树", sourcePack: "nature" };
const d = compile(restricted);
const chosen = d[0].features.filter((o) => o.id.startsWith("jade-pines-"));
assert(chosen.length > 0 && chosen.every((o) => o.model === "CommonTree_1"));
assert.equal(digest(d), digest(compile(JSON.parse(JSON.stringify(restricted)))));
const zero = structuredClone(restricted);
forest(zero).assetQuery.maxBytes = 0;
assert(!compile(zero)[0].features.some((o) => o.id.startsWith("jade-pines-")));
for (const mutate of [
  (p) => { forest(p).assetQuery.approvedOnly = false; },
  (p) => { forest(p).assetQuery.maxBytes = -1; },
  (p) => { forest(p).models = ["CommonTree_1"]; },
  (p) => { p.areas[0].objects[0].model = "qtn:village:Roof_Log"; },
  (p) => { p.areas[0].objects[0].model = "https://example.invalid/abc.glb"; },
  (p) => { p.areas[0].templates[0].assetQuery = {}; },
]) {
  const invalid = structuredClone(restricted);
  mutate(invalid);
  assert.throws(() => compile(invalid));
}
const folder = mkdtempSync(join(tmpdir(), "v040-assets-"));
const one = join(folder,"one");
const pack = buildPack(d, one);
const repeated = buildPack(d, join(folder,"two"), one);
assert.equal(repeated.deltaBytes, 0);
assert.equal(repeated.artifactSha256, pack.artifactSha256);
console.log("PASS equivalent named / stable-ID map", expected, "selected", chosen.length,
 "approved, tested zero budget and 6 refusals, second E09 delta 0 bytes");
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const browser = await page.evaluate(async (inputs) => {
    const api = await import("/studio/forge/compile.ts");
    const compile = api.compiler();
    return Promise.all(inputs.map(async (source) => {
      const result = api.assertReady(compile(source));
      const bytes = new TextEncoder().encode(JSON.stringify(result));
      const sha = await crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(sha), x=>x.toString(16).padStart(2,"0")).join("");
    }));
  }, [db,stable,restricted]);
  assert.deepEqual(browser,[digest(compile(db)),expected,digest(d)]);
  console.log("PASS Studio browser and AI exact district hashes",browser);
});
if (process.argv[2]) writeFileSync(process.argv[2],JSON.stringify(d),{flag:"wx"});
