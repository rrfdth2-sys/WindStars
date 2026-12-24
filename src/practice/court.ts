import * as T from "three";
import { mesh, cyl } from "../art";
import type { Adventure } from "../game";
import type { Physics } from "../physics";
import { ascentInlay } from "./ascent";
import "./court.css";

// Local coordinates on a separate, elevated training floor. The world below
// is scenery only. All walkable surfaces use the ordinary Rapier world.
const X = 35,
  Y = 78,
  Z = 110,
  radius = 24;
const climbX = 6,
  climbZ = -13.2,
  climbHeight = 5;
const jade = 0x286074,
  gold = 0xedb86c,
  marble = 0xc4d3dc,
  slate = 0x7196aa;
const marks = [
  [0, -2.6],
  [-8, -6],
  [5.2, -4.48], // In lock range, outside the opening combo’s 5 m landing wave.
];
export function buildCourt(scene: T.Scene, phys: Physics) {
  const deck = new T.Group();
  deck.position.set(X, Y, Z);
  scene.add(deck);
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    a = 0,
  ) => {
    const m = mesh(deck, new T.BoxGeometry(w, h, d), c, x, y, z);
    m.rotation.x = a;
    const body = phys.box(X + x, Y + y, Z + z, w, h, d);
    if (a) body.setRotation(m.quaternion);
  };
  cyl(deck, jade, 0, -0.64, 0, radius, 23, 1.16, 128);
  cyl(deck, marble, 0, -0.05, 0, radius, radius, 0.1, 128);
  phys.levelDisc = phys.disc(X, Y - 0.6, Z, radius, 0.6);
  const ring = (r: number, w: number, c: number, x = 0, z = 0, y = 0.009) => {
    const m = mesh(deck, new T.RingGeometry(r - w, r, 128), c, x, y, z);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
  };
  for (const r of [3.6, 6, 11.8, 16, 21, 23.8]) {
    ring(r, 0.088, jade);
    ring(r - 0.13, 0.036, gold);
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16,
      x = Math.sin(a),
      z = Math.cos(a);
    const inlay = mesh(
      deck,
      new T.BoxGeometry(0.028, 0.008, 17.35),
      slate,
      12.3 * x,
      0.003,
      12.3 * z,
    );
    inlay.rotation.y = a;
    const gem = mesh(
      deck,
      new T.OctahedronGeometry(1),
      i % 4 ? gold : jade,
      5.35 * x,
      0.012,
      5.35 * z,
    );
    gem.rotation.y = a;
    gem.scale.set(i % 4 ? 0.1 : 0.34, 0.012, i % 4 ? 0.28 : 1.28);
    if (i % 2) continue;
    const px = x * 23.35,
      pz = z * 23.35;
    const h = i % 4 ? 1.12 : 2.65;
    cyl(deck, jade, px, h / 2, pz, 0.21, 0.35, h, 8);
    cyl(deck, gold, px, h, pz, 0.34, 0.32, 0.13, 8);
    cyl(deck, gold, px, 0.15, pz, 0.4, 0.5, 0.3, 8);
    mesh(
      deck,
      new T.OctahedronGeometry(0.32),
      0x51e8e6,
      px,
      h + 0.47,
      pz,
    ).scale.y = 1.5;
    phys.box(X + px, Y + (h + 0.86) / 2, Z + pz, 0.57, h + 0.86, 0.57);
  }
  for (const [x, z] of marks) {
    ring(1.05, 0.18, jade, x, z, 0.019);
    ring(0.81, 0.05, gold, x, z, 0.019);
  }
  // Both approaches end at the same 2.4 m landing. The narrow bridge
  // leaves room for a long run on the rest of the disc.
  for (let i = 1; i <= 12; i++) {
    box(-13, 0.1 * i, 4.4 - 0.6 * i, 4, 0.2 * i, 0.6, i % 2 ? slate : marble);
  }
  box(-13, 1.2, -4.8, 4, 2.4, 3.4, jade);
  box(13, 1.2, -4.8, 4, 2.4, 3.4, jade);
  const a = Math.atan2(2.4, 7.2);
  box(
    13,
    1.2 - 0.14 * Math.cos(a),
    0.5 - 0.14 * Math.sin(a),
    4,
    0.28,
    Math.hypot(7.2, 2.4),
    slate,
    a,
  );
  for (const s of [-1, 1]) {
    box(s * 13, 1.2, -10, 1.35, 2.4, 7, slate);
  }
  box(0, 1.2, -15.5, 28, 2.4, 4, jade);
  // Gilt inlays on the vertical face make the edge readable on approach.
  for (const y of [0.18, 2.22]) {
    mesh(deck, new T.BoxGeometry(28, 0.12, 0.035), gold, 0, y, -13.49);
    mesh(
      deck,
      new T.BoxGeometry(28, 0.04, 0.035),
      marble,
      0,
      1.2 + (y - 1.2) * 0.84,
      -13.49,
    );
  }
  for (let x = -12; x <= 12; x += 3) {
    for (const s of [-1, 1]) {
      const edge = mesh(
        deck,
        new T.BoxGeometry(1.65, 0.055, 0.04),
        gold,
        x + s * 0.75,
        1.2,
        -13.48,
      );
      edge.rotation.z = s * 0.42;
    }
    const jewel = mesh(
      deck,
      new T.OctahedronGeometry(1),
      0x7bdfe7,
      x,
      1.2,
      -13.45,
    );
    jewel.scale.set(0.32, 0.62, 0.055);
  }
  for (const z of [-17.3, -13.7])
    mesh(deck, new T.BoxGeometry(27.75, 0.012, 0.12), gold, 0, 2.4, z);
  // Leave both approaches and the centre of the low wall available.
  box(climbX, climbHeight / 2, climbZ - 2.5, 5, climbHeight, 5, jade);
  ascentInlay(deck, climbX, climbZ);
  ring(1.66, 0.07, gold, climbX, climbZ - 2.5, climbHeight + 0.01);
  ring(1.52, 0.026, marble, climbX, climbZ - 2.5, climbHeight + 0.01);
  ring(0.73, 0.052, jade, climbX, climbZ + 3.35, 0.022);
  for (const s of [-1, 1]) {
    const arrow = mesh(
      deck,
      new T.BoxGeometry(0.06, 0.013, 0.64),
      gold,
      climbX + s * 0.147,
      0.017,
      climbZ + 2.06,
    );
    arrow.rotation.y = s * 0.5;
  }
}

