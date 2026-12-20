import "./style.css";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { height, terrain, sites, islands } from "../src/land";
import { Resources } from "../src/assets";
import {
  layout,
  kinds,
  draftKey,
  line,
  models,
  passage,
  validate,
  type Layout,
  type Feature,
  type Point,
} from "../src/cartography/layout";
import { LAYERS, type Layer } from "../src/core/protocol";
import { sections, mineX } from "../src/world/strata";
import { prefab } from "../src/cartography/props";
import { courtIsles } from "../src/world/starCourt";
const el = (id: string) => document.getElementById(id)!;
const say = (text: string, bad = false) => {
  el("status").textContent = text;
  el("status").className = bad ? "err" : "";
};
function button(
  parent: HTMLElement,
  label: string,
  fn: () => void,
  active = false,
) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  b.classList.toggle("active", active);
  parent.append(b);
  return b;
}
const names = ["地湖", "矿脉", "地表", "云巅", "星空"];
let doc: Layout = structuredClone(layout),
  layer: Layer = "L0",
  picked = 0,
  node = 0,
  tool: Feature["kind"] | null = null,
  extend = false;
const history: string[] = [];
function change() {
  history.push(JSON.stringify(doc));
  if (history.length > 60) history.shift();
}
const current = () => doc.features[picked];
const canvas = el("view") as HTMLCanvasElement;
const r = new T.WebGLRenderer({ canvas, antialias: true });
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1700);
const ctrl = new OrbitControls(camera, canvas);
ctrl.minZoom = 0.22;
ctrl.maxZoom = 50;
ctrl.maxPolarAngle = 1.52;
ctrl.screenSpacePanning = false;
const V = T.Vector3,
  up = new V(0, 1, 0),
  ray = new T.Raycaster();
const xyz = (p: Point) => new V(p[0], p[1], p[2]);
const terrainRoot = new T.Scene(),
  overlay = new T.Group(),
  baseline = new T.Group();
