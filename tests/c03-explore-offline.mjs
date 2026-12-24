// A black-box check of the packaged field build. No debug objects or Vite
// server. Query the live UI and the isolated v2 slot across an actual reload.
import assert from "node:assert/strict";

export async function exploreOffline(page, out, revision) {
  const slot = "windstars.c03-explore.windstars.save.2";
  const tap = (selector) => page.locator(selector).tap({ timeout: 90000 });
  const shot = (name) =>
    page.screenshot({ path: out + "/" + name + ".png", timeout: 90000 });
  const waitFor = async (selector, text) =>
    page.waitForFunction(
      ([selector, text]) =>
        document.querySelector(selector)?.textContent.includes(text),
      [selector, text],
      { timeout: 210000 },
    );
  const saved = () =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), slot);
  const advance = (n) =>
    page.evaluate(async (n) => {
      for (let i = 0; i < n; i++)
        await new Promise((resolve) => requestAnimationFrame(resolve));
    }, n);
  const cdp = await page.context().newCDPSession(page);
  const hold = async (id, n) => {
    const b = await page.locator(id).boundingBox();
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ id: 1, x: b.x + b.width / 2, y: b.y + b.height / 2 }],
    });
    try {
      await advance(n);
    } finally {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }
  };
  async function pick(key) {
    await tap("#field-open");
    await tap('[data-spawn="' + key + '"]');
    assert(!(await page.locator("#field-lab").isVisible()));
  }
  assert.equal(await page.locator("#home,#climb-trial,#loading").count(), 0);
  assert(await page.locator("#map").isVisible());
  await waitFor("#en", "L0");
  await shot("play");
  console.log("PASS packaged meadow", await page.locator("#name").innerText());
  await tap("#settings");
  await waitFor("#installed-build", "0.4.0-R" + revision + " · B24");
  console.log(
    "PASS package identity",
    await page.locator("#installed-build").textContent(),
  );
  await tap("#close");
  await tap("#field-open");
  assert((await page.locator("#field-list button").count()) === 16);
  assert.equal(
    await page.locator("#field-lab header small").innerText(),
    "R" + revision,
  );
  await shot("selector");
  await tap("#field-refill");
  await tap("#field-close");
  await tap("#R");
  await waitFor("#en", "飞行");
  await hold("#jump", 14);
  await shot("powered");
  await tap("#R");
  await waitFor("#en", "滑翔");
  await waitFor("#jump", "收翼");
  await shot("glide");
  await tap("#jump");
  await waitFor("#jump", "跃");
  console.log("PASS packaged multi-state flight, glide and fold");
  for (const [key, layer] of [
    ["village", "L0"],
    ["prism", "L-1"],
    ["river", "L-2"],
    ["lift", "L+1"],
    ["garden", "L+2"],
  ]) {
    await pick(key);
    await waitFor("#en", layer);
    await advance(3);
    assert((await page.locator("#en").innerText()).startsWith(layer));
    await shot(key);
    console.log(
      "PASS packaged destination",
      key,
      await page.locator("#en").innerText(),
    );
  }
  await tap("#map");
  await page.waitForSelector("#layerNav", { timeout: 90000 });
  await shot("atlas");
  await tap("#close");
  // Same lifecycle event as switching out of a WebView. The next navigation
  // boots the actual embedded entry point without any test fixture.
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  const before = (await saved()).position;
  assert.equal(before.layer, "L+2");
  await page.reload({ waitUntil: "domcontentloaded", timeout: 240000 });
  await page.waitForFunction(() => document.body.dataset.ready === "1", null, {
    timeout: 300000,
  });
  await waitFor("#en", "L+2");
  const after = (await saved()).position;
  assert.equal(after.region, before.region);
  assert.equal(after.layer, "L+2");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("windstars.save.2")),
    "unrelated",
  );
  await shot("reload");
  console.log("PASS map and isolated cold page restore", after);
}
