// Creekwind, L0. One dry fork between cw-main[80] and cw-west[0].
// The original cartographic field, paths, flowers and rail geometry stay authoritative.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Physics } from "../physics";
import { exteriorDistricts } from "./active";
import { onSpan } from "./paths";
import { waters } from "./water/map";
import { minerLanternParts } from "./miner-lanterns";

type XYZ = [number, number, number];
type Site = { at: XYZ; yaw: number; scale: number };
const sites: Site[] = [
  { at: [291.7, 21.37619, 113.43], yaw: .79, scale: .72 },
  { at: [293.55, 21.12242, 111.42], yaw: 1.02, scale: 1 },
  { at: [294.65, 20.97692, 108.91], yaw: 1.32, scale: .81 },
];
const outline = [
  [-.23, .21], [.18, .21], [.34, .105], [.31, -.127],
  [.16, -.215], [-.23, -.18], [-.33, -.04], [-.317, .126],
] as const;
const up = new T.Vector3(0, 1, 0);
const down = new T.Vector3(0, -1, 0);
const envelope = .405; // circumscribes every rock, lamp and eave in both LODs
const name = "m03.creekwind.cliff-fork";
// V2 warm stone, iron and star hues (95a46cc), R4 eaves and edge (4cfd6b5).
const palette = {
  foot: 0x494341, seam: 0x51585a, stone: 0x817d72, cut: 0x968779,
  iron: 0x443a29, wood: 0x603a2b, brass: 0xc38144, amber: 0xfbc873,
  slate: 0x2a5365, tile: 0x326172, ridge: 0x294c61, jade: 0x81ddd3,
};

