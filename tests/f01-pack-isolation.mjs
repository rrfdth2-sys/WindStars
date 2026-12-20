import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps } from "./browser.mjs";
import { INN, HARBOR, INN_ID, HARBOR_ID, INN_REGION, HARBOR_DAWN, HARBOR_DUSK,
  menu, row, install, travel, walk, state, confirmReload, nearPosition, sameProgress } from "./f01-ui.mjs";

// Cross-pack regression: existing tests already cover the single-pack upgrade path.
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/"); await ready(page);
  const setEqual = (actual, expected, label) => {
    assert.equal(new Set(actual).size, actual.length, `${label}: duplicate IDs`);
    assert.deepEqual([...actual].sort(), [...expected].sort(), label);
  };
  const checkRegistry = (s, expected) => {
    const regions = expected.flatMap(id => id === INN_ID ? [INN_REGION] : [HARBOR_DAWN, HARBOR_DUSK]);
    setEqual(s.packs, expected.map(id => `${id}@${id === INN_ID ? "0.3.1" : "0.3.2"}`), "active packs");
    setEqual(s.saved.enabled, s.packs, "persisted active packs");
    setEqual(s.places.map(p => p.region), regions, "places");
    setEqual(s.points, regions.map(id => `${id}.entry`), "travel points");
    setEqual(s.origins.filter(id => [INN_REGION, HARBOR_DAWN, HARBOR_DUSK].includes(id)), regions, "world origins");
    for (const p of s.places) assert.equal(p.pack, p.region === INN_REGION ? INN_ID : HARBOR_ID);
  };
  const remove = async id => {
    await menu(page);
    await row(page, id).locator('[data-action="remove"]').tap();
    await confirmReload(page);
    await steps(page, 60);
    const s = await state(page);
    assert.equal(await row(page, id).count(), 0, "removed pack no longer has management entry");
    return s;
  };
  const collectDawn = async () => {
    await travel(page, HARBOR_ID, 0);
    const arrival = await state(page);
    assert.equal(arrival.region, HARBOR_DAWN);
    await page.keyboard.down("w");
    try { await steps(page, 65); } finally { await page.keyboard.up("w"); }
    await steps(page, 25);
    return state(page);
  };
  const checkDawnReward = s => {
    const id = `${HARBOR_DAWN}.beacon`;
    assert.equal(s.saved.quests.filter(q => q === id).length, 1);
    assert.equal(s.saved.items.filter(q => q === `${id}.reward`).length, 1);
    if (s.packs.some(p => p.startsWith(`${HARBOR_ID}@`)))
      assert.equal(s.places.find(p => p.region === HARBOR_DAWN)?.gemVisible, false, "collected gem must stay hidden");
  };
  checkRegistry(await state(page), []);
  await install(page, HARBOR);
  const harborOnly = await collectDawn();
  checkRegistry(harborOnly, [HARBOR_ID]); checkDawnReward(harborOnly);
  await install(page, INN); await steps(page, 60);
  const both = await state(page);
  checkRegistry(both, [HARBOR_ID, INN_ID]); checkDawnReward(both);
  nearPosition(both.position, harborOnly.position, "adding inn while on harbor");
  sameProgress(both.saved, harborOnly.saved, "adding inn");
  assert(both.colliders > harborOnly.colliders, "inn must add collision geometry");

  // Cancellation should not mutate live state, including the independent pack.
  await menu(page);
  await row(page, INN_ID).locator('[data-action="remove"]').tap();
  await page.waitForSelector('[data-action="cancel"]');
  await page.tap('[data-action="cancel"]');
  assert.equal(await page.locator("#packStatus").textContent(), "未变更");
  const cancelled = await state(page);
  checkRegistry(cancelled, [HARBOR_ID, INN_ID]);
  sameProgress(cancelled.saved, both.saved, "cancel uninstall");
  nearPosition(cancelled.position, both.position, "cancel uninstall");
  assert.equal(cancelled.colliders, both.colliders);
  console.log("PASS F01-04 cancel removal leaves both packs unchanged");

  // Remove and reinstall an unrelated pack while remaining on the occupied terrace.
  const removed = await remove(INN_ID);
  checkRegistry(removed, [HARBOR_ID]); checkDawnReward(removed);
  assert.equal(removed.region, HARBOR_DAWN);
  nearPosition(removed.position, both.position, "uninstall unrelated inn");
  assert.equal(removed.colliders, harborOnly.colliders, "inn colliders fully removed at same location");
  sameProgress(removed.saved, both.saved, "uninstall inn");
  await install(page, INN); await steps(page, 60);
  const restored = await state(page);
  checkRegistry(restored, [HARBOR_ID, INN_ID]); checkDawnReward(restored);
  nearPosition(restored.position, both.position, "reinstall inn");
  assert.equal(restored.colliders, both.colliders, "reinstall creates exactly original collision count");
  sameProgress(restored.saved, both.saved, "reinstall inn");
  console.log("PASS F01-04 inn removal and reinstallation isolate harbor");

  // Reverse direction: remove the harbor while standing on a safe inn floor.
  await travel(page, INN_ID);
  // Follow the already-established doorway route; avoid testing a terrain location outside the inn region.
  await walk(page, "w", "z", 97);
  await page.tap("#F"); await steps(page, 43);
  await walk(page, "w", "z", 93.4);
  const onInn = await state(page);
  assert.equal(onInn.region, INN_REGION);
  assert(onInn.site.includes("一层"));
  const innOnly = await remove(HARBOR_ID);
  checkRegistry(innOnly, [INN_ID]); checkDawnReward(innOnly);
  assert.equal(innOnly.region, INN_REGION);
  nearPosition(innOnly.position, onInn.position, "uninstall unrelated harbor");
  assert(innOnly.colliders < onInn.colliders, "harbor collision geometry must disappear");
  sameProgress(innOnly.saved, onInn.saved, "uninstall harbor");
  await install(page, HARBOR); await steps(page, 60);
  const again = await state(page);
  checkRegistry(again, [INN_ID, HARBOR_ID]); checkDawnReward(again);
  nearPosition(again.position, onInn.position, "reinstall harbor while on inn floor");
  assert.equal(again.colliders, onInn.colliders, "harbor reinstallation must not leak colliders");
  sameProgress(again.saved, onInn.saved, "reinstall harbor");
  const revisited = await collectDawn();
  checkDawnReward(revisited);
  sameProgress(revisited.saved, onInn.saved, "revisit already collected reward");
  console.log("PASS F01-04 harbor removal, reinstallation and reward revisit");
});
console.log("PASS F01-04 all pack isolation regressions");
