// Independent browser observer for one pair of approved-input test branches.
// Does not change boot, canvas, clocks, GL results or Rapier; logs the *original*
// decode promise and close call. No ImageBitmap strong references retained.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
export async function observePixels(page, files) {
  const png = [];
  for (const [name, data] of files) {
    if (!name.startsWith("v01f/b/") || !name.endsWith("_lod0.glb")) continue;
    const n = data.readUInt32LE(12);
    const doc = JSON.parse(data.subarray(20, 20 + n).toString());
    for (const image of doc.images) {
      const part = doc.bufferViews[image.bufferView];
      assert.equal(image.mimeType, "image/png");
      const offset = 28 + n + (part.byteOffset ?? 0);
      const bytes = data.subarray(offset, offset + part.byteLength);
      png.push({
        hash: createHash("sha256").update(bytes).digest("hex"),
        bytes: bytes.length,
        width: bytes.readUInt32BE(16),
        height: bytes.readUInt32BE(20),
      });
    }
  }
  assert.equal(png.length, 11);
  assert.equal(new Set(png.map((i) => i.hash)).size, 7);
  await page.addInitScript((png) => {
    const born = new WeakMap(),
      rows = [],
      observations = [];
    const sizes = new Set(png.map((i) => i.bytes));
    const native = globalThis.createImageBitmap,
      close = ImageBitmap.prototype.close;
    globalThis.createImageBitmap = function (...args) {
      const pending = native.apply(this, args);
      const input = args[0];
      if (input instanceof Blob && sizes.has(input.size)) {
        const row = { hash: null, width: 0, height: 0, closed: 0 };
        rows.push(row);
        observations.push(
          pending.then(
            (i) => {
              born.set(i, row);
              row.width = i.width;
              row.height = i.height;
            },
            () => {
              row.error = true;
            },
          ),
        );
        observations.push(
          input
            .arrayBuffer()
            .then((b) => crypto.subtle.digest("SHA-256", b))
            .then((b) => {
              row.hash = Array.from(new Uint8Array(b), (v) =>
                v.toString(16).padStart(2, "0"),
              ).join("");
            }),
        );
      }
      return pending;
    };
    ImageBitmap.prototype.close = function (...args) {
      const row = born.get(this);
      const result = close.apply(this, args);
      if (row) {
        row.closed++;
        row.closedWidth = this.width;
      }
      return result;
    };
    Object.defineProperty(window, "__wsReadNativeDecodes", {
      value: async () => {
        await Promise.all(observations);
        return rows.filter((r) => png.some((i) => r.hash === i.hash));
      },
    });
  }, png);
  return png;
}

export async function samplePixels(page, log, label, active, generation) {
  const previous = log.pixelAudit;
  const png = previous.expected;
  const rows = await page.evaluate(() => window.__wsReadNativeDecodes());
  const count = previous.shared
    ? new Set(png.map((i) => i.hash)).size
    : png.length;
  const quant = {
    label,
    generation,
    active,
    decoded: rows.length,
    closed: rows.reduce((n, i) => n + i.closed, 0),
    live: rows.filter((i) => !i.closed).length,
    liveRGBA8EquivalentB: rows
      .filter((i) => !i.closed)
      .reduce((n, i) => n + 4 * i.width * i.height, 0),
  };
  previous.samples.push(quant);
  assert.equal(rows.length, generation * count, JSON.stringify(quant));
  const expected = png.map((i) => i.hash);
  const unique = [...new Set(expected)];
  for (const hash of unique) {
    const group = rows.filter((i) => i.hash === hash);
    const src = png.find((i) => i.hash === hash);
    const copies = previous.shared
      ? 1
      : expected.filter((h) => h === hash).length;
    assert.equal(group.length, copies * generation);
    assert.equal(group.filter((i) => !i.closed).length, active ? copies : 0);
    for (const row of group) {
      assert(
        !row.error && row.width === src.width && row.height === src.height,
      );
      assert(row.closed === 0 || (row.closed === 1 && row.closedWidth === 0));
    }
  }
}
