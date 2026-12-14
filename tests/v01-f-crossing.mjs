// F03 continuity checkpoint. Walk from the exact F02 B24 start, via
// entrances, the first half of the loop and the spur, over both dry bearings.
// Return via the other half. No direct placement after initial studio spawn.
import { cfg, base, project, d, way, sha, save, out } from "./v01-f-bridge.mjs";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { createHash } from "node:crypto";
import fs from "node:fs";
import assert from "node:assert/strict";
const { height } = await loadForge("/src/land.ts");
const start = [240, height(240, 132), 132, "L0"];
const receipt = {
  method: "/ studio=2; 60Hz pilot keyboard; mouse camera; no game warp",
  status: "HOLD",
  b24: sha(base),
  districts: sha([d]),
  start,
  stops: [],
  captures: {},
  android: "NOT RUN",
};
const checkpoint = () => save("crossing", receipt);
const xz = (w) => w.nodes.map(([x, , z]) => [x, z]),
  line = (k) => xz(project.areas[0].ways.find((w) => w.id === k));
const main = line("cw-main"),
  east = line("cw-east"),
  ring = line("cw-ring");
const split = ring.findIndex(([x, z]) => x === east[0][0] && z === east[0][1]);
assert(split > 0);
const bridge = xz(way);
const [[x, , z], [X, , Z]] = [way.nodes[0], way.nodes.at(-1)];
const L = Math.hypot(X - x, Z - z),
  far = [X + (1.5 * (X - x)) / L, Z + (1.5 * (Z - z)) / L];
const a = [[246, 132], ...main, ...ring.slice(1, split + 1), ...east.slice(1)];
const c = [
  ...east.slice(0, -1).reverse(),
  ...ring.slice(split + 1),
  ...main.slice(0, -1).reverse(),
  [246, 132],
  [240, 132],
];
try {
  await withBrowser(async (page, _, __, browser) => {
    page.setDefaultTimeout(180000);
    receipt.browser = browser.version();
    await page.addInitScript(
      (cfg) => {
        sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
        localStorage.setItem("windstars.save.2", "b24-guard");
      },
      { ...cfg, start },
    );
    const { go, drive } = await pilot(page, {
      url: "/?studio=2",
      start: [240, 132],
    });
    await drive(35);
    await page.evaluate(async (id) => {
      const { game, p, phys, waters, world } = debug;
      const { withinWorld, districts } =
        await import("/src/cartography/active.ts");
      const { spanAxes } = await import("/src/cartography/bank-span.ts");
      const { project, length } = spanAxes(
        districts.flatMap((d) => d.ways).find((w) => w.id === id),
      );
      const q = (window.bridgeTrip = {
        steps: 0,
        moves: 0,
        climb: 0,
        air: 0,
        fly: 0,
        swim: 0,
        warps: 0,
        rejected: 0,
        maxStep: 0,
        maxError: 0,
        loads: 0,
        changes: [],
        seam: [],
        deck: [],
        bad: null,
      });
      const tick = game.tick.bind(game),
        move = phys.move.bind(phys),
        warp = game.warp.bind(game);
      game.warp = (...args) => {
        q.warps++;
        return warp(...args);
      };
      phys.move = (...args) => {
        q.moves++;
        return move(...args);
      };
      game.tick = (...args) => {
        const before = p.clone(),
          result = tick(...args);
        q.steps++;
        q.loads = Math.max(q.loads, phys.chunks.size);
        const region = world.locate(p, 0).region;
        if (q.changes.at(-1)?.region !== region)
          q.changes.push({ region, step: q.steps, xyz: p.toArray() });
        if (p.x > 248 !== before.x > 248)
          q.seam.push({
            to: p.x > 248 ? "new" : "old",
            step: q.steps,
            xyz: p.toArray(),
          });
        const [s, u] = project(p.x, p.z),
          [prior] = project(before.x, before.z);
        if (Math.abs(u) < 1.25 && s > length / 2 !== prior > length / 2) {
          q.deck.push({
            to: s > length / 2 ? "far" : "near",
            step: q.steps,
            xyz: p.toArray(),
            over: waters.surface(p.x, p.z, 0)?.body.id,
            ground: phys.grounded,
          });
        }
        if (!phys.grounded) q.air++;
        if (game.climb) q.climb++;
        if (game.fly) q.fly++;
        if (game.swim) q.swim++;
        if (!withinWorld(p.x, p.z)) q.rejected++;
        const delta = p.distanceTo(before),
          e = Math.abs(p.y - phys.surface(p.x, p.y, p.z));
        q.maxError = Math.max(e, q.maxError);
        q.maxStep = Math.max(delta, q.maxStep);
        if (
          !q.bad &&
          (!phys.grounded ||
            game.fly ||
            game.climb ||
            game.swim ||
            delta > 0.25 ||
            e > 0.05)
        )
          q.bad = { xyz: p.toArray(), delta, e, step: q.steps };
        return result;
      };
    }, way.id);
    async function check(points) {
      for (const [x, z] of points) {
        const q = await go(x, z, "L0");
        receipt.stops.push({ target: [x, z], xyz: q.xyz, frame: q.frames });
      }
      receipt.trace = await page.evaluate(() => bridgeTrip);
      checkpoint();
    }
    const pan = async (dx, dy) => {
      await page.mouse.move(390, 166);
      await page.mouse.down({ button: "right" });
      await page.mouse.move(390 + dx, 166 + dy, { steps: 4 });
      await page.mouse.up({ button: "right" });
    };
    const photo = async (name, dx, dy) => {
      // Turn using unmodified camera controls. Restore yaw before the next walk.
      await pan(dx, dy);
      await page.evaluate(() => tick(performance.now()));
      const b = await page.screenshot({ timeout: 120000 });
      fs.writeFileSync(out + "/" + name + ".png", b);
      receipt.captures[name] = {
        sha256: createHash("sha256").update(b).digest("hex"),
        dx,
        dy,
        ...(await page.evaluate(() => ({
          xyz: debug.p.toArray(),
          frame: debug.renderer.info.render.frame,
          calls: debug.renderer.info.render.calls,
          triangles: debug.renderer.info.render.triangles,
        }))),
      };
      await pan(-dx, -dy);
    };
    await check(a.slice(0, -1));
    await photo("trail", 113, 66);
    await check([a.at(-1), bridge[0], bridge[1], [(x + X) / 2, (z + Z) / 2]]);
    await photo("cross", 93, 53);
    await check([bridge[2], bridge[3], far]);
    await check([...bridge].reverse());
    await check([a.at(-1), ...c]);
    const q = receipt.trace;
    assert.equal(q.steps, q.moves);
    assert.equal(q.air + q.fly + q.swim + q.climb + q.warps + q.rejected, 0);
    assert.ok(!q.bad && q.loads <= 9 && q.maxStep < 0.25 && q.maxError < 0.05);
    assert.deepEqual(
      q.seam.map((s) => s.to),
      ["new", "old"],
    );
    assert.deepEqual(
      q.deck.map((s) => s.to),
      ["far", "near"],
    );
    assert.ok(q.deck.every((s) => s.ground && s.over === "creekwind-brook"));
    assert.equal(q.changes[0].region, q.changes.at(-1).region);
    assert(
      q.changes.some((q) => q.region === "windstars.base.network.creekwind"),
    );
    receipt.guard = await page.evaluate(
      () => localStorage.getItem("windstars.save.2") === "b24-guard",
    );
    assert(receipt.guard);
  });
  receipt.status = "PASS local B24 crossing";
} catch (e) {
  receipt.error = String(e.message).slice(0, 330);
  throw e;
} finally {
  checkpoint();
}
