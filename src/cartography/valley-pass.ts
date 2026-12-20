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
import { dryHabitat, terrainSurface } from "./ravine-habitat";
type Ground = (x: number, z: number) => number;
const at = (x: number, y: number, z: number): Point => [x, y, z, "L0"];
const unit = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (v: number) => {
  const t = unit(v);
  return t * t * (3 - 2 * t);
};

// Local shoulder pockets: roots, terrain vertices, approach colouring,
// collision and the surface chart read one clipped, non-destructive survey.
export function ravineTransition(
  d: District,
  river: (x: number) => number,
  base: Ground,
  withHabitat = true,
) {
  const inlet = d.exterior!.tributary!.points;
  const main = d.ways.find((w) => w.id === "cw-west")!.points.at(-1)!;
  if (main[0] !== 301 || main[2] !== 71 || inlet.at(-1)![0] !== 256)
    throw Error("Resurvey the dry junction before moving the creek");
  const original = Array.from({ length: 58 }, (_, j) => {
    const x = 133 + j * 1.23;
    return at(x, 4.3 + j * 0.233, river(x) + 9);
  });
  const start = at(127, 4.3, 23.7),
    end = at(292, 21.03, 60);
  const deck: Way = {
    id: "ravine-walk-v1",
    title: "碧峡栈道",
    kind: "timber",
    width: 3.6,
    support: 4.1,
    color: 0x995f39,
    points: [
      ...trace(
        [start, at(129, 4.3, 22.5), at(131, 4.3, 21.3), original[0]],
        0.5,
        1.36,
      ).slice(0, -1),
      ...original,
      ...trace(
        [
          original.at(-1)!,
          // The old saddle is at 34.48 m, more than 10 m above the direct route.
          // Follow the measured 18–22 m contour of the same escarpment
          // instead. The first walkable side-slope is at the brook bend.
          at(207.5, 18.39, 16.15),
          at(213, 19.4, 21.18),
          at(217, 20.03, 25.02),
          at(220, 20.26, 26.92),
          at(223, 20.45, 27.37),
          at(232, 21.3, 26.82),
          at(240, 22.06, 26.78),
          at(245, 22.05, 25.66),
          at(250, 21.96, 24.59),
          at(255, 21.87, 24.46),
          at(259, 21.8, 25.5),
          at(263, 21.72, 27.73),
          at(266, 21.67, 29.2),
          at(270, 21.6, 32.52),
          at(275, 21.51, 38.66),
          at(281, 21.4, 44.64),
          at(286, 21.31, 49.01),
          at(289, 21.22, 52.87),
          at(290.8, 21.13, 55.8),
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
      at(115.2, 4.68, 30.9),
      at(119.3, 4.85, 26.78),
      at(123.1, 4.65, 24.65),
      at(125.5, 4.32, 24.2),
      start,
    ]),
    trace([end, at(294.2, 20.51, 64.7), at(297.5, 19.74, 69.05), main]),
  ];
  // Small soil pockets on the upper lip. The channel, lower walls and
  // geology between pockets retain their original metre-grid elevations.
  // A patch can shave a crest by at most 2.2 m, never raise a cliff face.
  const shelves = [
    [144, 31],
    [163, -20],
    [172, 12],
    [185, 13],
    [196, -21],
    [207, 31],
    [208, -20],
    [230, 44],
    [230, -9],
    [240, 42],
    [253, 44],
    [252, -19],
    [265, 46],
    [268, -5],
  ].map(([x, z]) => ({ x, z, crown: base(x, z) }));
  const habitats = withHabitat ? dryHabitat(base) : undefined;
  const protectedEdges = [...approaches, deck.points].flatMap(line=>
    line.slice(1).map((p, i)=>[line[i], p] as const));
  const bounds: Bounds = [104, -34, 308, 80];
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
  for (const a of approaches) raster(a, earth, level, 5);
  raster(deck.points, timber, deckY, 7);
  // The wet bed and bank are fixed, including the 10.5 m inlet buffer.
  // A clear uphill bank is not a request to regrade the opposite cliff.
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
    const local = shelves.filter((p) => Math.abs(x - p.x) < 8.5);
    for (let z = bounds[1]; z <= bounds[3]; z++) {
      const key = indexOf(bounds, x, z),
        bank = Math.abs(z - z0);
      const patches = local.filter((p) => Math.abs(z - p.z) < 8.5);
      // Protect the whole metre cell as well as the walk and wet margins:
      // sampling a cut neighbouring vertex can affect the unchanged corner.
      const top = habitats && bank > 17.2 && earth[key] >= 7 && timber[key] >= 7 &&
        habitats.hasRelief(x, z) &&
        !protectedEdges.some(([a, b]) => onSpan(x, z, a, b).d < 7.5) &&
        (x < 245 || inlet.slice(1).every((p, i) =>
          onSpan(x, z, at(...inlet[i]), at(...p)).d > 14));
      if (!top && !patches.length && earth[key] >= 5 && timber[key] >= 3.5) continue;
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
      let y = old;
      const localMean =
        patches.length && bank > 16
          ? (base(x + 2, z) +
              base(x - 2, z) +
              base(x, z + 2) +
              base(x, z - 2)) /
            4
          : old;
      // Erode convex caps, not gullies or the lower cliff. Two metre stencil.
      const convexity = smooth((old - localMean + 0.1) / 0.4);
      if (bank > 16)
        for (const patch of patches) {
          const radius = Math.hypot(x - patch.x, z - patch.z);
          const weight =
            smooth((8.5 - radius) / 6.0) * smooth((bank - 16) / 2.5);
          const cap =
            patch.crown -
            1.55 -
            0.017 * radius * radius +
            0.18 * Math.sin(x * 0.54 + z * 0.31);
          y = Math.min(
            y,
            old - Math.min(2.2, Math.max(0, old - cap)) * weight * convexity,
          );
        }
      if (top) y = habitats.trim(x, z, y);
      // Soft shoulders go to full bearing width at the two thresholds. Do
      // not cut the old stone bridge, the survey pin or original village gate.
      if (earth[key] < 5) {
        const r = earth[key];
        const spread =
          smooth((4.6 - r) / 2.28) *
          smooth((x - 108.3) / 4) *
          (1 - smooth((x - 297) / 3));
        y += (level[key] - y) * spread;
      }
      if (timber[key] < 7) {
        const clearance = 0.018 + smooth((endGap[key] - 0.65) / 2.35) * 0.72;
        const edge = deckY[key] - clearance;
        const desired =
          endGap[key] < 0.7 && earth[key] < timber[key]
            ? level[key] - 0.018
            : endGap[key] < 1.2
              ? edge
              : Math.min(y, edge);
        // Only mill an abutment beneath the deck itself. Maintain the wall
        // immediately uphill so the outriggers can bear in natural rock.
        y +=
          (desired - y) *
          (endGap[key] < 1.2
            ? smooth((3.5 - timber[key]) / 1.1)
            : smooth((2.38 - timber[key]) / 0.62));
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
  // Seeded meadow batches share a cached grade mask. Do not draw turf
  // or place trees on a near-vertical face merely because it is above water.
  const grades = new Uint8Array(count);
  // These exist only after the scene actually instantiates its trunks.
  // A prior dry footpoint is not permission to rescue an arbitrary fall.
  let stems: { x: number; z: number; scale: number }[] = [];
  const occupiedRoot = (x: number, z: number, y: number) =>
    stems.some((o) => Math.hypot(x - o.x, z - o.z) < 0.33 + 0.3 * o.scale) &&
    Math.abs(y - sample({ bounds, heights: [], tints: {} }, x, z, base)) < 0.08;
  const cliff = (x: number, z: number) => {
    if (!inside(x, z) || x < 125 || x > 275 || Math.abs(z - river(x)) > 54)
      return false;
    const u = Math.floor(x),
      v = Math.floor(z),
      k = indexOf(bounds, u, v);
    if (!grades[k]) {
      const a = h(u, v),
        b = h(u + 1, v),
        c = h(u, v + 1),
        t = h(u + 1, v + 1);
      grades[k] =
        Math.max(Math.hypot(b - a, c - a), Math.hypot(c - t, b - t)) > 0.58
          ? 2
          : 1;
    }
    return grades[k] === 2;
  };
  const dry = (x: number, z: number) => near(earth, x, z);
  const clear = (x: number, z: number, pad = 0) =>
    near(timber, x, z) < 2.1 + pad || dry(x, z) < 1.6 + pad;
  const habitatSafe = (x: number, z: number, pad: number) => {
    if (!inside(x, z) || clear(x, z, 4.5 + pad) || h(x, z) <= 2) return false;
    if (x < 256) return Math.abs(z - river(x)) > 15.7 + pad;
    return inlet.slice(1).every((p, i) =>
      onSpan(x, z, at(...inlet[i]), at(...p)).d > 15.7 + pad);
  };
  const habitatGround = (x: number, z: number) => terrainSurface(h, x, z);
  const habitatAt = (x: number, z: number) =>
    habitats?.habitat(habitatGround, habitatSafe, x, z);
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
  const rootSpace = (x: number, z: number, y: number) => {
    if (!occupiedRoot(x, z, y) || y < 0.4) return [];
    const around: Point[] = [];
    for (const dist of [0.78, 1.15, 1.4])
      for (let i = 0; i < 12; i++) {
        const t = (i * Math.PI) / 6,
          a = x + dist * Math.cos(t),
          b = z + dist * Math.sin(t),
          v = h(a, b);
        if (
          v > 0.5 &&
          Math.abs(v - h(x, z)) <= 0.55 * dist &&
          !cliff(a, b) &&
          !clear(a, b, 1)
        )
          around.push(at(a, v, b));
      }
    return around;
  };
  const restoredGround = (x: number, z: number, y: number) => {
    if (y < 0.4) return;
    if (occupiedRoot(x, z, y)) return h(x, z);
    if (!changed(x, z)) return;
    const old = sample({ bounds, heights: [], tints: {} }, x, z, base);
    // A narrow new threshold can intrude into an old capsule even when
    // the vertical change is under a step. Require a measured old surface
    // in that case; the caller still checks a blocked, dry, same-site pose.
    const tolerance = Math.abs(h(x, z) - y) < 0.42 ? 0.08 : 0.42;
    if (Math.abs(old - y) > tolerance) return;
    return h(x, z);
  };
  return {
    version: 3,
    shelves,
    habitatSites: habitats?.sites ?? [],
    habitatAt,
    habitatGround,
    habitatSafe,
    attachStems: (batch: typeof stems) => {
      stems = batch;
    },
    rootSpace,
    cliff,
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
  const roots = pass.shelves.map((o) => [o.x, o.z]);
  for (const [ox, oz] of roots) {
    for (let i = 0; i < 3; i++) {
      const isTree = i === 0,
        arr = isTree ? trees : bushes;
      if (isTree ? trees.length >= 14 : bushes.length >= 22) continue;
      for (let j = 0; j < 30; j++) {
        const angle = pick() * Math.PI * 2,
          r = 0.4 + pick() * 5,
          x = ox + r * Math.cos(angle),
          z = oz + r * Math.sin(angle);
        if (
          pass.cliff(x, z) ||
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
