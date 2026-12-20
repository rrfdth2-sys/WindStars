import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { withBrowser, manual, ready, steps } from "./browser.mjs";
import { INN, INN_ID, INN_REGION, menu, install, travel, walk, state,
  reloadAndReady, confirmReload, nearPosition, sameProgress } from "./f01-ui.mjs";

// Setup follows the established real-keyboard route, but the assertions below
// target repeated reload drift and actual backup import, not first ascent.
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/"); await ready(page);
  await install(page, INN);
  await travel(page, INN_ID);
  await walk(page, "w", "z", 97);
  await page.tap("#F"); await steps(page, 43);
  await walk(page, "w", "z", 93.4);
  await walk(page, "d", "x", 20.68);
  await walk(page, "w", "z", 85.61);
  await walk(page, "a", "x", 15.1);
  await page.tap("#F"); await steps(page, 48);

  const exportSave = async () => {
    await menu(page);
    const pending = page.waitForEvent("download", { timeout: 60000 });
    await page.tap("#exportSave");
    const download = await pending;
    const raw = await readFile(await download.path());
    const envelope = JSON.parse(raw.toString("utf8"));
    assert.equal(envelope.kind, "windstars-save");
    assert.equal(createHash("sha256").update(envelope.payload, "utf8").digest("hex"), envelope.sha256);
    return { raw, payload: JSON.parse(envelope.payload) };
  };
  const backup = await exportSave();
  const initial = await state(page);
  const quest = `${INN_REGION}.beacon`;
  assert(initial.site.includes("二层"));
  assert.equal(initial.region, INN_REGION);
  assert.equal(backup.payload.position.region, INN_REGION);
  assert.equal(backup.payload.position.layer, initial.layer);
  assert.equal(backup.payload.position.layer, "L0", "inn has two floors within ground-level region L0");
  assert(Math.abs(backup.payload.position.xyz[1] - 3.6) <= 0.06);
  assert(backup.payload.quests.includes(quest));
  assert(backup.payload.items.includes(`${quest}.reward`));
  assert(backup.payload.visits.includes(`${INN_REGION}.loft`));
  const verify = async (label) => {
    await steps(page, 60);
    const currentBackup = await exportSave();
    const s = await state(page);
    console.log(label, JSON.stringify({ position: s.position, saved: currentBackup.payload.position }));
    assert(s.site.includes("二层"), `${label}: wrong floor`);
    assert.equal(s.region, INN_REGION);
    assert.equal(s.layer, initial.layer);
    nearPosition(s.position, initial.position, label);
    assert.equal(currentBackup.payload.position.region, INN_REGION);
    assert.equal(currentBackup.payload.position.layer, backup.payload.position.layer);
    nearPosition(currentBackup.payload.position.xyz, backup.payload.position.xyz, `${label}: local save`);
    assert(Math.abs(currentBackup.payload.position.yaw - backup.payload.position.yaw) <= 1e-6, `${label}: yaw drift`);
    sameProgress(currentBackup.payload, backup.payload, label);
    assert.deepEqual([...currentBackup.payload.visits].sort(), [...backup.payload.visits].sort());
    assert.deepEqual(s.packs, initial.packs);
    assert.equal(s.places.find(p => p.region === INN_REGION)?.gemVisible, false);
    console.log(`PASS ${label}`);
  };
  for (let i = 1; i <= 5; i++) {
    await reloadAndReady(page, () => page.reload());
    await verify(`F01-03 reload ${i}`);
  }

  // Move away using the game's own travel UI before importing the real backup.
  await travel(page, INN_ID);
  const away = await state(page);
  assert(!away.site.includes("二层"), "import setup must leave the loft");
  assert(Math.abs(away.position[1] - initial.position[1]) > 2, "import setup must change height");
  await menu(page);
  await page.setInputFiles("#saveFile", { name: "f01-loft-backup.json",
    mimeType: "application/json", buffer: backup.raw });
  await confirmReload(page);
  await verify("F01-03 exported backup restores loft");
});
console.log("PASS F01-03 all loft save regressions");
