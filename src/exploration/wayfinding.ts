import * as T from "three";
import { area, ground, riverPass } from "../land";
import { districtAt, trial } from "../cartography/active";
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
// This preference has a separate lifetime from SaveBook. In a disposable
// v2 copy, changing a route or sign must not update the original guide.
const key = import.meta.env.VITE_WS_M02_RIDGE_SADDLE_TRIAL === "1" ? "windstars.u01-g-ridge-saddle-joint-copy-v2.wayfinding.1"
  : import.meta.env.VITE_WS_M02_RIDGE_LINK === "1" ? "windstars.u01-g-ridge-link-copy-v2.wayfinding.1"
  : import.meta.env.VITE_WS_M02_RIDGE_WEST === "1" ? "windstars.u01-g-ridge-west-copy-v2.wayfinding.1"
  : import.meta.env.VITE_WS_M02_DUAL_END_POCKETS === "1" ? "windstars.u01-g-dual-end-copy-v2.wayfinding.1"
  : import.meta.env.VITE_WS_M02_MIRROR_TRUNK_SHORE === "1" ? "windstars.u01-g-mirror-trunk-shore-copy-v2.wayfinding.1"
  : import.meta.env.VITE_WS_M02_SILVER_WEST_POCKET === "1" ? "windstars.u01-g-silver-west-copy-v2.wayfinding.1"
  : import.meta.env.VITE_WS_M02_MIRROR_TRUNK_POCKET === "1" ? "windstars.u01-g-mirror-trunk-copy-v2.wayfinding.1"
  : import.meta.env.VITE_WS_U01_G === "1" ? "windstars.u01-g-copy-v2.wayfinding.1"
  : import.meta.env.VITE_WS_U01_V2_COPY === "1"
  ? "windstars.u01-copy-v2.wayfinding.1" : "windstars.wayfinding.1";
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// Fixed limestone/bronze markers belong to the mine, not the camera.
function signTexture(s: Sign) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 236;
  const p = c.getContext("2d")!;
  const stone = p.createLinearGradient(0, 0, 0, 236);
  stone.addColorStop(0, "#645d4a");
  stone.addColorStop(.48, "#413d32");
  stone.addColorStop(1, "#302c25");
  p.fillStyle = stone;
  p.fillRect(0, 0, 512, 236);
  for (let i = 0; i < 75; i++) {
    p.fillStyle = i % 2 ? "#c8a47418" : "#14141035";
    p.fillRect((i * 157) % 512, (i * 43) % 236, 20 + (i * 23) % 77, 1 + i % 3);
  }
  p.strokeStyle = "#ac9566";
  p.lineWidth = 3;
  p.strokeRect(10, 10, 492, 216);
  for (const x of [21,491]) for (const y of [22,214]) {
    p.beginPath();
    p.arc(x, y, 6, 0, Math.PI * 2);
    p.fillStyle = "#c4a772";
    p.fill();
    p.fillStyle = "#443629";
    p.fillRect(x - 4, y, 8, 2);
  }
  p.font = '600 38px "Noto Sans CJK SC", sans-serif';
  p.fillStyle = "#ffecbc";
  p.fillText(s.title, 41, 59, 426);
  p.fillStyle = "#a98d60";
  p.fillRect(41, 71, 430, 2);
  p.font = 'bold 28px "Noto Sans CJK SC", sans-serif';
  for (let i = 0; i < s.lines.length; i++) {
    const [kind, text] = s.lines[i], y = 111 + i * 31;
    p.fillStyle = kind === "wet" ? "#aed7cc" : "#eacc8d";
    p.fillText(wayMarks[kind].glyph, 41, y, 30);
    p.fillStyle = "#fcf2dc";
    p.fillText(text, 83, y, 389);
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
    const rock = ["network/rock","network/geology"]
      .map(name=>scene.getObjectByName(name))
      .filter((object)=>object instanceof T.Mesh);
    if (!rock.length) return;
    for (const shell of rock) shell.updateWorldMatrix(true, false);
    const ray = new T.Raycaster();
    ray.far = 9;
    const width = 1.78, height = .82;
    const front = new T.PlaneGeometry(width, height);
    const base = new T.BoxGeometry(width + .08, height + .08, .54);
    const bronze = new T.MeshStandardMaterial({color:0x564633, roughness:.83});
    for (const data of waySigns) {
      const { x, y, z } = data.at;
      const anchor = v(x, y - .72, z);
      const choices = [v(0,0,1), v(-1,0,0), v(0,0,-1), v(1,0,0)]
        .flatMap((direction) => {
          const side = v(direction.z,0,-direction.x);
          for (const slide of [0, -.55, .55, -1.1, 1.1, -1.65, 1.65, -2.2, 2.2]) {
            const origin = anchor.clone().addScaledVector(side,slide);
            const probe = (u:number,h:number) => {
              ray.set(origin.clone().addScaledVector(side,u).add(v(0,h,0)),direction);
              return ray.intersectObjects(rock,false)[0];
            };
            const middle = probe(0,0);
            if (!middle || middle.distance < .95 || middle.distance > 7 ||
                !middle.face?.normal || Math.abs(middle.face?.normal.dot(direction)) < .86) continue;
            const corners = [-width*.5,width*.5].flatMap(u => [-height*.5,height*.5].map(h => probe(u,h)));
            if (corners.some(c => !c || Math.abs(c.distance-middle.distance) > .20 ||
                !c.face?.normal || Math.abs(c.face.normal.dot(direction)) < .68)) continue;
            return [{ point:middle.point, direction, score:middle.distance + Math.abs(slide)*.4 }];
          }
          return [];
        }).sort((a,b) => a.score-b.score);
      const mount = choices[0];
      if (!mount) continue; // never substitute a floating placard
      const mesh = new T.Mesh(
        front,
        new T.MeshBasicMaterial({map:signTexture(data), fog:true}),
      );
      mesh.position.copy(mount.point).addScaledVector(mount.direction,-.226);
      mesh.rotation.y = Math.atan2(-mount.direction.x,-mount.direction.z);
      const frame = new T.Mesh(base,bronze);
      frame.position.z = -.28;
      frame.name = "wayfinding/masonry-backing";
      mesh.add(frame);
      mesh.name = "wayfinding/" + data.id;
      mesh.visible = false;
      mesh.userData.wayfinding = data.id;
      mesh.userData.mountNormal = mount.direction.clone().negate().toArray();
      group.add(mesh);
      this.boards.push({ data, mesh });
    }
  }
  // Nearby physical plaques replace duplicated on-screen fork instructions.
  hasLocalMarker(p: T.Vector3, layer: Layer) {
    return this.signs && this.boards.some(({data,mesh}) =>
      data.at.layer === layer && p.distanceToSquared(mesh.position) < 10 ** 2);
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
          shown < 3;
        if (mesh.visible) shown++;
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
    // Retain the owner's cave target, but do not show a false “broken
    // road” warning over an unrelated, usable surface route or village.
    if(riverPass && (layer==="L0" || (layer==="L+1" && Math.abs(p.y-ground(p.x,p.z))<.45)) &&
      (plan.state==="outside"||plan.state==="wet") &&
      (area(p.x,p.z,p.y)===6 || riverPass.clear(p.x,p.z,4) ||
       districtAt(p.x,p.z)?.id==="creekwind")) {
      this.hud.hidden=true;
      return;
    }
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
