import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { group, mesh, cyl, glow } from "../art";
import type { Physics } from "../physics";

const gilt = 0xe8b875,
  iron = 0x263848,
  teal = 0x215664,
  cedar = 0x9c4b3f;
const plate = new T.BoxGeometry();
const box = (
  root: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tint: number | T.Material,
) => {
  const m = mesh(root, plate, tint, x, y, z);
  m.scale.set(w, h, d);
  if (typeof tint !== "number" && tint.transparent) m.castShadow = false;
  return m;
};
const roofGlass = new T.MeshStandardMaterial({
  color: 0x98d2de,
  metalness: 0.25,
  roughness: 0.25,
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
});
export const ROPE_HEIGHT = 6.38,
  ROPE_HALF = 0.64,
  DOOR_Z = 1.83;
const wheelRadius = 0.44;
function gear(root: T.Group, radius: number, thickness: number, teeth: number) {
  const ring = mesh(
    root,
    new T.TorusGeometry(radius - 0.067, 0.061, 8, 48),
    gilt,
  );
  ring.rotation.y = Math.PI / 2;
  const hub = cyl(root, teal, 0, 0, 0, 0.108, 0.108, thickness * 1.4, 12);
  hub.rotation.z = Math.PI / 2;
  for (let i = 0; i < teeth; i++) {
    const a = (i * 2 * Math.PI) / teeth;
    box(
      root,
      0,
      Math.cos(a) * radius,
      Math.sin(a) * radius,
      thickness,
      0.136,
      0.1,
      i % 3 ? gilt : 0xfff0bb,
    ).rotation.x = a;
    if (i % 3 === 0)
      box(
        root,
        0,
        Math.cos(a) * radius * 0.48,
        Math.sin(a) * radius * 0.48,
        thickness * 0.85,
        radius * 0.79,
        0.06,
        i % 2 ? cedar : iron,
      ).rotation.x = a;
  }
}
export function cableCabin(ship: T.Group, phys: Physics, body: R.RigidBody) {
  const shell = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) =>
    phys.world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z),
      body,
    );
  const ends: {
    z: number;
    leaves: { s: number; root: T.Group; col: R.Collider }[];
  }[] = [];
  const rollers: T.Group[] = [];
  for (const s of [-1, 1]) {
    const x = s * 2.27;
    shell(x, 1.2, 0, 0.09, 2.4, 3.87);
    box(ship, x, 0.45, 0, 0.11, 0.79, 3.98, cedar);
    box(ship, x, 1.8, 0, 0.08, 1.48, 3.75, roofGlass);
    for (const z of [-1.89, -0.63, 0.63, 1.89])
      box(ship, x, 1.86, z, 0.103, 1.85, 0.076, gilt);
    for (const y of [0.87, 2.77]) box(ship, x, y, 0, 0.12, 0.12, 3.99, gilt);
    const z = DOOR_Z * s;
    for (const a of [-1, 1]) {
      box(ship, a * 1.875, 2.48, z, 0.115, 0.12, 1.41, iron).rotation.y =
        Math.PI / 2;
      box(ship, a * 1.82, 1.42, z, 0.083, 2.7, 0.13, gilt);
    }
    box(ship, 0, 2.74, z, 4.42, 0.28, 0.19, teal);
    box(ship, 0, 2.88, z, 4.55, 0.092, 0.24, gilt);
    box(ship, 0, 0.083, z, 4.54, 0.051, 0.27, iron);
    const leaves = [];
    for (const a of [-1, 1]) {
      const root = group(ship, 0, 0, z);
      root.name = "cable-door-" + s + "-" + a;
      const width = 1.3;
      const col = shell(a * 0.645, 1.36, z, width, 2.65, 0.095);
      box(root, 0, 0.38, 0, width, 0.7, 0.14, cedar);
      box(root, 0, 1.67, 0, width - 0.08, 1.86, 0.048, roofGlass);
      for (const v of [-1, 1])
        box(root, v * 0.613, 1.35, 0, 0.075, 2.68, 0.105, gilt);
      for (const y of [0.1, 0.78, 2.64])
        box(root, 0, y, 0, width, 0.085, 0.106, iron);
      box(root, -a * 0.45, 1.14, s * 0.089, 0.11, 0.23, 0.072, gilt);
      box(root, 0, 0.42, s * 0.081, 0.48, 0.084, 0.022, gilt);
      leaves.push({ s: a, root, col });
    }
    ends.push({ z, leaves });
    const axle = group(
      ship,
      s * ROPE_HALF,
      ROPE_HEIGHT + wheelRadius - 0.045,
      0,
    );
    axle.name = "cable-roller-" + s;
    gear(axle, wheelRadius, 0.2, 12);
    rollers.push(axle);
    box(ship, s * 0.48, 5.96, 0, 0.19, 1.45, 0.59, iron).rotation.z = s * 0.31;
    box(ship, s * 0.81, 6.52, 0, 0.15, 0.5, 0.36, cedar);
  }
  box(ship, 0, 4.82, 0, 0.34, 2.56, 0.42, teal);
  for (const y of [3.91, 4.34, 5.15, 5.53])
    box(ship, 0, y, 0, 0.46, 0.12, 0.48, gilt);
  box(ship, 0, 6.52, 0, 1.9, 0.135, 0.18, iron);
  box(ship, 0, 6.86, 0, 1.82, 0.16, 0.46, cedar);
  box(ship, 0, 7.15, 0, 0.54, 0.21, 0.49, gilt);

  shell(0, 3.08, 0, 4.44, 0.104, 3.9);
  const statusLight = new T.MeshBasicMaterial({ color: 0x99ffb8 });
  for (const s of [-1, 1])
    mesh(
      ship,
      new T.SphereGeometry(0.104, 10, 8),
      statusLight,
      0,
      2.79,
      s * 2.0,
    );
  const place = (side: number, open: number, updatePhysics: boolean) => {
    const v = T.MathUtils.smoothstep(open, 0, 1);
    for (const end of ends)
      for (const leaf of end.leaves) {
        const x = leaf.s * (0.649 + (Math.sign(end.z) === side ? 1.16 * v : 0));
        if (updatePhysics)
          leaf.col.setTranslationWrtParent({ x, y: 1.36, z: end.z });
        else leaf.root.position.x = x;
      }
    if (!updatePhysics)
      statusLight.color.setHex(
        open >= 0.999 ? 0x9cffc0 : open > 0 ? 0xffc873 : 0xec6352,
      );
  };
  return {
    occupied(p: T.Vector3, pos: T.Vector3, side: number) {
      return (
        Math.abs(p.z - pos.z - side * DOOR_Z) < 0.7 &&
        Math.abs(p.x - pos.x) < 2.43 &&
        p.y > pos.y - 0.35 &&
        p.y < pos.y + 2.75
      );
    },
    place,
    draw(side: number, open: number, distance: number) {
      place(side, open, false);
      for (const r of rollers) r.rotation.x = distance / wheelRadius;
    },
  };
}