// Fade the near-side target only when it crosses the camera-to-body
// sightline. Shared environment materials must remain opaque.
function targetSight(root: T.Group) {
  const materials = new Map<T.Material, T.Material>();
  root.traverse((node) => {
    if (!(node instanceof T.Mesh || node instanceof T.Sprite)) return;
    const src = node.material;
    if (!materials.has(src)) {
      const own = src.clone();
      own.transparent = true;
      materials.set(src, own);
    }
    node.material = materials.get(src)!;
  });
  const line = new T.Line3(),
    closest = new T.Vector3();
  return (eye: T.Vector3, body: T.Vector3) => {
    let gap = Infinity;
    line.start.copy(eye);
    for (const height of [0.34, 1, 1.63]) {
      line.end.copy(body);
      line.end.y += height;
      if (line.closestPointToPointParameter(root.position, false) >= 1)
        continue;
      line.closestPointToPoint(root.position, true, closest);
      gap = Math.min(gap, root.position.distanceTo(closest));
    }
    const alpha = T.MathUtils.smoothstep(gap, 0.75, 1.52);
    root.visible = alpha > 0.025;
    for (const [src, own] of materials) own.opacity = alpha * src.opacity;
  };
}

// Camera-facing hollow sight in world space. Depth testing is intentional:
// the marker should not reveal a target on the far side of a wall.
function lockSight() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext("2d")!;
  pen.translate(64, 64);
  pen.lineJoin = "round";
  for (let i = 0; i < 4; i++) {
    pen.beginPath();
    pen.moveTo(-20, -32);
    pen.lineTo(0, -53);
    pen.lineTo(20, -32);
    pen.lineWidth = 11;
    pen.strokeStyle = "#0b385b";
    pen.stroke();
    pen.lineWidth = 6;
    pen.strokeStyle = "#ffe59a";
    pen.stroke();
    pen.rotate(Math.PI / 2);
  }
  pen.rotate(Math.PI / 4);
  pen.fillStyle = "#fff4bc";
  pen.fillRect(-9, -9, 18, 18);
  pen.lineWidth = 3;
  pen.strokeStyle = "#174563";
  pen.strokeRect(-9, -9, 18, 18);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mark = new T.Sprite(
    new T.SpriteMaterial({ map, depthWrite: false, toneMapped: false }),
  );
  mark.scale.setScalar(0.66);
  mark.visible = false;
  mark.name = "court-lock";
  return mark;
}

