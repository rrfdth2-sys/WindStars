// Private B25 *unsigned web payload*. Never creates or approves an APK.
// Compiles the same F03 Forge project and the reviewed B24 districts. Uses
// the actual Vite production resolver, original Android entry and save store.
import { build } from "vite";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { strict as assert } from "node:assert";
import { loadForge } from "./forge-loader.mjs";
import {
  approvedForDistricts,
  approvedVite,
  fromStage,
} from "./e10b-build.mjs";
import { contract, loadSet, emitSet } from "./creekwind-private.mjs";
const sha = (data) => createHash("sha256").update(data).digest("hex");
const digest = (o) => sha(JSON.stringify(o));
const read = (p) => JSON.parse(fs.readFileSync(p));
const write = (p, data) =>
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n", {
    mode: 0o600,
    flag: "wx",
  });
const [gate, runId] = process.argv.slice(2);
const g15 = gate === "--unsigned-private-g15-props-test";
const medieval = gate === "--unsigned-private-medieval-test" || g15;
const facades = gate === "--unsigned-private-facades-test" || medieval;
assert(
  process.argv.length === 4 &&
    (gate === "--unsigned-private-test" || facades) &&
    /^[a-z0-9][a-z0-9_-]{1,48}$/.test(runId),
  "Expected a private Creekwind test gate and a unique run ID",
);
assert.equal(process.env.NODE_ENV ?? "production", "production");
// Forge opens a Vite SSR resolver before build(); never inherit its default DEV mode.
process.env.NODE_ENV = "production";
const folder = path.resolve(".studio-build/f/production");
fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
assert.equal(fs.realpathSync(folder), folder);
const dir = path.join(folder, runId),
  web = path.join(dir, "web");
assert(!fs.existsSync(dir), "Use a fresh run ID; never overwrite artifacts");
const { blobs } = loadSet(process.env.WS_B_PROOF, process.env.WS_G_PROOF);
const fronts = facades ? (await import("./creekwind-facades.mjs")).inspectFacades() : new Map();
if (medieval) (await import("./creekwind-facades.mjs")).replaceWithMedievalRidge(fronts);
if (g15) (await import("./creekwind-facades.mjs")).includeG15CourtDecoration(fronts);
const b24 = read(".studio-build/production-probe/districts.json");
const wet = read(".studio-build/f/roads/project.json");
const my = read("studio/examples/creekwind-bridge.json");
const { compile, assertReady } = await loadForge();
const landscape = structuredClone(wet);
landscape.areas[0].ways.push(my);
const compiled = compile(landscape),
  ext = assertReady(compiled);
