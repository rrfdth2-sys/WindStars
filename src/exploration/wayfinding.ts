import * as T from "three";
import { trial } from "../cartography/active";
import { layout } from "../cartography/layout";
import original from "../cartography/world.json";
import { pool } from "../cartography/water/map";
import {
  wayGoal,
  wayMarks,
  wayNodes,
  waySigns,
  planWay,
  type WayGoal,
  type WayPlan,
  type WayPoint,
  type Sign,
} from "../cartography/wayfinding";
import type { Layer } from "../core/protocol";
import type { Physics } from "../physics";
import type { WorldCore } from "../world/world";
import "./wayfinding.css";
const key = "windstars.wayfinding.1";
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

function signTexture(s: Sign) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 236;
  const p = c.getContext("2d")!;
  p.roundRect(4, 4, 504, 228, 15);
  p.fillStyle = "#182630";
  p.fill();
  p.strokeStyle = "#b89966";
  p.lineWidth = 5;
  p.stroke();
  p.fillStyle = "#f5e1b9";
  p.font = '600 36px "Noto Sans CJK SC", sans-serif';
  p.fillText(s.title, 24, 52, 463);
  p.fillStyle = "#997b51";
  p.fillRect(24, 66, 463, 2);
  p.font = '28px "Noto Sans CJK SC", sans-serif';
  for (let i = 0; i < s.lines.length; i++) {
    const [kind, text] = s.lines[i],
      mark = wayMarks[kind],
      y = 105 + i * 32;
    p.fillStyle = mark.color;
    p.fillText(mark.glyph, 24, y, 27);
    p.fillStyle = "#e6e2d3";
    p.fillText(text, 62, y, 424);
  }
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
const required = [
  "prism-atrium",
  "ore-line",
  "miners-loop",
  "dry-descent",
  "tide-hall",
  "vault-link",
  "river-balcony",
  "fern-descent",
  "ore-lift",
];
export class CaveGuide {
  target: WayGoal | undefined;
  plan: WayPlan | undefined;
  signs = true;
  readonly available = required.every((id) => {
    const f = layout.features.find((f) => f.id === id),
      base = original.features.find((f) => f.id === id);
    return (
      !!f &&
      !!base &&
      f.kind === base.kind &&
      JSON.stringify(f.points) === JSON.stringify(base.points)
    );
  });
  private readonly params: Storage | undefined;
  private stateKey = "";
  private last: WayPoint | undefined;
  private lastMode = "";
  private readonly hud = document.getElementById("way-hud")!;
  private readonly boards: { data: Sign; mesh: T.Mesh }[] = [];
  constructor(
    scene: T.Scene,
    private readonly world: WorldCore,
    private readonly phys: Physics,
  ) {
    try {
      // Browser showcase isolation is permanent. Android uses its normal
      // private origin, but this key never enters the game save schema.
      this.params = trial ? sessionStorage : localStorage;
      const state = JSON.parse(this.params.getItem(key) ?? "null");
      if (this.available && typeof state?.target === "string")
        this.target = wayGoal(state.target);
      this.signs = state?.signs !== false;
    } catch {
      /* preferences are optional; play with an in-memory guide */
    }
    if (!this.available) return;
    const group = new T.Group();
    group.name = "wayfinding/boards";
    group.userData.dynamic = true; // preserve atlas UVs and distance culling
    scene.add(group);
    const plane = new T.PlaneGeometry(1.95, 0.9);
    for (const data of waySigns) {
      const { x, y, z } = data.at;
      const mesh = new T.Mesh(
        plane,
        new T.MeshBasicMaterial({
          map: signTexture(data),
          alphaTest: 0.6,
          toneMapped: false,
        }),
      );
      mesh.position.set(x, y, z);
      mesh.name = "wayfinding/" + data.id;
      mesh.visible = false;
      mesh.userData.wayfinding = data.id;
      group.add(mesh);
      this.boards.push({ data, mesh });
    }
  }
  /** A plain-language version of the nearest physical decision sign.
   * This still works with the map closed and an untracked destination. */
  signHint(p: T.Vector3, layer: Layer) {
    if (!this.available || !this.signs) return undefined;
    let best: Sign | undefined,
      d = 8.5 ** 2;
    for (const sign of waySigns) {
      const dx = p.distanceToSquared(sign.at);
      if (sign.at.layer === layer && dx < d) {
        best = sign;
        d = dx;
      }
    }
    if (!best) return undefined;
    const first = best.lines[0],
      second = best.lines[1];
    return (
      wayMarks[first[0]].glyph +
      " " +
      first[1] +
      (second ? "　" + wayMarks[second[0]].glyph + " " + second[1] : "")
    );
  }
  private persist() {
    try {
      this.params?.setItem(
        key,
        JSON.stringify({ target: this.target?.id ?? null, signs: this.signs }),
      );
    } catch {
      /* a full storage quota cannot prevent navigation */
    }
  }
  select(g?: WayGoal) {
    this.target = this.available ? g : undefined;
    this.last = undefined;
    this.plan = undefined;
    if (!this.target) this.hud.hidden = true;
    this.persist();
  }
  setSigns(show: boolean) {
    this.signs = show;
    if (!show) for (const b of this.boards) b.mesh.visible = false;
    this.persist();
  }
  // The only dynamic walk link is the short join from the player to an
  // already surveyed edge. Validate floor, water and player-width clearance
  // using read-only queries; never stream physics or advance the real body.
  private joins = (a: WayPoint, b: WayPoint) => {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      dy = b.y - a.y,
      d = Math.hypot(dx, dz);
    if (d < 0.07) return Math.abs(dy) < 0.64;
    if (Math.abs(dy) > 0.52 * d + 0.54) return false;
    const len = Math.hypot(dx, dy, dz),
      dir = v(dx / len, dy / len, dz / len);
    for (const s of [-0.25, 0, 0.25])
      for (const h of [0.58, 1.29]) {
        const origin = v(a.x - (dz / d) * s, a.y + h, a.z + (dx / d) * s);
        if (this.phys.ray(origin, dir, len + 0.015) < len - 0.025) return false;
      }
    const n = Math.max(1, Math.ceil(d / 0.63));
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        x = a.x + dx * t,
        y = a.y + dy * t,
        z = a.z + dz * t;
      const floor = this.phys.surface(x, y, z);
      if (Math.abs(floor - y) > 0.4 || pool({ x, y: floor + 0.13, z }))
        return false;
    }
    return true;
  };
  update(
    p: T.Vector3,
    layer: Layer,
    wet: boolean,
    camera: T.Camera,
    suspended: boolean,
  ) {
    if (this.boards.length) {
      let shown = 0;
      for (const { data, mesh } of this.boards) {
        mesh.visible =
          this.signs &&
          !suspended &&
          layer === data.at.layer &&
          mesh.position.distanceToSquared(p) < 19 ** 2 &&
          shown < 2;
        if (mesh.visible) {
          shown++;
          // Classic fixed-location facing sign; rotates only around one axis,
          // no reveal through walls (depth-tested) and no light component.
          mesh.rotation.y = Math.atan2(
            camera.position.x - data.at.x,
            camera.position.z - data.at.z,
          );
        }
      }
    }
    if (!this.target || suspended) {
      this.hud.hidden = true;
      return;
    }
    const ore = this.phys.carriers.find(
      (c) => c.line?.id === "ore-lift" && (c.aboard(p) || c.supported(p)),
    );
    const mode = ore
      ? ore.moving
        ? "riding"
        : "docked"
      : wet
        ? "wet"
        : "on-foot";
    if (
      !this.last ||
      this.last.layer !== layer ||
      this.lastMode !== mode ||
      p.distanceToSquared(this.last) > 0.38 ** 2
    ) {
      const point = { x: p.x, y: p.y, z: p.z, layer };
      this.last = point;
      this.lastMode = mode;
      if (ore && mode === "docked") {
        const up = ore.station === 0,
          wantsRide = up
            ? this.target.node === "ore-upper"
            : this.target.node !== "ore-upper";
        this.plan = {
          state: "lift",
          kind: "lift",
          line: [],
          remaining: 0,
          label: wantsRide
            ? "已登梯 · " + (up ? "↑ 上行到银松林" : "↓ 下行到矿脉")
            : "已到站 · 向北走回候台",
          detail: wantsRide
            ? "点交互或按 F 启动青铜矿梯。"
            : "走离梯厢后按原路继续。",
        };
      } else {
        this.plan = planWay(
          point,
          this.target,
          {
            layerAt: (a) => this.world.layer(v(a.x, a.y, a.z)),
            joins: this.joins,
          },
          mode === "docked" ? "on-foot" : mode,
        );
      }
    }
    const plan = this.plan;
    if (!plan) return;
    const mark = wayMarks[plan.kind];
    const stamp = [
      this.target.id,
      plan.state,
      plan.label,
      plan.detail,
      plan.remaining,
    ].join("|");
    if (stamp !== this.stateKey) {
      this.stateKey = stamp;
      this.hud.dataset.state = plan.state;
      const target = wayNodes[this.target.node];
      this.hud.style.setProperty("--way-accent", mark.color);
      this.hud.children[0].textContent =
        mark.glyph +
        "　" +
        target.title +
        (plan.remaining > 0 ? " · 约 " + plan.remaining + " m" : "");
      this.hud.children[1].textContent = plan.label;
      this.hud.children[2].textContent = plan.detail;
    }
    this.hud.hidden = false;
  }
}
