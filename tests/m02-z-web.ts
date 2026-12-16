// Independent commissioning rig. Uses the production Three/Rapier, actor,
// controls, rails and storage namespace. No world installer or signed files.
import * as T from "three";
import { Physics, initPhysics } from "../src/physics";
import { Resources } from "../src/assets";
import { Character } from "../src/character";
import { railCartPreset } from "../src/cartography/rail-cart";
import { wheelCenterM, bogieOffsets } from "../src/cartography/rail-volume";
import { drawRailAtlas, projectRailAtlas, type RailAtlasView } from "../src/cartography/rail-atlas";
import { localRailCandidateStorage } from "../src/core/m02-save-scope";
import raw from "../studio/examples/m02/z-relay.json";
import { compileZRelay, type RelayRecipe } from "../studio/forge/m02-z-lift";
import { makeRig } from "./m02-z-rig";

const $ = (id: string) => document.getElementById(id)!;
const canvas = $("scene") as HTMLCanvasElement;
const fast = new URLSearchParams(location.search).has("test");
const [plan, file] = await Promise.all([
  compileZRelay(raw as RelayRecipe),
  new Resources().gltf.loadAsync("/liora.glb"),
  initPhysics(),
]);
const physics = new Physics(),
  rig = makeRig(plan, physics.world, physics.body, physics.capsule);
const { drive, body, rider, site, result } = rig;
const storage = localRailCandidateStorage(localStorage, "windstars.m02-z-reserve.");
const renderer = new T.WebGLRenderer({ canvas, antialias: !fast });
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(48, innerWidth / innerHeight, 0.04, 140);
cam.layers.enable(1);
scene.background = new T.Color(0x1d323c);
const sun = new T.DirectionalLight(0xffddac, 2.4);
sun.position.set(5, 20, 15);
scene.add(rig.group, new T.HemisphereLight(0xb1d9ff, 0xf6b38d, 1.9), sun);
const hero = new Character(scene, file, sun);
hero.root.rotation.y = -Math.PI / 2;
function pose(n: string, x: number, y = 0, z = 0, s = 1) {
  const bone = hero.bone(n);
  bone.rotation.set(x, y, z);
  bone.scale.y *= s;
}
pose("chest", -0.14);
pose("tail", -1.02, -0.21);
pose("tips", -0.65, 0.08);
pose("hem", 0.055, 0, 0, 0.34);
for (const s of [-1, 1]) {
  pose("thigh" + s, 1.52, 0, s * 0.055);
  pose("calf" + s, -1.43);
  pose("foot" + s, -0.09);
  pose("ribbon" + s, -0.18, 0, s * 0.06);
  pose("arm" + s, 0.63, 0, s * 0.13);
  pose("fore" + s, 0.83);
}
// Same player, cart envelope and contact dimensions. This minimal visual
// stand-in is not a second game asset or a replacement for the world cart.
const model = new T.Group();
scene.add(model);
const box = new T.BoxGeometry();
function timber(size: number[], at: number[], tone: number) {
  const m = new T.Mesh(box, new T.MeshLambertMaterial({ color: tone }));
  m.scale.fromArray(size);
  m.position.fromArray(at);
  model.add(m);
}
timber([railCartPreset.lengthM, 0.16, 1.14], [0, 0.48, 0], 0x3a4543);
timber([2.28, 0.2, 1.14], [0, 0.66, 0], 0x95623e);
timber([0.5, 0.1, 1.03], [-0.18, 0.83, 0], 0x5b453a);
for (const side of [-1, 1]) {
  timber([2.37, 0.33, 0.083], [0, 0.86, side * 0.57], 0xa16b41);
  timber([2.39, 0.055, 0.095], [0, 1.04, side * 0.57], 0xe5b867);
  timber([0.095, 0.48, 1.14], [side * 1.12, 0.77, 0], 0x7b4e32);
}
const wheels = bogieOffsets.flatMap((x) =>
  [-0.53, 0.53].map((z) => {
    const m = new T.Mesh(
      new T.CylinderGeometry(0.16, 0.16, 0.125, 16),
      new T.MeshLambertMaterial({ color: 0x425464 }),
    );
    m.position.set(x, wheelCenterM, z);
    m.rotation.x = Math.PI / 2;
    model.add(m);
    return m;
  }),
);
const axle = wheels[0].quaternion.clone(),
  spin = new T.Vector3(0, 0, 1);
let follow = false;
const chart = ($("chart") as HTMLCanvasElement).getContext("2d")!,
  atlas = plan.region.atlas;
const frame: RailAtlasView = {
  scope: "preview",
  layer: "L0",
  project: (x, z) => [(x + 2) * 12, z * 12],
  w: 380,
  h: 64,
};
let touches = 0,
  accepted = 0;
function bind(id: string, fn: () => boolean | void) {
  const el = $(id);
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && e.isTrusted) touches++;
  });
  el.onclick = () => {
    if (fn() !== false) accepted++;
  };
}
bind("up", () => drive.drive(1));
bind("down", () => drive.drive(-1));
bind("next", () => drive.drive(1, true));
bind("prev", () => drive.drive(-1, true));
bind("hold", () => drive.pause());
bind("cut", () => rig.cut());
bind("cam", () => {
  follow = !follow;
  $("cam").textContent = follow ? "总览" : "跟车";
});
const resize = () => {
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
};
resize();
addEventListener("resize", resize);
let last = performance.now(),
  acc = 0,
  frames = 0,
  lastEvent = -1,
  maxPelvisErrorM = 0;
