import { withBrowser } from "./browser.mjs";
import { readFileSync } from "node:fs";
const files = [
  "cloudridge-inn-0.3.1",
  "cloud-harbor-0.3.1",
  "cloud-harbor-0.3.2",
].map((name) =>
  readFileSync("updates/windstars." + name + ".wind.json", "utf8"),
);
await withBrowser(async (page, c) => {
  await page.goto("/__blank");
  await page.evaluate(async () => {
    window.create = (await import("/src/core/library.ts")).UpdateManager;
  });
  await c.setOffline(true);
  const passes = await page.evaluate(async ([inn, one, two]) => {
    const results = [];
    const expect = (value, label) => {
      if (!value) throw Error(label);
      results.push("PASS " + label);
    };
    const reload = () => new window.create().start();
    const a = await reload();
    const stale = await reload();
    const stalePlan = await stale.prepare(two);
    const plan = await a.prepare(inn);
    expect(
      (await reload()).live.length === 0,
      "inspection cannot modify enabled packs",
    );
    await a.commit(plan);
    const conflict = await stale.commit(stalePlan).then(
      () => false,
      () => true,
    );
    expect(conflict, "concurrent install rejected by generation");
    const fresh = await reload();
    expect(
      fresh.packs[0].manifest.name === "云岭驿站",
      "offline first launch reads immutable slot",
    );
    await fresh.confirm();
    const b = await reload();
    expect(
      !b.head.trial && b.live.length === 1,
      "offline restart after commit",
    );
    await b.commit(await b.prepare(one));
    const crashed = await reload();
    expect(
      crashed.head.trial.phase === "mounting",
      "unconfirmed phase journaled",
    );
    const recovery = await reload();
    expect(
      recovery.live.length === 1 && !!recovery.note,
      "interrupted launch rolls back",
    );
    await recovery.commit(await recovery.prepare(one));
    const fail = await reload();
    await fail.revert("simulated scene build failure");
    const old = await reload();
    expect(old.live.length === 1, "failed scene rolls back");
    const corrupt = await old.prepare(one);
    await old.commit(corrupt);
    const tx = old.store.db.transaction("objects", "readwrite");
    tx.objectStore("objects").put("truncated", corrupt.incoming.hash);
    await new Promise((resolve) => (tx.oncomplete = resolve));
    const stable = await reload();
    expect(
      stable.live.length === 1 && stable.packs[0].manifest.name === "云岭驿站",
      "corruption on disk rejects trial",
    );
    await stable.commit(await stable.prepare(one));
    const v1 = await reload();
    await v1.confirm();
    await v1.commit(await v1.prepare(two));
    const v2 = await reload();
    await v2.store.clean();
    await v2.confirm();
    expect(v2.regions.length === 3, "two packages coexist and update");
    await v2.commit(await v2.change("windstars.cloud-harbor", "back"));
    const previous = await reload();
    await previous.confirm();
    expect(
      previous.regions.length === 2,
      "old package remained available across clean",
    );
    expect(
      (await previous.store.clean()) === 1,
      "only unreferenced object removed",
    );
    await previous.commit(
      await previous.change("windstars.cloudridge-inn", "remove"),
    );
    const last = await reload();
    await last.confirm();
    expect(
      last.packs.length === 1 &&
        last.live[0] === "windstars.cloud-harbor@0.3.1",
      "uninstall leaves other namespace intact",
    );
    return results;
  }, files);
  console.log(passes.join("\n"));
});
