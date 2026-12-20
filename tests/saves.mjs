import { withBrowser } from "./browser.mjs";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const results = await page.evaluate(async () => {
    const { SaveBook, ORIGINAL, OLD, SLOT, decodeSave, legacyView, record } =
      await import("/src/core/save.ts");
    let messages = [];
    function check(value, label) {
      if (!value) throw Error(label);
      messages.push("PASS " + label);
    }
    const old = JSON.stringify({
      open: [0, 1, 3, 3, 5],
      found: [13, 11, 11, 29],
    });
    localStorage.setItem(OLD, old);
    const book = new SaveBook(localStorage);
    check(
      localStorage.getItem(ORIGINAL) === old &&
        localStorage.getItem(OLD) === old,
      "old bytes backed up before v2 migration",
    );
    const { open, found } = legacyView(book.data);
    check(
      open.join() === "0,1,3,5" && found.join() === "13,11,29",
      "stable v1 numbering and deduplication",
    );
    const snap = JSON.stringify(book.data);
    const another = new SaveBook(localStorage);
    check(JSON.stringify(another.data) === snap, "repeat launch is idempotent");
    record(book.data.quests, "windstars.cloudridge-inn.west.beacon");
    record(book.data.quests, "windstars.cloudridge-inn.west.beacon");
    book.data.position = {
      region: "windstars.cloudridge-inn.west",
      layer: "L0",
      xyz: [0, 3.6, -2],
      yaw: 0,
    };
    check(
      book.persist() && !another.persist(),
      "stale tab cannot overwrite active progress",
    );
    const exported = await book.export(),
      imported = await decodeSave(exported);
    check(
      imported.quests.length === 1 && imported.position.xyz[1] === 3.6,
      "export import roundtrip",
    );
    check(
      await decodeSave(exported.replace("west", "east")).then(
        () => false,
        () => true,
      ),
      "tampered backup rejected",
    );
    book.restore(await decodeSave(old));
    const after = new SaveBook(localStorage);
    check(
      !book.persist() && after.data.quests.length === 0 && after.hasBackup(),
      "explicit import preserves previous save",
    );
    const prior = await decodeSave(await after.export(true));
    check(prior.quests.length === 1, "export prior snapshot");
    localStorage.setItem(SLOT, "broken");
    const invalid = new SaveBook(localStorage);
    check(
      !invalid.persist() && localStorage.getItem(SLOT) === "broken",
      "invalid save protected from overwrite",
    );
    return messages;
  });
  console.log(results.join("\n"));
});
