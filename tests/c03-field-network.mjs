// Reuse the entire S2-X keyboard pilot on the *cooked* exploration build.
// Every transition is in the same world instance. The lab selector is idle.
import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";
import { transport } from "./network-stages.mjs";
process.env.VITE_C03_WORLD = "1";
await withBrowser(
  async (page) => {
    await transport(page, "full", {
      prefix: "field-r23-",
      millReturn: [
        [-29, 90],
        [-19, 100],
      ],
    });
    const audit = await page.evaluate(async () => {
      const { districts } = await import("/src/cartography/active.ts");
      return {
        loaded: districts.map((d) => d.id),
        sword: debug.game.courtSkills,
        field: !!document.getElementById("field-open"),
        destinations: document.querySelectorAll("#field-list button").length,
        training: !!document.getElementById("home"),
        freeEnergy: document
          .querySelector("#field-refill")
          ?.getAttribute("aria-pressed"),
      };
    });
    assert.deepEqual(audit.loaded, [
      "jade-valley",
      "windstars-underground-review",
    ]);
    assert(
      audit.field &&
        audit.sword &&
        !audit.training &&
        audit.destinations === 16,
    );
    assert.equal(audit.freeEnergy, "false");
    console.log("PASS full map with normal energy and real skill set", audit);
  },
  { viewport: { width: 960, height: 540 } },
);
