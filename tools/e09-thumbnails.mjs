import { writeFileSync } from "node:fs";
import { catalog } from "../src/resources/registry.ts";
import { inStudio } from "./e09-browser.mjs";
await inStudio(async (page) => {
  const thumbnails = {};
  for (let i = 0; i < catalog.length; i += 12) {
    const group = await page.evaluate(
      (i) => window.fixture.thumbnails(i, i + 12),
      i,
    );
    Object.assign(thumbnails, group);
    console.log("E09", Object.keys(thumbnails).length, "/", catalog.length);
  }
  for (const a of catalog)
    if (!thumbnails[a.id]?.startsWith("data:image/webp;base64,"))
      throw Error("missing " + a.id);
  writeFileSync(
    "src/resources/e09-thumbnails.json",
    JSON.stringify(thumbnails) + "\n",
  );
});