terrain(terrainRoot)(1);
const light = new T.DirectionalLight(0xffedc0, 2);
light.position.set(80, 148, 40);
scene.add(
  new T.HemisphereLight(0xdeefff, 0x969acd, 1.74),
  light,
  terrainRoot,
  baseline,
  overlay,
);
const draw = () => {
  for (const g of [baseline, overlay])
    for (const m of g.children)
      if (m instanceof T.Sprite) {
        m.scale.set(24, 4.35, 1).divideScalar(camera.zoom);
        m.visible = g === overlay || camera.zoom < 2.7;
      }
  r.render(scene, camera);
};
ctrl.addEventListener("change", draw);
new ResizeObserver(() => {
  const { clientWidth: w, clientHeight: h } = canvas;
  r.setSize(w, h, false);
  camera.left = (-105 * w) / h;
  camera.right = -camera.left;
  camera.top = 105;
  camera.bottom = -105;
  camera.updateProjectionMatrix();
  draw();
}).observe(canvas);
function view(v: T.Vector3, zoom = 1, angle = false) {
  ctrl.target.copy(v);
  camera.zoom = zoom;
  camera.position
    .copy(v)
    .add(angle ? new V(136, 145, 184) : new V(0, 420, 0.001));
  camera.updateProjectionMatrix();
  ctrl.update();
  draw();
}
const altitude = () => [-26, -9.7, 0, 78.3, 100][LAYERS.indexOf(layer)];
function center() {
  return layer.startsWith("L-")
    ? new V(-125, altitude(), layer === "L-1" ? -86 : -160)
    : layer === "L0"
      ? new V(0, 0, 0)
      : new V(117, altitude(), -174);
}
function reset() {
  view(center(), layer === "L0" ? 0.37 : 1.3);
}
function dot(g: T.Group, v: T.Vector3, size: number, color: number) {
  const m = new T.Mesh(
    new T.SphereGeometry(size, 12, 8),
    new T.MeshBasicMaterial({ color, depthTest: false }),
  );
  m.position.copy(v);
  m.renderOrder = 20;
  g.add(m);
  return m;
}
function segment(
  g: T.Group,
  a: T.Vector3,
  b: T.Vector3,
  width: number,
  color: number,
) {
  const d = b.clone().sub(a),
    m = new T.Mesh(
      new T.CylinderGeometry(width * 0.5, width * 0.5, d.length(), 10),
      new T.MeshBasicMaterial({
        color,
        depthTest: false,
        transparent: true,
        opacity: 0.84,
      }),
    );
  m.position.lerpVectors(a, b, 0.5);
  m.quaternion.setFromUnitVectors(up, d.normalize());
  g.add(m);
  return m;
}
function clear(g: T.Group) {
  g.traverse((o) => {
    if (o instanceof T.Sprite) {
      o.material.map?.dispose();
      o.material.dispose();
    }
    if (o instanceof T.Mesh && !o.userData.asset) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  g.clear();
}
function tag(g: T.Group, v: T.Vector3, name: string) {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 58;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#122334de";
  ctx.roundRect(0, 0, 320, 58, 11);
  ctx.fill();
  ctx.fillStyle = "#fff0cd";
  ctx.textAlign = "center";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(name, 160, 40, 306);
  const m = new T.Sprite(
    new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false }),
  );
  m.position.copy(v);
  m.scale.set(22, 4, 1);
  m.renderOrder = 100;
  g.add(m);
}
function ground() {
  clear(baseline);
  terrainRoot.visible = layer === "L0";
  scene.background = new T.Color(layer.startsWith("L-") ? 0x162538 : 0x7eb9c8);
  if (layer === "L0") {
    const lake = new T.Mesh(
      new T.PlaneGeometry(520, 520),
      new T.MeshBasicMaterial({ color: 0x35a2be }),
    );
    lake.rotation.x = -Math.PI / 2;
    baseline.add(lake);
    for (const [title, x, z] of sites)
      tag(baseline, new V(x, height(x, z) + 1, z), title);
  } else if (layer.startsWith("L-")) {
    for (let i = 1; i < sections.length; i++) {
      const [d, y, w] = sections[i - 1],
        [b, h, u] = sections[i];
      if (layer === "L-1" ? d >= 142 : b <= 108) continue;
      segment(
        baseline,
        new V(mineX, y, -d),
        new V(mineX, h, -b),
        w + u,
        0x526782,
      );
    }
    for (const [title, d] of (layer === "L-1"
      ? [
          ["银月门", 30],
          ["辉晶洞窟", 90],
        ]
      : [
          ["夜镜地湖", 158],
          ["星泉密殿", 198],
        ]) as [string, number][])
      tag(baseline, new V(-144, altitude(), -d), title);
  } else {
    for (const [x, z, y, r] of [
      ...islands,
      ...courtIsles,
      [171, -208, 112, 9],
      [130, -142, 78, 8],
      [154, -140, 78, 5.5],
    ]) {
      if ((layer === "L+1") !== ((y >= 55 && y < 93) || x < 0)) continue;
      const m = new T.Mesh(
        new T.CylinderGeometry(r, r * 0.7, 2, 40),
        new T.MeshLambertMaterial({ color: 0x70ac79 }),
      );
      m.position.set(x, y - 1, z);
      baseline.add(m);
    }
  }
}
let library: T.Group;
const grid = new T.GridHelper(500, 100, 0xbad2d4, 0x768895);
grid.material.transparent = true;
grid.material.opacity = 0.22;
scene.add(grid);
function redraw() {
  clear(overlay);
  grid.position.y = altitude();
  grid.visible = layer !== "L0";
  doc.features.forEach((f, i) => {
    const color =
      picked === i ? 0xffbf61 : passage(f.kind) ? 0x58ece3 : 0xcab4ff;
    f.points.forEach((p, j) => {
      if (j && (p[3] === layer || f.points[j - 1][3] === layer)) {
        const b = xyz(p),
          a = xyz(f.points[j - 1]);
        if (a.distanceTo(b) > 0.01)
          segment(
            overlay,
            a,
            b,
            passage(f.kind) ? (f.width ?? 4) : 1.1,
            color,
          ).userData.index = i;
      }
      if (p[3] !== layer) return;
      if (f.kind === "model" && library) {
        const m = prefab(library, f);
        m.position.copy(xyz(p));
        m.traverse((o) => {
          o.userData.asset = true;
          o.userData.index = i;
        });
        overlay.add(m);
      }
      if (f.kind === "island") {
        const m = new T.Mesh(
          new T.CylinderGeometry(f.width ?? 9, 3, 6, 32),
          new T.MeshLambertMaterial({ color: 0x96b473 }),
        );
        m.position.copy(xyz(p));
        m.position.y -= 3;
        overlay.add(m);
      }
      dot(
        overlay,
        xyz(p),
        Math.max(0.13, Math.min(1.5, 1.1 / camera.zoom)),
        picked === i && node === j ? 0xffffff : color,
      ).userData = { index: i, j };
      if (picked === i && node === j)
        tag(overlay, xyz(p).add(new V(0, 1, -4)), f.title);
    });
  });
  draw();
}
function pick(i: number, j = 0) {
  picked = i;
  node = j;
  tool = null;
  extend = false;
  refresh();
}
function focus() {
  const p = current()?.points[node];
  if (!p) return;
  layer = p[3];
  ground();
  view(xyz(p), 5, true);
  refresh();
}
function input(
  parent: HTMLElement,
  value: string | number,
  fn: (v: string) => void,
  choices?: readonly string[],
) {
  const c = choices
    ? document.createElement("select")
    : document.createElement("input");
  if (c instanceof HTMLSelectElement)
    for (const v of choices!) c.add(new Option(v, v));
  if (c instanceof HTMLInputElement && typeof value === "number") {
    c.type = "number";
    c.step = "any";
  }
  c.value = String(value);
  c.onchange = () => {
    change();
    fn(c.value);
    refresh();
  };
  parent.append(c);
  return c;
}
function refresh() {
  for (const id of ["list", "form", "nodes", "tools", "layers"])
    el(id).replaceChildren();
  for (const l of [...LAYERS].reverse())
    button(
      el("layers"),
      l + " " + names[LAYERS.indexOf(l)],
      () => {
        layer = l;
        ground();
        reset();
        refresh();
      },
      layer === l,
    );
  for (const k of Object.keys(kinds) as Feature["kind"][])
    button(
      el("tools"),
      kinds[k],
      () => {
        tool = k;
        extend = false;
        refresh();
      },
      tool === k,
    );
  el("count").textContent = String(doc.features.length);
  doc.features.forEach((f, i) => {
    if (f.points.some((p) => p[3] === layer))
      button(el("list"), f.title, () => pick(i), picked === i).ondblclick =
        focus;
  });
  const f = current();
  if (f) {
    const field = (
      title: string,
      key: keyof Feature,
      def: string | number,
      opts?: string[],
    ) => {
      const l = document.createElement("label");
      l.textContent = title;
      el("form").append(l);
      input(
        l,
        String(f[key] ?? def),
        (v) =>
          Object.assign(f, { [key]: typeof def === "number" ? Number(v) : v }),
        opts,
      ).id = "edit-" + key;
    };
    field("名称", "title", "");
    field("ID", "id", "");
    if (f.kind === "model") {
      field("模型", "model", models[0], models);
      field("缩放", "scale", 1);
      field("旋转 °", "yaw", 0);
      button(
        el("form"),
        f.solid ? "碰撞 · 开" : "碰撞 · 关",
        () => {
          change();
          f.solid = !f.solid;
          refresh();
        },
        f.solid,
      );
    }
    if (passage(f.kind) || f.kind === "island")
      field(
        f.kind === "island" ? "半径" : "宽度",
        "width",
        f.kind === "island" ? 9 : 4,
      );
    if (passage(f.kind)) field("净高", "height", 4);
    el("nodes").append("　X　　 Y　　 Z　　 层级");
    f.points.forEach((p, j) => {
      const row = document.createElement("div");
      row.className = "row";
      el("nodes").append(row);
      p.forEach(
        (n, k) =>
          (input(
            row,
            n,
            (v) => {
              node = j;
              if (k === 3) p[3] = v as Layer;
              else p[k] = Number(v);
            },
            k === 3 ? LAYERS : undefined,
          ).onfocus = () => (node = j)),
      );
      button(row, "×", () => {
        if (f.points.length > 1) {
          change();
          f.points.splice(j, 1);
          node = 0;
          refresh();
        }
      });
    });
  }
  redraw();
  say(
    tool
      ? "单击放置 · " + kinds[tool]
      : extend
        ? "续绘中 · 单击画布加入节点，Esc 结束"
        : "选择对象或放置工具",
  );
}
const forgeMode = new URLSearchParams(location.search).get("v2") === "1";
let down = [0, 0];
canvas.addEventListener("pointerdown", (e) => {
  down = [e.clientX, e.clientY];
});
function hit(e: PointerEvent) {
  const b = canvas.getBoundingClientRect();
  ray.setFromCamera(
    new T.Vector2(
      ((e.clientX - b.left) / b.width) * 2 - 1,
      1 - ((e.clientY - b.top) / b.height) * 2,
    ),
    camera,
  );
  return layer === "L0"
    ? ray.intersectObject(terrainRoot, true)[0]?.point
    : ray.ray.intersectPlane(new T.Plane(up, -altitude()), new V());
}
canvas.addEventListener("pointermove", (e) => {
  if (forgeMode) return;
  const p = hit(e);
  if (p)
    el("pos").textContent =
      layer +
      "　" +
      p
        .toArray()
        .map((n, i) => "XYZ"[i] + " " + n.toFixed(1))
        .join("　");
});
canvas.addEventListener("pointerup", (e) => {
  if (forgeMode) return;
  if (e.button || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5)
    return;
  const v = hit(e);
  if (!v) return;
  if (!extend && !tool) {
    const o = ray
      .intersectObject(overlay, true)
      .find((h) => h.object.userData.index !== undefined)?.object;
    if (o) pick(o.userData.index, o.userData.j ?? 0);
    return;
  }
  change();
  const f = extend ? current() : undefined;
  const k = f?.kind ?? tool!;
  const p: Point = [Math.round(v.x), +v.y.toFixed(3), Math.round(v.z), layer];
  if (layer === "L0") p[1] = +height(p[0], p[2]).toFixed(3);
  if (f) {
    const [x, , z] = f.points.at(-1)!;
    if (k === "lift") {
      p[0] = x;
      p[2] = z;
    }
    if (passage(k)) {
      if (Math.abs(x - p[0]) > Math.abs(z - p[2])) p[2] = z;
      else p[0] = x;
    }
    f.points.push(p);
    node = f.points.length - 1;
  } else {
    picked = doc.features.length;
    node = 0;
    doc.features.push({
      id: k + "-" + Date.now().toString(36),
      title: kinds[k] + " " + (picked + 1),
      kind: k,
      points: [p],
      ...(k === "model" ? { model: models[0] } : {}),
    });
  }
  extend = line(k);
  tool = null;
  refresh();
});
function run(fn: () => void) {
  try {
    fn();
  } catch (e) {
    say(String(e), true);
  }
}
function save() {
  validate(doc);
  localStorage.setItem(draftKey, JSON.stringify(doc));
  say("校验通过 · 已保存 " + doc.features.length + " 个对象");
}
el("save").onclick = () => run(save);
el("test").onclick = () =>
  run(() => {
    save();
    window.open("/?studio=1", "_blank");
  });
