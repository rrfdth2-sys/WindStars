// Pin the exact, audited Web experiment before any local, black-box replay.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
export const hash = (x) => createHash("sha256").update(x).digest("hex");
export const read = (file) => {
  const target = resolve(file);
  assert.equal(realpathSync(target), target, "linked input");
  assert(lstatSync(target).isFile());
  return readFileSync(target);
};
export const json = (f) => JSON.parse(read(f));
export const proof = (commit, p) =>
  JSON.parse(execFileSync("git", ["show", commit + ":" + p]));
export function verifyReview(run) {
  assert(/^[a-z][a-z0-9-]{1,31}$/.test(run ?? ""));
  const root = resolve(".studio-build/b25-review", run);
  assert.equal(realpathSync(root), root);
  const build = json(join(root, "build.json"));
  const pin = "checks/b25/f05a-build.json";
  assert.equal(
    hash(read(pin)),
    "3a354f56c86b9acb8f0e78445270c03925b63ace59e9714e47502e864c85b79d",
  );
  const screened = json(pin);
  for (const key of Object.keys(screened).filter(
    (k) => !["webBuildMs", "totalPrepMs"].includes(k),
  ))
    assert.deepEqual(build[key], screened[key], "unreviewed " + key);
  const identity = proof(build.control, "checks/b25/identity.json");
  const { versionName, versionCode } = identity.probe;
  const oldRoot = join(root, ".studio-build/b24/assets");
  const local = join(root, ".studio-build/f/production/joint");
  const newRoot = join(local, "web");
  function physical(dir) {
    assert.equal(realpathSync(dir), dir);
    const rows = readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((d) => {
        assert(d.isFile() || d.isDirectory());
        return d.isFile();
      })
      .map((d) => {
        const f = join(d.parentPath, d.name),
          b = read(f);
        return {
          name: f.slice(dir.length + 1),
          bytes: b.length,
          sha256: hash(b),
        };
      })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    return {
      sha256: hash(JSON.stringify(rows)),
      bytes: rows.reduce((v, r) => v + r.bytes, 0),
      files: rows.length,
    };
  }
  const measuredB24 = physical(oldRoot);
  assert.equal(
    measuredB24.sha256,
    "333044b15029117fec69b6c70105e8c13a14bfa95bee08e2cbeb1707f6657bd8",
  );
  assert.deepEqual(physical(newRoot), build.web);

  const summary = json(join(local, "summary.json"));
  const original = proof(
    build.upstream,
    "checks/v01-f/private/unsigned-web.json",
  );
  assert.deepEqual(summary, { ...original, web: build.web });
  const inventory = json(join(local, "inventory.json"));
  assert.equal(hash(JSON.stringify(inventory)), build.web.sha256);
  return {
    root,
    local,
    oldRoot,
    measuredB24,
    newRoot,
    build,
    inventory,
    summary,
    identity,
    versionName,
    versionCode,
  };
}
// WorldCore.locate subtracts regional origins: meadow saves are site-local,
// the network uses world coordinates. Use the frozen Forge survey as a
// cross-check rather than comparing these two native Z values directly.
export function surveyZ(build) {
  const path = "checks/v01-f/";
  const seed = proof(build.upstream, path + "private/seam.json").runs[0]
    .position;
  const survey = proof(build.upstream, path + "lots/settlement.json");
  const origin = survey.stops.find((r) => r.tag === "old B24 start");
  assert.equal(
    survey.pair,
    proof(build.upstream, path + "private/unsigned-web.json").extension,
  );
  assert(
    origin.grounded &&
      origin.region === seed.region &&
      origin.layer === seed.layer &&
      origin.xyz[0] === seed.xyz[0],
  );
  const offset = origin.xyz[2] - seed.xyz[2];
  assert(Math.abs(offset - 115) < 1e-9, "old meadow origin");
  const worldZ = (p) => {
    assert(
      p.region === origin.region ||
        p.region === "windstars.base.network.creekwind",
      "unknown coordinate frame",
    );
    return p.xyz[2] + (p.region === origin.region ? offset : 0);
  };
  return { worldZ, reference: origin.xyz[2], offset, seed };
}
