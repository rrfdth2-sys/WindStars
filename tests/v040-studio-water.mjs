import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { withBrowser } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest, example } from "../tools/forge.mjs";

const cli = (...args) =>
  JSON.parse(
    execFileSync(process.execPath, ["tools/forge.mjs", "water", ...args], {
      encoding: "utf8",
    }),
  );
const canonical = cli();
assert(
  canonical.previewOnly &&
    canonical.paths.length === 10 &&
    canonical.habitats.length === 13,
);
assert.equal(canonical.falls[0].upstream, "sky-creek");
assert.equal(canonical.falls[0].actual, "moon-lake");
assert(canonical.falls[0].velocity.y < -26 && canonical.falls[0].impact === 1);
assert.deepEqual(canonical.warnings, []);
console.log(
  "PASS canonical S4: sky-creek → star-fall → moon-lake",
  JSON.stringify(canonical.falls[0]),
  "habitats",
  canonical.habitats.length,
);

// Reuse the original stream and falls as a translated *survey fixture*.
// Never add the fixture to a district, game save, payload or active network.
const src = JSON.parse(readFileSync("src/cartography/water/network.json"));
const project = JSON.parse(readFileSync(example)),
  a = project.areas[0];
const plan = {
  schema: 1,
  world: "windstars",
  bounds: a.bounds,
  seed: 139,
  bodies: src.bodies
    .filter((b) => ["sky-creek", "star-fall", "moon-lake"].includes(b.id))
    .map((b) => {
      b.id = "draft-" + b.id;
      if (b.next) b.next = "draft-" + b.next;
      b.layer = "L0";
      b.points = b.points.map(([x, y, z]) => [x + 130, y + 15, z + 152]);
      if (b.kind === "lake") {
        b.points = [
          [145, 15, 150],
          [166, 15, 150],
          [166, 15, 174],
          [145, 15, 174],
        ];
        b.bed = "flat";
        b.width = 20;
        b.depth = 5;
        delete b.obstacles;
      }
      return b;
    }),
  habitats: [
    {
      id: "draft-school",
      body: "draft-moon-lake",
      at: [157, 13, 164],
      radius: 3,
      fish: 4,
      plants: 9,
    },
  ],
};
const { compile, patch } = await loadForge();
const wet = patch(project, a.id, { previewWater: plan });
assert.equal(
  digest(compile(wet).districts),
  digest(compile(project).districts),
);
for (const mut of [
  (p) => (p.habitats[0].body = "unknown"),
  (p) => (p.habitats[0].fish = 999),
  (p) => (p.habitats[0].id = p.bodies[0].id),
  (p) => p.bodies[0].points.reverse(),
  (p) => (p.script = "no"),
]) {
  const invalid = structuredClone(plan);
  mut(invalid);
  assert.throws(() => compile(patch(project, a.id, { previewWater: invalid })));
}
const displaced = structuredClone(plan);
displaced.bodies[1].points[1][0] = 181;
assert(
  compile(
    patch(project, a.id, { previewWater: displaced }),
  ).results[0].water.warnings.some((s) => s.includes("受水面")),
);
const path = join(mkdtempSync(join(tmpdir(), "ws-review-")), "project.json");
writeFileSync(path, JSON.stringify(wet), { flag: "wx" });
const [{ review }] = cli(path);
assert.equal(review.habitats[0].fish, 4);
assert.equal(review.habitats[0].plants, 9);
assert.deepEqual(review.warnings, []);
assert.equal(review.falls[0].actual, "draft-moon-lake");
assert.equal(digest(review), digest(compile(wet).results[0].water));
console.log(
  "PASS invalid habitat, budget, slope, duplicate ID, script refused; bad impact warned; draft does not enter payload",
);
await withBrowser(
  async (page) => {
    await page.goto("/studio.html?v2=1");
    await page.waitForFunction(() => document.body.dataset.ready === "1");
    const q = (id) => page.locator("#" + id);
    await page.locator("summary").filter({ hasText: "水域" }).click();
    await q("water-plan").fill(JSON.stringify(plan));
    await q("water-apply").click();
    await q("water-export").waitFor({ state: "visible" });
    const [ret] = await Promise.all([
      page.waitForEvent("download"),
      q("water-export").click(),
    ]);
    const editor = JSON.parse(readFileSync(await ret.path()));
    assert.equal(digest(editor), digest(review));
    await q("undo").click();
    assert.equal(await q("water-export").count(), 0);
    await q("redo").click();
    assert.equal(await q("water-export").count(), 1);
    await q("save").click();
    const data = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("windstars.studio.project.2")),
    );
    assert.deepEqual(data, wet);
    await page.screenshot({
      path: "v03-shots/v040-studio-water.png",
      timeout: 90000,
    });
    console.log(
      "PASS editor.apply → review JSON == CLI SHA256",
      digest(editor),
      "→ undo → redo → save",
    );
  },
  { isMobile: false, hasTouch: false, viewport: { width: 1540, height: 990 } },
);