el("export").onclick = () =>
  run(() => {
    save();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" }),
    );
    a.download = "world.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
const file = el("file") as HTMLInputElement;
el("import").onclick = () => file.click();
file.onchange = async () => {
  const f = file.files?.[0];
  if (!f) return;
  file.value = "";
  if (f.size > 512000) return say("文件过大", true);
  const text = await f.text();
  run(() => {
    const next = validate(JSON.parse(text));
    change();
    doc = next;
    pick(0);
    say("导入成功");
  });
};
el("undo").onclick = () => {
  if (history.length) {
    doc = JSON.parse(history.pop()!);
    pick(0);
  }
};
el("reset").onclick = () => {
  change();
  doc = structuredClone(layout);
  pick(0);
};
el("delete").onclick = () => {
  if (current()) {
    change();
    doc.features.splice(picked, 1);
    pick(0);
  }
};
el("append").onclick = () => {
  if (current() && line(current().kind)) {
    extend = true;
    tool = null;
    refresh();
  }
};
el("finish").onclick = () => pick(picked, node);
el("ground").onclick = () => {
  const p = current()?.points[node];
  if (p) {
    change();
    p[1] = +height(p[0], p[2]).toFixed(3);
    refresh();
  }
};
window.onkeydown = (e) => {
  if (e.key === "Escape") pick(picked, node);
};
el("plan").onclick = () => view(ctrl.target.clone(), camera.zoom);
el("angle").onclick = () => view(ctrl.target.clone(), camera.zoom, true);
el("fit").onclick = reset;
el("focus").onclick = focus;
async function start() {
  const assets = await new Resources().load(r);
  library = assets.scenery.scene;
  if (forgeMode) {
    const { mount } = await import("./forge/editor");
    mount({
      scene,
      camera,
      ctrl,
      canvas,
      r,
      library,
      hall: assets.house.scene,
      terrainRoot,
      overlay,
      baseline,
      grid,
      light,
      draw,
      view,
      tag,
    });
    document.body.dataset.ready = "1";
    return;
  }
  run(() => {
    const saved = localStorage.getItem(draftKey);
    if (saved) doc = validate(JSON.parse(saved));
  });
  ground();
  reset();
  refresh();
  document.body.dataset.ready = "1";
}
start().catch((e) => say(String(e), true));