// A sloping, hard-cut skirt, a narrow bedding joint and a dry cap. The front
// face of the upper course is planar, so the inlay can bite into it.
function stone(detail: boolean) {
  const position: number[] = [], colors: number[] = [];
  function face(a: XYZ, b: XYZ, c: XYZ, tint: number, shade = 1) {
    position.push(...a, ...b, ...c);
    const color = new T.Color(tint).multiplyScalar(shade);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  const ring = (y: number, k: number, shift = 0): XYZ[] =>
    outline.map(([x, z]) => [x * k + shift, y, z * k]);
  let low = ring(0, 1);
  function course(y: number, k: number, tint: number, shift = 0) {
    const high = ring(y, k, shift);
    for (let i = 0; i < low.length; i++) {
      const j = (i + 1) % low.length;
      const shade = [1, .87, .93, .79, .95, .85, .96, .91][i];
      face(low[i], low[j], high[j], tint, shade);
      face(low[i], high[j], high[i], tint, shade);
    }
    low = high;
  }
  if (detail) {
    course(.169, .94, palette.foot, -.014);
    course(.208, .79, palette.seam, -.018);
    course(.223, .76, palette.foot);
    course(.246, .81, palette.cut);
  } else course(.246, .81, palette.foot);
  course(.422, .81, palette.stone);
  course(.49, .64, palette.cut, -.012);
  for (let i = 1; i + 1 < low.length; i++)
    face(low[0], low[i], low[i + 1], palette.stone);

  if (detail) {
    // Flush copper-edged four-point star. Four facets echo the existing atlas glyph.
    const z = .21 * .81;
    const petals: XYZ[] = [[0, .414, z], [.025, .356, z], [.109, .334, z],
      [.025, .312, z], [0, .254, z], [-.025, .312, z], [-.109, .334, z], [-.025, .356, z]];
    for (let i = 0; i < petals.length; i++)
      face(petals[(i + 1) % petals.length], petals[i], [0, .334, z + .016],
        i % 2 ? palette.brass : palette.jade);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// Use the mine's own cage/lens proportions. Only the weather hood, ferrules
// and short timber seat are peculiar to this outdoor fork. Never edit a donor.
function lantern(detail: boolean) {
  const pieces: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, color: number) {
    const flat = g.index ? g.toNonIndexed() : g;
    if (g !== flat) g.dispose();
    const v = flat.getAttribute("position");
    const rgb = new Float32Array(v.count * 3), c = new T.Color(color);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    flat.setAttribute("color", new T.BufferAttribute(rgb, 3));
    pieces.push(flat);
  }
  const bar = (size: XYZ, pos: XYZ, tint: number, roll = 0) =>
    add(new T.BoxGeometry(...size).rotateZ(roll).translate(...pos), tint);
  bar([.144, .222, .144], [0, .59, 0], palette.wood);
  if (detail) {
    bar([.221, .048, .211], [0, .507, 0], palette.iron);
    bar([.179, .027, .179], [0, .67, 0], palette.brass);
  }
  const y = .86;
  const lens = minerLanternParts.find(p => p.lens)!;
  for (const p of minerLanternParts) {
    if (p.lens || (!detail && p.p[0] !== 0)) continue;
    const g = p.g.clone().scale(p.s[0], p.s[1], p.s[2]).translate(p.p[0], y + p.p[1], p.p[2]);
    add(g, p.p[1] === .16 ? palette.slate : palette.iron);
  }
  // A shallow copper drip edge below two stepped, blue-green tiled shoulders.
  bar([.452, .039, .359], [0, 1.035, 0], palette.ridge);
  if (detail) bar([.459, .014, .364], [0, 1.02, 0], palette.brass);
  for (const sign of [-1, 1]) {
    bar([.246, .048, .374], [sign * .109, 1.081, 0], palette.tile, -sign * .34);
    if (detail) for (const z of [-.16, -.06, .04, .14])
      bar([.24, .022, .017], [sign * .117, 1.105, z], palette.slate, -sign * .34);
  }
  bar([.075, .068, .398], [0, 1.135, 0], palette.ridge);
  const frame = mergeGeometries(pieces);
  pieces.forEach(p => p.dispose());
  const glass = lens.g.clone().scale(lens.s[0], lens.s[1], lens.s[2]).translate(0, y, 0);
  return { frame, glass };
}

// The footprint, perimeter and rendered rock use the same vertices and yaw.
// Accept only the streamed ground. A character, rail, sensor, ledge or a
// missing support cannot stand in for it, even when close to the surveyed Y.
function inspect(phys: Physics, ground: R.Collider) {
  const district = exteriorDistricts.find(d => d.id === "creekwind");
  if (!district || !["cw-main", "cw-west"].every(id =>
    district.ways.some(w => w.id === id && w.surface === "earth-v1" &&
      w.points.some(([x, y, z]) => x === 296 && z === 113 && y === 20.624)))) return "route";
  const bearings = [];
  for (const { at: [x, y, z], yaw, scale } of sites) {
    const q = new T.Quaternion().setFromAxisAngle(up, yaw);
    const radius = envelope * scale;
    let edge = Infinity;
    for (const w of district.ways) {
      for (let i = 1; i < w.points.length; i++) {
        const { d } = onSpan(x, z, w.points[i - 1], w.points[i]);
        edge = Math.min(edge, d - w.width * .5 - radius);
      }
    }
    if (!(edge >= 1)) return "clearance";
    const hits = [];
    // Include all four corners of the clearance box, even outside the cut skirt.
    const corners = [[-.34, -.215], [-.34, .215], [.34, -.215], [.34, .215]];
    for (const [u, v] of [[0, 0], ...outline, ...corners]) {
      const at = new T.Vector3(u * scale, .35, v * scale).applyQuaternion(q);
      at.x += x; at.z += z; at.y += y;
      const hit = phys.world.castRayAndGetNormal(new R.Ray(at, down), .70, true,
        R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, phys.capsule);
      if (!hit || hit.collider.handle !== ground.handle || !(hit.normal.y >= .94)) return "support";
      at.y -= hit.timeOfImpact;
      if (!(Math.abs(at.y - y) < (hits.length ? .11 : .008)) ||
          waters.sample(at, 10.35, .04)) return "survey-or-water";
      hits.push({ xyz: at.toArray(), normalY: hit.normal.y });
    }
    const ys = hits.map(h => h.xyz[1]), low = Math.min(...ys), high = Math.max(...ys);
    if (high - low > .165 * scale) return "relief";
    const base = low - .018;
    const half = (base + 1.18 * scale - high) / 2;
    if (phys.world.intersectionWithShape(new T.Vector3(x, high + half + .01, z), q,
      new R.Cuboid(.34 * scale, half, .215 * scale),
      R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, phys.capsule)) return "blocked";
    bearings.push({ x, z, base, yaw, scale, edge, hits });
  }
  return bearings;
}

function build(bearings: Exclude<ReturnType<typeof inspect>, string>) {
  const body = new T.MeshLambertMaterial({ vertexColors: true });
  const glass = new T.MeshBasicMaterial({ color: palette.amber });
  const root = new T.Group();
  root.name = name;
  root.visible = false;
  const center = bearings[1];
  root.position.set(center.x, center.base, center.z);
  root.rotation.y = center.yaw;
  root.updateMatrix();
  const inv = root.matrix.clone().invert();
  for (const detail of [true, false]) {
    const level = new T.Group();
    level.name = detail ? "near" : "middle";
    level.visible = false;
    const rocks = new T.InstancedMesh(stone(detail), body, bearings.length);
    rocks.name = "strata";
    rocks.receiveShadow = true;
    bearings.forEach(({ x, base, z, yaw, scale }, i) => {
      const m = new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3().setScalar(scale));
      rocks.setMatrixAt(i, m.setPosition(x, base, z).premultiply(inv));
    });
    rocks.computeBoundingSphere();
    const { frame, glass: lens } = lantern(detail);
    const cage = new T.Mesh(frame, body);
    cage.name = "cage";
    cage.receiveShadow = true;
    const core = new T.Mesh(lens, glass);
    core.name = "amber";
    level.add(rocks, cage, core);
    root.add(level);
  }
  root.updateMatrixWorld(true);
  return root;
}

/** Private Web build only. Tick from the existing scenery LOD loop.
 * No world stepping, query refresh, chunk loads, game state or save writes. */
export function createCreekwindFork(scene: T.Scene, phys: Physics, canvas: HTMLCanvasElement) {
  const focus = new T.Vector3(...sites[1].at);
  let root: T.Group | undefined;
  let level = -1, checked = false;
  return (p: T.Vector3, camera: T.Camera, quality: number, underground: boolean) => {
    if (!root) {
      if (checked || underground || !(p.distanceToSquared(focus) <= 28 ** 2)) return;
      const ground = phys.chunks.get(`${Math.floor(focus.x / 32)},${Math.floor(focus.z / 32)}`)?.[0];
      if (!ground) return; // wait for ordinary player streaming
      checked = true;
      const before = [phys.world.colliders.len(), phys.world.bodies.len()];
      const bearings = inspect(phys, ground);
      if (typeof bearings === "string" || scene.getObjectByName(name)) {
        canvas.dataset.m03CreekwindFork = JSON.stringify({
          status: "HOLD", reason: typeof bearings === "string" ? bearings : "duplicate",
        });
        return;
      }
      root = build(bearings);
      scene.add(root);
      canvas.dataset.m03CreekwindFork = JSON.stringify({
        status: "MOUNTED_VISUAL_ONLY", bearings, before,
        after: [phys.world.colliders.len(), phys.world.bodies.len()],
      });
    }
    const d2 = camera.position.distanceToSquared(focus);
    const near = (quality === 0 ? 9 : 13) + (level === 0 ? 1 : 0);
    const far = (quality === 0 ? 20 : 26) + (level >= 0 ? 2 : 0);
    const next = underground || d2 > far ** 2 ? -1 : d2 < near ** 2 ? 0 : 1;
    if (level === next) return;
    root.visible = next >= 0;
    root.children[0].visible = next === 0;
    root.children[1].visible = next === 1;
    level = next;
    canvas.dataset.m03CreekwindForkLod = String(level);
  };
}
