// Fixed survey data in absolute metres. The existing Way / Field samplers,
// not a second collider height function, own local geometry and map data.
import { trace, distance, onSpan } from "./paths";
import {
  indexOf,
  sample,
  within,
  type District,
  type Bounds,
  type Field,
  type Way,
} from "./region";
import type { Point } from "./layout";
type Ground = (x: number, z: number) => number;
const at = (x: number, y: number, z: number): Point => [x, y, z, "L0"];
const unit = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (v: number) => {
  const t = unit(v);
  return t * t * (3 - 2 * t);
};

// Reusable U-shaped relief cap: roots, terrain vertices, approach colouring,
// collision and the surface chart read one clipped, non-destructive survey.
export function ravineTransition(
  d: District,
  river: (x: number) => number,
  base: Ground,
) {
  const inlet = d.exterior!.tributary!.points;
  const main = d.ways.find((w) => w.id === "cw-main")!.points[0];
  if (main[0] !== 251 || main[2] !== 132 || inlet.at(-1)![0] !== 256)
    throw Error("Resurvey the dry junction before moving the creek");
  const original = Array.from({ length: 58 }, (_, j) => {
    const x = 133 + j * 1.23;
    return at(x, 4.3 + j * 0.233, river(x) + 9);
  });
  const start = at(127, 4.3, 23.7),
    end = at(223, 14.0, 50);
  const deck: Way = {
    id: "ravine-walk-v1",
    title: "碧峡栈道",
    kind: "timber",
    width: 3.6,
    support: 4.1,
    color: 0x995f39,
    points: [
      ...trace(
        [start, at(129, 4.3, 22), at(131, 4.3, 21), original[0]],
        0.5,
        1.36,
      ).slice(0, -1),
      ...original,
      ...trace(
        [
          original.at(-1)!,
          at(208, 18.04, 17.8),
          at(212.9, 17.7, 23.7),
          at(216.7, 16.72, 31.4),
          at(218, 15.46, 39.5),
          at(220, 14.53, 46),
          end,
        ],
        0.46,
        1.42,
      ).slice(1),
    ],
  };
  const approaches = [
    trace([
      at(107, 4.1, 34.8),
      at(111.2, 4.12, 34.8),
      at(117, 4.57, 31.2),
      at(122.1, 4.71, 27.8),
      start,
    ]),
    trace([
      end,
      at(228, 14.48, 56),
      at(231, 16.3, 67),
      at(229, 17.43, 74),
      at(229, 17.72, 84),
      at(231, 18.56, 96),
      at(235, 20.1, 105),
      at(236, 20.45, 118),
      at(238, 21.48, 127),
      at(243, 22.5, 132),
      at(248, 23.1, 132),
      main,
    ]),
  ];
  const bounds: Bounds = [104, -76, 292, 142];
  const count = (bounds[2] - bounds[0] + 1) * (bounds[3] - bounds[1] + 1);
  const field: Field = {
    bounds,
    heights: new Array(count).fill(null),
    tints: {},
  };
  const unknown = 999;
  const width = bounds[2] - bounds[0] + 1;
  const earth = new Float32Array(count).fill(unknown),
    timber = earth.slice();
  const level = new Float32Array(count),
    deckY = level.slice(),
    endGap = level.slice();

  const raster = (
    points: Point[],
    dist: Float32Array,
    target: Float32Array,
    r: number,
  ) => {
    const marks = [0];
    for (let k = 1; k < points.length; k++)
      marks.push(marks[k - 1] + distance(points[k - 1], points[k]));
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      for (
        let x = Math.floor(Math.min(a[0], b[0]) - r);
        x <= Math.ceil(Math.max(a[0], b[0]) + r);
        x++
      )
        for (
          let z = Math.floor(Math.min(a[2], b[2]) - r);
          z <= Math.ceil(Math.max(a[2], b[2]) + r);
          z++
        ) {
          if (!within(bounds, x, z)) continue;
          const p = onSpan(x, z, a, b),
            j = indexOf(bounds, x, z);
          if (p.d >= dist[j] || p.d > r) continue;
          dist[j] = p.d;
          target[j] = p.y;
          if (dist === timber) {
            const s = marks[i - 1] + p.t * (marks[i] - marks[i - 1]);
            endGap[j] = Math.min(s, marks.at(-1)! - s);
          }
        }
    }
  };
  for (const a of approaches) raster(a, earth, level, 11);
  raster(deck.points, timber, deckY, 7);
  // The wet bed and bank are fixed, including the 10.5 m inlet buffer.
  // The low terrace fades into the untouched northern ridge / open meadows.
  for (let x = bounds[0]; x <= bounds[2]; x++) {
    let z0 = river(x),
      head = 0;
    if (x > 256)
      for (let i = 1; i < inlet.length; i++) {
        const [u, y, v] = inlet[i],
          [a, h, b] = inlet[i - 1];
        if (x > a || x < u) continue;
        const k = (x - u) / (a - u);
        z0 = v + k * (b - v);
        head = y + k * (h - y);
        break;
      }
    const east = smooth((x - 124) / 27) * smooth((292 - x) / 22);
    const flared = smooth((x - 217) / 32) * smooth((273 - x) / 17);
    for (let z = bounds[1]; z <= bounds[3]; z++) {
      const key = indexOf(bounds, x, z),
        bank = Math.abs(z - z0);
      const belt =
        east * smooth(((z < z0 ? 65 : 71) - bank) / 19) * smooth((91 - z) / 14);
      if (!belt && earth[key] >= 11 && timber[key] >= 7) continue;
      const old = base(x, z);
      if (old <= head + 1.2 || (x < 245 && bank < 9.5)) continue;
      if (x >= 245 && x <= 256 && bank <= 11.75) continue;
      if (
        x > 245 &&
        inlet.slice(1).some((p, i) => {
          const a = inlet[i];
          return onSpan(x, z, at(...a), at(...p)).d <= 11.92;
        })
      )
        continue;
      const relief = Math.max(0, bank - 7);
      const ripples =
        1.28 * Math.sin(0.099 * x + 0.052 * z) +
        0.73 * Math.cos(0.15 * z - 0.069 * x) +
        0.34 * Math.cos(0.21 * x + 0.17 * z);
      const cap =
        head +
        0.97 +
        relief * 0.46 +
        smooth(relief / 14) * ripples +
        flared * 13.25 * (1 - smooth((bank - 11) / 52));
      let y = old - Math.max(0, old - cap) * belt;
      // Soft shoulders go to full bearing width at the two thresholds. Do
      // not cut the old stone bridge, the survey pin or original village gate.
      if (earth[key] < 11) {
        const r = earth[key],
          landing = timber[key] < 3 && endGap[key] < 1.2;
        const spread =
          smooth((9 - r) / 6.5) *
          smooth((x - 108.3) / 4) *
          (1 - smooth((x - 235) / 5) * smooth((z - 120) / 8));
        y += (level[key] - y) * (landing ? 1 : spread);
      }
      if (timber[key] < 7) {
        const clearance = 0.018 + smooth((endGap[key] - 0.65) / 2.35) * 1.12;
        const edge = deckY[key] - clearance;
        const desired = endGap[key] < 1.2 ? edge : Math.min(y, edge);
        y += (desired - y) * smooth((6.5 - timber[key]) / 3.6);
      }
      if (y !== old) field.heights[key] = y;
    }
  }
  const inside = (x: number, z: number) => within(bounds, x, z, 1);
  const changed = (x: number, z: number) => {
    if (!inside(x, z)) return false;
    const k = indexOf(bounds, Math.floor(x), Math.floor(z)),
      h = field.heights;
    return (
      h[k] != null ||
      h[k + 1] != null ||
      h[k + width] != null ||
      h[k + width + 1] != null
    );
  };
  const h = (x: number, z: number) => {
    if (!changed(x, z)) return base(x, z);
    // An unchanged wet query can share a cell with a cut dry corner.
    // Preserve the old analytical bed there, not a new interpolated guess.
    if (x < 245 && Math.abs(z - river(x)) < 9.5) {
      const old = base(x, z);
      if (old <= 0.45) return old;
      if (old < 1.2)
        return (
          old + smooth((old - 0.45) / 0.75) * (sample(field, x, z, base) - old)
        );
    }
    return sample(field, x, z, base);
  };
  const near = (grid: Float32Array, x: number, z: number) => {
    if (!inside(x, z)) return unknown;
    const a = Math.floor(x),
      b = Math.floor(z),
      i = indexOf(bounds, a, b),
      dx = x - a,
      dz = z - b;
    return (
      ((1 - dx) * grid[i] + dx * grid[i + 1]) * (1 - dz) +
      ((1 - dx) * grid[i + width] + dx * grid[i + width + 1]) * dz
    );
  };
  const dry = (x: number, z: number) => near(earth, x, z);
  const clear = (x: number, z: number, pad = 0) =>
    near(timber, x, z) < 2.1 + pad || dry(x, z) < 1.6 + pad;
  // B25 used 58 horizontal slabs. Once both rails are physical some former
  // edge contacts overlap a rail. Only a recorded top face qualifies; never
  // rescue an arbitrary airborne, submerged or off-deck point onto the span.
  const restoredDeck = (x: number, z: number, y: number) => {
    const q = (x - original[0][0]) / 1.23;
    if (q < -0.52 || q > original.length - 0.48) return;
    if (
      ![Math.floor(q), Math.ceil(q)].some((i) => {
        const p = original[i];
        return (
          p &&
          Math.abs(p[0] - x) <= 0.631 &&
          Math.abs(p[2] - z) <= 1.801 &&
          Math.abs(p[1] - y) < 0.08
        );
      })
    )
      return;
    const j = Math.max(0, Math.min(original.length - 2, Math.floor(q)));
    const t = unit(q - j),
      a = original[j],
      b = original[j + 1];
    const cx = a[0] + t * (b[0] - a[0]),
      cz = a[2] + t * (b[2] - a[2]);
    return at(
      cx,
      a[1] + t * (b[1] - a[1]),
      cz + Math.max(-0.9, Math.min(0.9, z - cz)),
    );
  };
  const restoredGround = (x: number, z: number, y: number) => {
    if (!changed(x, z) || y < 0.4) return;
    const old = sample({ bounds, heights: [], tints: {} }, x, z, base);
    if (Math.abs(old - y) > 0.42 || Math.abs(h(x, z) - y) < 0.42) return;
    return h(x, z);
  };
  return {
    version: 1,
    deck,
    approaches,
    height: h,
    changed,
    clear,
    dry,
    restoredGround,
    restoredDeck,
  };
}
// Local coppices, not a second grass pass. Reuse shaded CC0 LODs in the
// scenery instancer. Hard budgets are part of this pass, not global limits.
export function hillsideClusters(
  pass: ReturnType<typeof ravineTransition>,
  reserved: (x: number, z: number, r: number) => boolean,
  occupied: number[][],
) {
  const h = pass.height;
  const trees: {
    x: number;
    z: number;
    root: number;
    scale: number;
    yaw: number;
    model: string;
    tint: number;
  }[] = [];
  const bushes: typeof trees = [];
  let seed = 0x5a162b91;
  const pick = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const roots = [
    [149, -11],
    [172, 22],
    [192, -37],
    [208, 48],
    [228, -12],
    [245, 57],
    [266, 54],
    [255, -1],
  ];
  for (const [ox, oz] of roots) {
    for (let i = 0; i < 6; i++) {
      const isTree = i < 2,
        arr = isTree ? trees : bushes;
      if (isTree ? trees.length >= 14 : bushes.length >= 22) continue;
      for (let j = 0; j < 14; j++) {
        const angle = pick() * Math.PI * 2,
          r = 0.5 + pick() * 8,
          x = ox + r * Math.cos(angle),
          z = oz + r * Math.sin(angle);
        if (
          !pass.changed(x, z) ||
          pass.clear(x, z, isTree ? 4.1 : 1.3) ||
          reserved(x, z, 1)
        )
          continue;
        const y = h(x, z);
        if (
          y < 2 ||
          (isTree &&
            occupied.some(
              ([a, b, size]) => Math.hypot(a - x, b - z) < size + 2,
            ))
        )
          continue;
        if (
          [...trees, ...bushes].some(
            (o) => Math.hypot(x - o.x, z - o.z) < (isTree ? 4 : 1.3),
          )
        )
          continue;
        const u = isTree ? 0.4 : 0.26;
        const dh = Math.max(
          ...[-1, 1].flatMap((m) =>
            [-1, 1].map((n) => Math.abs(h(x + u * m, z + u * n) - y)),
          ),
        );
        if (dh > (isTree ? 0.3 : 0.17)) continue;
        const broad = isTree && trees.length % 3 === 1;
        const model = isTree
          ? broad
            ? "CommonTree_5"
            : "Pine_5"
          : bushes.length % 4 === 0
            ? "Bush_Common_Flowers"
            : "Fern_1";
        const scale = isTree
          ? 0.75 + pick() * 0.49
          : model === "Fern_1"
            ? 0.15 + pick() * 0.11
            : 0.38 + pick() * 0.27;
        arr.push({
          x,
          z,
          root: y - (isTree ? 0.18 : 0.065),
          scale,
          yaw: pick() * Math.PI * 2,
          model,
          tint: isTree ? (broad ? 0xaece65 : 0x62a777) : 0xffffff,
        });
        break;
      }
    }
  }
  return { trees, bushes };
}