export function practice(
  game: Adventure,
  resetCamera: (cliff: boolean) => void,
  release: () => void,
) {
  game.courtSkills = true;
  const rise = document.getElementById("E")!,
    chase = document.getElementById("Q")!;
  for (const [button, title, icon] of [
    [rise, "上挑", "M4 20Q16 20 19 4M12 9L19 3L22 12M5 16Q10 16 13 11"],
    [chase, "追斩", "M4 3L18 14L21 20L15 17ZM5 12L10 17M3 16L7 20M15 4L20 8"],
  ] as const) {
    button.title = title;
    button.setAttribute("aria-label", title);
    button.querySelector("svg")!.innerHTML = '<path d="' + icon + '"/>';
    const label = document.createElement("span");
    label.textContent = title;
    button.append(label);
  }
  document.body.classList.add("practice");
  document.title = "云上演武场 · WindStars";
  const right = document.querySelector(".right")!;
  const home = document.createElement("button");
  home.id = "home";
  home.textContent = "↺ 归位";
  home.title = "回到中央并恢复技能  T";
  right.prepend(home);
  const help = document.createElement("button");
  help.id = "how";
  help.textContent = "操作";
  right.prepend(help);
  const climb = document.createElement("button");
  climb.id = "climb-trial";
  climb.textContent = "攀爬";
  climb.title = "到五米攀爬墙下  C";
  right.prepend(climb);
  const info = document.createElement("dialog");
  info.id = "instructions";
  info.innerHTML = `<button aria-label="关闭">×</button><h2>云上演武场</h2>
  <p>转镜头不改变攻击朝向，推摇杆或按方向键可以转身。左侧台阶，右侧斜坡。沿窄桥跑上高台，向场心跃下试落击。蓝金靶不会还手。</p>
  <dl><dt>移动</dt><dd>左摇杆或 WASD，按住奔跑或 Shift 加速</dd>
  <dt>攀爬</dt><dd>点「攀爬」或按 C 到练习墙前。朝墙推住摇杆即可上攀，斜推移向侧面，继续前推翻上墙顶。松手下落，点跳跃蹬墙。按「归位」返回场心</dd>
  <dt>镜头</dt><dd>拖动画面旋转，双指或滚轮缩放</dd>
  <dt>挥剑</dt><dd>轻点剑钮、鼠标左键或 Z，跟随出剑连按四次</dd>
  <dt>突进</dt><dd>地面点突进或 Q，蹬地冲向前方。金圈退尽前再点一次接直刺，也可以接普攻或上挑</dd>
  <dt>锁定</dt><dd>前方 7 米内可见靶会出现菱形标记。推摇杆切换目标，朝空处推可自由突进。镜头可独立旋转</dd>
  <dt>连招</dt><dd>突进 → 直刺 → 上挑 → 连点三次追斩。落地起身时再点突进，可重新起手</dd>
  <dt>上挑</dt><dd>地面点上挑或 E，冲近挑起目标。回到地面即可再次起手</dd>
  <dt>追斩</dt><dd>腾空后连点三次追斩或 Q，依次斜切、反挑、回旋，最后自动下劈。太接近地面时，最后一击改为直接下劈。持续推杆转镜头可以保持锁定，改变推杆方向可转向</dd>
  <dt>蓄力</dt><dd>按住攻击不松手，双手蓄力。壹段银辉斩，贰段破浪斩，叁段松开释放星潮回天</dd>
  <dt>落击</dt><dd>连斩中点剑可提前下劈。普通跳跃请等开始下落后点剑</dd>
  <dt>旋坠</dt><dd>展翼升高约两秒，飞行或滑翔中轻点剑。脚下空间足够时倒身旋转突刺，低空沿用下劈</dd>
  <dt>闪避</dt><dd>双箭头或 X</dd>
  <dt>飞行</dt><dd>点翼键或按 R 起飞。推摇杆前飞，松开悬停。按住「升」或空格爬升，按住「俯冲」或 Shift 下降</dd>
  <dt>滑翔</dt><dd>飞行中再点翼键或按 R 转入滑翔，转向时会压低内侧翼。点「收翼」或按空格结束滑翔</dd>
  <dt>连击</dt><dd>左上角显示连续命中的招数，同一招打中多个靶只算一招。青色勾表示已接收下一次输入</dd>
  <dt>手柄</dt><dd>标准手柄用 RT 突进、直刺和追斩，LB 上挑，LT 展翼。X 挥剑，B 闪避，A 跳跃，RB 奔跑</dd>
  <dt>归位</dt><dd>回到场心并恢复技能，也可按 T</dd></dl>`;
  document.body.append(info);
  info.querySelector("button")!.onclick = () => info.close();
  help.onclick = () => {
    release();
    info.showModal();
  };
  const name = document.getElementById("name")!,
    label = document.getElementById("en")!;
  const skills = document.getElementById("skills")!;
  name.textContent = "云上演武场";
  document.querySelector(".guide.end")!.textContent =
    "Z 挥剑　X 闪避　R 飞行　T 归位";
  for (const extra of game.foes.splice(marks.length))
    extra.root.removeFromParent();
  game.foes.forEach((f, i) => {
    const [x, z] = marks[i];
    f.home.set(X + x, Y + 1, Z + z);
    f.practice = true;
  });
  const combo = document.createElement("div");
  combo.id = "court-combo";
  combo.innerHTML = "<em></em><span>连击</span><i></i>";
  combo.hidden = true;
  label.after(combo);
  const count = combo.querySelector("em")!;
  // All durations use Adventure time so a paused menu cannot eat the window.
  const comboWindow = 1.12;
  let streak = 0,
    lastHit = -Infinity,
    lastLockHit = -Infinity;
  const stages = document.createElement("div");
  stages.id = "chain-steps";
  stages.setAttribute("aria-hidden", "true");
  stages.innerHTML = "<i></i><i></i><i></i>";
  chase.append(stages);
  const lock = lockSight();
  game.foes[0].root.parent!.add(lock);
  const next = chase.querySelector("span")!;
  const icon = chase.querySelector("path")!;
  const airIcon = icon.getAttribute("d")!;
  const driveIcon = "M2 6L8 12L2 18M8 6L14 12L8 18M14 6L21 12L14 18";
  const stabIcon = "M2 12H22L15 8V16L22 12M4 7L9 12L4 17";
  const names = ["追斩", "反挑", "回旋", "下劈"];
  const dropIcon = "M6 5L12 11L18 5M6 12L12 18L18 12M4 21H20";
  const sights = game.foes.map((f) => targetSight(f.root));
  const wingKey = document.getElementById("R")!;
  let wingState = "";
  let braced = false, hits = 0,
    trial = false;
  const update = () => {
    if (trial) {
      const p = game.p;
      const summit =
        Math.abs(p.x - X - climbX) < 2.57 &&
        p.z < Z + climbZ &&
        p.z > Z + climbZ - 5 &&
        Math.abs(p.y - Y - climbHeight) < 0.1 &&
        !game.air;
      const msg = summit
        ? "已登顶　·　5 米"
        : game.climb
          ? game.motion.crest > 0.1
            ? "翻上平台"
            : "正在攀爬　·　跳跃蹬墙"
          : "朝墙推住摇杆　·　松手下落";
      if (label.textContent !== msg) label.textContent = msg;
      return;
    }
    if(game.climb){
      label.textContent="向上攀爬　·　跳跃蹬墙";
      return;
    }
    label.textContent =
      "命中 " +
      hits +
      "　·　" +
      (game.fly ? "风之翼 · 飞行" : game.glide ? "风之翼 · 滑翔" :
        game.airButton ? "上挑 → 追斩 ×3" : "突进 → 直刺");
  };
  function restart(wall: boolean) {
    trial = wall;
    braced=false;
    skills.classList.remove("on-wall");
    resetCamera(wall);
    game.warp(X + (wall ? climbX : 0), Y, Z + (wall ? climbZ + 3.35 : 0), 0);
    name.textContent = wall ? "凌云壁" : "云上演武场";
    climb.setAttribute("aria-pressed", String(wall));
    game.health = 100;
    game.cd.E = game.cd.Q = game.cd.R = game.shake = game.inv = 0;
    game.foes.forEach((f) => {
      f.carry = f.vertical = 0;
      f.hp = 1000;
      f.root.visible = true;
      f.root.position.copy(f.home);
      f.push.setScalar(0);
      f.delay = 0;
    });
    lock.visible = false;
    chase.classList.remove("available", "queued", "follow-up");
    rise.classList.remove("queued");
    hits = streak = 0;
    lastHit = lastLockHit = -Infinity;
    combo.hidden = true;
    count.textContent = "";
    update();
    home.blur();
    climb.blur();
  }
  const reset = () => restart(false);
  const approach = () => restart(true);
  home.onclick = reset;
  climb.onclick = approach;
  reset();
  return {
    info,
    reset,
    approach,
    get trial(){return trial;},
    sight(eye: T.Vector3, body: T.Vector3) {
      for (const test of sights) test(eye, body);
      const target = game.assist.target;
      lock.visible = !!target?.visible;
      if (lock.visible && target) {
        lock.position.copy(target.position);
        const pulse = Math.max(0, 1 - (game.time - lastLockHit) / 0.19);
        lock.position.y += 1.24 + 0.035 * Math.sin(game.time * 4);
        lock.scale.setScalar(0.66 + 0.18 * pulse * pulse);
      }
      if (!combo.hidden) {
        const age = game.time - lastHit;
        combo.hidden = age >= comboWindow;
        combo.style.setProperty(
          "--time",
          String(Math.max(0, 1 - age / comboWindow)),
        );
        count.style.transform =
          "scale(" + (1 + 0.22 * Math.max(0, 1 - age / 0.15) ** 2) + ")";
      }
      if (game.canThrust)
        chase.style.setProperty("--link", game.thrustRemaining + "turn");
    },
    tick() {
      const state = game.fly ? "fly" : game.glide ? "glide" : "off";
      if (state !== wingState) {
        wingState = state;
        wingKey.title = game.fly ? "转入滑翔" : "风之翼";
        wingKey.setAttribute("aria-label", wingKey.title);
        update();
      }
      if(game.climb!==braced){
        braced=game.climb;
        skills.classList.toggle("on-wall",braced);
        update();
      }
      if (trial) {
        const p = game.p;
        if (
          Math.abs(p.x - X - climbX) > 3 ||
          p.z > Z + climbZ + 4.5 ||
          p.z < Z + climbZ - 5.4 ||
          game.fly ||
          game.glide ||
          game.motion.draw > 0
        ) {
          trial = false;
          climb.setAttribute("aria-pressed", "false");
          name.textContent = "云上演武场";
        }
        update();
      }
      const aerial = game.airButton && !braced;
      const ready = aerial ? game.canChase : game.canThrust;
      const title = aerial
        ? game.lowFinish
          ? "下劈"
          : names[game.airIndex]
        : ready
          ? "直刺"
          : "突进";
      const buffered = game.queue.some(
        (r) => r.code === (aerial ? "Q" : "drive"),
      );
      if (chase.classList.contains("queued") !== buffered)
        chase.classList.toggle("queued", buffered);
      const lifting = game.queue.some((r) => r.code === "E");
      if (rise.classList.contains("queued") !== lifting)
        rise.classList.toggle("queued", lifting);
      if (chase.title !== title) {
        update();
        next.textContent = chase.title = title;
        chase.setAttribute("aria-label", title);
        chase.classList.toggle("follow-up", title === "直刺");
        icon.setAttribute(
          "d",
          title === "下劈"
            ? dropIcon
            : aerial
              ? airIcon
              : ready
                ? stabIcon
                : driveIcon,
        );
        stages.style.display = aerial ? "flex" : "none";
      }
      if (stages.dataset.used !== String(game.airIndex)) {
        stages.dataset.used = String(game.airIndex);

        Array.from(stages.children).forEach((pip, i) =>
          pip.classList.toggle("used", i < game.airIndex),
        );
      }
      if (chase.classList.contains("available") !== ready)
        chase.classList.toggle("available", ready);
      const p = game.p;
      if (p.y < Y - 5 || Math.hypot(p.x - X, p.z - Z) > 42) {
        reset();
        game.toast("已回到场心");
        return;
      }
      const priorHits = hits;
      for (const f of game.foes) {
        if (f.hp < 1000) {
          if (game.assist.target === f.root) lastLockHit = game.time;
          hits++;
          f.hp = 1000;
        }
      }
      // One damage instant can affect several targets. Count this as one
      // linked attack but retain the original per-target cumulative total.
      if (hits !== priorHits) {
        streak = game.time - lastHit < comboWindow ? streak + 1 : 1;
        lastHit = game.time;
        count.textContent = String(streak);
        combo.hidden = streak < 2;
        combo.classList.toggle("gold", streak >= 5);
        update();
      }
    },
  };
}
