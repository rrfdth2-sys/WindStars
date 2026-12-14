// Loaded only by an exact DEV lab request. The retained game host owns
// requestAnimationFrame, fixed-step cadence, actor, renderer and camera.
import { R, T, Physics, step } from "./m01p-host-deps.ts";
import { makeStraightBench } from "./m01m-three-shaft-fixture.mjs";
import { dockJournal } from "./m01c-dock.mjs";
import { startRider } from "./m01c-rider.mjs";

const cache = new Map();
export const scratch = {
  get length() {
    return cache.size;
  },
  key: (i) => [...cache.keys()][i] ?? null,
  getItem: (k) => cache.get(k) ?? null,
  setItem: (k, v) => cache.set(k, String(v)),
  removeItem: (k) => cache.delete(k),
  clear: () => cache.clear(),
};
const V = T.Vector3;
const scopedImport = (src) => import(/* @vite-ignore */ src);

function controls(rider) {
  const ui = document.createElement("section");
  ui.id = "ride-panel";
  ui.innerHTML = `
 <style>
 body #hud,html body:not(.hidden) #touch,body #touch,body #camera,body #toast{display:none!important}
 #world{pointer-events:none}
 #ride-panel{position:fixed;inset:0;color:#fff7db;pointer-events:none;font:600 clamp(12px,1.9vw,16px)/1.4 system-ui;display:grid;align-content:space-between;padding:12px max(12px,env(safe-area-inset-left));user-select:none}
 #ride-panel>header,#ride-panel>footer{display:flex;gap:7px;justify-content:space-between;align-items:flex-start}
 #ride-panel button,#ride-panel output{color:inherit;background:rgba(23,41,58,.93);border:1px solid #c1b386;border-radius:13px;padding:9px 12px;font:inherit;pointer-events:auto;touch-action:none;min-height:44px}
 #ride-panel button{width:auto;white-space:nowrap}#ride-panel [hidden]{display:none!important}
 #ride-panel button:active,#ride-panel button[data-on="true"]{background:#1d645a;border-color:#9ce4be}
 #ride-panel [data-do="emergency"]{background:#7b302f}
 #ride-panel output{white-space:pre-line;min-width:0;flex:0 1 auto;max-width:min(48vw,440px)}
 #ride-panel .dock{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;margin-left:auto;max-width:50vw}
 #ride-panel .dock button{min-width:44px}
 @media(max-width:680px){ #ride-panel button{padding:6px 9px;} #ride-panel .dock{max-width:48vw} }
 @media(max-width:420px){ #ride-panel .dock{max-width:105px;} #ride-panel output{max-width:64vw} }
 #ride-panel>footer{justify-content:center;flex-wrap:wrap}
 </style>
 <header><output aria-live="off"></output><div class="dock"><button data-do="bookmark">记停靠</button><button data-do="clear">清除记录</button><button data-do="leave">退出实验</button></div></header><footer></footer>`;
  document.body.append(ui);
  const footer = ui.querySelector("footer");
  const commands = {
    left: "◀ 左行",
    right: "右行 ▶",
    board: "乘坐",
    drive: "驾驶",
    auto: "自动往返",
    power: "动力",
    neutral: "滑行",
    service: "制动",
    reverse: "换向",
    exit: "离车",
    emergency: "紧急停车",
  };
  const buttons = {};
  let held = null;
  const down = new Set();
  for (const [id, label] of Object.entries(commands)) {
    const button = document.createElement("button");
    button.dataset.do = id;
    button.textContent = label;
    buttons[id] = button;
    footer.append(button);
    if (id === "left" || id === "right") {
      button.onpointerdown = (e) => {
        button.setPointerCapture(e.pointerId);
        held = id;
      };
      button.onpointercancel =
        button.onlostpointercapture =
        button.onpointerup =
          () => {
            if (held === id) held = null;
          };
    } else button.onclick = () => rider.enqueue(id);
  }
  const bookmark = ui.querySelector('[data-do="bookmark"]'),
    clear = ui.querySelector('[data-do="clear"]');
  bookmark.onclick = () => rider.bookmark();
  clear.onclick = () => rider.clear();
  const notes = {
    FRESH: "",
    RESTORED: "已恢复实验停靠",
    SAVED: "已记录实验停靠",
    CLEARED: "已清除实验记录",
    REFUSED: "仅限在站内制动停稳后记录",
    WRITE_FAILED: "无法保存实验记录",
    LIMIT: "已超出实验记录时长或操作上限",
  };
  ui.querySelector('[data-do="leave"]').onclick = () => location.replace("/");
  const keys = {
    KeyF: "board",
    KeyR: "drive",
    KeyT: "auto",
    KeyW: "power",
    KeyN: "neutral",
    KeyB: "service",
    KeyG: "reverse",
    KeyX: "exit",
    Space: "emergency",
  };
  addEventListener(
    "keydown",
    (e) => {
      // Do not expose the paused game's inventory or settings via a stray shortcut.
      if (["KeyM", "KeyH", "KeyP", "KeyQ", "KeyE", "Escape"].includes(e.code)) {
        e.stopImmediatePropagation();
        e.preventDefault();
        return;
      }
      if (e.target?.tagName === "BUTTON" && e.code === "Enter") return;
      if (
        ![
          "KeyA",
          "KeyD",
          "ArrowLeft",
          "ArrowRight",
          ...Object.keys(keys),
        ].includes(e.code)
      )
        return;
      e.stopImmediatePropagation();
      e.preventDefault();
      down.add(e.code);
      if (keys[e.code] && !e.repeat) rider.enqueue(keys[e.code]);
    },
    true,
  );
  addEventListener("keyup", (e) => down.delete(e.code), true);
  function cancel() {
    held = null;
    down.clear();
    if (rider.status().role !== "walk") rider.enqueue("service");
  }
  addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancel();
  });
  const output = ui.querySelector("output");
  const why = {
    NOT_PARKED: "等待停车和制动杆到位",
    OCCUPIED: "已经在车上",
    OUT_OF_REACH: "请靠近车前的金色标记",
    RIDER_OBSTRUCTION: "乘员净空不足",
    BLOCKED_BOARD: "上车通道被阻挡",
    BLOCKED_EXIT: "下车通道被阻挡",
    UNSAFE_EXIT: "还不能离车，须在站内停稳",
    UNSAFE_REVERSE: "请在远站停稳再换向",
    WAIT_REVERSE: "换向未到位",
    NOT_DRIVER: "请先选择驾驶",
    STOP_LATCHED: "紧急停车已锁定",
    PROGRAM_ENDED: "已完成往返，可安全离车",
    NO_RIDER: "请先乘坐",
  };
  return {
    axis: () =>
      Number(held === "right" || down.has("KeyD") || down.has("ArrowRight")) -
      Number(held === "left" || down.has("KeyA") || down.has("ArrowLeft")),
    render(s) {
      const walking = s.role === "walk",
        driving = s.role === "driving";
      bookmark.hidden = walking || s.emergency;
      clear.hidden = ["CLEARED", "FRESH"].includes(s.checkpoint);
      const shown = walking
        ? ["left", "right", "board"]
        : s.emergency
          ? ["exit"]
          : s.automatic
            ? ["service", "exit", "emergency"]
            : driving
              ? ["power", "neutral", "service", "reverse", "exit", "emergency"]
              : ["drive", "auto", "exit", "emergency"];
      for (const [id, b] of Object.entries(buttons)) {
        b.hidden = !shown.includes(id);
        b.dataset.on = String(
          id === "service"
            ? s.detents.brake[1]
            : id === "power"
              ? s.detents.power[1]
              : id === "reverse"
                ? s.detents.gear[1]
                : id === "board"
                  ? s.near && s.parked
                  : false,
        );
      }
      const label = walking
        ? "站台"
        : s.automatic
          ? "自动"
          : driving
            ? "驾驶"
            : "乘坐";
      const tip =
        s.emergency && walking
          ? "已安全离车 · 急停锁定"
          : s.emergency
            ? s.rest === 12
              ? s.reason === "BLOCKED_EXIT"
                ? "急停锁定 · 请等待通道清空"
                : "急停锁定 · 停稳后可尝试离车"
              : "紧急制动中"
            : walking
              ? s.near
                ? s.parked
                  ? "停车确认 · 轻触乘坐"
                  : "停车确认中"
                : s.walk[0] < s.stand[0]
                  ? "向右走近金色登车标记"
                  : "向左走近金色登车标记"
              : s.row?.phase === "returned"
                ? s.parked
                  ? "往返完成 · 可安全离车"
                  : "往返结束 · 等待制动到位后离车"
                : s.automatic
                  ? s.row.phase === "returning"
                    ? "自动返回始发站"
                    : "前往折返点，自动换向返回"
                  : driving
                    ? s.station === "p-approach-marker" && !s.reverse
                      ? "制动到位后换向"
                      : "绿 · 动力　红 · 制动　蓝 · 换向"
                    : "选择驾驶或自动往返";
      output.textContent =
        "M01-C · " +
        label +
        "　" +
        s.s.toFixed(2) +
        " m　" +
        s.speed.toFixed(2) +
        " m/s\n" +
        tip +
        (s.reason ? "　" + (why[s.reason] || s.reason) : "") +
        (s.checkpoint === "FRESH"
          ? ""
          : "\n" + (notes[s.checkpoint] ?? "实验记录不兼容 · 从起点开始"));
    },
  };
}
function poseOverlay(hero) {
  const edits = [];
  function turn(name, x, y = 0, z = 0) {
    const b = hero.bone(name);
    edits.push([b, b.quaternion.clone(), b.scale.clone()]);
    b.rotation.set(x, y, z);
  }
  return {
    restore() {
      for (const [b, q, scale] of edits) {
        b.quaternion.copy(q);
        b.scale.copy(scale);
      }
      edits.length = 0;
    },
    sit(driving) {
      turn("pelvis", 0);
      turn("chest", driving ? -0.16 : -0.06);
      turn("tail", -1.02, -0.21);
      turn("tips", -0.65, 0.08);
      // Liora has one skirt joint. Redistribute its trailing edge onto the lap
      // only while seated; never scale the pelvis/body or modify the asset.
      turn("hem", 0.055);
      hero.bone("hem").scale.y = 0.34;
      for (const side of [-1, 1]) {
        turn("thigh" + side, 1.52, 0, side * 0.055);
        turn("calf" + side, -1.43);
        turn("foot" + side, -0.09);
        turn("ribbon" + side, -1.03, 0, side * 0.06);
        turn("arm" + side, driving ? 0.63 : 0.4, 0, side * 0.13);
        turn("fore" + side, driving ? 0.83 : 0.91);
      }
    },
  };
}
export async function prepare({ hero, renderer, scene, camera }) {
  const [{ createSim }, { createLeverGate }, cfg] = await Promise.all([
    scopedImport("/__m01c_sim.mjs"),
    scopedImport("/__m01c_gate.mjs"),
    fetch("/__m01c_cfg.json", { cache: "no-store" }).then((r) => r.json()),
  ]);
  for (const child of scene.children) child.visible = child === hero.root;
  scene.background = new T.Color(0x27354a);
  scene.fog = null;
  const light = new T.DirectionalLight(0xffe9cc, 1.6);
  light.position.set(-22, 155, 40);
  const hemi = new T.HemisphereLight(0xdedfff, 0xa28678, 1.85);
  scene.add(light, hemi);
  const { rig, rider } = dockJournal(() => {
    const rig = makeStraightBench({
      R,
      T,
      Physics,
      step,
      createSim,
      createLeverGate,
      cfg: cfg.config,
      calibration: true,
      scene,
      visible: true,
      scripted: false,
    });
    return { rig, rider: startRider(rig, cfg.config) };
  }, cfg.pin.host);
  const { a } = rig;
  const ui = controls(rider),
    overlay = poseOverlay(hero);
  let time = 0,
    frame = null,
    stepMs = 0;
  camera.fov = 42;
  camera.updateProjectionMatrix();
  return {
    active: true,
    step() {
      const t = performance.now();
      rider.tick(ui.axis());
      stepMs = performance.now() - t;
    },
    draw(dt, alpha) {
      time += dt;
      const view = rider.view(alpha),
        { cart, q, point, role, yaw, action } = view;
      const sitting = role !== "walk";
      a.cart.position.copy(cart);
      a.cart.quaternion.copy(q);
      overlay.restore();
      hero.root.position.copy(point);
      hero.root.rotation.set(0, yaw, 0);
      if (sitting) hero.root.quaternion.premultiply(q);
      hero.update(
        dt,
        time,
        action,
        rider.motion.speed,
        a.physics,
        !sitting,
        undefined,
        rider.motion,
        alpha,
      );
      if (sitting) {
        overlay.sit(role === "driving");
        const actual = hero.bone("pelvis").getWorldPosition(new V());
        hero.root.position.add(point.clone().sub(actual));
      }
      const focus = point.clone();
      if (!sitting) focus.lerp(cart, 0.29).add(new V(0, 0.47, 0));
      const factor =
        Math.max(1, 1.36 / camera.aspect) * (sitting ? 1.12 : 1.24);
      camera.position.set(
        focus.x + 2.3 * factor + view.inertiaM,
        focus.y + 1.7 * factor,
        focus.z + 5.35 * factor,
      );
      camera.lookAt(focus);
      const s = rider.status();
      ui.render(s);
      renderer.render(scene, camera);
      frame = {
        alpha,
        cameraResponseM: view.inertiaM,
        cart: cart.toArray(),
        anchor: point.toArray(),
        seatError: sitting
          ? hero.bone("pelvis").getWorldPosition(new V()).distanceTo(point)
          : null,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      };
    },
    inspect: () => ({ ...rider.status(), stepMs, frame }),
    // DEV instrumentation: inspect contacts or insert a real hazard in tests.
    physics: a.physics,
    chassis: a.body,
    cart: a.cart,
  };
}
