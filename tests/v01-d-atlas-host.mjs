// Read-only probe against the sealed F05 trial. Use tests/v01-f-stage-private.mjs
// first; no APK, command to warp, user storage, or synthetic geography.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { manual, ready, withBrowser } from "./browser.mjs";

const districts = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const sha = (o) => createHash("sha256").update(JSON.stringify(o)).digest("hex");
const source = sha(districts);
assert.equal(
  source,
  "8c3a97a351ec219d93c62e3eb485aaba898cdd961a7a9e9edf0a4ec2f1422c06",
);
assert.equal(
  sha(districts.slice(0, -1)),
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
const cfg = {
  id: districts.find((d) => d.caveStudy).id,
  districts,
  start: districts.find((d) => d.exterior).start,
  hour: 10.5,
  weather: 0,
};
const result = await withBrowser(async (page, _, __, browser) => {
  await page.addInitScript((s) => {
    sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(s));
    localStorage.setItem("windstars.save.2", "unchanged");
    window.trusted = [];
    document.addEventListener(
      "pointerup",
      (e) => {
        if (e.isTrusted && e.pointerType === "touch")
          window.trusted.push(e.target.id || e.target.dataset.layer);
      },
      true,
    );
  }, cfg);
  await manual(page);
  await page.goto("/?studio=2&creekTrial=1");
  await ready(page);
  await page.tap("#map");
  await page.tap("#wayFast");
  const probe = async () =>
    page.evaluate(async () => {
      const { atlasCatalog, visibleAtlasItems, resolveAtlasTravel } =
        await import("/src/cartography/atlas-host.ts");
      const { siteLayers, surfaceSurvey } = await import("/src/map.ts");
      const { fit, project, unproject } =
        await import("/src/cartography/surface-chart.ts");
      const { legacyView } = await import("/src/core/save.ts");
      const { districts } = await import("/src/cartography/active.ts");
      const { world, p, waters, book, renderer, phys } = debug;
      const enc = () =>
        JSON.stringify([
          book.data,
          world.markers.map((m) => m.id),
          world.points.map((m) => m.id),
          p.toArray(),
          localStorage.getItem("windstars.save.2"),
          sessionStorage.getItem("windstars.save.2"),
        ]);
      const before = enc(),
        open = legacyView(book.data).open;
      const catalog = atlasCatalog(world, open, siteLayers);
      const layer = document.querySelector('#layerNav [aria-pressed="true"]')
        .dataset.layer;
      const frame = fit(surfaceSurvey.bounds);
      const roots = catalog.items.filter(
        (i) => i.kind === "building" && i.id.includes("/foundation/"),
      );
      const buttons = [
        ...document.querySelectorAll("#destinations button"),
      ].filter((b) => b.id !== "toCourt");
      const here = catalog.items.filter((i) => i.layer === layer && i.travel);
      const problems = [];
      if (buttons.length !== here.length)
        problems.push([
          "count",
          buttons.map((b) => b.id),
          here.map((i) => i.id),
        ]);
      for (const m of here) {
        const matching = buttons.filter((b) => b.id === m.travel.buttonId);
        const id = resolveAtlasTravel(world, open, siteLayers, layer, m);
        if (
          matching.length !== 1 ||
          matching[0].disabled === m.travel.unlocked ||
          id !== (matching[0].disabled ? undefined : matching[0].id)
        )
          problems.push(["access", m.id]);
      }
      if (catalog.items.some((i) => i.id.startsWith("atlas/") && i.travel))
        problems.push("travel escape");
      let maxErrorM = 0;
      for (const { x, z } of catalog.items) {
        const [X, Z] = unproject(frame, ...project(frame, x, z));
        maxErrorM = Math.max(maxErrorM, Math.hypot(X - x, Z - z));
      }
      const visible = visibleAtlasItems(catalog, layer, frame);
      const view = visibleAtlasItems(
        catalog,
        layer,
        { ox: p.x, oz: p.z, zoom: 1.75 },
        { size: 280 },
      );
      if ([...visible, ...view].some((v) => v.layer !== layer))
        problems.push("layer leak");
      if (layer === "L0") {
        const brook = catalog.items.find(
          (i) =>
            i.id ===
            "atlas/water/" +
              districts.find((d) => d.exterior).exterior.tributary.id,
        );
        if (!brook || !(waters.surface(brook.x, brook.z)?.depth > 0))
          problems.push("dry brook");
        if (roots.length !== 2) problems.push("unmounted foundations");
        if (
          catalog.items.filter((i) => i.kind === "dive").length !==
          world.markers.filter((m) => m.id.startsWith("windstars.base.water."))
            .length
        )
          problems.push("missing dive");
      }
      return {
        layer,
        problems,
        dialogs: buttons.length,
        unlocked: buttons.filter((b) => !b.disabled).length,
        atlas: visible.length,
        radar: view.length,
        maxErrorM,
        webgl: renderer
          .getContext()
          .getParameter(renderer.getContext().VERSION),
        colliders: phys.world.colliders.len(),
        unchanged:
          before === enc() &&
          localStorage.getItem("windstars.save.2") === "unchanged",
        roots: roots.map(({ id, x, z }) => ({ id, x, z })),
        items: catalog.items.map((i) => [i.id, i.kind, i.layer, i.x, i.z]),
      };
    });
  const first = await probe(),
    rows = [];
  for (const layer of ["L0", "L-1", "L-2", "L+1", "L+2"]) {
    if (layer !== "L0")
      await page.tap('#layerNav [data-layer="' + layer + '"]');
    const { items, roots, webgl, colliders, ...r } =
      layer === "L0" ? first : await probe();
    assert.equal(r.layer, layer);
    assert.deepEqual(r.problems, []);
    assert.deepEqual(items, first.items);
    assert(r.unchanged && r.maxErrorM < 1e-9 && r.atlas > 0);
    assert(webgl && colliders > 0);
    rows.push(r);
  }
  const trusted = await page.evaluate(() => window.trusted);
  assert.equal(trusted.length, 6);
  assert.deepEqual(trusted.slice(-4), ["L-1", "L-2", "L+1", "L+2"]);
  assert.equal(
    sha(first.items),
    "56ab9af3ec806868e247df9b7e0f8e0ba566d9016877dc5754918e52176dca58",
  );
  assert.equal(
    rows.reduce((n, row) => n + row.dialogs, 0),
    43,
  );
  const released = await page.evaluate(async () => {
    const { settlementOf } = await import("/studio/forge/settlement-trial.ts");
    const { atlasCatalog } = await import("/src/cartography/atlas-host.ts");
    const { siteLayers } = await import("/src/map.ts");
    const { legacyView } = await import("/src/core/save.ts");
    const { world } = debug;
    const original = JSON.stringify(world.save);
    settlementOf(world).release();
    const cat = atlasCatalog(world, legacyView(world.save).open, siteLayers);
    return {
      foundations: cat.items.filter((p) => p.id.includes("/foundation/"))
        .length,
      items: cat.items.length,
      unchanged: JSON.stringify(world.save) === original,
    };
  });
  assert.deepEqual(released, {
    foundations: 0,
    items: first.items.length - 2,
    unchanged: true,
  });
  return {
    browser: browser.version(),
    webgl: first.webgl,
    colliders: first.colliders,
    signature: sha(first.items),
    counts: Object.fromEntries(
      Object.entries(Object.groupBy(first.items, (v) => v[1])).map(([k, l]) => [
        k,
        l.length,
      ]),
    ),
    roots: first.roots,
    rows,
    trusted,
    released,
  };
});
console.log(
  JSON.stringify(
    {
      schema: "windstars.atlas-host/1",
      source,
      scope:
        "F05c DEV studio. Existing travel-list buttons and layer touches, live map index readback. No new UI, warp, storage write or production claim.",
      ...result,
      android: "NOT RUN",
      nextRelease: "HOLD",
    },
    null,
    2,
  ),
);
