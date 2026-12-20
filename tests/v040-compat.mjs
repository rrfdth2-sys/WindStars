// Actual Build 10 bytes and a test-only bridge save captured from its browser UI.
// The static fixture never contains any real player data.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  inspect,
  registry,
  CORE,
  CONTENT_ABI,
  satisfies,
  BASE,
} from "../src/core/protocol.ts";
import { withBrowser, manual, steps, ready } from "./browser.mjs";
import {
  menu,
  install,
  confirmReload,
  state,
  nearPosition,
  sameProgress,
} from "./f01-ui.mjs";
assert.equal(CORE, "0.4.0");
assert.equal(CONTENT_ABI, "0.3.5");
assert(!satisfies(CORE, "^0.3.0"), "generic semver was broadened");
const sums = readFileSync("tests/fixtures/v040/Build10-SHA256SUMS.txt", "utf8")
  .trim()
  .split("\n");
for (const row of sums) {
  const [sha, path] = row.split("  ");
  assert.equal(
    createHash("sha256").update(readFileSync(path)).digest("hex"),
    sha,
  );
}
const packs = await Promise.all(
  sums.slice(0, 5).map(async (row) => {
    const raw = readFileSync(row.split("  ")[1], "utf8"),
      p = await inspect(raw);
    assert.equal(p.raw, raw);
    assert.equal(p.hash, row.slice(0, 64));
    return p;
  }),
);
const [aurora, harbor, update, inn, moon] = packs;
for (const x of [harbor, update]) {
  const accepted = registry([aurora, moon, x, inn]);
  assert.equal(accepted.length, 4);
  console.log(
    "PASS genuine original bytes",
    accepted
      .map((p) => p.manifest.packId + "@" + p.manifest.version)
      .join(", "),
  );
}
const mutate = (fn) => {
  const archive = JSON.parse(inn.raw),
    m = archive["manifest.json"];
  fn(m, archive);
  return JSON.stringify(archive);
};
for (const exact of ["0.3.5", "^0.3.0", ">=0.3.1 <0.4.0"]) {
  const data = mutate((m) => {
    m.requiresCore = exact;
    m.requires.find((x) => x.packId === BASE).versionRange = exact;
  });
  assert.equal(registry([await inspect(data)]).length, 1);
}
const invalid = [];
for (const bad of [
  "0.3.4",
  "0.4.0",
  ">=0.4.0 <0.5.0",
  "^0.3.6",
  "*",
  ">=0.3.0 <9.0.0 || 0.4.0",
  "^0.3.0\n",
]) {
  invalid.push(
    mutate((m) => (m.requiresCore = bad)),
    mutate(
      (m) => (m.requires.find((x) => x.packId === BASE).versionRange = bad),
    ),
  );
}
invalid.push(
  mutate((m) => (m.saveMigration.mode = "script")),
  mutate((_, a) => (a["code.js"] = "not a supported file")),
  mutate((m) => (m.files[0].sha256 = "0".repeat(64))),
  mutate((m) => (m.protocolVersion = 2)),
  mutate((m) => (m.requires = [])),
);
for (const raw of invalid) await assert.rejects(() => inspect(raw));
const bypass = structuredClone(inn);
bypass.manifest.requires[0].versionRange = "0.4.0";
assert.throws(() => registry([bypass]), /依赖不满足/);
console.log(
  "PASS exact ABI, unchanged generic semver, registry independent BASE guard and",
  invalid.length,
  "rejections",
);
const envelope = JSON.parse(readFileSync("updates/index.json"));
assert.equal(envelope.catalog.releases.length, 5);
const fixture = "tests/fixtures/v040/Build10-aurora.json";
const saved = JSON.parse(JSON.parse(readFileSync(fixture)).payload);
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/__blank");
  const releases = envelope.catalog.releases;
  const filtered = structuredClone(envelope);
  filtered.catalog.releases[0].requiresCore = "^0.4.0";
  filtered.catalog.releases[1].requires.find(
    (r) => r.packId === BASE,
  ).versionRange = "^0.4.0";
  for (const [name, payload] of [
    ["all", envelope],
    ["supported", filtered],
  ]) {
    await page.route("**/fixture-" + name + ".json", (route) =>
      route.fulfill({ json: payload }),
    );
    const visible = await page.evaluate(async (name) => {
      const { catalog } = await import("/src/core/remote.ts");
      return (
        await catalog(location.origin + "/fixture-" + name + ".json", "")
      ).items.map((p) => p.url);
    }, name);
    assert.deepEqual(
      visible,
      releases.slice(name === "all" ? 0 : 2).map((p) => p.url),
    );
  }
  console.log(
    "PASS real catalog header and BASE filter: stock 5/5; after two incompatible declarations 3/5",
  );
  await page.goto("/");
  await ready(page);
  await install(page, "updates/windstars.moon-spire-0.3.1.wind.json");
  await install(page, "updates/windstars.aurora-garden-0.3.4.wind.json");
  await menu(page);
  await page.setInputFiles("#saveFile", fixture);
  await confirmReload(page);
  await steps(page, 35);
  const live = await state(page);
  assert.equal(live.layer, "L+2");
  assert.equal(live.region, saved.position.region);
  nearPosition(
    live.position,
    [119.99458312988281, 110.89318145751953, -131.99594116210938],
    "Build 10 bridge",
  );
  sameProgress(live.saved, saved, "Build 10");
  assert.deepEqual([...live.packs].sort(), saved.enabled.slice().sort());
  assert.deepEqual(live.saved.visits, saved.visits);
  const result = await page.evaluate(
    async ({ invalid, good }) => {
      const { packs, book } = debug;
      const snapshot = () =>
        JSON.stringify([packs.head, book.data, { ...localStorage }]);
      const before = snapshot();
      let n = 0;
      for (const raw of invalid)
        try {
          await packs.prepare(raw);
        } catch {
          n++;
        }
      if (n !== invalid.length || snapshot() !== before)
        throw Error("bad archives changed installed data");
      const plan = await packs.prepare(good);
      let closed = false;
      packs.writable = false;
      try {
        await packs.commit(plan);
      } catch {
        closed = true;
      }
      if (!closed || snapshot() !== before)
        throw Error("closed store accepted an update");
      return { rejections: n, readOnly: closed, unchanged: true };
    },
    { invalid, good: inn.raw },
  );
  console.log(
    "PASS UI Build10 save file → west bridge, original regions and rewards retained",
    live.position,
    JSON.stringify(result),
  );
});
