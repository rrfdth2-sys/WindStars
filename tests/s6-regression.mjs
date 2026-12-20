import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";
import { transport } from "./network-stages.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest } from "../tools/forge.mjs";
const districts = JSON.parse(readFileSync(process.argv[2]));
const { ground } = await loadForge("/src/land.ts");
const initial = {
  districts,
  id: districts.find((d) => d.caveStudy).id,
  start: [0, ground(0, 115), 115, "L0"],
  weather: 0,
  hour: 10.5,
};
console.log("Activated full network trial", initial.id, digest(districts));
await withBrowser(async (page) => {
  page.setDefaultTimeout(180000);
  await page.addInitScript((data) => {
    sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(data));
    localStorage.setItem("windstars.save.2", "guard-original");
  }, initial);
  await transport(page, "full", { url: "/?studio=2", prefix: "s6-live-" });
  const result = await page.evaluate(() => ({
    visible: !!debug.scene.getObjectByName("network/geology"),
    guard: localStorage.getItem("windstars.save.2"),
    sections: pilot.state().layers,
    steps: pilot.state().frames,
    swim: pilot.state().swimFrames,
  }));
  console.log(result);
  assert(
    result.visible && result.guard === "guard-original" && result.swim > 0,
  );
  assert.deepEqual(
    [...new Set(result.sections)].sort(),
    ["L0", "L-1", "L-2", "L+1", "L+2"].sort(),
  );
  console.log(
    "PASS full five-layer traverse with optional cave overlay and isolated saves",
  );
});