function sign(root: T.Group, label: string, side: number) {
  const cvs = document.createElement("canvas");
  cvs.width = 768;
  cvs.height = 132;
  const g = cvs.getContext("2d")!;
  g.fillStyle = "#28434a";
  g.fillRect(0, 0, cvs.width, cvs.height);
  g.strokeStyle = "#e8b875";
  g.lineWidth = 5;
  g.strokeRect(9, 9, cvs.width - 18, cvs.height - 18);
  g.font = '68px "Noto Sans CJK SC","Microsoft YaHei",sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff3cc";
  g.fillText(label, cvs.width / 2, cvs.height / 2 + 3);
  const tex = new T.CanvasTexture(cvs);
  tex.colorSpace = T.SRGBColorSpace;
  const placard = mesh(
    root,
    new T.PlaneGeometry(4.7, 0.81),
    new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
    0,
    6.23,
    side * 3.91,
  );
  placard.rotation.y = side > 0 ? 0 : Math.PI;
}

export function cableTerminal(
  scene: T.Scene,
  phys: Physics,
  at: T.Vector3,
  side: number,
  label: string,
) {
  const terminal = group(scene, ...at.toArray());
  terminal.name = "cable-terminal-" + label;
  // Wheel, header and signage sit beside/behind the swept roof and hanger.
  for (const s of [-1, 1]) {
    const x = s * 4.36;
    const plinth = mesh(
      terminal,
      new T.CylinderGeometry(0.49, 0.78, 0.52, 8),
      cedar,
      x,
      0.24,
      0,
    );
    plinth.castShadow = true;
    box(terminal, x, 3.91, 0, 0.54, 7.81, 0.6, teal);
    phys.box(at.x + x, at.y + 3.9, at.z, 0.56, 7.8, 0.61);
    for (const y of [0.64, 1.04, 3.49, 5.3, 7.43])
      box(terminal, x, y, 0, 0.69, 0.14, 0.78, gilt);
    for (const z of [-1.54, 1.54]) {
      const brace = box(terminal, x, 6.81, z * 0.47, 0.3, 2.46, 0.34, cedar);
      brace.rotation.x = Math.sign(z) * 0.67;
      box(terminal, x, 7.67, z, 0.56, 0.26, 1.19, teal);
    }
    const root = group(terminal, x, 6.4, 0);
    root.name = "cable-drive-" + s;
    root.userData.dynamic = true;
    gear(root, 0.78, 0.26, 18);
    const small = group(terminal, x, 5.23, 0);
    small.userData.dynamic = true;
    gear(small, 0.36, 0.21, 12);
    terminal.userData[s > 0 ? "motor" : "return"] = [root, small];
    glow(terminal, x, 4.58, side * 0.38, 2.52, 0xffbe72, 0.58);
  }
  // The operating windows face the approach, outside the rail corridor.
  box(terminal, 0, 7.92, 0, 9.6, 0.36, 2.22, teal);
  box(terminal, 0, 8.16, 0, 9.85, 0.15, 2.39, gilt);
  phys.box(at.x, at.y + 7.92, at.z, 9.6, 0.36, 2.22);
  for (const x of [-3.35, 3.35]) {
    box(terminal, x, 3.16, side * 3.78, 0.28, 6.25, 0.29, cedar);
    phys.box(at.x + x, at.y + 3.16, at.z + side * 3.78, 0.29, 6.25, 0.29);
  }
  box(terminal, 0, 6.22, side * 3.77, 7.05, 1.03, 0.23, iron);
  sign(terminal, label, side);
  const lamp = new T.MeshBasicMaterial({ color: 0x95ffba });
  for (const x of [-2.82, 2.82]) {
    box(terminal, x, 1.8, side * 3.83, 0.27, 0.42, 0.29, iron);
    mesh(
      terminal,
      new T.SphereGeometry(0.138, 12, 8),
      lamp,
      x,
      2.0,
      side * 3.99,
    );
  }
  return {
    draw(distance: number, signal: "board" | "busy" | "wait") {
      lamp.color.setHex(
        signal === "board" ? 0x95ffba : signal === "busy" ? 0xffbd65 : 0xeb6456,
      );
      for (const key of ["motor", "return"]) {
        const [a, b] = terminal.userData[key] as T.Group[];
        a.rotation.x = distance / 0.78;
        b.rotation.x = -distance / 0.36;
      }
    },
  };
}
