/// <reference types="vite/client" />
import { mount } from "./expansion";
import { peaks } from "./peaks";
import { undergrowth } from "./eco";
import { batch } from "./batch";
import * as T from "three";
import {
  terrain,
  ground,
  floor,
  sites,
  area,
  height,
  trail,
  clamp,
  hypot,
  PI,
  cos,
  sin,
  rand,
} from "./land";
import { nature, meadow, blockers } from "./nature";
import { Character } from "./character";
import { Resources } from "./assets";
import { Adventure } from "./game";
import { initPhysics, Physics, step } from "./physics";
import { valley } from "./valley";
import { Grade, paintWorld } from "./render";
import { atmosphere } from "./sky";
import { monuments, mesh, group, V, glow, gold, blur } from "./art";
import { el, radar, atlas } from "./map";
import { start, sound, chime } from "./audio";
async function boot() {
  const canvas = el<HTMLCanvasElement>("world"),
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: !matchMedia("(pointer:coarse)").matches,
      preserveDrawingBuffer: true,
    }),
    camera = new T.PerspectiveCamera(56, 1, 0.07, 950),
    scene = new T.Scene();
  camera.layers.enable(1);
  const mobile = matchMedia("(pointer:coarse)").matches;
  let quality = mobile ? 0 : 1,
    resolution = 1;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [0.86, 1.25, 1.8, 2.2][quality],
        quality === 0 ? 1050 / Math.max(innerWidth, innerHeight) : 2,
      ) * resolution,
    );
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.shadowMap.enabled = quality > 0;
  }
  let resizing = false;
  onresize = () => {
    resizing = true;
  };
  resize();
  const manager = new Resources();
  const [assets] = await Promise.all([manager.load(renderer), initPhysics()]);
  const phys = new Physics();
  const sky = atmosphere(scene);
  sky.quality(quality);
  const grade = new Grade();
  renderer.info.autoReset = false;
  const terrainQuality = terrain(scene);
  terrainQuality(quality);
  const lod = nature(scene);
  const range = peaks(scene);
  const eco = undergrowth(scene);
  const grass = meadow(scene),
    landmarks = monuments(scene);
  const zone = valley(scene, phys, assets.house.scene, assets.far.scene);
  const expansion = await mount(
    scene,
    phys,
    assets.house.scene,
    (a) => {
      yaw = 0;
      pitch = 0.14;
      game.warp(a.x, a.y, a.z + 5, 0);
      dialog.close();
      toast("沿金环靠近星核");
    },
    toast,
  );
  batch(scene);
  paintWorld(scene, assets.paint);
  // Cull local lights and decorative effects independently of landmark silhouettes.
  const details: { node: T.Object3D; pos: T.Vector3; range: number }[] = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o instanceof T.Sprite) {
      let s = o.scale.x;
      if (s < 15)
        details.push({
          node: o,
          pos: o.getWorldPosition(new V()),
          range: Math.max(34, s * 19),
        });
    }
  });
  const game = new Adventure(scene, phys, zone, toast);
  el("loading").remove();
  const hero = new Character(scene, assets.hero),
    p = game.p;
  const contact = mesh(
    scene,
    new T.PlaneGeometry(1.44, 0.96).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      color: 0x281934,
      transparent: true,
      opacity: 0.56,
      map: blur,
      depthWrite: false,
    }),
  );
  contact.castShadow = false;
  const cloud = new T.SpriteMaterial({
    map: blur,
    transparent: true,
    opacity: 0.53,
    depthWrite: false,
  });
  const clouds: T.Sprite[] = [];
  for (let i = 0; i < 84; i++) {
    let m = new T.Sprite(cloud);
    m.position.set(rand() * 540 - 270, 30 + rand() * 16, -190 - rand() * 75);
    m.scale.set(120, 22, 1);
    clouds.push(m);
    scene.add(m);
  }
  const saveKey = "wind-stars-v1";
  let { open, found }: { open: number[]; found: number[] } = JSON.parse(
    localStorage.getItem(saveKey) || '{"open":[0],"found":[]}',
  );
  function save() {
    localStorage.setItem(saveKey, JSON.stringify({ open, found }));
  }
  const points: (number[] | null)[] = Array.from({ length: 30 }, (_, i) => {
    let a = (i * PI) / 8;
    return i === 0
      ? [trail(106), 106]
      : i < 16
        ? [89 * cos(a), 87 * sin(a)]
        : [
            [-27, 83],
            [20, 108],
            [72, 117],
            [-124, -17],
            [-153, 1],
            [-182, 18],
            [108, -109],
            [128, -134],
            [145, -155],
            [28, -9, 36],
            [39, -15, 36],
            [67, -34, 48],
            [12, 1, 28],
            [-72, -86, 40],
          ][i - 16];
  });
  const stars = points.map((pt, i) => {
    let [x, z, y = ground(pt![0], pt![1])] = pt!,
      o = group(scene, x, y + 1.16, z);
    for (let j = 0; j < 2; j++)
      mesh(o, new T.OctahedronGeometry(0.38), gold).scale.set(
        j ? 1 : 0.35,
        j ? 0.35 : 1.46,
        0.36,
      );
    glow(o, 0, 0, 0, 2.6, 0xffad23);
    if (found.includes(i)) {
      points[i] = null;
      o.visible = false;
    }
    return o;
  });
  let particleGeo = new T.BufferGeometry(),
    part = new T.Float32BufferAttribute(new Float32Array(1200), 3);
  particleGeo.setAttribute("position", part);
  let particles = new T.Points(
    particleGeo,
    new T.PointsMaterial({
      size: 0.156,
      color: 0xffdfae,
      map: blur,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  particles.frustumCulled = false;
  scene.add(particles);
  const flowers = new T.InstancedMesh(
    new T.OctahedronGeometry(0.21),
    new T.MeshBasicMaterial({ color: 0x96ffff }),
    130,
  );
  const lights: number[] = [];
  for (let i = 0; i < 130; i++) {
    let x = -107 - rand() * 108,
      z = rand() * 136 - 73;
    lights.push(x, height(x, z) + 0.52, z);
    flowers.setMatrixAt(
      i,
      new T.Matrix4().makeScale(1, 2, 1).setPosition(x, height(x, z) + 0.46, z),
    );
  }
  scene.add(
    flowers,
    new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(lights, 3),
      ),
      new T.PointsMaterial({
        size: 3.5,
        map: blur,
        color: 0x67ffff,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  const streaks = new T.InstancedMesh(
    new T.PlaneGeometry(0.019, 0.37),
    new T.MeshBasicMaterial({
      color: 0xc2e6ff,
      transparent: true,
      opacity: 0.52,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    400,
  );
  streaks.frustumCulled = false;
  scene.add(streaks);
  const petals = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0xffb5cd }),
    115,
  );
  petals.frustumCulled = false;
  scene.add(petals);
  let petal = new T.Object3D();
  const input = (id: string) => el<HTMLInputElement>(id),
    select = (id: string) => el<HTMLSelectElement>(id),
    dialog = document.querySelector("dialog")!;
  let hour = 9.1,
    yaw = 0,
    pitch = 0.115,
    distance = 6.25,
    t = 0,
    lens = false,
    timer = 0;
  let keys = new Set<string>(),
    stickX = 0,
    stickY = 0,
    up = false,
    down = false;
  const free = new V();
  function toast(s: string) {
    el("toast").textContent = s;
    el("toast").style.opacity = "1";
    clearTimeout(timer);
    timer = window.setTimeout(() => (el("toast").style.opacity = "0"), 2900);
  }
  function showMap() {
    game.hold = -1;
    keys.clear();
    el("options").hidden = true;
    el("journey").hidden = false;
    el("title").textContent = "观景传送";
    el("journey").replaceChildren(atlas(p.x, p.z, points, open));
    sites.forEach(([name, x, z], i) => {
      let b = document.createElement("button");
      b.disabled = !open.includes(i);
      b.innerHTML =
        "<span>✧　" +
        name +
        "</span><span>" +
        (b.disabled ? "未解锁 · " : "传送 · ") +
        Math.round(hypot(p.x - x, p.z - z)) +
        " m</span>";
      b.onclick = () => {
        yaw = i === 2 || i === 5 ? 0 : i ? Math.atan2(-x, z) : 0;
        pitch = i === 3 ? 0.43 : i === 2 ? -0.08 : i ? 0.26 : 0.115;
        game.warp(x, i === 2 ? 36 : ground(x, z), z, -yaw);
        dialog.close();
        toast(name);
      };
      el("journey").append(b);
    });
    el("journey").insertAdjacentHTML(
      "beforeend",
      "<p>靠近蓝色晶石即可解锁。全图红点为当前位置，金点是星光。小地图边缘的白色菱形指向未解锁的地点。</p>",
    );
    dialog.showModal();
  }
  function settings() {
    game.hold = -1;
    keys.clear();
    el("options").hidden = false;
    el("journey").hidden = true;
    el("title").textContent = "世界设置";
    input("sun").value = String(hour);
    dialog.showModal();
  }
  el("map").onclick = showMap;
  el("clock").onclick = el("settings").onclick = settings;
  el("close").onclick = () => dialog.close();
  select("quality").selectedIndex = quality;
  select("quality").onchange = () => {
    quality = select("quality").selectedIndex;
    resolution = 1;
    sky.quality(quality);
    terrainQuality(quality);
    resizing = true;
  };
  input("adaptive").onchange = () => {
    if (!input("adaptive").checked) {
      resolution = 1;
      resizing = true;
    }
  };
  input("sun").oninput = () => (hour = +input("sun").value);
  function photo() {
    lens = !lens;
    document.body.classList.toggle("lens", lens);
    free.copy(camera.position);
    el("run").textContent = lens ? "下降" : "奔跑";
    el("jump").textContent = lens ? "升" : "跃";
    up = down = false;
  }
  el("photo").onclick = el("back").onclick = photo;
  function hide() {
    dialog.close();
    document.body.classList.toggle("hidden");
    if (document.body.classList.contains("hidden")) keys.clear();
  }
  el("hide").onclick = el("clean").onclick = hide;
  el("capture").onclick = () => {
    let a = document.createElement("a");
    a.download = "风与群星.png";
    a.href = canvas.toDataURL();
    a.click();
  };
  const commands: Record<string, string> = {
    KeyE: "E",
    KeyQ: "Q",
    KeyR: "R",
    KeyF: "F",
    KeyX: "dodge",
    Space: "jump",
  };
  for (let code of ["E", "Q", "R", "F", "dodge", "attack"]) {
    const b = el(code);
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      game.press(code === "attack" ? "down" : code);
    };
    if (code === "attack") b.onlostpointercapture = () => game.press("up");
  }
  onkeydown = (e) => {
    start();
    if (e.repeat || dialog.open) return;
    if (
      e.code === "KeyH" ||
      (document.body.classList.contains("hidden") && e.code === "Escape")
    ) {
      hide();
      return;
    }
    if (e.code === "KeyP" || (lens && e.code === "Escape")) photo();
    else if (e.code === "Escape") {
      e.preventDefault();
      settings();
    } else if (!lens && e.code === "KeyM") showMap();
    else if (!lens && commands[e.code]) game.press(commands[e.code]);
    keys.add(e.code);
  };
  onkeyup = (e) => keys.delete(e.code);
  onblur = () => {
    keys.clear();
    game.hold = -1;
    stickX = stickY = 0;
    up = down = false;
  };
  window.addEventListener("pointerdown", start);
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onwheel = (e) =>
    (distance = clamp(distance + e.deltaY * 0.005, 2.2, 13));
  let pointers = new Map<number, number[]>(),
    moved = false;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (!lens && e.pointerType === "mouse" && e.button === 0)
      game.press("down");
    moved = false;
  };
  canvas.onpointermove = (e) => {
    let a = pointers.get(e.pointerId);
    if (!a) return;
    let dx = e.clientX - a[0],
      dy = e.clientY - a[1];
    moved = true;
    if (pointers.size > 1) {
      let b = [...pointers.values()].find((b) => b !== a)!;
      distance = clamp(
        distance +
          (hypot(a[0] - b[0], a[1] - b[1]) -
            hypot(e.clientX - b[0], e.clientY - b[1])) *
            0.019,
        2.2,
        13,
      );
    } else {
      yaw += dx * 0.005;
      pitch = clamp(pitch + dy * 0.004, -1.32, 1.39);
    }
    a[0] = e.clientX;
    a[1] = e.clientY;
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (!lens && e.pointerType === "mouse" && e.button === 0) game.press("up");
    pointers.delete(e.pointerId);
    if (!moved && document.body.classList.contains("hidden")) hide();
  };
  let stick = el("stick");
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId);
    moveStick(e);
  };
  function moveStick(e: PointerEvent) {
    if (!stick.hasPointerCapture(e.pointerId)) return;
    let b = stick.getBoundingClientRect(),
      x = e.clientX - b.x - 55,
      y = e.clientY - b.y - 55,
      r = Math.max(39, hypot(x, y));
    stickX = x / r;
    stickY = -y / r;
    (stick.firstChild as HTMLElement).style.transform =
      "translate(" + stickX * 39 + "px," + -stickY * 39 + "px)";
  }
  stick.onpointermove = moveStick;
  stick.onlostpointercapture = () => {
    stickX = stickY = 0;
    (stick.firstChild as HTMLElement).style.transform = "";
  };
  el("jump").onpointerdown = (e) => {
    el("jump").setPointerCapture(e.pointerId);
    up = true;
    if (!lens) game.press("jump");
  };
  el("run").onpointerdown = (e) => {
    el("run").setPointerCapture(e.pointerId);
    down = true;
  };
  el("jump").onlostpointercapture = () => (up = false);
  el("run").onlostpointercapture = () => (down = false);
  const key = (s: string) => Number(keys.has(s)),
    dir = new V();
  function simulate(dt: number) {
    let x = key("KeyD") - key("KeyA") + stickX,
      z = key("KeyW") - key("KeyS") + stickY;
    dir
      .set(x * cos(yaw) + z * sin(yaw), 0, x * sin(yaw) - z * cos(yaw))
      .clampLength(0, 1);
    let run = !!(down || key("ShiftLeft") || key("ShiftRight"));
    if (key("ControlLeft")) dir.multiplyScalar(0.56);
    if (lens) {
      free.addScaledVector(dir, dt * 16);
      free.y += dt * 10 * ((up ? 1 : key("Space")) - Number(run));
      free.x = clamp(free.x, -248, 248);
      free.z = clamp(free.z, -248, 248);
      free.y = clamp(free.y, ground(free.x, free.z) + 1, 165);
      return;
    }
    game.tick(dir, run, up || !!key("Space"), yaw);
    expansion(p);
    landmarks.markers.forEach((m, i) => {
      if (!open.includes(i) && p.distanceTo(m.position) < 5) {
        open.push(i);
        save();
        chime();
        toast("观景点解锁 · " + sites[i][0]);
      }
    });
    stars.forEach((m, i) => {
      if (
        points[i] &&
        hypot(p.x - m.position.x, p.z - m.position.z) < 1.8 &&
        Math.abs(m.position.y - p.y) < 3
      ) {
        m.visible = false;
        points[i] = null;
        found.push(i);
        save();
        chime();
        toast(found.length === 30 ? "群星归位 · 已收集全部星光" : "星光  +1");
      }
    });
  }
  function follow() {
    camera.rotation.set(-pitch, -yaw, 0, "YXZ");
    if (lens) {
      camera.position.copy(free);
      return;
    }
    const target = hero.root.position.clone();
    target.y += 1.46;
    const back = camera.getWorldDirection(new V()).negate();
    const range = Math.max(
      0.56,
      phys.ray(target, back, distance + 0.22) - 0.22,
    );
    camera.position.copy(target).addScaledVector(back, range);
    camera.position.y = Math.max(0.23, camera.position.y);
    camera.lookAt(target);
    if (input("shake").checked)
      camera.rotation.z += sin(t * 89) * game.shake * 0.057;
    camera.fov = T.MathUtils.damp(
      camera.fov,
      game.fly ? 68 : game.burst > 0 ? 64 : 53,
      6,
      0.025,
    );
    camera.updateProjectionMatrix();
  }
  let acc = 0,
    elapsed = 0,
    samples = 0,
    ms = 0;
  let last = performance.now(),
    frame = 0;
  function animate(now: number) {
    if (resizing) {
      resize();
      resizing = false;
    }
    let dt = clamp((now - last) / 1000, 0, 0.1);
    ms = now - last;
    last = now;
    renderer.info.reset();
    t += dt;
    if (!dialog.open) {
      if (input("flow").checked) hour = (hour + dt / 60) % 24;
      acc += dt;
      while (acc >= step) {
        simulate(step);
        acc -= step;
      }
    }
    let region = area(p.x, p.z, p.y),
      weather = select("weather").selectedIndex;
    const velocity = game.v,
      air = game.air;
    hero.root.position.lerpVectors(game.prev, p, acc / step);
    hero.root.rotation.y = game.yaw;
    phys.draw(acc / step);
    follow();
    const y = phys.surface(p.x, p.y, p.z);
    contact.position.set(p.x, y + 0.049, p.z);
    contact.visible = !game.swim && Math.abs(y - p.y) < 0.32;
    if (contact.visible) {
      const dx =
        phys.surface(p.x + 0.23, p.y, p.z) - phys.surface(p.x - 0.23, p.y, p.z);
      const dz =
        phys.surface(p.x, p.y, p.z + 0.23) - phys.surface(p.x, p.y, p.z - 0.23);
      contact.quaternion.setFromUnitVectors(
        new V(0, 1, 0),
        new V(-dx, 0.46, -dz).normalize(),
      );
    }
    clouds.forEach((m, i) => {
      m.position.x += dt * 0.9;
      if (m.position.x > 270) m.position.x -= 540;
      m.visible = quality > 0 || i % 4 === 0;
    });
    for (let { node, pos, range } of details)
      node.visible =
        pos.distanceToSquared(camera.position) <
        (range * (quality === 0 ? 1 : 1.7)) ** 2;
    range.forEach((m, i) => (m.visible = i === 0 || quality >= i));
    lod(camera, quality);
    hero.update(
      dialog.open ? 0 : dt,
      t,
      game.anim,
      hypot(velocity.x, velocity.z),
      phys,
      !air,
    );
    game.fx.draw(dialog.open ? 0 : dt, p, game.anim === "frost");
    zone.tick(t, dt);
    landmarks.animate(t, game.mill > 0 ? dt : 0);
    sky.update(camera, lens ? free : p, hour, weather, t);
    eco(camera.position.x, camera.position.z, quality);
    grass(camera.position.x, camera.position.z, quality);
    stars.forEach((m, i) => {
      m.rotation.y = t + i;
      m.visible =
        !!points[i] &&
        camera.position.distanceToSquared(m.position) <
          (quality === 0 ? 97 : 225) ** 2;
    });
    for (let i = 0; i < part.count; i++) {
      let j = i * 7.231,
        h = weather === 2 ? 16 : 2;
      part.setXYZ(
        i,
        camera.position.x + sin(j) * 16 + sin(t + j),
        camera.position.y +
          ((((i * 7.79 + t * (weather === 2 ? -13 : 0.32)) % h) + h) % h) -
          h * 0.51,
        camera.position.z + cos(j * 4) * 16,
      );
    }
    part.needsUpdate = true;
    streaks.visible = weather === 2;
    particles.visible = !streaks.visible;
    if (streaks.visible) {
      const m = new T.Matrix4().makeRotationY(-yaw);
      for (let i = 0; i < part.count; i++) {
        m.setPosition(part.getX(i), part.getY(i), part.getZ(i));
        streaks.setMatrixAt(i, m);
      }
      streaks.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < petals.count; i++) {
      let a = i * 167.33;
      petal.position.set(
        camera.position.x + 12 * sin(a + t * 0.17),
        camera.position.y +
          ((((a - t * (weather === 2 ? 13 : 0.62)) % 11) + 11) % 11) -
          4,
        camera.position.z + 12 * cos(a * 3 + t * 0.07),
      );
      petal.rotation.set(a + t * 2, t + a, a + t);
      petal.scale.set(0.042, 0.013, 0.077);
      petal.updateMatrix();
      petals.setMatrixAt(i, petal.matrix);
    }
    petals.visible = weather !== 2;
    petals.instanceMatrix.needsUpdate = true;
    particles.material.color.set(
      weather === 2 ? 0xadeaff : region === 4 ? 0xcaff56 : 0xffdeb1,
    );
    sound(
      p.x,
      p.z,
      air || lens || dialog.open ? 0 : velocity.length(),
      +input("volume").value,
      weather === 2,
    );
    frame++;
    {
      el("name").textContent = sites[region][0];
      el("en").textContent = [
        "WHISPERING MEADOW",
        "MIRROR MOON LAKE",
        "SKYBOUND RUINS",
        "STARFALL PEAK",
        "SILVERMOON WOODS",
        "LANTERN QUAY",
        "JADE PASS",
      ][region];
      el("read").textContent = el("hour").textContent = [
        Math.floor(hour),
        Math.floor(hour * 60) % 60,
      ]
        .map((n) => String(n).padStart(2, "0"))
        .join(":");
      el("count").textContent = String(found.length);
      radar(p.x, p.z, yaw, points, open);
    }
    el("bar").style.width = game.energy * 100 + "%";
    el("hp").style.width = game.health + "%";
    el("wings").style.width = game.wing * 100 + "%";
    for (let k of ["E", "Q", "R"] as const) {
      let e = el(k),
        n = game.cd[k];
      e.classList.toggle("waiting", n > 0);
      e.querySelector("strong")!.textContent =
        n > 0 ? n.toFixed(1) : k === "R" && game.fly ? "收翼" : "";
    }
    el("run").textContent = lens ? "下降" : game.fly ? "俯冲" : "奔跑";
    el("jump").textContent = lens || game.fly ? "升" : "跃";
    const inter = el("context");
    let near =
      game.valley.gate.position.distanceTo(p) < 8 && !game.valley.opened
        ? "星光 · 开启月门"
        : hypot(p.x + 24, p.z - 85) < 11
          ? "风车 · 唤醒风场"
          : phys.props.some((o) => p.distanceTo(o.mesh.position) < 3.5)
            ? "推动物件"
            : "";
    inter.textContent = near ? (mobile ? "点按 ◇  " : "F　") + near : "";
    inter.hidden = !near;
    el("perf").hidden = !input("meter").checked;
    sky.reflect(
      renderer,
      camera,
      quality > 0 &&
        camera.position.y > 0 &&
        hypot(camera.position.x, camera.position.z) < 163,
    );
    renderer.render(scene, camera);
    if (quality >= 2)
      grade.apply(
        renderer,
        input("blur").checked && (game.fly || game.burst > 0) ? 0.021 : 0,
      );
    elapsed += ms;
    samples++;
    if (elapsed > 900 && samples >= 6) {
      const avg = elapsed / samples,
        info = renderer.info.render;
      let mem = (performance as any).memory?.usedJSHeapSize;
      el("perf").textContent = [
        (1000 / avg).toFixed(1) + " FPS  " + avg.toFixed(1) + " ms",
        info.calls + " 次绘制  " + info.triangles + " 三角面",
        phys.world.bodies.len() +
          " 刚体  " +
          phys.world.colliders.len() +
          " 碰撞体",
        Math.round(resolution * 100) +
          "% 分辨率  " +
          (mem ? (mem / 1048576).toFixed(1) + " MB JS" : "内存未知"),
      ].join("\n");
      if (input("adaptive").checked) {
        let next = clamp(
          resolution + (avg > 29 ? -0.08 : avg < 17 ? 0.04 : 0),
          0.63,
          1,
        );
        if (resolution !== next) {
          resolution = next;
          resizing = true;
        }
      }
      samples = elapsed = 0;
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  if (import.meta.env.DEV)
    Object.assign(window, {
      debug: {
        simulate,
        blockers,
        points,
        p,
        camera,
        renderer,
        ground,
        floor,
        sites,
        hero,
        game,
        phys,
        stats: () => ({
          t,
          frame,
          air: game.air,
          glide: game.glide,
          energy: game.energy,
          lens,
          open,
          found,
          vy: game.v.y,
          anim: game.anim,
        }),
      },
    });
}
boot().catch((err) => {
  console.error(err);
  const msg = el("loading");
  if (msg) msg.textContent = "加载失败 · " + err.message;
});
