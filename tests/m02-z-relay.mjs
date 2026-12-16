// Run with node tests/m02-z-relay.mjs. Bundle once using Vite's esbuild
// dependency and the same Rapier ESM artifact as the game.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync, mkdtempSync } from "node:fs";
mkdirSync(".studio-build", { recursive: true });
const out = join(mkdtempSync(".studio-build/relay-"), "check.mjs");
await build({
  stdin: {
    contents: `
 export {default as R} from "@dimforge/rapier3d-compat";
 export {compileZRelay} from "./studio/forge/m02-z-lift";
 export {checkLoadedLiftPortPair} from "./src/cartography/rail-lift";
 export {makeRig} from "./tests/m02-z-rig";
`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  outfile: out,
  format: "esm",
  platform: "node",
  target: "es2022",
  bundle: true,
  alias: { "@dimforge/rapier3d-compat": resolve("node_modules/@dimforge/rapier3d-compat/rapier.es.js") },
});
const { R, compileZRelay, checkLoadedLiftPortPair, makeRig } = await import(pathToFileURL(out).href);
const raw = JSON.parse(readFileSync("studio/examples/m02/z-relay.json", "utf8"));
await R.init();
const recipe = raw,
  base = await compileZRelay(recipe);
assert.equal((await compileZRelay(recipe)).region.fingerprint, base.region.fingerprint);
assert.equal(base.region.ports.length, 8);
assert.equal(base.region.atlas.scope, "preview");
assert.equal(base.spec.links.length, 0);
const refusals = [],
  variants = [];
for (const [name, change] of [
  ["over8", { risesM: [8, 8.01, 3.72] }],
  ["shortUpperClearance", { risesM: [8, 3, 8] }],
  ["zeroStage", { risesM: [0, 8, 8] }],
  ["missing", { risesM: [8] }],
  ["badGauge", { gaugeM: 1.435 }],
  ["narrow", { deckWidthM: 1.88 }],
  ["shortSpan", { spanM: 1.2 }],
  ["notFinite", { risesM: [NaN, 8, 4] }],
]) {
  await assert.rejects(compileZRelay({ ...recipe, ...change }));
  refusals.push(name);
}
const { config, geometry: g } = base.stages[1];
for (const [name, high] of [
  ["opposite", { ...g.high, position: [g.center[0] - 2.775, 16, 0] }],
  ["elevation", { ...g.high, position: [g.high.position[0], 16.04, 0] }],
]) {
  assert.throws(() => checkLoadedLiftPortPair(config, g.center, g.forward, g.low, high, g.highEnd));
  refusals.push(name);
}
function rig(plan = base) {
  const w = new R.World({ x: 0, y: -9.81, z: 0 }),
    p = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  const c = w.createCollider(R.ColliderDesc.capsule(0.56, 0.3), p);
  return { w, ...makeRig(plan, w, p, c) };
}
for (const risesM of [
  [6, 7],
  [6, 7, 5, 4],
]) {
  const plan = await compileZRelay({ ...recipe, risesM }),
    r = rig(plan);
  assert.notEqual(plan.region.fingerprint, base.region.fingerprint);
  assert(r.site.supported() && r.site.units.every((u, i) => r.site.scan(i).valid.every(Boolean)));
  assert(r.site.sweeps.every((s) => s.hits.length === 0));
  variants.push({
    risesM,
    fixedSolids: r.site.solids,
    strokes: r.site.sweeps.reduce((s, a) => s + a.physicallySwept, 0),
    scope: "static preflight only",
  });
  r.w.free();
}
for (const name of [
  "no-grant",
  "stale",
  "foreign",
  "occupied",
  "changed-profile",
  "missing-pier",
  "displaced-head",
  "missing-deck",
  "rider-lost",
]) {
  const r = rig();
  r.frame();
  assert(r.drive.drive(1));
  if (name === "missing-pier") r.site.tracks[1].piers[2].setEnabled(false);
  if (name === "missing-deck") r.w.removeCollider(r.site.tracks[2].deck, false);
  if (name === "displaced-head") {
    const c = r.w.getCollider([...r.site.tracks[1].heads][0]),
      p = c.translation();
    c.setTranslation({ ...p, y: p.y + 0.04 });
  }
  if (name === "rider-lost") r.rider.setTranslation({ x: 20, y: 3, z: 0 }, true);
  r.w.updateSceneQueries();
  const v = r.frame(
    name === "no-grant"
      ? { authority: undefined }
      : name === "stale"
        ? { tick: 1 }
        : name === "foreign"
          ? { cartId: "another" }
          : name === "occupied"
            ? { exclusiveOccupants: [base.spec.id + ".cart", "second"] }
            : name === "changed-profile"
              ? { fingerprint: "changed" }
              : {},
  );
  assert(v.fault, name);
  assert.equal(v.v, 0);
  assert.equal(v.level, 0);
  assert(!r.drive.drive(1));
  assert(Math.abs(r.frame().x - base.landings[0].from) < 0.00001);
  refusals.push(name);
  r.w.free();
}
const r = rig();
r.frame();
assert(r.drive.drive(1));
for (let i = 0; i < 1200 && r.drive.view().y < 0.9; i++) r.frame();
assert(r.drive.view().y > 0.89);
const at = r.drive.view();
r.frame({ exclusiveOccupants: [base.spec.id + ".cart", "second"] });
for (let i = 0; i < 160; i++) r.frame();
const arrested = r.drive.view(),
  l = r.site.units[0];
assert.equal(arrested.level, 0);
assert.equal(arrested.flight, 0);
assert.equal(arrested.v, 0);
assert.equal(l.view().phase, "fault");
assert.equal(l.view().v, 0);
assert.equal(l.view().traction, null);
assert(l.fixtures().chockLocked && l.fixtures().gateClosed.every(Boolean));
assert(arrested.y >= at.y && arrested.y < at.y + 0.81);
assert(!r.drive.drive(1));
assert(!arrested.events.some((e) => e.kind === "release"));
assert.equal(r.site.units[1].view().y, 0);
refusals.push("occupied-midflight");
console.log(
  JSON.stringify(
    {
      scope: "Node + Rapier isolated negative/preflight only",
      fingerprint: base.region.fingerprint,
      variants,
      refusals,
      custodyRevocation: {
        fromM: at.y,
        stopM: arrested.y,
        locked: l.fixtures().chockLocked,
        level: arrested.level,
        railGrant: l.view().traction,
      },
    },
    null,
    2,
  ),
);
r.w.free();
