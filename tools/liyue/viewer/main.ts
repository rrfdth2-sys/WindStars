// Read-only asset inspection. No clock, mixer tick, input controller or animation loop.
import * as T from "three";
import stride from "./stride.json";
import flexion from "./flexion.json";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { portraits, type Portrait } from "../../../src/animation/expression";
import { Character } from "../../../src/character";
const canvas = document.querySelector("canvas")!;
const status = document.getElementById("status")!;
const zoom = document.querySelector<HTMLInputElement>("#zoom")!;
const blink = document.querySelector<HTMLInputElement>("#blink")!;
const lids = document.querySelector<HTMLButtonElement>("#lids")!;
const expression = document.querySelector<HTMLSelectElement>("#expression")!;
const gaze = document.querySelector<HTMLDivElement>("#gaze")!;
let gazeX = 0,
  gazeY = 0;
function inspectExpression() {
  const preset = portraits[expression.value as Portrait];
  gazeX = preset[4];
  gazeY = preset[5];
  blink.value = "0";
  inspectBlink();
}
expression.onchange = inspectExpression;
function aim(event: PointerEvent) {
  const box = gaze.getBoundingClientRect();
  gazeX = T.MathUtils.clamp(
    (2 * (event.clientX - box.left)) / box.width - 1,
    -1,
    1,
  );
  gazeY = T.MathUtils.clamp(
    1 - (2 * (event.clientY - box.top)) / box.height,
    -1,
    1,
  );
  render();
}
gaze.onpointerdown = (e) => {
  gaze.setPointerCapture(e.pointerId);
  aim(e);
};
gaze.onpointermove = (e) => {
  if (gaze.hasPointerCapture(e.pointerId)) aim(e);
};
gaze.onkeydown = (e) => {
  if (e.key.startsWith("Arrow") || e.key === "Home") {
    e.preventDefault();
    gazeX = T.MathUtils.clamp(
      gazeX + (e.key === "ArrowRight" ? 0.2 : e.key === "ArrowLeft" ? -0.2 : 0),
      -1,
      1,
    );
    gazeY = T.MathUtils.clamp(
      gazeY + (e.key === "ArrowUp" ? 0.2 : e.key === "ArrowDown" ? -0.2 : 0),
      -1,
      1,
    );
    if (e.key === "Home") gazeX = gazeY = 0;
    render();
  }
};
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
});
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 30);
camera.layers.enable(1);
const sun = new T.DirectionalLight(0xfff2e3, 2.12);
scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xabb7e2, 1.95));
const focus = new T.Vector3();
const loader = new GLTFLoader();
let model: Character | undefined;
let equipped: Promise<Character> | undefined;
let active: Character | undefined;
// Captured from TAILOR=1 in tests/c03-review.mjs. Only apply rotations
// and pelvis travel. All other translations come from the loaded rig.
const rest = new Map<string, number[]>();
function setStride(figure: Character, id: string) {
  const deep = id.startsWith("flexion");
  const enabled = deep || id.startsWith("stride");
  for (const [name, sample] of Object.entries(deep ? flexion : stride)) {
    const bone = figure.bone(name);
    if (!rest.has(name))
      rest.set(name, [
        ...bone.position.toArray(),
        ...bone.quaternion.toArray(),
      ]);
    const pose = enabled ? sample : rest.get(name)!;
    if (name === "pelvis") bone.position.fromArray(pose);
    bone.quaternion.fromArray(pose, 3);
  }
  figure.fitKnees();
}
let selection = 0;
const download = document.querySelector<HTMLAnchorElement>("a[download]")!;
function loadActor(file: string) {
  return loader.loadAsync(file).then((asset) => {
    const actor = new Character(scene, asset, sun);
    actor.root.visible = false;
    return actor;
  });
}
let yaw = 0,
  pitch = 0,
  span = 2.15;