assert.equal(
  digest(b24),
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
assert.equal(
  digest(ext),
  "47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b",
);
assert(
  !b24.some((q) => q.exterior) &&
    ext.length === 1 &&
    ext[0].id === "creekwind" &&
    ext[0].exterior?.tributary,
);
const districts = [...b24, ...ext];
assert.equal(new Set(districts.map((d) => d.id)).size, districts.length);
const closure = approvedForDistricts(districts);
assert.deepEqual(
  closure,
  approvedForDistricts(b24),
  "Village cannot add an unreviewed E10-B object",
);
const target = path.resolve("src/cartography/districts.json");
const sourceBefore = sha(fs.readFileSync(target));
let loads = 0,
  flag;
const servedFiles = fs
  .readFileSync("checks/v01-f/runtime-assets.sha256", "utf8")
  .trim()
  .split("\n");
for (const line of servedFiles) {
  const [key, file] = line.split(/\s+/);
  assert(
    /^public\/[a-zA-Z0-9/_\-.]+$/.test(file) &&
      !file.includes("..") &&
      sha(fs.readFileSync(file)) === key,
    "B24 asset mismatch",
  );
}
fs.mkdirSync(dir, { mode: 0o700 });
const publicDir = path.resolve("public");
const inventory = (root) =>
  fs
    .readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((d) => {
      assert(
        !d.isSymbolicLink() && (d.isFile() || d.isDirectory()),
        "unexpected linked output",
      );
      return d.isFile();
    })
    .map((d) => {
      const file = path.join(d.parentPath, d.name),
        bytes = fs.readFileSync(file);
      return {
        name: path.relative(root, file).split(path.sep).join("/"),
        bytes: bytes.length,
        sha256: sha(bytes),
      };
    })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
const staticInputs = inventory(publicDir);
const reviewedStatic = fs
  .readFileSync("checks/v01-f/lots/web-default.sha256", "utf8")
  .trim()
  .split("\n")
  .map((row) => row.trim().split(/\s+/))
  .filter(([key, x]) => x !== "./index.html" && !x.startsWith("./assets/"));
assert.equal(
  staticInputs.length,
  reviewedStatic.length,
  "Unexpected file in public/",
);
for (const { name, sha256 } of staticInputs)
  assert(
    reviewedStatic.some(([d, x]) => x === "./" + name && d === sha256),
    "Unreviewed public resource: " + name,
  );
await build({
  mode: "production",
  base: "./",
  logLevel: "error",
  define: { __WS_PRIVATE_CREEK__: "true", __WS_PRIVATE_FACADES__: String(facades), __WS_PRIVATE_MEDIEVAL__: String(medieval), __WS_PRIVATE_G15__: String(g15) },
  build: { outDir: web, emptyOutDir: false, sourcemap: false },
  plugins: [
    approvedVite(closure),
    {
      name: "verified-creekwind-offline-compile",
      enforce: "pre",
      configResolved(c) {
        assert(
          c.isProduction &&
            c.env.PROD === true &&
            c.env.DEV === false &&
            c.base === "./" &&
            c.publicDir === publicDir,
        );
        flag = c.define?.__WS_PRIVATE_CREEK__;
        assert.equal(flag, "true");
        assert.equal(c.define?.__WS_PRIVATE_FACADES__, String(facades));
        assert.equal(c.define?.__WS_PRIVATE_MEDIEVAL__, String(medieval));
        assert.equal(c.define?.__WS_PRIVATE_G15__, String(g15));
        assert(!c.define?.["import.meta.env.DEV"]);
      },
      load(id) {
        if (id === target) {
          loads++;
          return JSON.stringify(districts);
        }
      },
    },
  ],
});
assert.equal(loads, 1);
assert.equal(
  sha(fs.readFileSync(target)),
  sourceBefore,
  "Tracked districts changed",
);
const objects = fromStage(closure, path.resolve("studio/approved-west"), web);
emitSet(blobs, web);
if (facades) {
  fs.mkdirSync(path.join(web, "v01f/facades"), { mode: 0o700 });
  for (const [name, bytes] of fronts)
    fs.writeFileSync(path.join(web, name), bytes, { mode: 0o600, flag: "wx" });
}
const files = inventory(web);
const js = files
  .filter((q) => q.name.endsWith(".js") && q.name.startsWith("assets/"))
  .map((q) => fs.readFileSync(path.join(web, q.name), "utf8"))
  .join("\n");
assert(
  js.includes("./v01f/b/") &&
    js.includes("./v01f/g/") &&
    js.includes("creekwind-brook"),
);
for (const s of [
  ".studio-build/",
  "creekTrial",
  "rusticView",
  "?studio=2",
  "__WS_PRIVATE_CREEK__",
  "__WS_PRIVATE_FACADES__",
  "__WS_PRIVATE_MEDIEVAL__",
  "__WS_PRIVATE_G15__",
  "window.debug",
  "v01b-private",
  "f04-private",
])
  assert(!js.includes(s), "DEV gate found in production: " + s);
for (const file of files) {
  const n = file.name;
  assert(
    !n.includes("..") &&
      !n.includes("__windstars_installed_build") &&
      !/\.(apk|jks|p12|keystore|map|zip|ts|mjs|py|pem|env)$/i.test(n),
  );
  const allowed = staticInputs.find((x) => x.name === n);
  if (allowed) assert.deepEqual(file, allowed);
  else if (blobs.has(n)) assert.equal(sha(blobs.get(n)), file.sha256);
  else if (fronts.has(n)) assert.equal(sha(fronts.get(n)), file.sha256);
  else if (n.startsWith("e10b-assets/objects/"))
    assert(
      closure.objects.some(
        (o) =>
          n === "e10b-assets/objects/" + o.path &&
          o.bytes === file.bytes &&
          o.path.startsWith(file.sha256 + "."),
      ),
    );
  else
    assert(
      n === "index.html" || /^assets\/[a-zA-Z0-9_-]+\.(css|js)$/.test(n),
      "Unexpected output " + n,
    );
}
assert.equal(files.filter((q) => q.name.startsWith("v01f/")).length, 38 + fronts.size);
assert.equal(
  files.filter((q) => q.name.startsWith("e10b-assets/objects/")).length,
  closure.objects.length,
);
const index = {
  schema: "windstars.creekwind.private-web/1",
  type: "OFFLINE_UNSIGNED_WEB_ONLY",
  mode: "production",
  base: "./",
  origin: "https://appassets.androidplatform.net/index.html",
  dev: false,
  loads,
  embedded: digest(districts),
  baseline: digest(b24),
  extension: digest(ext),
  tracked: sourceBefore,
  contract,
  ...(facades ? { frontFiles: fronts.size } : {}),
  ...(medieval ? { medievalSample: true } : {}),
  ...(g15 ? { g15CourtSample: true } : {}),
  e10b: closure.objects.length,
  web: {
    files: files.length,
    bytes: files.reduce((a, r) => a + r.bytes, 0),
    sha256: digest(files),
  },
  status: "COMPILED ONLY",
  android: "NOT RUN",
  signing: "NOT RUN",
  admission: "HOLD",
};
write(path.join(dir, "inventory.json"), files);
write(path.join(dir, "summary.json"), index);
write(path.join(dir, "districts.json"), districts);
console.log(JSON.stringify(index));
