import test from "node:test";
import assert from "node:assert/strict";
import { baseSites, baseStars, baseIslands } from "../src/world/base.ts";
import { WorldCore, chunksAround } from "../src/world/core.ts";
import { height, area, sites, islands } from "../src/land.ts";

test("V0.2 site numbers, island floors and star coordinates survive extraction", () => {
  const legacy = [
    [0, 115],
    [-15, 72],
    [34, -10],
    [130, -142],
    [-144, -12],
    [38, 86],
    [107, 26 + 12 * Math.sin(39 * 0.043) + 5 * Math.sin(107 * 0.094)],
  ];
  const late = [
    [-27, 83],
    [20, 108],
    [72, 117],
    [-124, -17],
    [-153, 1],
    [-182, 18],
    [108, -109],
    [128, -134],
    [145, -155],
    [28, -9, 36],
    [39, -15, 36],
    [67, -34, 48],
    [12, 1, 28],
    [-72, -86, 40],
  ];
  assert.equal(baseSites.length, 7);
  assert.equal(baseStars.length, 30);
  assert.equal(baseIslands.length, 6);
  for (const [index, [x, z]] of legacy.entries()) {
    const site = baseSites.find((s) => s.legacy === index);
    assert.equal(sites[index][0], site.name);
    assert(Math.hypot(site.x - x, site.z - z) < 1e-10);
    assert.equal(area(x, z, site.y ?? height(x, z)), index);
  }
  assert.deepEqual(islands[0], [34, -10, 36, 15]);
  const stars = new Map(baseStars.map((s) => [s.legacy, s]));
  for (let i = 0; i < 30; i++) {
    const { x, z, y } = stars.get(i);
    const expected =
      i === 0
        ? [-4.95 + 3 * Math.sin(-1.35), 106]
        : i < 16
          ? [89 * Math.cos((i * Math.PI) / 8), 87 * Math.sin((i * Math.PI) / 8)]
          : late[i - 16];
    assert(Math.hypot(x - expected[0], z - expected[1]) < 1e-10);
    assert.equal(y, expected[2]);
  }
  assert.equal(
    new Set([...baseSites, ...baseStars, ...baseIslands].map((o) => o.id)).size,
    43,
  );
});

test("world positions use metres and explicit region and layer, including shared XZ", () => {
  const world = new WorldCore();
  const ground = world.locate({ x: 34, y: 0, z: -10 });
  const sky = world.locate({ x: 34, y: 36, z: -10 });
  assert.equal(ground.layer, "L0");
  assert.equal(sky.layer, "L+2");
  assert.deepEqual(world.resolve(sky), { x: 34, y: 36, z: -10 });
  assert.equal(world.resolve({ ...sky, layer: "L0" }), undefined);
  assert.equal(world.resolve({ ...sky, regionId: "lost.place" }), undefined);
  assert.equal(world.resolve({ ...sky, local: [0, Infinity, 0] }), undefined);
  assert.equal(world.resolve({ ...sky, local: [1000, 0, 0] }), undefined);
});

test("additional regions require unique IDs and can be removed without changing the base", () => {
  const room = {
    id: "ridge.inn",
    name: "驿站",
    layer: "L0",
    origin: [10, 16, 110],
    bounds: [-5, -1, -5, 5, 9, 5],
  };
  const world = new WorldCore([room]);
  const pos = world.locate({ x: 11, y: 20, z: 108 });
  assert.deepEqual(pos, { regionId: room.id, layer: "L0", local: [1, 4, -2] });
  assert.equal(new WorldCore().resolve(pos), undefined);
  assert.throws(() => new WorldCore([room, room]));
  assert.throws(() => new WorldCore([{ ...room, id: baseStars[0].id }]));
  assert.throws(() => new WorldCore([{ ...room, bounds: [1, 0, 0, 0, 1, 1] }]));
});

test("shared chunk boundaries use floor on the negative axis and match the nine Rapier tiles", () => {
  const a = chunksAround(-0.1, 32);
  const b = chunksAround(0, 32);
  assert.equal(a.size, 9);
  assert(a.has("-2,0") && !a.has("1,0"));
  assert.equal([...a.keys()].filter((k) => b.has(k)).length, 6);
  assert.deepEqual(a.get("-1,1"), [-32, 32]);
});
