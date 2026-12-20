// Test selection and restoration against two actual game instances. Only
// synthetic game locations are constructed, never the player's real saves.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps } from "./browser.mjs";
import { digest } from "../tools/forge.mjs";
const districts = JSON.parse(readFileSync(process.argv[2]));
const d = districts.find((d) => d.caveStudy),
  old = districts.find((d) => !d.caveStudy);
const targets = d.caveStudy.beds.map((b) => b.target);
let survey;
for (const selected of [old, d])
  await withBrowser(async (page) => {
    await manual(page);
    await page.addInitScript(
      (payload) => {
        sessionStorage.setItem(
          "windstars.studio.trial.2",
          JSON.stringify(payload),
        );
        localStorage.setItem("windstars.save.2", "preserved-original");
      },
      { id: selected.id, districts, start: d.start, hour: 10.5, weather: 0 },
    );
    await page.goto("/?studio=2");
    await ready(page);
    await steps(page, 72);
    const result = await page.evaluate(
      async ({ targets, prior }) => {
        const { scene, phys, p, world } = debug;
        const { cells } = await import("/src/cartography/cells.ts");
        const { studies, districts } =
          await import("/src/cartography/active.ts");
        const shell = scene.getObjectByName("network/geology");
        const catalog = world.markers.map((m) => [
          m.id,
          m.title,
          m.at.toArray(),
          m.layer,
        ]);
        const legs = phys.carriers.map((c) => [c.line?.id, c.line?.points]);
        const origins = targets.map((id) =>
          world.origins.get("windstars.base.network." + id).toArray(),
        );
        const points = [],
          failed = [];
        for (const c of cells.values()) {
          if (!targets.includes(c.id)) continue;
          const x = c.x + 0.5,
            z = c.z + 0.5;
          const q = p.clone().set(x, c.floor(x, z), z),
            loc = world.locate(q, 0);
          if (!phys.canStand(q)) continue;
          const back = world.restore(loc);
          if (back && back.distanceTo(q) < 0.16) points.push([x, z, loc]);
        }
        for (const [x, z, loc] of prior ?? []) {
          const back = world.restore(loc);
          if (!back || Math.hypot(back.x - x, back.z - z) > 0.1)
            failed.push([x, z, loc.region]);
        }
        return {
          points,
          failed,
          catalog,
          legs,
          origins,
          active: studies.length,
          ids: districts.map((d) => d.id),
          enabled: !!shell,
          drip: !!world.drip,
          guard: localStorage.getItem("windstars.save.2"),
        };
      },
      { targets, prior: survey?.points },
    );
    assert.equal(result.guard, "preserved-original");
    assert.equal(result.enabled, d === selected);
    assert.equal(result.drip, result.enabled);
    assert.equal(result.active, Number(result.enabled));
    if (selected === old) {
      assert.deepEqual(result.ids, [old.id]);
      assert.equal(
        digest(districts.slice(0, 1)),
        "f66bbf1ceefa49b7f9b2aaac699fcee6c9c8ec2bd388cd4a7c9377cbe1603173",
      );
      survey = result;
      console.log(
        "PASS unselected study absent; pre-study reference standable floor centers",
        result.points.length,
      );
    } else {
      assert.deepEqual(result.catalog, survey.catalog);
      assert.deepEqual(result.legs, survey.legs);
      assert.deepEqual(result.origins, survey.origins);
      console.log(
        "PASS identical markers",
        result.catalog.length,
        "transport entries",
        result.legs.length,
        "survey origins",
        result.origins,
      );
      const tally = {};
      const nearby = result.failed.map(([x, z, id]) => {
        tally[id] = (tally[id] || 0) + 1;
        const same = result.points.filter(
          ([u, v, l]) => l.region === id && l.layer === "L-1",
        );
        return Math.min(...same.map(([u, v]) => Math.hypot(x - u, z - v)));
      });
      const worst = Math.max(0, ...nearby);
      console.log("Blocked by original feature ID", JSON.stringify(tally));
      console.log(
        "Diagnostic only. Direct geometric distance is NOT a reachability test or a recovery algorithm.",
      );
      console.log(
        "Diagnostic: original synthetic location probes",
        survey.points.length,
        "reusable",
        survey.points.length - result.failed.length,
        "obstructed by overlay",
        result.failed.length,
        "first 6",
        JSON.stringify(result.failed.slice(0, 6)),
        "largest lower bound to a standable center of the same feature",
        worst,
      );
      console.log(
        "No player records were loaded. Off-path legacy locations require a relocation policy BEFORE any rollout; this is not a pass for migration.",
      );
      const option = process.argv.find((s) => s.startsWith("--record="));
      if (option)
        writeFileSync(
          option.slice(9),
          JSON.stringify(
            {
              study: d.id,
              source: digest(districts),
              all: survey.points.length,
              unchanged: survey.points.length - result.failed.length,
              blocked: result.failed.length,
              byFeature: tally,
              format:
                "[x,z,region] synthetic former floor centers, omitted y = -9.7m",
              synthetic: result.failed,
            },
            null,
            2,
          ) + "\n",
          { flag: "wx" },
        );
      if (result.failed.length) {
        console.error(
          "BLOCKED: official rollout not permitted; original centers rejected:",
          result.failed.length,
        );
        if (!process.argv.includes("--diagnostic-only")) process.exitCode = 2;
      }
    }
  });