const maxFrames = fast ? 32 : 6;
function update(now: number) {
  acc += fast ? maxFrames / 60 : Math.min(0.1, (now - last) * 0.001);
  last = now;
  for (let j = 0; j < maxFrames && acc >= 1 / 60 - 1e-8; j++) {
    rig.frame();
    acc -= 1 / 60;
  }
  const v = drive.view(),
    p = body.translation(),
    actor = rider.translation();
  model.position.set(p.x, p.y - 0.72, p.z);
  const target = new T.Vector3(actor.x, actor.y - 0.491, actor.z);
  const pelvis = () => hero.bone("pelvis").getWorldPosition(new T.Vector3());
  hero.root.position.add(target.clone().sub(pelvis()));
  maxPelvisErrorM = Math.max(maxPelvisErrorM, target.distanceTo(pelvis()));
  for (const w of wheels) w.quaternion.setFromAxisAngle(spin, -v.travelM / 0.16).multiply(axle);
  if (follow) {
    cam.position.set(p.x + 3.8, p.y + 2.7, p.z + 6.8);
    cam.lookAt(p.x, p.y + 0.6, p.z);
  } else {
    cam.position.set(7.6, 15.8, 37.3);
    cam.lookAt(-3.5, 10.6, 0);
  }
  renderer.render(scene, cam);
  frames++;
  const projection = projectRailAtlas(atlas, frame, {
    id: atlas.id,
    revision: atlas.revision,
    scope: "preview",
    vehicles: [{ id: v.cartId, layer: "L0", position: [p.x, p.y - 0.72, p.z], forwardXZ: [1, 0] }],
  });
  chart.clearRect(0, 0, 380, 64);
  chart.save();
  chart.translate(190, 32);
  drawRailAtlas(
    chart,
    {
      ...projection,
      stops: projection.stops.filter(
        (s) =>
          s.id === plan.spec.stops[v.level === 0 ? 0 : 1].id && (v.level === 0 || v.level === plan.stages.length),
      ),
    },
    frame,
    true,
  );
  chart.restore();
  const latest = v.events.at(-1);
  if (latest?.kind === "arrive" && latest.tick !== lastEvent) {
    lastEvent = latest.tick;
    // An isolated arrival witness only, never a resume position or a route grant.
    storage.setItem(
      "last-stop",
      JSON.stringify({ fingerprint: plan.region.fingerprint, stop: plan.spec.stops[latest.level ? 1 : 0].id }),
    );
  }
  const u = v.flight === null ? null : site.units[v.flight];
  const state = u?.view(),
    mechanics = u?.fixtures();
  $("status").textContent = v.fault
    ? "安全锁止 · " + v.fault
    : state
      ? "升降机 " +
        (v.flight! + 1) +
        (v.action === "hold" ? " · 到位后停车" : v.dir > 0 ? " · 上升接力" : " · 下降接力")
      : v.phase === "track"
        ? "接驳轨 · " + (v.dir > 0 ? "上行" : "下行")
        : v.phase === "braking"
          ? "正在制动"
          : "停稳 · " + v.level + " 层";
  $("readout").textContent =
    (p.y - 0.72).toFixed(2) +
    " / " +
    plan.landings.at(-1)!.y.toFixed(2) +
    " m　" +
    Math.abs(state?.v ?? v.v).toFixed(2) +
    " m/s";
  for (const key of ["up", "next", "down", "prev"]) {
    const direction = key === "up" || key === "next" ? 1 : -1;
    const extreme = direction === 1 ? plan.landings.at(-1)!.to : plan.landings[0].from;
    const endpoint = v.level === (direction === 1 ? plan.stages.length : 0) && Math.abs(v.x - extreme) < 1e-5;
    ($(key) as HTMLButtonElement).disabled = !v.eligible || v.action !== "hold" || endpoint || !!v.fault;
  }
  document.body.dataset.relay = JSON.stringify({
    v,
    result,
    state,
    mechanics,
    maxPelvisErrorM,
    touches,
    accepted,
    frames,
    reset: site.units.map((u) => {
      const s = u.view(),
        m = u.fixtures();
      return {
        side: s.side,
        free: s.owner === null,
        home:
          m.aligned[0] &&
          m.berthLock[0] &&
          m.gateOpen[0] &&
          m.gateClosed[1] &&
          m.chockClear &&
          s.phase === "dock" &&
          s.v === 0 &&
          s.dy === 0,
      };
    }),
    roof: site.frames,
    sweeps: site.sweeps.map((s) => [s.physicallySwept, s.hits.length]),
    ports: plan.region.ports.length,
    scope: atlas.scope,
    vehicles: projection.vehicles.length,
    liveRailRuns: atlas.runs.length,
    links: plan.spec.links.length,
    fingerprint: plan.region.fingerprint,
    stop: JSON.parse(storage.getItem("last-stop") ?? "null")?.stop,
    production: import.meta.env.PROD,
    webgl2: renderer.capabilities.isWebGL2,
    draws: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    follow,
  });
  requestAnimationFrame(update);
}
requestAnimationFrame(update);
