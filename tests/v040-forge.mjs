// The two historical branches called different actions "export". Exercise
// the real combined CLI via clean scratch directories, no repository writes.
import { run, example } from "../tools/forge.mjs";
import { verify, checkOutput } from "../tools/forge-export.mjs";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, symlinkSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const temp = mkdtempSync(join(tmpdir(), "windstars-v040-forge-"));
const edited = join(temp, "edited.json");
const review = join(temp, "fresh");
const tour = "studio/examples/jade-tour.json";
const actions = "studio/examples/jade-edit.json";
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
await assert.rejects(() => run(["produce", example, temp]), /produce/);
await assert.rejects(() => run(["build", example, tour, temp]), /参数过多/);
await assert.rejects(() => run(["export", example, tour, review, "extra"]), /参数过多/);
await assert.rejects(() => run(["edit", example, actions]), /edit/);
for (const path of ["public/new", "dist", "src/sub", "node_modules/x", ".git/x", "android/new", "studio/..preview"]) {
  assert.throws(() => checkOutput(path), /受保护/);
}
if (process.platform !== "win32") {
  const alias = join(temp, "public-alias");
  symlinkSync(resolve("public"), alias, "dir");
  assert.throws(() => checkOutput(join(alias, "new")), /受保护/);
}
await assert.rejects(() => run(["export", example, temp]), /ENOENT/);
await run(["edit", example, actions, edited]);
await assert.rejects(() => run(["edit", example, actions, edited]), /EEXIST/);
assert.equal(read(edited).areas[0].objects.at(-1).id, "east-crate");
console.log("PASS protected paths, CLI arity, missing tickets and edit no-overwrite");
await run(["export", edited, tour, review]); // legacy fresh-review overload
const report = read(join(review, "review.json"));
assert.equal(report.kind, "studio-core-review");
assert.equal(report.summary[0].models, 83);
assert(report.verified.frames > 0 && report.verified.saves > 0);
assert(report.models.length > 0 && report.bytes > 0);
assert(!existsSync(join(review, "web")));
assert(!existsSync(join(review, "delivery.json")));
await assert.rejects(() => verify(edited, review), /ENOENT/);
await assert.rejects(() => run(["produce", edited, tour, review]), /新目录/);
console.log("PASS fresh 83-instance review includes E09 delta, cannot impersonate accepted core; explicit produce refuses existing folder");
