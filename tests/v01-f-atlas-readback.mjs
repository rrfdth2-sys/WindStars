// Isolate one Canvas2D edge from the real legacy way without touching a game.
// This is a calibration tool for observers, not a gameplay or mapping oracle.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const [id, trace, stamp] = process.argv.slice(2);
for (const p of [id, trace, stamp]) assert(/^[a-z0-9_-]{1,48}$/.test(p));
const root = path.resolve(".studio-build/f/production", id),
  input = path.join(root, "map-" + trace),
  read = (p) => JSON.parse(fs.readFileSync(p)),
  data = read(path.join(root, "districts.json")),
  signed = read(path.join(root, "summary.json")),
  h = (bytes) => createHash("sha256").update(bytes).digest("hex");
const old = read(path.join(input, "result.json"));
const r = old.runs[0];
assert(
  old.status === "HOLD" && old.failed.includes("Immediate zoom after drag"),
);
assert.equal(old.payload.sha256, signed.web.sha256);
assert.equal(data[0].id, "jade-valley");
const way = data[0].ways.find((k) => k.id === "jade-east");
const pictures = ["reference", "direct"].map((tag) => {
  const name = "atlas-" + tag + ".png";
  const buf = fs.readFileSync(path.join(input, name));
  assert.equal(h(buf), r.images[name]);
  return buf.toString("base64");
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--enable-precise-memory-info",
  ],
});
const page = await browser.newPage({
  isMobile: true,
  hasTouch: true,
  viewport: old.viewport,
});
try {
  const results = await page.evaluate(
    async ({ r, way, pictures }) => {
      const raw = async (s) => {
        const image = new Image();
        image.src = "data:image/png;base64," + s;
        await image.decode();
        const el = document.createElement("canvas");
        el.width = image.naturalWidth;
        el.height = image.naturalHeight;
        if (el.width !== 1020 || el.height !== 1020)
          throw new Error("Unexpected atlas size");
        const c = el.getContext("2d", { willReadFrequently: true });
        c.drawImage(image, 0, 0);
        return c.getImageData(0, 0, 1020, 1020).data;
      };
      const [first, second] = await Promise.all(pictures.map(raw)),
        delta = [];
      let changes = 0;
      for (let i = 0; i < first.length; i += 4) {
        if (
          first[i] === second[i] &&
          first[i + 1] === second[i + 1] &&
          first[i + 2] === second[i + 2] &&
          first[i + 3] === second[i + 3]
        )
          continue;
        changes++;
        if (delta.length < 10)
          delta.push({
            xy: [(i / 4) % 1020, Math.floor(i / 4080)],
            a: [...first.slice(i, i + 4)],
            b: [...second.slice(i, i + 4)],
          });
      }
      if (changes !== 1) throw new Error("Not the tracked single-sample fault");
      const [u, v] = delta[0].xy;
      const z = 466 / 628,
        w = r.rect.width,
        [a, b] = ["pointerdown", "pointerup"].map((e) =>
          r.events.find((k) => k[0] === "atlas" && k[1] === e),
        );
      const x = 66 + ((a[2] - b[2]) * 510) / w / z,
        y = ((a[3] - b[3]) * 510) / w / z;
      const world = [
        x + (u + 0.5 - 510) / (3 * z),
        y + (v + 0.5 - 510) / (3 * z),
      ];
      const offsets = way.points.slice(1).map(([X, _, Z], i) => {
        const [x, , z] = way.points[i],
          dx = X - x,
          dz = Z - z;
        const t = Math.max(
          0,
          Math.min(
            1,
            ((world[0] - x) * dx + (world[1] - z) * dz) / (dx * dx + dz * dz),
          ),
        );
        return Math.hypot(world[0] - x - dx * t, world[1] - z - dz * t);
      });
      const segment = offsets.indexOf(Math.min(...offsets));
      const edgeOffsetPx = (offsets[segment] - way.width / 2) * z * 3;
      const probes = [];
      // Fixed paint, identical transforms. Only reading changes: direct reading can
      // induce automatic backing-store changes; never force a game canvas backend.
      for (const mode of [
        "unspecified",
        "frequent",
        "occasional",
        "detached",
      ]) {
        const el = document.createElement("canvas");
        el.width = el.height = 1020;
        el.style.width = w + "px";
        el.style.height = w + "px";
        document.body.append(el);
        const c = el.getContext(
          "2d",
          mode === "frequent"
            ? { willReadFrequently: true }
            : mode === "occasional"
              ? { willReadFrequently: false }
              : {},
        );
        function draw(i, j, zoom) {
          c.save();
          c.clearRect(0, 0, 1020, 1020);
          c.fillStyle = "#add27b";
          c.fillRect(0, 0, 1020, 1020);
          c.scale(2, 2);
          c.translate(255, 255);
          c.save();
          c.scale(zoom, zoom);
          c.translate(-i, -j);
          c.strokeStyle = "#f8e1ad";
          c.lineWidth = way.width;
          c.beginPath();
          for (const [x, _, y] of way.points) c.lineTo(x, y);
          c.stroke();
          const m = c.getTransform();
          c.restore();
          c.restore();
          return [m.a, m.d, m.e, m.f];
        }
        function sample() {
          if (mode !== "detached")
            return [...c.getImageData(u, v, 1, 1).data].join();
          const copy = document.createElement("canvas");
          copy.width = copy.height = 1020;
          const view = copy.getContext("2d", { willReadFrequently: true });
          view.drawImage(el, 0, 0);
          return [...view.getImageData(u, v, 1, 1).data].join();
        }
        const row = { mode, records: [] };
        for (let i = 0; i < 12; i++) {
          draw(66, 0, z);
          draw((x + 66) / 2, y / 2, z);
          draw(x, y, z);
          if (i % 2 === 0) sample();
          const t = draw(x, y, z * 1.5);
          if (!i) row.transform = t;
          if (row.transform.some((n, k) => n !== t[k]))
            throw new Error("Transform changed");
          row.records.push(sample());
        }
        row.variants = [...new Set(row.records)];
        probes.push(row);
        el.remove();
      }
      return {
        pixels: first.length / 4,
        changes,
        delta,
        world,
        segment,
        edgeOffsetPx,
        probes,
      };
    },
    { r, way, pictures },
  );
  assert(
    results.probes.every((t) =>
      t.transform.every((n, k) => n === results.probes[0].transform[k]),
    ),
  );
  assert.equal(
    results.probes.find((t) => t.mode === "detached").variants.length,
    1,
  );
  assert(Math.abs(results.edgeOffsetPx) < 1);
  const out = {
    schema: "windstars.f.atlas-calibration/1",
    source: old.payload,
    evidence: [r.images["atlas-reference.png"], r.images["atlas-direct.png"]],
    renderer: browser.version(),
    label:
      "One legacy road stroke only. Does not replace the full 1020x1020 gameplay checks.",
    status: "Diagnostic only; original direct readback HOLD",
    ...results,
  };
  fs.writeFileSync(
    path.join(root, "atlas-control-" + stamp + ".json"),
    JSON.stringify(out, null, 2) + "\n",
    { flag: "wx" },
  );
  console.log(
    out.changes,
    out.delta,
    out.probes.map((t) => [t.mode, t.variants]),
  );
} finally {
  await browser.close();
}
