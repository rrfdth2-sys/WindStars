import { stopsOf } from "./stations";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { Physics } from "../physics";
import { group, mesh, cyl, glow, V } from "../art";
import { routes, type Feature } from "./layout";
type Stop = {
  deck: T.Vector3;
  call: T.Vector3;
  safe: T.Vector3;
  gate?: (closed: boolean) => void;
  name?: string;
};
export interface Carrier {
  label: string;
  line?: Feature;
  supported(p: T.Vector3): boolean;
  closest(): number;
  stops: Stop[];
  pos: T.Vector3;
  collider: R.Collider;
  moving: boolean;
  destination: number;
  station: number;
  aboard(p: T.Vector3): boolean;
  floor(): number;
  advance(p: T.Vector3, ride: boolean): T.Vector3 | null;
  draw(a: number): void;
  berth(): T.Vector3;
  interact(p: T.Vector3): { prompt: string; action: () => void } | undefined;
}
export function carrier(
  phys: Physics,
  ship: T.Group,
  stops: Stop[],
  line?: Feature,
): Carrier {
  const pos = stops[0].deck.clone(),
    old = pos.clone(),
    delta = new V();
  ship.position.copy(pos);
  ship.userData.dynamic = true;
  const body = phys.world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(
      pos.x,
      pos.y,
      pos.z,
    ),
  );
  const collider = phys.world.createCollider(
    R.ColliderDesc.cuboid(2.5, 0.21, 2).setTranslation(0, -0.21, 0),
    body,
  );
  let from = 0,
    to = 0,
    frame = 0,
    duration = 1,
    direction = 1,
    requested = 0,
    passenger = false;
  const aboard = (p: T.Vector3) =>
    Math.abs(p.x - pos.x) < 2.5 &&
    Math.abs(p.z - pos.z) < 2 &&
    Math.abs(p.y - pos.y) < 0.076;
  const label = line ? line.title : "云舟";
  const supported = (p: T.Vector3) =>
    passenger &&
    from !== to &&
    Math.abs(p.x - pos.x) < 2.6 &&
    Math.abs(p.z - pos.z) < 2.1 &&
    p.y >= pos.y - 0.1 &&
    p.y < pos.y + 2.65;
  const closest = () => (frame < duration / 2 ? from : to);
  function gates() {
    stops.forEach((stop, i) => stop.gate?.(from !== to || i !== from));
  }
  gates();
  function depart(index: number, rider = false) {
    if (from !== to || index === from) return;
    frame = 0;
    requested = index;
    passenger = rider;
    direction = Math.sign(index - from);
    // Long recalls traverse the same surveyed legs as passengers. Never
    // cut straight across the intermediate island or teleport a vessel.
    to = from + direction;
    gates();
    duration = line
      ? Math.max(
          245,
          Math.ceil(
            (stops[from].deck.distanceTo(stops[to].deck) * 60) /
              (line.kind === "lift" ? 4 : 14),
          ),
        )
      : 360;
  }
  const service = {
    label,
    line,
    supported,
    closest,
    aboard,
    collider,
    stops,
    pos,
    get destination() {
      return to;
    },
    get station() {
      return from;
    },
    get moving() {
      return from !== to;
    },
    floor: () => pos.y,
    advance(p: T.Vector3, ride: boolean) {
      old.copy(pos);
      if (from !== to) {
        const t = ++frame / duration,
          s = t * t * (3 - 2 * t);
        pos.lerpVectors(stops[from].deck, stops[to].deck, s);
        if (line?.kind === "cable")
          pos.y +=
            Math.sin(s * Math.PI) *
            Math.min(54, stops[from].deck.distanceTo(stops[to].deck) * 0.26);
        if (line?.kind === "boat") {
          // Leave and approach along the seaward normal. A straight diagonal
          // chord to the middle island used to brush the waiting passenger.
          const a = stops[from],
            b = stops[to];
          const out = (p: Stop) => Math.sign(p.deck.z - p.safe.z);
          const ease = s * s * (3 - 2 * s);
          pos.x = T.MathUtils.lerp(a.deck.x, b.deck.x, ease);
          pos.z =
            T.MathUtils.lerp(a.deck.z, b.deck.z, ease) +
            36 * s * (1 - s) * ((1 - s) * out(a) + s * out(b));
          pos.y += Math.sin(s * Math.PI) * 9;
        }
        if (frame >= duration) {
          from = to;
          frame = 0;
          passenger = false;
          if (from !== requested) depart(requested);
          else gates();
        }
      }
      body.setNextKinematicTranslation(pos);
      return ride ? delta.subVectors(pos, old) : null;
    },
    draw(alpha: number) {
      ship.position.lerpVectors(old, pos, alpha);
    },
    berth() {
      return stops[closest()].safe.clone();
    },
    interact(p: T.Vector3) {
      const nearby = stops.findIndex((s) => p.distanceTo(s.call) < 3);
      const on =
        aboard(p) &&
        Math.abs(p.x - pos.x) < 2.05 &&
        Math.abs(p.z - pos.z) < 1.56;
      if (from !== to) {
        if (line && supported(p))
          return { prompt: "行驶中 → " + stops[to].name, action() {} };
        if (nearby >= 0 && !on)
          return { prompt: label + "行驶中 · 请在站台等候", action() {} };
        return;
      }
      if (on) {
        const next =
          from === 0
            ? 1
            : from === stops.length - 1
              ? from - 1
              : from +
                (Math.abs(p.x - pos.x) < 0.52
                  ? direction
                  : Math.sign(p.x - pos.x));
        const twoWays = from > 0 && from < stops.length - 1;
        return {
          prompt: line
            ? line.title +
              " → " +
              stops[next].name +
              (twoWays ? " · 左右换向" : "")
            : next
              ? "乘云舟去天衡台"
              : "乘云舟回云栈",
          action: () => depart(next, true),
        };
      }
      if (line && nearby === from)
        return { prompt: label + "已靠站 · 走到甲板中间", action() {} };
      if (nearby >= 0 && from !== nearby)
        return { prompt: "召回" + label, action: () => depart(nearby) };
    },
  };
  phys.carriers.push(service);
  return service;
}
export function connections(scene: T.Scene, phys: Physics) {
  for (const f of routes) {
    const ship = group(scene),
      lift = f.kind === "lift",
      cable = f.kind === "cable";
    const gold = 0xe3ad59,
      teal = 0x206170;
    const block = (
      root: T.Group,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
    ) => mesh(root, new T.BoxGeometry(w, h, d), color, x, y, z);
    block(ship, 0, -0.23, 0, 5, 0.38, 4, teal);
    for (let j = -5; j <= 5; j++)
      block(
        ship,
        j * 0.45,
        -0.05,
        0,
        0.44,
        0.1,
        3.96,
        j % 2 ? 0xb77745 : 0xd19762,
      );
    for (let s of [-1, 1]) {
      block(ship, s * 2.45, -0.05, 0, 0.08, 0.17, 4, gold);
      for (let end of [-1, 1]) {
        const x = s * 2.21,
          z = 1.74 * end;
        cyl(ship, teal, x, 1.52, z, 0.085, 0.105, 3.1, 8);
        cyl(ship, gold, x, 2.69, z, 0.16, 0.16, 0.16, 8);
        glow(ship, x, 2.38, z, 1.65, 0xffde86, 0.72);
      }
    }
    if (cable || lift) {
      for (const s of [-1, 1])
        block(ship, s * 1.29, 3.2, 0, 2.74, 0.13, 4.43, teal).rotation.z =
          -s * 0.24;
      block(ship, 0, 3.6, 0, 0.16, 0.22, 4.6, gold);
    } else {
      for (const r of [1.3, 1.46])
        mesh(
          ship,
          new T.TorusGeometry(r, 0.04, 6, 40),
          gold,
          0,
          0.025,
          0,
        ).rotation.x = Math.PI / 2;
    }
    const stations = stopsOf(f);
    const stops = f.points.map(([x, y, z], i) => {
      const deck = new V(x, y, z);
      const { side: dz, title: name, z: bank } = stations[i];
      // Raise the lip just beyond the deck tolerance (same as the S2 ferry).
      // A coplanar gap can pin the capsule against the stationary boat edge.
      const safe = new V(x, y + 0.082, bank);
      const pier = group(scene, ...safe.toArray());
      block(pier, 0, -0.19, 0, 5.8, 0.38, 3, teal);
      phys.box(safe.x, safe.y - 0.19, safe.z, 5.8, 0.38, 3.28);
      for (let k = -5; k <= 5; k++)
        block(pier, k * 0.515, 0.009, 0, 0.49, 0.032, 3.26, 0xc5895b);
      for (const s of [-1, 1]) {
        cyl(pier, teal, 2.64 * s, 1, 0, 0.1, 0.16, 2, 8);
        cyl(pier, gold, 2.64 * s, 2.1, 0, 0.27, 0.27, 0.36, 8);
        glow(pier, 2.64 * s, 2.11, 0, 2.8, 0xffb755);
      }
      // Retract the barrier only when a stationary deck is actually present.
      const stopBar = group(scene, x, y, z + dz * 2.24);
      stopBar.userData.dynamic = true;
      for (const h of [0.38, 0.93])
        block(stopBar, 0, h, 0, 5.33, 0.09, 0.09, gold);
      for (const a of [-1.3, 0, 1.3])
        block(stopBar, a, 0.65, 0, 0.08, 0.61, 0.08, teal);
      const barrier = phys.box(x, y + 0.54, z + dz * 2.24, 5.36, 1.08, 0.12);
      const gate = (closed: boolean) => {
        stopBar.visible = closed;
        barrier.setEnabled(closed);
      };
      if (lift && f.points[0][3].startsWith("L-") && i === 1) {
        for (const s of [-1, 1]) {
          const a = 3.08 * s;
          block(pier, a, 0.59, -dz * 3.55, 0.16, 1.18, 4.32, teal);
          phys.box(x + a, y + 0.59, z, 0.16, 1.18, 4.32);
          block(pier, a, 1.22, -dz * 3.55, 0.19, 0.09, 4.32, gold);
        }
        block(pier, 0, 0.59, -dz * 5.66, 6.34, 1.18, 0.16, teal);
        phys.box(x, y + 0.59, z - dz * 2.11, 6.34, 1.18, 0.16);
      }
      return { deck, safe, call: safe, name, gate };
    });
    if (cable || lift)
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1].deck,
          b = stops[i].deck;
        for (const s of [-1, 1]) {
          const points = Array.from({ length: 61 }, (_, k) => {
            const t = k / 60,
              p = a.clone().lerp(b, t);
            p.x += s * (lift ? 2.64 : 0.41);
            p.y += lift
              ? 3.9
              : 4.28 +
                Math.sin(t * Math.PI) * Math.min(54, a.distanceTo(b) * 0.26);
            return p;
          });
          mesh(
            scene,
            new T.TubeGeometry(new T.CatmullRomCurve3(points), 60, 0.059, 6),
            0x4b3c41,
          );
        }
      }
    carrier(phys, ship, stops, f);
  }
}
