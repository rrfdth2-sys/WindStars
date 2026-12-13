import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: process.env.WS_BROWSER_SANDBOX ? [] : ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    offline: true,
  });
  await page.setContent(readFileSync(process.argv[2], "utf8"));
  const figures = page.locator("figure");
  assert.equal(await figures.count(), 9);
  const images = await page
    .locator("img")
    .evaluateAll((imgs) =>
      imgs.map((img) => [img.naturalWidth, img.naturalHeight]),
    );
  assert.deepEqual(images, Array(18).fill([960, 540]));
  for (const cut of [0, 100, 50]) {
    await page
      .locator('[data-cut="' + cut + '"]')
      .first()
      .tap();
    assert.equal(
      await figures.first().evaluate((f) => f.style.getPropertyValue("--x")),
      cut + "%",
    );
  }
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "PASS offline gallery, 18 canvas PNGs, touch comparison controls and 390px viewport",
  );
} finally {
  await browser.close();
}
