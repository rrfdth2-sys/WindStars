// Rebuild the two approved, reproducible B24 districts. Stage the Web
// payload under .studio-build, leaving the regular build and map untouched.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { build } from "vite";
import {
  approvedForDistricts,
  approvedVite,
  fromStage,
} from "./e10b-build.mjs";

const root = ".studio-build/c03-r23";
const outDir = resolve(root, "web");
const stock =
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080";
const run = (...args) =>
  execFileSync(process.execPath, args, { stdio: "inherit" });
const digest = (d) => createHash("sha256").update(d).digest("hex");
const read = (name) => readFileSync(join(root, name), "utf8");
assert(
  !Object.entries(process.env).some(
    ([k, v]) => v && v !== "0" && /^(?:VITE_WS_|VITE_C03_COURT)/.test(k),
  ),
  "Use a clean C03 world build without other preview switches",
);
if (!process.argv.includes("--reuse")) {
  mkdirSync(".studio-build/prism", { recursive: true });
  // Forge opens every report exclusively. Stage in a fresh directory on
  // every invocation, including rebuilds with a running local world.
  const tmp = mkdtempSync(".studio-build/prism/c03-map-");
  const project = tmp + ".json";
  const generated = tmp;
  run(
    "tests/prism-support-candidate.mjs",
    "studio/examples/prism-b19-base-project.json",
    project,
    "loading",
  );
  run("tools/forge.mjs", "generate", project, generated);
  const cooked = join(generated, "districts.json");
  assert.equal(
    digest(JSON.stringify(JSON.parse(readFileSync(cooked, "utf8")))),
    stock,
  );
  mkdirSync(root, { recursive: true });
  const cached = join(root, "districts.json");
  if (!existsSync(cached))
    copyFileSync(cooked, cached, constants.COPYFILE_EXCL);
}
const districts = JSON.parse(read("districts.json"));
assert.equal(digest(JSON.stringify(districts)), stock);
assert.deepEqual(
  districts.map((d) => d.id),
  ["jade-valley", "windstars-underground-review"],
);
const plan = approvedForDistricts(districts);
console.log(
  "PASS frozen districts",
  stock,
  "approved dependencies",
  plan.objects.length,
);
if (!process.argv.includes("--map-only")) {
  process.env.VITE_C03_WORLD = "1";
  process.env.NODE_ENV = "production";
  await build({
    build: { outDir, emptyOutDir: true },
    plugins: [approvedVite(plan)],
  });
  fromStage(plan, resolve("studio/approved-west"), outDir);
  run("tools/offline.mjs", outDir);
  const scripts = readdirSync(join(outDir, "assets")).filter((n) =>
    n.endsWith(".js"),
  );
  const js = scripts.map((n) => read("web/assets/" + n)).join("\n");
  for (const token of [
    "windstars-underground-review",
    "jade-valley",
    "field-lab",
    "风之翼",
  ])
    assert(js.includes(token), token);
  for (const token of [
    "已回到场心",
    "windstars.studio.trial.2",
    "windstars.studio.1",
  ])
    assert(!js.includes(token), token);
  assert.equal(
    digest(readFileSync(join(outDir, "liora.glb"))),
    digest(readFileSync("public/liora.glb")),
  );
  console.log(
    "PASS exploration payload",
    scripts.length,
    "scripts, no courtyard or editor",
  );
}
