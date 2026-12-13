import * as T from "three";
import { mesh, group, cyl, glow, V } from "../art";
import type { Physics } from "../physics";
import type { InnData } from "../core/protocol";
export const STOREY = 3.6,
  TOP = 8.63;
// Each building uses the same local coordinate basis for its collision hull and its architecture.
export function timberHouse(
  scene: T.Scene,
  phys: Physics | null, // Studio borrows the same geometry without creating a second physics world.
  origin: T.Vector3,
  theme: InnData["palette"],
  name: string,
) {
  const root = group(scene, origin.x, origin.y, origin.z);
  const wood = 0x764137,
    frame = 0x502f36,
    warm = 0xc57645,
    plaster = 0xffdfaf,
    roof = theme === "jade" ? 0x256268 : 0x45476f,
    glaze = theme === "jade" ? 0x489495 : 0x737aa8,
    gold = 0xe2ae59,
    stone = 0x999895;
  const fixed = new T.BoxGeometry(1, 1, 1);
  const board = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number | T.Material,
    parent: T.Object3D = root,
  ) => {
    const obj = mesh(parent, fixed, c, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  };
  function hull(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    return phys?.box(origin.x + x, origin.y + y, origin.z + z, w, h, d);
  }
  function solid(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) {
    hull(x, y, z, w, h, d);
    return board(x, y, z, w, h, d, c);
  }
  // Inset floor boards, thresholds and a three-sided loft overlooking the stair.
  function deck(x: number, y: number, z: number, w: number, d: number) {
    solid(x, y - 0.123, z, w, 0.246, d, wood);
    const count = Math.ceil(d / 0.42);
    for (let i = 0; i < count; i++) {
      const line = z - d / 2 + (d * (i + 0.5)) / count;
      board(
        x,
        y - 0.009,
        line,
        w,
        0.026,
        d / count - 0.012,
        [0xb6744d, 0xc58456, 0xba7553, 0xb7784c][i % 4],
      );
    }
  }
  deck(0, 0, 0, 12.4, 10.8);
  board(0, -0.52, 0, 12.55, 0.7, 10.92, stone);
  deck(-1.93, STOREY, 0, 8.56, 10.8);
  deck(4.27, STOREY, -4.46, 3.86, 1.88);
  deck(4.27, STOREY, 4, 3.86, 2.8);
  deck(5.6, STOREY, -0.46, 1.2, 6.12);
  deck(0, 0, 6.22, 12.5, 1.65);
  deck(0, STOREY, 6.22, 9.2, 1.65);
  for (let i = 0; i < 18; i++) {
    const z = 2.6 - (i + 0.5) * 0.34,
      y = ((i + 1) * STOREY) / 18;
    solid(3.68, y - 0.11, z, 2.57, 0.22, 0.34, wood);
    board(3.68, y - 0.015, z + 0.018, 2.65, 0.04, 0.364, 0xd59762);
    board(3.68, y - 0.071, z + 0.175, 2.65, 0.037, 0.022, gold);
  }
  for (const x of [2.4, 4.98]) {
    const rail = board(x, 2.7, -0.46, 0.135, 0.115, 7.12, wood);
    rail.rotation.x = Math.atan2(3.6, 6.12);
    for (let i = 0; i < 10; i++)
      board(x, 4.23 - i * 0.4, -3.52 + i * 0.68, 0.088, 1.04, 0.088, frame);
  }
  // Tall plaster bays with deep reveals, wooden muntins and amber transoms.
  const pane = new T.MeshBasicMaterial({
    color: 0xffd18a,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: T.DoubleSide,
  });
  function windowBay(
    x: number,
    y: number,
    z: number,
    side: boolean,
    width: number,
  ) {
    const plank = (
      h: number,
      v: number,
      w: number,
      d: number,
      col: number | T.Material,
    ) => {
      board(
        x + (side ? 0 : h),
        y + v,
        z + (side ? h : 0),
        side ? 0.18 : w,
        d,
        side ? w : 0.18,
        col,
      );
    };
    plank(0, 0.47, width, 0.94, plaster);
    plank(0, 3.095, width, 1.01, plaster);
    for (const s of [-1, 1]) {
      plank(s * (width / 2 - 0.31), 1.76, 0.62, 1.68, plaster);
      plank(s * (width / 2 - 0.67), 1.76, 0.135, 1.78, wood);
    }
    for (const v of [0.96, 2.58])
      board(x, y + v, z, side ? 0.33 : width, 0.14, side ? width : 0.33, wood);
    const count = Math.max(2, Math.round(width / 0.64));
    for (let i = 1; i < count; i++)
      plank((width - 1.34) * (i / count - 0.5), 1.77, 0.04, 1.6, warm);
    plank(0, 2.25, width - 1.36, 0.06, warm);
    board(
      x,
      y + 1.76,
      z,
      side ? 0.022 : width - 1.37,
      1.5,
      side ? width - 1.37 : 0.022,
      pane,
    );
  }
  for (const s of [-1, 1]) {
    hull(6 * s, 3.6, 0, 0.31, 7.2, 10.6);
    for (const z of [-2.62, 2.62])
      for (const y of [0, STOREY]) windowBay(6 * s, y, z, true, 5.24);
    for (const y of [0, STOREY]) windowBay(3.71 * s, y, 5.24, false, 4.58);
    hull(3.71 * s, 3.6, 5.24, 4.58, 7.2, 0.28);
    for (const z of [-5.22, 0, 5.22]) {
      board(6 * s, 3.55, z, 0.39, 7.46, 0.39, frame);
      for (const y of [0.22, 3.52, 6.86])
        board(6 * s, y, z, 0.48, 0.21, 0.48, gold);
    }
    for (const x of [1.44, 4.58]) {
      board(s * x, 3.6, 5.34, 0.26, 7.2, 0.33, wood);
      board(s * x, 0.3, 5.34, 0.41, 0.6, 0.46, stone);
    }
    for (const y of [0.17, 3.42, 6.97]) {
      board(6 * s, y, 0, 0.45, 0.19, 10.78, wood);
      board(0, y, 5.24 * s, 12.45, 0.18, 0.46, wood);
    }
  }
  for (const x of [-4, 0, 4])
    for (const y of [0, STOREY]) windowBay(x, y, -5.2, false, 4);
  hull(0, 3.6, -5.2, 12.1, 7.2, 0.25);
  for (const y of [3.11, 6.71]) solid(0, y, 5.24, 2.9, 0.96, 0.3, frame);
  // Cut the low beam at the entrance visually by overlaying an accessible step.
  board(0, 0.016, 5.3, 2.86, 0.04, 0.4, 0xa16243);
  const door = group(root, 0, 0, 0);
  door.userData.dynamic = true;
  const leaves = [-1, 1].map((s) => {
    const leaf = group(door, s * 0.71, 0, 5.42);
    board(0, 1.29, 0, 1.43, 2.58, 0.16, wood, leaf);
    for (let side of [-1, 1]) {
      board(0, 1.66, 0.09 * side, 1.21, 1.43, 0.035, 0xe7ac6e, leaf);
      for (let j = -2; j <= 2; j++)
        board(j * 0.228, 1.66, 0.12 * side, 0.028, 1.49, 0.05, frame, leaf);
      for (let y of [1.04, 1.27, 2.04, 2.27])
        board(0, y, 0.13 * side, 1.22, 0.033, 0.045, frame, leaf);
      board(0, 0.49, 0.089 * side, 1.14, 0.62, 0.05, frame, leaf);
      board(-s * 0.53, 0.93, 0.16 * side, 0.091, 0.32, 0.08, gold, leaf);
    }
    return { leaf, s, collider: hull(s * 0.71, 1.3, 5.42, 1.43, 2.6, 0.18) };
  });
  // Eaves are continuous swept surfaces, with turned-up corner ridges and tile seams.
  function eaves(
    side: number,
    base: number,
    depth: number,
    high: number,
    width: number,
    offset: number,
  ) {
    const vertices: number[] = [],
      faces: number[] = [];
    const point = (a: number, b: number) => {
      const tail = Math.pow(Math.abs(a), 6);
      return new V(
        a * width,
        base + high * (1 - b) ** 1.7 + tail * (0.18 + 0.56 * b * b),
        side * (offset + b * depth),
      );
    };
    for (let i = 0; i <= 48; i++)
      for (let j = 0; j <= 9; j++) {
        vertices.push(...point(i / 24 - 1, j / 9).toArray());
        if (i < 48 && j < 9) {
          let k = i * 10 + j;
          faces.push(k, k + 1, k + 10, k + 10, k + 1, k + 11);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    mesh(root, g, roof);
    const trim = (pts: T.Vector3[], r: number, c: number) =>
      mesh(
        root,
        new T.TubeGeometry(
          new T.CatmullRomCurve3(pts),
          Math.max(6, pts.length - 1),
          r,
          5,
          false,
        ),
        c,
      );
    for (const j of [0, 1])
      trim(
        Array.from({ length: 49 }, (_, i) => point(i / 24 - 1, j)),
        0.118,
        j ? glaze : gold,
      );
    for (let i = 0; i <= 32; i++)
      trim(
        Array.from({ length: 10 }, (_, j) => point(i / 16 - 1, j / 9)),
        i % 16 ? 0.029 : 0.085,
        i % 16 ? glaze : gold,
      );
  }
  for (const s of [-1, 1]) {
    eaves(s, 6.85, 6.82, 1.78, 7.29, 0);
    eaves(s, 3.01, 1.14, 0.49, 6.73, 5.22);
    board(0, 3.39, s * 5.61, 12.95, 0.1, 0.26, gold);
    for (const x of [-5.55, 5.55]) {
      board(x, 1.67, s * 6.21, 0.23, 3.34, 0.23, wood);
      board(x, 2.86, s * 6.21, 0.44, 0.18, 0.4, gold);
    }
  }
  // Sloped solid roof over a full-height ceiling, with a navigable ridge.
  solid(0, 7.18, 0, 12.5, 0.22, 10.8, frame);
  for (const s of [-1, 1]) {
    const collider = hull(0, 7.59, s * 3.33, 14.4, 0.28, 6.94);
    collider?.setRotation(
      new T.Quaternion().setFromEuler(new T.Euler(s * 0.257, 0, 0)),
    );
  }
  for (const x of [-4.42, 4.42]) board(x, 4.14, 6.15, 0.14, 1.1, 1.8, wood);
  solid(0, 4.55, 6.95, 9.05, 0.105, 0.14, frame);
  for (let i = -11; i <= 11; i++)
    board(i * 0.398, 4.086, 6.95, 0.072, 0.94, 0.07, i % 3 ? wood : gold);
  // Floor decoration, writing corner, bed, bookcase and silk shades.
  for (const y of [0, STOREY]) {
    board(-0.93, y + 0.018, 0.78, 4.04, 0.022, 5.22, roof);
    for (const s of [-1, 1]) {
      board(-0.93 + s * 1.84, y + 0.032, 0.78, 0.048, 0.012, 4.98, gold);
      board(-0.93, y + 0.032, 0.78 + s * 2.44, 3.72, 0.012, 0.05, gold);
    }
    for (let i = 0; i < 3; i++)
      board(
        -0.94,
        y + 0.033,
        -0.52 + 1.3 * i,
        0.56,
        0.012,
        0.56,
        glaze,
      ).rotation.y = Math.PI / 4;
  }
  function table(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
  ) {
    solid(x, y + h - 0.072, z, w, 0.144, d, wood);
    board(x, y + h + 0.009, z, w * 0.94, 0.018, d * 0.93, 0xc88c5c);
    for (const s of [-1, 1])
      for (const v of [-1, 1])
        board(
          x + s * w * 0.39,
          y + h * 0.5,
          z + v * d * 0.38,
          0.102,
          h,
          0.102,
          frame,
        );
  }
  table(-3.32, 0, -0.94, 2.6, 1.34, 0.84);
  for (const s of [-1, 1]) table(-3.32, 0, -0.94 + s * 1.18, 1.92, 0.54, 0.46);
  table(-2.4, 3.6, -2.96, 2.7, 1.2, 0.84);
  board(-2.4, 4.49, -2.9, 0.68, 0.05, 0.5, 0xffefc1);
  table(-4.54, 3.6, 2.48, 1.76, 3.03, 0.43);
  board(-4.54, 4.17, 2.48, 1.7, 0.26, 2.9, 0xe3c9ab);
  board(-4.54, 4.32, 2.94, 1.76, 0.1, 1.9, glaze);
  board(-4.54, 4.39, 1.45, 1.17, 0.18, 0.6, 0xffeaca);
  solid(-3.35, 1.2, -4.68, 3.3, 2.4, 0.52, frame);
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 20; i++)
      board(
        -4.81 + i * 0.153,
        0.31 + j * 0.55,
        -4.38,
        0.135,
        0.32 + 0.141 * Math.abs(Math.sin(i + j)),
        0.22,
        [roof, 0x903a32, 0xbda16e, glaze, warm][(i * j + i + j) % 5],
      );
    board(-3.35, 0.06 + j * 0.55, -4.39, 3.32, 0.091, 0.51, wood);
  }
  const silk = new T.MeshBasicMaterial({ color: 0xffb662 });
  const lampGroup = group(root, 0, 0, 0);
  lampGroup.userData.dynamic = true;
  for (const [x, y, z] of [
    [-2.41, 2.32, 5.84],
    [2.41, 2.32, 5.84],
    [-3.3, 2.46, -0.91],
    [-2.84, 6.17, -3.08],
    [3, 6.31, -3.58],
  ]) {
    cyl(root, frame, x, y + 0.54, z, 0.022, 0.022, 0.67, 7);
    cyl(root, frame, x, y - 0.38, z, 0.219, 0.186, 0.12, 10);
    cyl(root, gold, x, y + 0.35, z, 0.16, 0.186, 0.095, 10);
    cyl(lampGroup, silk, x, y, z, 0.265, 0.265, 0.64, 10);
    for (const h of [-0.25, 0, 0.25])
      cyl(root, 0xcc6a32, x, y + h, z, 0.278, 0.278, 0.025, 10);
    glow(lampGroup, x, y, z, 1.92, 0xffaf50, 0.36);
  }
  const light = new T.PointLight(0xffb564, 9, 8, 1.6);
  light.position.set(-1.4, 2.5, 0.1);
  root.add(light);
  // Wayfinding plaque painted once in the local font.
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 104;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#273c48";
  ctx.fillRect(0, 0, 512, 104);
  ctx.strokeStyle = "#f9cb83";
  ctx.lineWidth = 4;
  ctx.strokeRect(7, 7, 498, 90);
  ctx.fillStyle = "#ffe3a2";
  ctx.textAlign = "center";
  ctx.font = "bold 66px serif";
  ctx.fillText(name, 256, 76, 469);
  const sign = new T.CanvasTexture(canvas);
  sign.colorSpace = T.SRGBColorSpace;
  mesh(
    root,
    new T.PlaneGeometry(2.8, 0.57),
    new T.MeshBasicMaterial({ map: sign }),
    0,
    2.94,
    6.43,
  );
  let opened = false,
    progress = 0,
    lit = true;
  function doorwayOccupied(p: T.Vector3) {
    return (
      p.y > origin.y - 1.72 && p.y < origin.y + 2.6 &&
      Math.abs(p.z - origin.z - 5.42) < 0.69 &&
      Math.abs(p.x - origin.x) < 1.69
    );
  }
  function toggleDoor(p: T.Vector3) {
    if (opened && doorwayOccupied(p)) return false;
    opened = !opened;
    return true;
  }
  function toggleLamp() {
    lit = !lit;
    lampGroup.visible = lit;
    return lit;
  }
  function inside(p: T.Vector3) {
    return (
      Math.abs(p.x - origin.x) < 6 &&
      Math.abs(p.z - origin.z) < 5.3 &&
      p.y >= origin.y - 0.28 &&
      p.y < origin.y + 7.15
    );
  }
  function tick(p: T.Vector3, dt: number) {
    // Recheck during closing. A player can enter after the initial toggle.
    if (!opened && progress > 0 && doorwayOccupied(p)) opened = true;
    const next = T.MathUtils.clamp(progress + (opened ? dt : -dt) * 2.55, 0, 1);
    if (next !== progress) {
      progress = next;
      for (const { s, leaf, collider } of leaves) {
        leaf.position.x = s * (0.71 + 1.46 * progress);
        collider?.setTranslation(
          new V(origin.x + leaf.position.x, origin.y + 1.3, origin.z + 5.42),
        );
      }
      phys?.world.updateSceneQueries();
    }
    light.intensity = lit ? 9 : 0;
    light.position.y = p.y - origin.y >= 3.45 ? 6.18 : 2.5;
  }
  return {
    root,
    origin,
    tick,
    inside,
    toggleDoor,
    toggleLamp,
    get opened() {
      return opened;
    },
    get lit() {
      return lit;
    },
  };
}