function render() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const ratio = w / h,
    half = span * 0.5 * Math.max(1, 0.64 / ratio);
  Object.assign(camera, {
    left: -half * ratio,
    right: half * ratio,
    top: half,
    bottom: -half,
  });
  camera.position
    .set(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    )
    .multiplyScalar(8)
    .add(focus);
  camera.lookAt(focus);
  camera.updateProjectionMatrix();
  sun.position
    .set(Math.sin(yaw + 0.65) * 6, 7, -Math.cos(yaw + 0.65) * 6)
    .add(focus);
  sun.target.position.copy(focus);
  active?.expression.preview(expression.value as Portrait);
  active?.expression.look(gazeX, gazeY);
  gaze.style.setProperty("--x", 50 + gazeX * 42 + "%");
  gaze.style.setProperty("--y", 50 - gazeY * 38 + "%");
  active?.sampleBlink(2.075 + blink.valueAsNumber / 1000);
  renderer.render(scene, camera);
  document.getElementById("ground")!.hidden =
    span < 2.12 || Math.abs(pitch) > 0.03;
}
function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  render();
}
function setSpan(value: number) {
  span = T.MathUtils.clamp(value, 0.22, 2.15);
  zoom.value = String((100 * Math.log(2.15 / span)) / Math.log(2.15 / 0.22));
}
const views: [string, string, number, number, number, number, number][] = [
  ["front", "正面", 0, 0, 0.97, 0, 2.15],
  ["turn", "斜侧", 0.62, 0, 0.97, 0.08, 2.15],
  ["left", "左侧", -Math.PI / 2, 0, 0.97, 0.23, 2.15],
  ["right", "右侧", Math.PI / 2, 0, 0.97, 0.23, 2.15],
  ["back", "背面", Math.PI, 0, 0.97, 0, 2.15],
  ["rear", "后侧", 2.58, 0, 0.97, 0.11, 2.15],
  ["sword", "持剑", 0.35, 0, 0.97, -0.08, 2.15],
  ["grip", "握柄", -0.71, 0, 0, 0, 0.36],
  ["flexion", "深屈膝", -Math.PI / 2, 0, 0.78, -0.14, 0.84],
  ["flexionRear", "膝窝", -2.09, 0, 0.78, -0.14, 0.79],
  ["stride", "跑姿", -1.18, 0, 0.94, 0.055, 2.15],
  ["strideLeft", "屈膝侧面", -1.18, 0, 0.51, 0.02, 1.23],
  ["strideRight", "另一侧", 1.36, 0, 0.51, 0.02, 1.23],
  ["strideFront", "跑姿正面", 0, 0, 0.51, 0.02, 1.17],
  ["portrait", "正脸", 0, 0, 1.697, -0.036, 0.536],
  ["faceTurn", "斜侧脸", -0.72, 0, 1.697, -0.032, 0.536],
  ["profile", "左侧脸", -Math.PI / 2, 0, 1.697, -0.008, 0.536],
  ["opposite", "右侧脸", Math.PI / 2, 0, 1.697, -0.008, 0.536],
  ["eyes", "眉眼", 0, 0, 1.647, -0.115, 0.275],
  ["under", "仰视", 0, 0, 1.53, 0, 0.72],
  ["neckLeft", "左颈", -1.62, 0, 1.51, 0, 0.82],
  ["neckRight", "右颈", 1.62, 0, 1.51, 0, 0.82],
  ["cheek", "鼻唇", -1.14, 0, 1.621, -0.067, 0.28],
  ["horn", "角饰", 1.02, 0.137, 1.703, 0.015, 0.52],
  ["braid", "后编发", Math.PI, 0, 1.55, 0.17, 0.772],
  ["sleeve", "袖口", 0.28, 0.22, 1.248, -0.025, 0.61],
  ["dress", "裙摆", 0.14, 0, 1.14, 0, 0.94],
  ["waist", "腰饰", 0, 0, 1.04, 0, 0.8],
  ["waistSide", "侧腰", -Math.PI / 2, 0, 1.04, 0.04, 0.8],
  ["waistBack", "背饰", Math.PI, 0, 1.04, 0, 0.8],
  ["legs", "腿部", 0, 0, 0.51, 0, 1.07],
  ["legsSide", "腿侧", -Math.PI / 2, 0, 0.51, 0.055, 1.07],
  ["legsBack", "腿背", Math.PI, 0, 0.51, 0, 1.07],
  ["tail", "尾鳍", 3.44, 0.32, 0.517, 0.563, 0.82],
  ["hand", "左手背", -0.46, -0.313, 0.978, -0.063, 0.267],
  ["handR", "右手背", 0.46, 0.313, 0.978, -0.063, 0.267],
  ["palmL", "左手掌", 3.12, -0.313, 0.978, -0.063, 0.267],
  ["palmR", "右手掌", 3.17, 0.313, 0.978, -0.063, 0.267],
  ["knee", "膝部", 0, 0, 0.676, -0.02, 0.523],
  ["fingers", "指节", 2.52, 0, 0, 0, 0.29],
  ["boot", "靴饰", 0.81, 0, 0.244, -0.025, 0.69],
];
for (const [i, [id, name, a, x, y, z, d]] of views.entries()) {
  const b = document.createElement("button");
  b.textContent = name;
  b.id = id;
  b.onclick = async () => {
    if (!model) return;
    const current = ++selection;
    const armed = ["sword", "grip", "fingers"].includes(id);
    let target = model;
    if (armed) {
      status.hidden = false;
      status.textContent = "正在载入持剑模型…";
      try {
        target = await (equipped ??= loadActor("./Liyue.glb"));
      } catch {
        equipped = undefined;
        if (current === selection)
          status.textContent = "加载失败，请再次点按持剑视角。";
        return;
      }
    }
    if (current !== selection) return;
    status.hidden = true;
    if (active) active.root.visible = false;
    active = target;
    if (!armed) setStride(target, id);
    active.root.visible = true;
    download.href = armed ? "./Liyue.glb" : "./Liyue-Figure.glb";
    download.textContent = armed ? "下载持剑 GLB" : "下载纯角色 GLB";
    document
      .querySelectorAll("nav button")
      .forEach((other) =>
        other.setAttribute("aria-pressed", String(other === b)),
      );
    document.getElementById("caption")!.textContent = name;
    yaw = a;
    pitch = id === "under" ? -0.56 : id.startsWith("neck") ? -0.28 : 0;
    focus.set(x, y, z);
    if (id === "grip" || id === "fingers") {
      active.bone("blade").getWorldPosition(focus);
      pitch = -0.21;
    }
    setSpan(d);
    render();
    canvas.dataset.view = id;
  };
  document.getElementById(i < 8 ? "angles" : "details")!.append(b);
}
function inspectBlink() {
  render();
  lids.textContent = active?.eyeOpening === 0 ? "睁眼" : "闭眼";
}
blink.oninput = inspectBlink;
lids.onclick = () => {
  blink.value = active?.eyeOpening === 0 ? "0" : "120";
  inspectBlink();
};
zoom.oninput = () => {
  setSpan(2.15 * Math.pow(0.22 / 2.15, Number(zoom.value) / 100));
  render();
};
canvas.onwheel = (e) => {
  e.preventDefault();
  setSpan(span * Math.exp(e.deltaY * 0.001));
  render();
};
const touches = new Map<number, T.Vector2>();
function distance() {
  const [a, b] = touches.values();
  return a && b ? a.distanceTo(b) : 0;
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
};
canvas.onpointermove = (e) => {
  const p = touches.get(e.pointerId);
  if (!p) return;
  const before = distance();
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y;
  p.set(e.clientX, e.clientY);
  if (touches.size > 1) setSpan((span * before) / Math.max(1, distance()));
  else {
    yaw += dx * 0.011;
    pitch = T.MathUtils.clamp(pitch + dy * 0.007, -0.58, 0.62);
  }
  render();
};
canvas.onlostpointercapture = (e) => {
  touches.delete(e.pointerId);
};
loadActor("./Liyue-Figure.glb")
  .then((figure) => {
    model = figure;
    new ResizeObserver(resize).observe(canvas);
    resize();
    const choice = new URLSearchParams(location.search).get("view");
    const initial = views.find(([id]) => id === choice)?.[0] ?? "portrait";
    document.getElementById(initial)!.click();
  })
  .catch((error) => {
    console.error(error);
    status.textContent = "模型载入失败，请检查 GLB 文件后刷新。";
  });
