import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
import { produce } from "../tools/production.mjs";
import doc from "../studio/examples/jade-valley.json" with { type: "json" };
import request from "../studio/examples/jade-edit.json" with { type: "json" };
const { edit } = await loadForge("/studio/forge/edit.ts");
const { compile, history } = await loadForge();
const run = (p, ...actions) => edit(p, request.area, actions);
const p = run(doc, ...request.actions),
  b = compile(p);
assert(b.ok);
assert.equal(b.summary[0].models, 83);
const ids = ["east-crate", "east-flowers-1"];
const locked = run(p, { op: "lock", ids });
const move = { op: "move", ids, dx: 1, dz: 0 };
assert.throws(() => run(locked, move), /解锁/);
const regen = run(locked, { op: "regenerate", id: "east-flowers" });
assert.deepEqual(regen.areas[0].objects, locked.areas[0].objects);
const moved = run(regen, { op: "unlock", ids }, move);
assert.equal(moved.areas[0].objects[0].at[0], 213);
const h = history(moved);
h.apply((next) => Object.assign(next, run(next, { op: "delete", ids })));
assert(!compile(h.value).results[0].selected.some((o) => ids.includes(o.id)));
assert.deepEqual(h.undo(), moved);
assert.equal(h.redo().areas[0].removed.length, 2);
const bad = run(p, { ...move, ids: ["east-crate"], dx: -102 });
assert(compile(bad).findings.some((f) => f.code === "SPAWN"));
await assert.rejects(produce(bad, {}, null), /SPAWN/);
const gap = run(doc, {
  op: "add",
  list: "ways",
  value: {
    id: "gap",
    title: "断路",
    kind: "path",
    nodes: [
      [210, 8, 190, "L0"],
      [215, 8, 190, "L0"],
    ],
    width: 2,
  },
});
assert(
  compile(gap).findings.some((f) => f.code === "ROAD_GAP" && f.item === "gap"),
);
assert(!b.findings.some((f) => f.code === "ROAD_GAP"));
console.log(
  "PASS 83 instances, lock, regeneration, move, delete, undo/redo, spawn/export rejection, disconnected road",
);
