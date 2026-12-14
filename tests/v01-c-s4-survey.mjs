// Read-only B24 baseline. Probes the live game, not an exported approximation.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { withBrowser, manual, ready } from "./browser.mjs";

const observed = await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  return page.evaluate(() => {
    const { waters } = window.debug;
    const { bodies, bounds } = waters.plan;
    const river = bodies.find(b => b.id === "ravine");
    const lake = bodies.find(b => b.id === "moon-lake");
    const [x0, z0, x1, z1] = bounds;
    const probe = ([x, y, z]) => {
      const c = waters.sample({ x, y, z }, 0);
      return { x, z, inS4Bounds: x >= x0 && x <= x1 && z >= z0 && z <= z1,
        id: c?.body.id ?? null, surface_m: c?.surfaceY ?? null,
        bed_m: c?.bedY ?? null, depth_m: c?.depth ?? null,
        vx_ms: c && +c.current.x.toFixed(6), vz_ms: c && +c.current.z.toFixed(6) };
    };
    const [first, second, third] = river.points;
    const [e, y, z] = first;
    const east = [third, second, first, ...[x1, e + river.width / 2, e + river.width / 2 + 1].map(x => [x,y,z])].map(probe);
    const centers = river.points.map(probe);
    const bedDrop = centers.slice(1).map((c,i) => centers[i].bed_m - c.bed_m);
    const mouth = [river.points.at(-1), [51,y,-5], [33,y,-8], [0,y,0]].map(probe);
    const ids = [river, lake].map(({id,layer,kind,next}) => ({id,layer,kind,next:next ?? null}));
    return { bounds, ids, east, mouth, centerline: {
      stations: centers.length, inRiver: centers.filter(p => p.id === river.id).length,
      westward: centers.filter(p => p.vx_ms < 0).length,
      surfaces_m: [...new Set(centers.map(p => p.surface_m))],
      bedSegments: {flat:bedDrop.filter(d=>d===0).length,down:bedDrop.filter(d=>d>0).length,
        up:bedDrop.filter(d=>d<0).length} } };
  });
});
assert.deepEqual(observed.ids, [
  {id:"ravine",layer:"L0",kind:"river",next:"moon-lake"},
  {id:"moon-lake",layer:"L0",kind:"lake",next:null},
]);
assert.equal(observed.centerline.inRiver, observed.centerline.stations);
assert.deepEqual(observed.centerline.surfaces_m,[0]);
assert.ok(observed.east.slice(0,4).every(p=>p.inS4Bounds && p.id==="ravine" && p.vx_ms<0));
assert.ok(!observed.east[4].inS4Bounds && observed.east[4].id==="ravine");
assert.equal(observed.east[5].id,null);
assert.equal(observed.mouth.at(-1).id,"moon-lake");
console.log(JSON.stringify({
  test: "tests/v01-c-s4-survey.mjs", game: "B24 9f32f9c7f71ad661cac8a64403fdf3426cf46636",
  networkSha256: createHash("sha256").update(readFileSync("src/cartography/water/network.json")).digest("hex"),
  mode: "Chromium /, real S4 parameterized field sampled at t=0s; no W11",
  result: "PASS", ...observed,
  claimLimits: "Bounds do not imply ground coverage. Edge-cap probes are not surveyed terrain. No seam, new hydrology or player traversal asserted."
},null,2));
