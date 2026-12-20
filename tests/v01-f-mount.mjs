// Isolated real WebGL host: candidate assembly and teardown. Route in separate receipt.
import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { cfg, d, project, sha, save } from "./v01-f-bridge.mjs";
const start = project.areas[0].ways.find((w) => w.id === "cw-ring").nodes[0];
await withBrowser(async (page) => {
  const files = new Set();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (/\.studio-build\/(?:v01b-private|f04-private)\//.test(r.url())) {
      if (!r.ok()) errors.push("private resource error " + r.status());
      files.add(r.url());
    }
  });
  await page.addInitScript(
    (c) => {
      sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(c));
      localStorage.setItem("windstars.save.2", "production-untouched");
    },
    { ...cfg, start },
  );
  const { drive } = await pilot(page, {
    url: "/?studio=2&creekTrial=1",
    start: [start[0], start[2]],
  });
  await drive(35);
  const result = await page.evaluate(async () => {
    const { homesOf, verifyGround } =
      await import("/studio/forge/rustic-lots.ts");
    const { settlementOf, mountSettlement } =
      await import("/studio/forge/settlement-trial.ts");
    const { drawGroundTraces } =
      await import("/src/cartography/ground-trace.ts");
    const { exteriorDistricts, trialSettings } =
      await import("/src/cartography/active.ts");
    const { world, phys, p, scene } = debug,
      homes = homesOf(world),
      field = settlementOf(world);
    const g = field.garden,
      colliders = homes.flatMap((h) => h.probe.colliders);
    const status = () => [phys.world.colliders.len(), scene.children.length];
    const paint = () => {
      let painted = 0;
      drawGroundTraces(
        {
          beginPath() {},
          lineTo() {},
          closePath() {},
          fill() {
            painted++;
          },
        },
        world,
        exteriorDistricts[0],
      );
      return painted;
    };
    const r = {
      n: homes.length,
      doors: homes.map((h) => [
        h.key,
        h.probe.toWorld(h.probe.entry).toArray(),
        h.stopM,
      ]),
      stream: field.stream,
      colliders: new Set(
        colliders.filter((c) => c.isValid()).map((c) => c.handle),
      ).size,
      info: g.info,
      gate: g.gate.state().phase,
      traces: paint(),
      before: status(),
      negative: [],
    };
    try {
      await mountSettlement(scene, phys, world);
    } catch (e) {
      r.negative.push(e.message);
    }
    const broken = structuredClone(exteriorDistricts);
    broken[0].ways.pop();
    broken[0].ways.pop();
    try {
      await verifyGround(
        trialSettings.districts.filter((t) => !t.exterior),
        broken,
      );
    } catch (e) {
      r.negative.push(e.message);
    }
    r.afterReject = status();
    field.release();
    r.afterRelease = status();
    r.tracesLeft = paint();
    r.remainingHomes = colliders.filter((c) => c.isValid()).length;
    r.mounted = !!(homesOf(world) || settlementOf(world));
    field.release();
    r.afterRetry = status();
    r.protected =
      localStorage.getItem("windstars.save.2") === "production-untouched";
    return r;
  });
  const [before, loaded, restored] = result.stream;
  assert.deepEqual(errors, []);
  assert.equal(files.size, 38);
  assert.equal(result.n, 2);
  assert.equal(result.colliders, 76);
  assert.equal(result.info.roots.length, 8);
  assert.equal(result.info.structures, 6);
  assert.equal(result.gate, 0);
  assert.equal(result.traces, 4);
  assert(result.stream.every((q) => q.chunks === 9));
  assert.deepEqual(before, restored);
  assert(
    Math.abs(before.surfaceY - before.fieldY) > 0.15 &&
      Math.abs(loaded.surfaceY - loaded.fieldY) < 0.002,
  );
  assert.deepEqual(result.negative, [
    "unreviewed terrain or duplicate host",
    "re-screen altered terrain",
  ]);
  assert.deepEqual(result.before, result.afterReject);
  assert.deepEqual(result.afterRelease, result.afterRetry);
  assert.equal(result.tracesLeft + result.remainingHomes, 0);
  assert(!result.mounted && result.protected);
  assert(result.afterRelease[0] < result.before[0] - 76);
  save("mount", {
    districts: sha([d]),
    files: files.size,
    errors,
    ...result,
    status: "PASS DEV assembly, duplicate/ground rejection and teardown only",
    admission: "HOLD",
  });
  console.log(
    "assembly",
    files.size,
    result.before,
    result.afterRelease,
    result.negative,
  );
});
