import { height } from "../land";
import { CableGuide, motorPosition } from "./cable-guide";
import {
  cableCabin,
  cableTerminal,
  ROPE_HALF,
  ROPE_HEIGHT,
} from "./cable-cabin";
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
  end?: number;
  terminal?: ReturnType<typeof cableTerminal>;
};
type DoorPhase = "open" | "closing" | "locked" | "opening" | "reopening";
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
  advance(p: T.Vector3, ride: boolean, next?: T.Vector3): T.Vector3 | null;
  cableStatus?: {
    doors: DoorPhase;
    opening: number;
    distance: number;
    velocity: number;
    motor: "idle" | "accelerating" | "cruise" | "braking";
    side: number;
  };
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
  const guide = (a: number, b: number) =>
    new CableGuide(stops[a].deck, stops[b].deck);
  const cabin =
    line?.kind === "cable" ? cableCabin(ship, phys, body) : undefined;
  let cableGuide: CableGuide | undefined,
    fraction = 0;
  let mode: DoorPhase = "open",
    open = 1,
    lastOpen = 1;
  let distance = 0,
    lastDistance = 0;
  let motor: NonNullable<Carrier["cableStatus"]>["motor"] = "idle";
  const rampTicks = 105,
    closeTicks = 45,
    openTicks = 38;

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
    (!cabin || mode === "locked") &&
    Math.abs(p.x - pos.x) < 2.6 &&
    Math.abs(p.z - pos.z) < 2.1 &&
    p.y >= pos.y - 0.1 &&
    p.y < pos.y + 2.65;
  const closest = () => (frame < duration / 2 ? from : to);
  const boardingSide = () => stops[from].end ?? 1;
  function gates() {
    const access = cabin
      ? mode !== "locked" && mode !== "opening"
      : from === to;
    stops.forEach((stop, i) => stop.gate?.(!access || i !== from));
  }
  cabin?.place(boardingSide(), open, true);
  gates();
  function depart(index: number, rider = false) {
    if (from !== to || index === from || (cabin && mode !== "open")) return;
    frame = 0;
    fraction = 0;
    if (cabin) mode = "closing";
    requested = index;
    passenger = rider;
    direction = Math.sign(index - from);
    // Long recalls traverse the same surveyed legs as passengers. Never
    // cut straight across the intermediate island or teleport a vessel.
    to = from + direction;
    gates();
    cableGuide =
      line?.kind === "cable"
        ? guide(Math.min(from, to), Math.max(from, to))
        : undefined;
    duration = line
      ? Math.max(
          245,
          Math.ceil(
            ((cableGuide?.getLength() ??
              stops[from].deck.distanceTo(stops[to].deck)) *
              60) /
              (line.kind === "lift" ? 4 : cabin ? 13.2 : 14),
          ) + (cabin ? rampTicks : 0),
        )
      : 360;
  }
  const service: Carrier = {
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
      return from !== to || (!!cabin && mode !== "open");
    },
    get cableStatus() {
      return cabin
        ? {
            doors: mode,
            opening: open,
            distance,
            velocity: (distance - lastDistance) * 60,
            motor,
            side: boardingSide(),
          }
        : undefined;
    },
    floor: () => pos.y,
    advance(p: T.Vector3, ride: boolean, next?: T.Vector3) {
      old.copy(pos);
      lastOpen = open;
      lastDistance = distance;
      if (cabin && mode === "closing") {
        const side = boardingSide();
        if (
          cabin.occupied(p, pos, side) ||
          (next && cabin.occupied(next, pos, side))
        ) {
          to = requested = from;
          passenger = false;
          mode = "reopening";
          gates();
        } else {
          open = Math.max(0, open - 1 / closeTicks);
          if (open === 0 && (!passenger || aboard(p))) {
            mode = "locked";
            gates();
          }
        }
      } else if (cabin && (mode === "opening" || mode === "reopening")) {
        open = Math.min(1, open + 1 / openTicks);
        if (open === 1) {
          mode = "open";
          gates();
        }
      } else if (from !== to) {
        const t = ++frame / duration,
          s = t * t * (3 - 2 * t);
        pos.lerpVectors(stops[from].deck, stops[to].deck, s);
        if (cableGuide) {
          const r = Math.min(0.24, rampTicks / duration);
          const position = motorPosition(t, r);
          cableGuide.getPointAt(direction > 0 ? position : 1 - position, pos);
          distance +=
            direction * (position - fraction) * cableGuide.getLength();
          fraction = position;
          motor = t < r ? "accelerating" : t > 1 - r ? "braking" : "cruise";
        }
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
          if (cabin) {
            mode = "opening";
            motor = "idle";
            if (from !== requested) {
              // Multi-stop studio drafts share the same dispatch rule:
              // an empty recall passes intermediate stops still locked.
              mode = "open";
              depart(requested);
              mode = "locked";
            }
          } else if (from !== requested) depart(requested);
          gates();
        }
      }
      cabin?.place(boardingSide(), open, true);
      body.setNextKinematicTranslation(pos);
      return ride ? delta.subVectors(pos, old) : null;
    },
    draw(alpha: number) {
      ship.position.lerpVectors(old, pos, alpha);
      if (cabin) {
        const displacement = T.MathUtils.lerp(lastDistance, distance, alpha);
        cabin.draw(
          boardingSide(),
          T.MathUtils.lerp(lastOpen, open, alpha),
          displacement,
        );
        stops.forEach((stop, i) =>
          stop.terminal?.draw(
            displacement,
            i === from
              ? mode === "open"
                ? "board"
                : mode === "locked"
                  ? "wait"
                  : "busy"
              : i === to && mode === "locked"
                ? "busy"
                : "wait",
          ),
        );
      }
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
      if (cabin && mode !== "open") {
        if (nearby >= 0 || aboard(p) || supported(p)) {
          const hint = (
            {
              closing: "正在关门 · 请远离门槛",
              locked:
                motor === "accelerating"
                  ? "牵引启动"
                  : motor === "braking"
                    ? "制动进站"
                    : "运行中",
              opening: "已停稳 · 正在开门",
              reopening: "门口有阻挡 · 重新开门",
            } as const
          )[mode];
          return {
            prompt: mode === "locked" ? hint + " → " + stops[to].name : hint,
            action() {},
          };
        }
        return;
      }
      if (from !== to) {
        if (line && supported(p))
          return { prompt: "行驶中 → " + stops[to].name, action() {} };
        if (nearby >= 0 && !on)
          return { prompt: label + "行驶中 · 请在站台等候", action() {} };
        return;
      }
      if (on) {
        if (
          cabin &&
          (Math.abs(p.x - pos.x) > 1.48 || Math.abs(p.z - pos.z) > 0.96)
        )
          return { prompt: "请走进车厢中央再发车", action() {} };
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
            ? (cabin ? "关门发车" : line.title) +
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
        return {
          prompt:
            label +
            (cabin ? "已开门 · 上车后交互发车" : "已靠站 · 走到甲板中间"),
          action() {},
        };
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
    // Side handrails leave both Z ends open for level boarding.
    for (const s of [-1, 1]) {
      for (const y of [0.36, 0.93])
        block(ship, s * 2.28, y, 0, 0.068, 0.072, 3.6, gold);
      block(ship, s * 2.31, 0.61, 0, 0.07, 0.54, 2.88, teal);
      for (const z of [-1.74, 1.74]) {
        cyl(ship, gold, s * 2.21, 3.08, z, 0.04, 0.19, 0.32, 8);
        cyl(ship, 0xffbd65, s * 2.21, 2.36, z, 0.185, 0.15, 0.38, 8);
      }
    }
    if (cable || lift) {
      for (const s of [-1, 1])
        block(ship, s * 1.29, 3.2, 0, 2.74, 0.13, 4.43, teal).rotation.z =
          -s * 0.24;
      block(ship, 0, 3.6, 0, 0.16, 0.22, 4.6, gold);
    } else {
      // Twin lacquered runners and golden fins distinguish the star boat
      // from the box-section lifts. Under-deck ornaments never obstruct exits.
      const hull = mesh(
        ship,
        new T.CylinderGeometry(1, 0.48, 0.81, 12),
        teal,
        0,
        -0.65,
        0,
      );
      hull.scale.set(2.7, 1, 2.43);
      for (const s of [-1, 1]) {
        const fin = mesh(
          ship,
          new T.OctahedronGeometry(1),
          0xf9d985,
          s * 2.75,
          -0.37,
          0,
        );
        fin.scale.set(0.84, 0.13, 1.92);
        fin.rotation.z = 0.36 * s;
        for (const z of [-1.68, 1.68]) {
          const stone = mesh(
            ship,
            new T.OctahedronGeometry(0.21),
            0x82f1ee,
            s * 1.67,
            -0.76,
            z,
          );
          stone.scale.y = 2.51;
          glow(ship, s * 1.67, -0.95, z, 2.26, 0x84ffff, 0.75);
        }
      }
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
      const terminal = cable
        ? cableTerminal(scene, phys, deck, dz, name)
        : undefined;
      return { deck, safe, call: safe, name, gate, end: dz, terminal };
    });
    if (cable || lift)
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1].deck,
          b = stops[i].deck,
          guide = cable ? new CableGuide(a, b) : undefined;
        if (guide)
          for (const t of [0.24, 0.52, 0.8]) {
            const at = guide.getPoint(t);
            const y = at.y + ROPE_HEIGHT;
            const x = at.x + 5.8,
              lo = height(x, at.z) - 0.25,
              H = y - lo;
            const mast = group(scene, x, lo, at.z);
            cyl(mast, teal, 0, H / 2, 0, 0.29, 0.56, H, 10);
            phys.disc(x, lo + H / 2, at.z, 0.44, H / 2);
            for (const h of [1.2, H * 0.52, H - 0.7, H + 0.1])
              cyl(mast, gold, 0, h, 0, 0.52, 0.54, 0.2, 10);
            block(mast, -2.87, H + 0.39, 0, 7.51, 0.31, 0.46, teal);
            block(mast, -2.87, H + 0.62, 0, 7.64, 0.085, 0.48, gold);
            for (const side of [-1, 1])
              cyl(
                mast,
                gold,
                -5.8 + side * ROPE_HALF,
                H + 0.21,
                0,
                0.078,
                0.078,
                0.39,
                8,
              );
            glow(mast, 0, H + 0.95, 0, 3.25, 0xffc582, 0.73);
          }
        for (const s of [-1, 1]) {
          const points = Array.from({ length: 61 }, (_, k) => {
            const t = k / 60,
              p = guide ? guide.getPoint(t) : a.clone().lerp(b, t);
            p.x += s * (lift ? 2.64 : ROPE_HALF);
            p.y += lift ? 3.9 : ROPE_HEIGHT;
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
