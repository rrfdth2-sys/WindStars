import type { Bounds, District } from "./region";

import { LEGACY_EDGE as legalEdge, type XZ } from "./exterior";
export { legalEdge };
type Extension = District & { exterior: NonNullable<District["exterior"]> };
export type Frame = { ox: number; oz: number; zoom: number };
export const original: Frame = { ox: 0, oz: 0, zoom: 1 };
const half = 255;
const tileSize = 32,
  tileLimit = 64;
export const project = (f: Frame, x: number, z: number): XZ => [
  (x - f.ox) * f.zoom,
  (z - f.oz) * f.zoom,
];
export const unproject = (f: Frame, u: number, v: number): XZ => [
  f.ox + u / f.zoom,
  f.oz + v / f.zoom,
];
export function fit(bounds: Bounds): Frame {
  const [x, z, X, Z] = bounds;
  return {
    ox: (x + X) / 2,
    oz: (z + Z) / 2,
    zoom: (half * 2 - 44) / Math.max(X - x, Z - z),
  };
}
export function zoomAt(view: Frame, u: number, v: number, zoom: number): Frame {
  const [x, z] = unproject(view, u, v);
  return { ox: x - u / zoom, oz: z - v / zoom, zoom };
}
function hasRing(d: District): d is Extension {
  const e = d.exterior;
  if (!e) return false;
  // Authoring owns topology checks. Never silently substitute the storage box.
  if (
    d.caveStudy ||
    e.version !== 1 ||
    !Array.isArray(e.ring) ||
    e.ring.length < 3 ||
    !Array.isArray(e.seam) ||
    e.seam.length !== 2 ||
    ![...e.ring, ...e.seam].every(
      (p) =>
        Array.isArray(p) &&
        p.length === 2 &&
        p.every(Number.isFinite) &&
        Math.max(Math.abs(p[0]), Math.abs(p[1])) >= legalEdge,
    )
  )
    throw new Error("无效的地表外扩轮廓：" + d.id);
  return true;
}
const overlap = (a: Bounds, b: Bounds) =>
  a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const chunk = (m: number) => Math.floor(m / tileSize) * tileSize;

type Tile = { image: HTMLCanvasElement; id: string; bounds: Bounds };
export type SurfaceSample = (
  x: number,
  z: number,
) => { h: number; depth: number };
export function surfaceColor(h: number, depth: number) {
  if (depth > 0) return depth > 5 ? "#45a3c7" : "#81d6dd";
  if (h < 2) return "#ebdca5";
  if (h > 51) return "#e0d6c1";
  if (h > 27) return "#9da37a";
  return h > 11 ? "#85b665" : "#add27b";
}

// One immutable compiled survey per runtime. Base terrain stays in its B24
// cache. Only *visible* expansion chunks allocate a raster; ways and pins are
// live vectors. Rebuild local tiles after an edit, never the whole atlas.
export function surfaceChart(districts: District[], read: SurfaceSample) {
  const patches = districts.filter(hasRing);
  if (!patches.length) return;
  const bounds: Bounds = [-legalEdge, -legalEdge, legalEdge, legalEdge];
  const entries = patches.map((d) => {
    const mask = new Path2D(),
      r = d.exterior.ring;
    const b: Bounds = [r[0][0], r[0][1], r[0][0], r[0][1]];
    for (const [x, z] of r) {
      mask.lineTo(x, z);
      b[0] = Math.min(b[0], x);
      b[1] = Math.min(b[1], z);
      b[2] = Math.max(b[2], x);
      b[3] = Math.max(b[3], z);
      bounds[0] = Math.min(bounds[0], x);
      bounds[1] = Math.min(bounds[1], z);
      bounds[2] = Math.max(bounds[2], x);
      bounds[3] = Math.max(bounds[3], z);
    }
    mask.closePath();
    return { d, mask, bounds: b };
  });
  const tiles = new Map<string, Tile>();
  let builds = 0,
    samples = 0;
  const bake = (id: string, mask: Path2D, x: number, z: number) => {
    const key = id + ":" + x + ":" + z;
    let tile = tiles.get(key);
    if (tile) tiles.delete(key);
    else {
      const image = document.createElement("canvas");
      image.width = image.height = tileSize;
      const c = image.getContext("2d")!;
      for (let k = 0; k < tileSize; k++)
        for (let j = 0; j < tileSize; j++) {
          const u = x + j + 0.5,
            v = z + k + 0.5;
          if (
            !c.isPointInPath(mask, u, v) ||
            Math.max(Math.abs(u), Math.abs(v)) <= legalEdge
          )
            continue;
          const { h, depth } = read(u, v);
          c.fillStyle = surfaceColor(h, depth);
          c.fillRect(j, k, 1, 1);
          samples++;
        }
      tile = { image, id, bounds: [x, z, x + tileSize, z + tileSize] };
      builds++;
      if (tiles.size >= tileLimit) tiles.delete(tiles.keys().next().value!);
    }
    tiles.set(key, tile);
    return tile.image;
  };
  function draw(c: CanvasRenderingContext2D, base: HTMLCanvasElement) {
    const transform = c.getTransform(),
      t = transform.inverse();
    const { x, y: z } = t.transformPoint({ x: 0, y: 0 }),
      { x: X, y: Z } = t.transformPoint({
        x: c.canvas.width,
        y: c.canvas.height,
      });
    const visible: Bounds = [x, z, X, Z];
    c.save();
    c.fillStyle = "#294658"; // unread outside the mask, not traversable terrain
    c.fillRect(x, z, X - x, Z - z);
    c.imageSmoothingEnabled = false;
    const inset = half - legalEdge,
      size = 2 * legalEdge;
    c.drawImage(
      base,
      inset,
      inset,
      size,
      size,
      -legalEdge,
      -legalEdge,
      size,
      size,
    );
    for (const { d, mask, bounds: b } of entries) {
      if (!overlap(visible, b)) continue;
      c.save();
      c.clip(mask);
      // Atlas zooms and the radar use north-up scale+translation. Fractional
      // quad edges were being blended twice against the empty backdrop (dark
      // hairlines every 32 m). Keep clip and vectors exact, but give adjacent
      // raster tiles the *same* device pixel edge; never grow the world mask.
      const px = (u: number) => Math.round(transform.a * u + transform.e);
      const py = (v: number) => Math.round(transform.d * v + transform.f);
      c.resetTransform();
      for (
        let i = chunk(Math.max(x, b[0]));
        i < Math.min(X, b[2]);
        i += tileSize
      )
        for (
          let j = chunk(Math.max(z, b[1]));
          j < Math.min(Z, b[3]);
          j += tileSize
        )
          c.drawImage(
            bake(d.id, mask, i, j),
            px(i),
            py(j),
            px(i + tileSize) - px(i),
            py(j + tileSize) - py(j),
          );
      c.restore();
    }
    c.restore();
  }
  return {
    bounds,
    entries,
    draw,
    invalidate(id: string, region?: Bounds) {
      for (const [key, tile] of tiles)
        if (id === tile.id && (!region || overlap(tile.bounds, region)))
          tiles.delete(key);
    },
    stats: () => ({
      builds,
      samples,
      tiles: tiles.size,
      rgbaBytes: tiles.size * 4 * tileSize ** 2,
    }),
  };
}
