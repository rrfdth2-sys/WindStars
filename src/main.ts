import { gain, followHeading, StandardPad } from "./controls";
import { shieldBanks } from "./cartography/water/bank-roots";
import { allowedStep, LEGACY_EDGE } from "./cartography/exterior";
import { exteriors, trialSettings, trialStart } from "./cartography/active";
import { stationById, stations } from "./cartography/stations";
import { mineHint } from "./cartography/galleries";
/// <reference types="vite/client" />
import { preview } from "./cartography/layout";
import { bloom } from "./world/bloom";
import { AmbientDrift } from "./world/ambient-drift";
import { pool, waters } from "./cartography/water/map";
import { depthRegion } from "./world/strata";
import { scenery } from "./world/scenery";
import { starCourt } from "./world/starCourt";
import { CaveGuide } from "./exploration/wayfinding";
import { showWayLayer } from "./exploration/wayfinding-menu";
import "./exploration/chart.css";
import { wayGoal, wayNodes } from "./cartography/wayfinding";
import { pilgrimage } from "./exploration/pilgrimage";
import { guideLines } from "./exploration/guides";
import { UpdateManager } from "./core/library";
import { WorldCore, type Point } from "./world/world";
import { SaveBook, legacyView, record, SITE_IDS, STAR_IDS } from "./core/save";
import { manage } from "./core/manage";
import { actionHaptics, android, output } from "./core/files";
import { showInstalledBuild } from "./core/installed-build";
import { peaks } from "./peaks";
import { undergrowth } from "./eco";
import { batch } from "./batch";
import * as T from "three";
import {
  beginLandmarks,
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
import { meadow, blockers } from "./nature";
import { Character } from "./character";
import { revision as fieldRevision } from "./practice/field-release.json";
import { Resources } from "./assets";
import { Adventure } from "./game";
import { initPhysics, Physics, step } from "./physics";
import { valley } from "./valley";
import { Grade, paintWorld } from "./render";
import { expedition } from "./water/expedition";
import { diveSites,siteAt,insideVault } from "./cartography/water/discovery";
import { reef } from "./water/reef";
import { diveOptics } from "./water/optics";
import { falls } from "./water/falls";
import { atmosphere, day } from "./sky";
import { monuments, mesh, group, V, glow, gold, blur } from "./art";
import { LAYERS, type Layer } from "./core/protocol";
import {prepareV2Copy} from "./core/u01-v2-copy";
import {localRailCandidateStorage} from "./core/m02-save-scope";
import type { mountWorldRail } from "./cartography/m02-world-ride";
import { el, radar, atlas, siteLayers, layerNames, closeChart, forgetChartFrame, atlasData, centerItem, repaintChart, inspectTravel } from "./map";
import {bearing,makeDirectory,stopTracking} from "./cartography/atlas-directory";
import type {AtlasItem} from "./cartography/atlas-host";
import { surface } from "./sound/valley";
import { start, sound, chime } from "./audio";
const packs = new UpdateManager();
const training = import.meta.env.VITE_C03_COURT === "1";
const exploring = import.meta.env.VITE_C03_WORLD === "1";
const playtest = training || exploring;
const m02Candidate=import.meta.env.VITE_WS_M02_WORLD==="1";
const m02Dual=m02Candidate&&import.meta.env.VITE_WS_M02_DUAL==="1";
const jointCandidate=m02Dual&&import.meta.env.VITE_WS_U01_JOINT==="1";
const m02Through=m02Candidate&&import.meta.env.VITE_WS_M02_THROUGH==="1";
let recovering = false;
async function fail(err: unknown) {
  if (recovering) return;
  recovering = true;
  console.error(err);
  if (packs.head.trial && packs.writable) {
    try {
      await packs.revert("已恢复上个版本");
      sessionStorage.setItem(
        "windstars.rollback",
        "新内容加载失败，已恢复之前的版本",
      );
      location.reload();
      return;
    } catch (e) {
      console.error(e);
    }
  }
  const msg = el("loading");
  if (msg) msg.textContent = "加载失败 · " + String(err);
}
async function boot() {
  const progress = playtest ? el("loading").querySelector("small") : null;
  if(progress) progress.textContent = exploring ? `全图探索 R${fieldRevision}　·　正在准备角色` : "云上演武场　·　正在准备角色";
  const fieldModule = exploring ? await import("./practice/field") : undefined;
  const practiceModule = training ? await import("./practice/court") : undefined;
  let railWeatherReady=false;
  const copy = jointCandidate && import.meta.env.VITE_WS_U01_V2_COPY==="1"
    ? prepareV2Copy(localStorage,location.href) : null;
  const book = copy?.book ?? new SaveBook(exploring ? localRailCandidateStorage(localStorage,"windstars.c03-explore.") : training ? localRailCandidateStorage(sessionStorage,"windstars.c03-court.") : jointCandidate?localRailCandidateStorage(sessionStorage,"windstars.u01."):m02Dual?localRailCandidateStorage(sessionStorage,"windstars.m02-dual."):m02Through?localRailCandidateStorage(sessionStorage):preview||m02Candidate?sessionStorage:localStorage),
    prefs = book.data.prefs;
  const loadingPacks = training ? undefined : packs.start(exploring ? "c03-explore" : jointCandidate&&import.meta.env.VITE_WS_M02_RIDGE_LINK==="1"?"u01-g-ridge-link-test":jointCandidate&&import.meta.env.VITE_WS_M02_RIDGE_WEST==="1"?"u01-g-ridge-west-test":jointCandidate&&import.meta.env.VITE_WS_M02_DUAL_END_POCKETS==="1"?"u01-g-dual-end-test":jointCandidate&&import.meta.env.VITE_WS_M02_SILVER_WEST_POCKET==="1"?"u01-g-silver-west-test":jointCandidate&&import.meta.env.VITE_WS_M02_MIRROR_TRUNK_POCKET==="1"?"u01-g-mirror-trunk-test":jointCandidate&&import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT==="lap"?"u01-g-return-first-lap-test":jointCandidate&&import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT?"u01-g-return-mouth-test":jointCandidate&&import.meta.env.VITE_WS_U01_RETURN_COLD?"u01-g-return-cold-test":jointCandidate&&import.meta.env.VITE_WS_U01_JADE_BANK_NEXT==="1"?"u01-g-jade-bank-next-test":jointCandidate&&import.meta.env.VITE_WS_U01_S43_NEXT==="1"?"u01-g-s43-next-test":jointCandidate&&import.meta.env.VITE_WS_U01_G_S43==="1"?"u01-g-s43-test":jointCandidate&&import.meta.env.VITE_WS_U01_G_MANUAL_LIFT==="1"?"u01-g-manual-lift":jointCandidate&&import.meta.env.VITE_WS_U01_G==="1"?"u01-g-candidate":jointCandidate?"u01-candidate":m02Dual?"m02-dual-candidate":m02Through?"m02-through-candidate":m02Candidate?"m02-candidate":preview);
  const railEntry=m02Candidate?(import.meta.env.VITE_WS_M02_NORTH_BORE==="1"?await import("./cartography/m02-north-bore-entry"):import.meta.env.VITE_WS_M02_RETURN_SAMPLE==="1"?await import("./cartography/m02-return-sample-entry"):m02Dual?await import("./cartography/m02-dual-entry"):m02Through?await import("./cartography/m02-world-through-entry"):import.meta.env.VITE_WS_M02_TEMPLATE
    ?await import("./cartography/m02-template-entry"):await import("./cartography/m02-world-entry")):undefined;
  await railEntry?.mountM02Landscape();
  if (trialSettings && !book.data.position) {
    if (trialSettings.hour !== undefined)
      book.data.clock.hour = trialSettings.hour;
    if (trialSettings.weather !== undefined)
      book.data.clock.mode = trialSettings.weather;
  }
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
  let quality =
      prefs.quality < 0 ? (mobile ? 0 : 1) : Math.min(3, prefs.quality),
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
  if(progress) progress.textContent = "加载角色与物理引擎";
  const manager = new Resources();
  const [assets] = await Promise.all([manager.load(renderer), initPhysics()]);
  await loadingPacks;
  if(progress) progress.textContent = exploring ? "加载五层世界与交通" : "搭建演武场";
  const phys = new Physics();
  const sky = atmosphere(scene);
  sky.quality(quality);
  const grade = new Grade();
  renderer.info.autoReset = false;
  const terrainQuality = terrain(scene);
  terrainQuality(quality);
  beginLandmarks();
  const range = peaks(scene);
  const eco = undergrowth(scene);
  const grass = meadow(scene),
    landmarks = monuments(scene);
  if ((__WS_PRIVATE_CREEK__ || (import.meta.env.DEV && preview && trialSettings)) && waters.ports.length)
    shieldBanks(scene, waters);
  const zone = valley(
    scene,
    phys,
    assets.house.scene,
    assets.far.scene,
    assets.scenery.scene,
  );
  const world = new WorldCore(
    scene,
    phys,
    assets.house.scene,
    assets.scenery.scene,
    packs.regions,
    book.data,
    toast,
    save,
  );
  const wayfinding = new CaveGuide(scene, world, phys);
  const court = starCourt(scene, phys);
  const gateId = "windstars.base.moon.open";
  if (book.data.visits.includes(gateId)) zone.unlock();
  const lod = scenery(scene, phys, assets.scenery.scene);
  bloom(scene);
  const cascades=falls(scene,phys,assets.scenery.scene);
  const optics=diveOptics(scene,sky);
  expedition(scene,phys,assets.scenery.scene);
  const school=reef(scene,phys,assets.scenery.scene);
  if(world.cavern.artsReady)await world.cavern.artsReady;
  practiceModule?.buildCourt(scene,phys);
  batch(scene);
  const rockQuality=paintWorld(scene, assets.paint, assets.scenery.scene, quality);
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
  const hapticsToggle = document.getElementById("touch-haptic") as HTMLInputElement;
  hapticsToggle.disabled = !android && typeof navigator.vibrate !== "function";
  const game = new Adventure(scene, phys, zone, toast,
    actionHaptics(() => hapticsToggle.checked && !hapticsToggle.disabled));
  let rail:Pick<Awaited<ReturnType<typeof mountWorldRail>>,"board"|"busy"|"mounted"|"tick"|"draw"|"restoreHero"|"updateUI"|"keyEvent"|"pauseManual">|undefined;
  game.localUse = () => {
    if(rail?.busy())return true;
    if(rail?.board())return true;
    const use = world.interact(game.p);
    if (!use) return false;
    use.action();
    return true;
  };
  const hero = new Character(scene, assets.hero, sky.sun),
    p = game.p;
  if(railEntry){
    rail=await railEntry.openM02WorldRail({
      scene,phys,game,hero,canvas,save,toast,uiAvailable:()=>!dialog.open&&!lens,
      dryRail:()=>railWeatherReady&&[0,1].includes(select("weather").selectedIndex),
      clearFootInput:()=>{releaseControls();game.resetFootActions();},
      seatedPhysics:(q,time)=>phys.tickSeatedRail(q,time),
      releasePhysics:q=>phys.finishSeatedRail(q)
    });
  }
  const route = pilgrimage(world, book.data, p);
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
    opacity: 0.32,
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
  const { open, found } = legacyView(book.data);
  let canWrite = false,
    saveAge = 0;
  function save() {
    if (!canWrite || lens || !book.writable) return;
    for (const i of open) record(book.data.unlocked, SITE_IDS[i]);
    for (const i of found) record(book.data.stars, STAR_IDS[i]);
    Object.assign(book.data.clock, {
      hour,
      flow: input("flow").checked,
      mode: select("weather").selectedIndex,
    });
    Object.assign(prefs, {
      quality,
      adaptive: input("adaptive").checked,
      volume: +input("volume").value,
      shake: input("shake").checked,
      blur: input("blur").checked,
    });
    if (
      !rail?.busy()&&
      (!game.air || phys.carriers.some((c) => c.supported(p))) &&
      (!game.swim || pool(p)) &&
      !game.fly &&
      !game.climb
    )
      book.data.position = world.locate(p, yaw);
    book.data.enabled = packs.live;
    if (!book.persist()) toast(book.notice);
    saveAge = 0;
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
  const ambientDrift = new AmbientDrift(scene, blur);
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
  const input = (id: string) => el<HTMLInputElement>(id),
    select = (id: string) => el<HTMLSelectElement>(id),
    dialog = document.querySelector("dialog")!;
  let hour = book.data.clock.hour,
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
  let startNotice = training ? "" :
    sessionStorage.getItem("windstars.rollback") || packs.note || book.notice;
  if (!training) sessionStorage.removeItem("windstars.rollback");
  // A typed compile switch, never an app URL. Bind before the native restore.
  if (__WS_PRIVATE_FACADES__)
    (await import("../studio/forge/rustic-fronts")).registerCottageYardKit(scene,assets.scenery.scene);
  if (__WS_PRIVATE_CREEK__ || (import.meta.env.DEV && preview && trialSettings &&
      new URLSearchParams(location.search).get("creekTrial") === "1"))
    await (await import("../studio/forge/settlement-trial")).mountSettlement(scene, phys, world, true, {lod,player:p});
  if (book.data.position) {
    const pos = world.restore(book.data.position);
    if (pos) {
      yaw = book.data.position.yaw;
      game.warp(pos.x, pos.y - (pool(pos) ? 0.058 : 0), pos.z, -yaw);
    } else {
      if (copy) throw Error("存档保护 · 无法还原原位置，未改写进度");
      startNotice = "存档位置不可用，已返回风语草原 · 探索进度保留";
      game.warp(0, ground(0, 115), 115, 0);
    }
  }
  if (trialStart && !book.data.position) {
    const [x, y, z, l] = trialStart,
      spawn = new V(x, y, z);
    if (!phys.canStand(spawn) || world.layer(spawn) !== l)
      throw Error("选定的试走点不能安全落脚：" + trialStart.join(","));
    game.warp(x, phys.surface(x, y, z), z, 0);
    startNotice = "星图工坊 · 隔离试走 · " + trialSettings?.id;
  }
  function travel(point: Point) {
    if (lens) photo();
    yaw = 0;
    pitch = 0.115;
    const { x, y, z } = point.at;
    game.warp(x, y, z, 0);
    dialog.close();
    toast(
      point.title +
        " · " +
        (point.region.body.kind === "timber-inn"
          ? "走近木门交互"
          : "沿金环靠近星核"),
    );
  }
  if (!training) manage(packs, book, world, save, travel);
  input("flow").checked = book.data.clock.flow;
  select("weather").selectedIndex = Math.min(
    select("weather").options.length - 1,
    book.data.clock.mode,
  );
  railWeatherReady=true;
  input("volume").value = String(prefs.volume);
  for (const key of ["adaptive", "shake", "blur"] as const)
    input(key).checked = prefs[key];
  dialog.addEventListener("close", save);
  dialog.addEventListener("close", () => {
    closeChart();
    dialog.classList.remove("atlas-dialog");
  });
  addEventListener("pagehide", save);
  addEventListener("ws-export", (e) => toast((e as CustomEvent).detail));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
    releaseControls();
    acc = 0;
    last = performance.now();
  });
  function showMap(mode:"navigate"|"travel"|"index" = "navigate", initial?:Layer, inspectId?:string, travelItem?:AtlasItem) {
    if(rail?.busy())rail.pauseManual();
    releaseControls();
    el("options").hidden = true;
    el("journey").hidden = false;
    const current = world.layer(p);
    el("title").textContent = (mode==="navigate"?"星图导航":mode==="travel"?"观景传送":"地标与标记")+
      " · " + current + " · " + Math.round(p.y) + " m";
    const nav = el("layerNav"), controls=el("wayControls");
    nav.hidden = controls.hidden = false;
    dialog.classList.toggle("way-dialog",mode==="navigate");
    dialog.classList.add("atlas-dialog");
    function draw(layer: Layer) {
      nav.replaceChildren();controls.replaceChildren();
      function control(id:string,text:string,action:()=>void,pressed?:boolean){
        const b=document.createElement("button");b.type="button";
        b.id=id;b.textContent=text;b.onclick=action;
        if(pressed!==undefined)b.setAttribute("aria-pressed",String(pressed));
        controls.append(b);return b;
      }
      control("wayNavigate","步行导航",()=>showMap("navigate",layer),mode==="navigate");
      control("wayFast","观景传送",()=>showMap("travel",layer),mode==="travel");
      control("chartIndex","地标与标记",()=>showMap("index",layer),mode==="index");
      if(mode==="navigate"){
        control("waySigns",wayfinding.signs?"路牌：开":"路牌：关",()=>{
          wayfinding.setSigns(!wayfinding.signs);draw(layer);
        },wayfinding.signs).disabled=!wayfinding.available;
        control("wayClear","清除导航",()=>{
          wayfinding.select();
          draw(layer);
        }).disabled=!wayfinding.target;
      }
      for (const id of LAYERS) {
        const tab = document.createElement("button");
        tab.type="button";
        tab.dataset.layer = id;
        tab.textContent = id + " " + layerNames[id];
        tab.setAttribute("aria-pressed", String(id === layer));
        tab.onclick = () => draw(id);
        nav.append(tab);
      }
      const locate = document.createElement("button");
      locate.type="button";
      locate.id = "locate";
      locate.textContent = "◎ 当前";
      locate.onclick = () => { forgetChartFrame(current); draw(current); };
      nav.append(locate);
      if(mode==="navigate"){
        showWayLayer(layer,current,p.x,p.z,points,open,route,world,wayfinding,id=>{
          const goal=wayGoal(id);
          if(!goal)return;
          stopTracking();
          wayfinding.select(goal);
          dialog.close();
          toast("已设置导航 · "+wayNodes[goal.node].title);
        },id=>showMap("index",layer,id));
        groupMapPanel();
        dialog.scrollTop=0;
        return;
      }
      delete el("journey").dataset.navigation;
      if(mode==="index"){
        const data=atlasData(world,open,true);
        const directory=makeDirectory(data,layer,p.x,p.z,inspectId,{
          center:centerItem,paint:repaintChart,
          inspect:item=>showMap("travel",layer,undefined,item),
          follow:item=>{
            wayfinding.select();
            dialog.close();
            toast("已追踪 · "+item.title);
          },
        });
        const canvas=atlas(p.x,p.z,points,open,route,layer,world,current,undefined,directory);
        el("journey").replaceChildren(canvas,directory.panel);
        groupMapPanel();
        dialog.scrollTop=0;
        const selected=data.items.find(i=>i.layer===layer && i.id===inspectId);
        if(selected)centerItem(selected);
        inspectId=undefined;
        return;
      }
      el("journey").replaceChildren(
        atlas(p.x, p.z, points, open, route, layer, world, current),
      );
      const list = document.createElement("div");
      list.id = "destinations";
      el("journey").append(list);
      sites.forEach(([name, x, z], i) => {
        if (siteLayers[i] !== layer) return;
        let b = document.createElement("button");
        b.id = "site-" + i;
        b.disabled = !open.includes(i);
        b.innerHTML =
          "<span>✧　" +
          name +
          "</span><span>" +
          (b.disabled ? "未解锁 · " : "传送 · ") +
          Math.round(hypot(p.x - x, p.z - z)) +
          " m</span>";
        b.onclick = () => {
          if(rail?.busy()){toast("请先在站台下车，再传送");return;}
          yaw = i === 2 || i === 5 ? 0 : i ? Math.atan2(-x, z) : 0;
          pitch = i === 3 ? 0.43 : i === 2 ? -0.08 : i ? 0.26 : 0.115;
          game.warp(x, i === 2 ? 36 : ground(x, z), z, -yaw);
          dialog.close();
          toast(name);
        };
        list.append(b);
      });
      const ranked = (id: string) => stationById(id)?.number ?? 100;
      for (const marker of [...world.markers].sort(
        (a, b) => ranked(a.id) - ranked(b.id),
      )) {
        if (marker.layer !== layer) continue;
        const b = document.createElement("button");
        b.id = marker.id;
        b.disabled = !book.data.visits.includes(marker.id);
        const name = document.createElement("span"),
          status = document.createElement("span");
        const stop = stationById(marker.id);
        name.textContent = (stop ? stop.number + "　" : "◇　") + marker.title;
        if (stop) {
          const detail = document.createElement("small");
          detail.textContent = stop.dest;
          name.append(detail);
          b.classList.add("station");
        }
        const site=diveSites.find(s=>s.key===marker.id);
        status.textContent =
          (b.disabled ? "未探索" : "传送") +
          " · " + (site?"水深 "+site.depth.toFixed(1):Math.round(marker.at.y)) + " m";
        b.append(name, status);
        b.onclick = () => {
          if(rail?.busy()){toast("请先在站台下车，再传送");return;}
          const a = marker.at;
          const dest = world.restore(world.locate(a, 0));
          if (!dest) {
            toast("落点被阻挡，请稍后再试");
            return;
          }
          yaw = 0;
          pitch = 0.12;
          game.warp(dest.x, dest.y, dest.z, 0);
          dialog.close();
          toast(marker.title);
        };
        if (stop)
          list.insertBefore(b, list.querySelector("button:not(.station)"));
        else list.append(b);
      }
      if (stations.some((s) => s.layer === layer)) {
        const heading = document.createElement("div");
        heading.className = "interchange";
        heading.textContent = "交通站点　·　靠站后走上甲板";
        list.prepend(heading);
      }
      for (const point of world.points) {
        if (point.layer !== layer) continue;
        const b = document.createElement("button");
        b.id = point.id;
        b.textContent = "✦　" + point.title + "　" + point.layer;
        b.onclick = () => rail?.busy()?toast("请先在站台下车，再前往解谜点"):travel(point);
        list.append(b);
      }
      const card = document.createElement("section");
      card.id = "trailCard";
      const next = route.next;
      const index = next ? route.sites.indexOf(next) : route.sites.length;
      const hint =
        index === 0
          ? "向东北到青瓦茶棚西侧。按 R 或点龙翼起飞，按住跳跃上升，按住奔跑下降。"
          : route.sites[index - 1].hint;
      card.textContent =
        "✧ 循星之旅　" +
        route.count +
        " / " +
        route.sites.length +
        "　" +
        (next ? next.name + " · " : "") +
        hint +
        "　初次抵达各站可为龙翼充能。";
      const arrival = route.sites.at(-1)!;
      const tip = {
        L0: "穿过银月门，沿幽蓝花径向北行至矿口。流灯古镇东南的听风楼可登楼。",
        "L-1": "沿铜轨北行穿过晶厅和石柱遗迹，顺斜坡下到夜镜地湖。向南回地表。",
        "L-2": "到石幕前按住潜水或 Shift，穿过石幕后按住上浮。向南原路返回。",
        "L+1": "星落山巅向东可走听云栈道。向北升至 105 米可抵达云栈渡口。",
        "L+2":
          "云栈渡口向北过悬桥，向东登舟。走上甲板点按交互或按 F 启航，空船可在岸边召回。",
      };
      card.textContent =
        tip[layer] + (layer === "L0" ? "　" + card.textContent : "");
      if (layer === "L+2" && route.seen(arrival)) {
        const b = document.createElement("button");
        b.id = "toCourt";
        b.textContent = "传送至天弦星庭　L+2";
        b.onclick = () => {
          if(rail?.busy()){toast("请先在站台下车，再传送");return;}
          yaw = 0;
          pitch = 0.065;
          game.warp(arrival.x, arrival.y, arrival.z + 3, 0);
          dialog.close();
        };
        list.append(b);
      }
      el("journey").append(card);
      el("journey").insertAdjacentHTML(
        "beforeend",
        "<p>红点为当前位置，编号为车站。到站后可传送；空站按交互召回，三站云舟在中站可左右换向。</p>",
      );
      groupMapPanel();
      dialog.scrollTop = 0;
      if(travelItem) {
        inspectTravel(world,open,layer,travelItem);
        travelItem=undefined;
      }
    }
    // Keep the map visible while scrolling landmarks on short touch screens.
    function groupMapPanel(){
      const journey=el("journey"),panel=document.createElement("div");
      panel.id="mapPanel";
      for(const child of Array.from(journey.children))
        if(child.id!=="atlas") panel.append(child);
      journey.append(panel);
    }
    draw(initial ?? current);
    if(!dialog.open) dialog.showModal();
  }
  function settings() {
    releaseControls();
    el("options").hidden = false;
    el("journey").hidden = true;
    el("layerNav").hidden = el("wayControls").hidden = true;
    dialog.classList.remove("way-dialog","atlas-dialog");
    el("title").textContent = "世界设置";
    void showInstalledBuild(el("installed-build"));
    input("sun").value = String(hour);
    dialog.showModal();
  }
  el("map").onclick = () => showMap();
  el("clock").onclick = el("settings").onclick = settings;
  el("close").onclick = () => dialog.close();
  select("quality").selectedIndex = quality;
  select("quality").onchange = () => {
    quality = select("quality").selectedIndex;
    resolution = 1;
    sky.quality(quality);
    terrainQuality(quality);
    rockQuality(quality);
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
    releaseControls();
    lens = !lens;
    document.body.classList.toggle("lens", lens);
    free.copy(camera.position);
    el("run").textContent =
      game.swim ? "潜水" : lens ? "下降" : "奔跑";
    el("jump").textContent = lens ? "升" : "跃";
    up = down = false;
  }
  const guides = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  guides.id = "guides";
  for (const line of guideLines("both")) {
    const path = document.createElementNS(guides.namespaceURI, "line");
    line.forEach((n, i) =>
      path.setAttribute(["x1", "y1", "x2", "y2"][i], n * 100 + "%"),
    );
    guides.append(path);
  }
  canvas.after(guides);
  el("grid").onclick = () => {
    const active = guides.classList.toggle("visible");
    el("grid").setAttribute("aria-pressed", String(active));
  };
  el("photo").onclick = el("back").onclick = photo;
  function hide() {
    dialog.close();
    document.body.classList.toggle("hidden");
    if (document.body.classList.contains("hidden")) keys.clear();
  }
  el("hide").onclick = el("clean").onclick = hide;
  el("capture").onclick = () => {
    canvas.toBlob((blob) => {
      if (blob) output("风与群星.png", blob).catch((e) => toast(String(e)));
    });
  };
  const commands: Record<string, string> = {
    KeyE: "E",
    KeyQ: "Q",
    KeyR: "R",
    KeyF: "F",
    KeyX: "dodge",
    Space: "jump",
  };
  let stickId=-1,heading=0,directed=false;
  // An unrelated key-up, camera drag or pad disconnect must never resolve a hold.
  // A numeric owner is the captured attack button pointer, not a device index.
  type AttackSource = "mouse" | "keyboard" | "pad" | number;
  let attackOwner: AttackSource | undefined;
  function attackEdge(source: AttackSource, edge: "down" | "up" | "attackCancel") {
    if (edge === "down") {
      if (game.hold >= 0) return;
      game.press(edge);
      attackOwner = game.hold >= 0 ? source : undefined;
    } else if (attackOwner === source) {
      attackOwner = undefined;
      game.press(edge);
    }
  }
  const trainKey=(code:string,pressed:boolean)=>rail?.keyEvent(new KeyboardEvent(pressed?"keydown":"keyup",{code}),pressed);
  const pad=new StandardPad(code=>{
    if(code==="F"&&rail?.busy())trainKey("KeyF",true);
    else if(code==="down"||code==="up"||code==="attackCancel")attackEdge("pad",code);
    else game.press(code);
  },(sign,p)=>trainKey(sign>0?"ArrowUp":"ArrowDown",p));
  function centerStick(){
    stickId=-1;
    stickX=stickY=0;
    el("stick").firstElementChild?.removeAttribute("style");
  }
  function releaseControls(){
    keys.clear();
    up=down=directed=false;
    centerStick();
    attackOwner=undefined;
    pointers.clear();
    pad.clear();
    game.press("attackCancel");
    game.queue.length=0;
  }
  for (let code of ["E", "Q", "R", "F", "dodge", "attack"]) {
    const b = el(code);
    b.onpointerdown = (e) => {
      if(rail?.busy()||dialog.open||lens)return;
      b.setPointerCapture(e.pointerId);
      if(code==="attack")attackEdge(e.pointerId,"down");
      else game.press(code);
    };
    if (code === "attack") {
      b.title = "轻点挥剑 · 长按至充能后松开 · 飞行、滑翔或下落时轻点";
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=(e)=>{
        attackEdge(e.pointerId,e.type==="pointerup"?"up":"attackCancel");
      };
    }
  }
  onkeydown = (e) => {
    start();
    if(rail?.keyEvent(e,true)){e.preventDefault();return;}
    if (e.repeat || dialog.open || arena?.info.open || field?.info.open || (rail?.busy()&&e.code==="KeyX")) return;
    if (
      e.code === "KeyH" ||
      (document.body.classList.contains("hidden") && e.code === "Escape")
    ) {
      hide();
      return;
    }
    if (field && !lens && e.code === "KeyT") { field.open(); return; }
    if (arena && !lens && e.code === "KeyT") { arena.reset(); return; }
    if (arena && !lens && e.code === "KeyC") { arena.approach(); return; }
    if (e.code === "KeyP" || (lens && e.code === "Escape")) photo();
    else if (e.code === "Escape") {
      e.preventDefault();
      settings();
    } else if (!training && !lens && e.code === "KeyM") showMap();
    else if (!lens && e.code === "KeyZ") attackEdge("keyboard","down");
    else if (!lens && commands[e.code]) game.press(commands[e.code]);
    keys.add(e.code);
  };
  onkeyup = (e) => {
    if(rail?.keyEvent(e,false)){e.preventDefault();keys.delete(e.code);return;}
    if (e.code === "KeyZ") attackEdge("keyboard",!lens && !dialog.open ? "up" : "attackCancel");
    keys.delete(e.code);
  };
  onblur = releaseControls;
  window.addEventListener("pointerdown", start);
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onwheel = (e) =>
    (distance = clamp(distance + e.deltaY * 0.005, 2.2, 13));
  let pointers = new Map<number, number[]>(),
    moved = false;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (!lens&&!rail?.busy() && e.pointerType === "mouse" && e.button === 0)
      attackEdge("mouse","down");
    moved = false;
  };
  canvas.onpointermove = (e) => {
    let a = pointers.get(e.pointerId);
    if (!a) return;
    let dx = e.clientX - a[0],
      dy = e.clientY - a[1];
    moved = true;
    if (e.pointerType === "mouse" && attackOwner === "mouse") {
      if (hypot(dx,dy) < 4) return; // displacement from press until drag commits
      attackEdge("mouse","attackCancel");
    }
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
    if (!rail?.busy()&&e.pointerType === "mouse" && (e.button === 0 || e.type === "pointercancel"))
      attackEdge("mouse", !lens && e.type === "pointerup" ? "up" : "attackCancel");
    pointers.delete(e.pointerId);
    if (!moved && document.body.classList.contains("hidden")) hide();
  };
  canvas.onlostpointercapture = (e) => {
    if(e.pointerType==="mouse")attackEdge("mouse","attackCancel");
    pointers.delete(e.pointerId);
  };
  let stick = el("stick");
  stick.onpointerdown = (e) => {
    if(rail?.busy()||stickId>=0||dialog.open)return;
    stickId=e.pointerId;
    stick.setPointerCapture(e.pointerId);
    moveStick(e);
  };
  function moveStick(e: PointerEvent) {
    if(e.pointerId!==stickId||!stick.hasPointerCapture(e.pointerId))return;
    const rect=stick.getBoundingClientRect();
    const x=(e.clientX-rect.left-rect.width*.5)/(rect.width*.355);
    const y=(e.clientY-rect.top-rect.height*.5)/(rect.height*.355);
    const k=gain(x,y,.12);
    stickX=x*k;stickY=-y*k;
    (stick.firstChild as HTMLElement).style.transform =
      "translate(" + stickX * 39 + "px," + -stickY * 39 + "px)";
  }
  stick.onpointermove = moveStick;
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(e.pointerId===stickId)centerStick();
  };
  el("jump").onpointerdown = (e) => {
    if(rail?.busy())return;
    el("jump").setPointerCapture(e.pointerId);
    up = true;
    if (!lens) game.press("jump");
  };
  el("run").onpointerdown = (e) => {
    if(rail?.busy())return;
    el("run").setPointerCapture(e.pointerId);
    down = true;
  };
  el("jump").onlostpointercapture = () => (up = false);
  el("run").onlostpointercapture = () => (down = false);
  const key = (s: string) => Number(keys.has(s)),
    dir = new V();
  let shoulder = 0, swimDrop = 0, wallDrop=0, roofDrop=0, roofTilt=0;
  const arena=practiceModule?.practice(game,(cliff)=>{
    releaseControls();
    yaw=heading=shoulder=swimDrop=0;
    wallDrop=cliff ? .4 : 0;
    pitch = cliff ? .045 : .16;
    distance = cliff ? 3.18 : 4.35;
    game.aim(0);
  },releaseControls);
  const field = fieldModule?.exploration(game, world, phys, releaseControls, (x,y,z,view) => {
    releaseControls();
    yaw=heading=view;
    shoulder=swimDrop=wallDrop=roofDrop=roofTilt=0;
    pitch=.15;
    distance=6.25;
    game.warp(x,y,z,-view);
  });
  function simulate(dt: number) {
    pad.sample(!!rail?.busy(),lens,playtest);
    yaw+=pad.look*dt*2.7;
    pitch=clamp(pitch+pad.tilt*dt*1.86,-1.32,1.39);
    const x=key("KeyD")-key("KeyA")+stickX+pad.x;
    const z=key("KeyW")-key("KeyS")+stickY+pad.z;
    // A held push stays relative to the contacted face while the other
    // thumb orbits the camera. Release to take a fresh camera heading.
    if(!directed) heading=yaw;
    else if(!game.climb&&!game.motion.crest) heading=followHeading(heading,yaw,dt);
    directed=!!(x||z);
    dir.set(x*cos(heading)+z*sin(heading),0,x*sin(heading)-z*cos(heading)).clampLength(0,1);
    const run=!!(down||pad.run||key("ShiftLeft")||key("ShiftRight"));
    if (key("ControlLeft")) dir.multiplyScalar(0.56);
    if (lens) {
      if(exteriors.length){
        const [dx,dz]=allowedStep(free.x,free.z,dir.x*dt*16,dir.z*dt*16,exteriors);
        free.x+=dx; free.z+=dz;
      }else{
        free.addScaledVector(dir, dt * 16);
        free.x = clamp(free.x, -LEGACY_EDGE, LEGACY_EDGE);
        free.z = clamp(free.z, -LEGACY_EDGE, LEGACY_EDGE);
      }
      free.y += dt * 10 * ((up ? 1 : key("Space")) - Number(run));
      free.y = clamp(
        free.y,
        depthRegion(p) ? -32.7 : Math.max(-12, height(free.x, free.z)+.26),
        165,
      );
      return;
    }
    const transported=rail?.tick(dt);
    if(field?.refill)game.wing=1;
    if(!transported)game.tick(dir, run, up || pad.up || !!key("Space"), heading);
    if (arena) { arena.tick(); return; }
    field?.tick();
    world.tick(p);
    school.tick(dt,p,quality);
    if (zone.opened && record(book.data.visits, gateId)) save();
    if(transported)return;
    const stop = route.visit(p);
    if (stop) {
      game.wing = 1;
      save();
      chime();
      toast(
        "✧ " +
          stop.name +
          " · " +
          route.count +
          " / " +
          route.sites.length +
          "　龙翼已充能",
      );
    }
    if ((saveAge += dt) > 4) save();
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
  function follow(dt: number) {
    camera.rotation.set(-pitch, -yaw, 0, "YXZ");
    if (lens) {
      camera.layers.enable(1);
      camera.position.copy(free);
      return;
    }
    if((import.meta.env.VITE_WS_M02_RETURN_SAMPLE==="1"||import.meta.env.VITE_WS_M02_NORTH_BORE==="1")&&rail?.mounted()){
      // The avatar root's standing offset is not the seated eye. Keep the
      // original touch look inputs, but use the real rider position and a
      // swept near-plane radius before placing the camera in the small bore.
      const eye=p.clone().add(new V(0,.59,0));
      const back=camera.getWorldDirection(new V()).negate();
      const desired=Math.min(2.65,distance),clear=phys.railCameraRoom(eye,back,desired);
      const range=Math.max(0,clear-.10);
      camera.position.copy(eye).addScaledVector(back,range);
      if(range<1.18)camera.layers.disable(1);else camera.layers.enable(1);
      camera.fov=T.MathUtils.damp(camera.fov,53,6,dt);camera.updateProjectionMatrix();
      canvas.dataset.m02ReturnCamera=JSON.stringify({eye:eye.toArray(),position:camera.position.toArray(),
        view:back.clone().negate().toArray(),range,room:clear,clearAtEye:clear>0});
      return;
    }
    if(canvas.dataset.m02ReturnCamera)delete canvas.dataset.m02ReturnCamera;
    const target = hero.root.position.clone();
    swimDrop = T.MathUtils.damp(swimDrop, game.swim ? 0.56 : 0, 9, dt);
    wallDrop=T.MathUtils.damp(wallDrop,arena?.trial || game.climb ? .4 : 0,9,dt);
    target.y += 1.46-swimDrop-wallDrop-.91*game.motion.spiral.invert;
    // In the open world keep the lens on the swimmer's side of the
    // waterline. Use the last posed eyes in this frame's interpolated
    // root, before the normal shoulder, terrain and wall probes. Never
    // write back to the user's orbit, zoom or travel direction.
    const back = new V();
    let followDistance = distance;
    if (field && swimDrop > 0.001) {
      const swim = swimDrop / 0.56;
      followDistance -= swim * Math.min(1.91, (distance - 2.2) * 0.48);
      target.y -= 0.16 * swim;
      if (game.swim && game.motion.depth > 0) {
        const surface = p.y + game.motion.depth;
        const eyes = hero.bone("eyes").getWorldPosition(back).y;
        const crossing = T.MathUtils.smoothstep(surface - eyes, -0.04, 0.07);
        const assist = 1 - T.MathUtils.smoothstep(Math.abs(pitch), 0.22, 0.65);
        const limit = Math.asin(clamp((surface - 0.12 - target.y) / followDistance, -1, 1));
        const dip = assist * crossing * clamp(pitch - limit, 0, 0.19);
        camera.rotation.x = -pitch + dip;
      }
    }
    const indoors = world.inside(p);
    if (field) {
      // A flight under a low lintel can put the usual eye-level boom
      // inside the roof. Follow the chest before probing the shoulder
      // and boom. Keep the user's pitch, aim and collision limits.
      const room = indoors && (game.fly || game.glide)
        ? phys.ray(target, back.set(0, 1, 0), 1.4)
        : 1.4;
      const dip = 0.46 * (1 - T.MathUtils.smoothstep(room, 0.38, 1.4));
      roofDrop = Math.max(dip, T.MathUtils.damp(roofDrop, dip, 10, dt));
      target.y -= roofDrop;
    }
    camera.getWorldDirection(back).negate();
    const boom = (indoors ? Math.min(2.82, followDistance) : followDistance) + 0.22;
    const probe = (origin: T.Vector3) =>
      Math.max(
        0.09,
        lod.clearance(origin, back, phys.ray(origin, back, boom)) - 0.22,
      );
    let range = probe(target);
    const right = new V(cos(yaw), 0, sin(yaw));
    if (field && (roofDrop > 0.001 || roofTilt > 0.001)) {
      // A sloping roof can descend *behind* the shoulders as well.
      // Try looking from a lower angle along the same heading. An
      // intentional steep orbit takes precedence, and a blocked lower
      // path never overrides the original collision-checked one.
      const assist = 1 - T.MathUtils.smoothstep(Math.abs(pitch), 0.3, 0.8);
      // Start as the roof approaches, before the trailing boom
      // crosses an edge. Blend on the way in as well as on release.
      const tight = 1 - T.MathUtils.smoothstep(range, 0.52, 1.36);
      const tilt = roofDrop * assist * (1 + 0.83 * tight);
      roofTilt = T.MathUtils.damp(roofTilt, tilt, 16, dt);
      const original = back.clone();
      back.applyAxisAngle(right, roofTilt);
      const lower = probe(target);
      if (lower >= range && !game.swim) range = lower;
      else back.copy(original);
    }
    const slide = (offset: number) => {
      const side = right.clone().multiplyScalar(Math.sign(offset));
      return (
        Math.sign(offset) *
        Math.max(0, phys.ray(target, side, Math.abs(offset) + 0.2) - 0.2)
      );
    };
    // A narrow trunk directly behind the head need not force first person.
    // Test both the shoulder path and the final boom, including during return.
    if (range < 2.15) {
      let best = range;
      for (const side of [shoulder < 0 ? -1 : 1, shoulder < 0 ? 1 : -1]) {
        const offset = slide(side * 0.92);
        const candidate = probe(target.clone().addScaledVector(right, offset));
        if (candidate > best + 0.35) {
          best = candidate;
          shoulder = offset;
        }
      }
    } else shoulder = T.MathUtils.damp(shoulder, 0, 10, dt);
    if (Math.abs(shoulder) > 0.01) {
      shoulder = slide(shoulder);
      target.addScaledVector(right, shoulder);
      range = probe(target);
    }
    // The ordinary walking/courtyard/passage probes above remain the upper
    // bound. Only a fully seated rider can shorten the boom at a tree.
    const sight=lod.riderSight;
    if(sight){
      if(rail?.mounted()){
        range=sight.resolve(hero.root.position,target,back,range,dt,
          (from,dir,limit)=>lod.clearance(from,dir,phys.ray(from,dir,limit)));
        const last=canvas.dataset.u01RiderSight,value=JSON.stringify(sight.view);
        if(last!==value)canvas.dataset.u01RiderSight=value;
      }else if(canvas.dataset.u01RiderSight){
        sight.reset();delete canvas.dataset.u01RiderSight;
      }
    }
    // In a tight corner keep walls solid and do not render inside the head.
    if (range < 1.18) camera.layers.disable(1);
    else camera.layers.enable(1);
    camera.position.copy(target).addScaledVector(back, range);
    if (!depthRegion(p) && !game.swim) camera.position.y = Math.max(0.23, camera.position.y);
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
  if(progress) progress.textContent = "正在绘制第一帧";
  let starting = true;
  async function finish() {
    await packs.confirm();
    copy?.confirm(packs.writable,packs.live,world.locate(p,yaw));
    canWrite = packs.writable;
    save();
    el("loading")?.remove();
    document.body.dataset.ready = "1";
    if (startNotice) toast(startNotice);
    if (import.meta.env.PROD && !android && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("./sw.js")
        .catch((e) => console.warn("离线缓存注册失败", e));
    }
  }
  function animate(now: number) {
    try {
      render(now);
    } catch (e) {
      void fail(e);
    }
  }
  function render(now: number) {
    // The atlas already pauses simulation. Retain the last composited world
    // rather than resubmitting its WebGL passes on each two-finger gesture.
    // Rotation still gets a real frame; no elapsed-time catch-up on return.
    if (!starting && !resizing && (field?.info.open || (dialog.open && dialog.classList.contains("atlas-dialog")))) {
      last=now;
      requestAnimationFrame(animate);
      return;
    }
    if (resizing) {
      resize();
      resizing = false;
    }
    let dt = clamp((now - last) / 1000, 0, 0.1);
    ms = now - last;
    last = now;
    renderer.info.reset();
    t += dt;
    const paused = dialog.open || !!arena?.info.open || !!field?.info.open;
    if (!paused) {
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
    follow(dt);
    arena?.sight(camera.position,hero.root.position);
    field?.sight();
    const y = phys.surface(p.x, p.y, p.z);
    contact.position.set(p.x, y + 0.049, p.z);
    contact.visible = !rail?.busy()&&!game.swim && Math.abs(y - p.y) < 0.32;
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
    const underground = !!depthRegion(p);
    // The decorative far-mountain skirts extend down to -24 m at the NW vault.
    range.forEach(
      (m, i) => (m.visible = !underground && (i === 0 || quality >= i)),
    );
    lod(camera, quality, underground);
    rail?.restoreHero();
    hero.update(
      paused ? 0 : dt,
      t,
      game.anim,
      hypot(velocity.x, velocity.z),
      phys,
      !air,
      game.traversalAnim,
      game.motion, acc / step,
    );
    const swordButton = el("attack");
    const chargeReady = game.chargeProgress >= 1;
    const meter=el("charge-meter");
    const stage=game.chargeStage;
    const label=game.chargeProgress>.16?(stage===3?"星潮回天 · 松开释放":chargeReady?"松开释放":"蓄力"):game.feedback;
    if(meter.dataset.stage!==String(stage))meter.dataset.stage=String(stage);
    if(meter.textContent!==label)meter.textContent=label;
    meter.hidden=!label||!!rail?.busy()||lens;
    if(label)meter.style.setProperty("--charge",String(game.chargeFill));
    if (swordButton.classList.contains("sword-ready") !== chargeReady)
      swordButton.classList.toggle("sword-ready", chargeReady);
    game.fx.traceBlade(hero.bone("blade"),game.anim,game.motion.age,paused?0:dt,game.motion.spiral,hero.root.position,game.motion.power);
    rail?.draw(acc/step);
    rail?.updateUI();
    game.fx.draw(paused ? 0 : dt, p, game.anim === "frost");
    zone.tick(t, dt);
    court(t);
    landmarks.animate(t, game.mill > 0 ? dt : 0);
    sky.update(
      camera,
      lens ? free : p,
      hour,
      underground ? 0 : weather,
      t,
      underground ? "mine" : world.inside(p) ? "inn" : "outside",
      world.layer(p),
    );
    world.cavern(t, p, camera);
    cascades.update(camera,p,quality,t);
    game.wake.draw(game.time);
    optics.update(camera,quality,t,day.value);
    sky.setImmersion(optics.stats.submerged);
    school.draw(camera.position,quality);
    eco(camera.position.x, camera.position.z, quality);
    grass(camera.position.x, camera.position.z, quality, camera.position.y, camera.zoom);
    stars.forEach((m, i) => {
      m.rotation.y = t + i;
      m.visible =
        !!points[i] &&
        camera.position.distanceToSquared(m.position) <
          (quality === 0 ? 97 : 225) ** 2;
    });
    const aboveWater=optics.stats.submerged<.46;
    const indoor = world.inside(p);
    streaks.visible = weather === 2 && !underground && aboveWater;
    if (streaks.visible) {
      const m = new T.Matrix4().makeRotationY(-yaw);
      for (let i = 0; i < streaks.count; i++) {
        const j = i * 7.231;
        m.setPosition(
          camera.position.x + sin(j) * 16 + sin(t + j),
          camera.position.y + (((i * 7.79 - t * 13) % 16 + 16) % 16) - 16 * .51,
          camera.position.z + cos(j * 4) * 16,
        );
        streaks.setMatrixAt(i, m);
      }
      streaks.instanceMatrix.needsUpdate = true;
    }
    ambientDrift.update(camera.position, t, quality, hour,
      clamp(.45 + p.y / 180), weather !== 2 && !underground && aboveWater && !indoor,
      region === 4 ? 0xcaff56 : 0xffdeb1, floor);
    sound(
      {
        dt,
        hour,
        position: p,
        waterfall: cascades.stats,
        drip: world.drip?.(t, p),
        indoor,
        speed: game.motion.speed,
        stride: game.motion.span * .5,
        relativeDistance: game.motion.speed * dt,
        grounded: phys.grounded,
        suppressSteps:
          !!rail?.busy()||air ||
          game.fly ||
          game.glide ||
          game.swim ||
          game.climb ||
          lens ||
          paused,
        surface: waters.sample(p,t,.025) ? "shallow-water" : surface(region, indoor, Math.max(0,p.y)),
        weather: {
          rain: weather === 2 && !underground ? 1 : 0,
          wind: clamp(0.45 + p.y / 180 + (weather === 2 ? 0.3 : 0)),
        },
      },
      +input("volume").value,
    );
    frame++;
    if (!arena) {
      const inCourt = p.y >= 96 && Math.abs(p.x - 130) < 13 && p.z < -200;
      el("name").textContent =
        world.label(p) || (inCourt ? "天弦星庭" : sites[region][0]);
      const next = route.next, layer=world.layer(p);
      const signed=underground && wayfinding.hasLocalMarker(p,layer);
      el("route").textContent = underground
        ? (signed ? "" : "✧ " + mineHint(p))
        : next
          ? "✧ " +
            next.name +
            (next.y - p.y > 5 ? " ↑ " : p.y - next.y > 5 ? " ↓ " : "　") +
            Math.round(Math.hypot(next.x - p.x, next.z - p.z, next.y - p.y)) +
            " m"
          : "✧ 循星之旅 · 已完成";
      const wet=game.swim?pool(p):null;
      el("en").textContent = world.layer(p) + "  ·  " + (wet?"潜深 "+(wet.surfaceY-p.y).toFixed(1)+" / "+wet.depth.toFixed(1):Math.round(p.y)) + " m" + (field?.status ?? "");
      if(wet&&wet.body.layer==="L0"){
        const nearby=siteAt(p);
        el("route").textContent=insideVault(p)?"沿蓝灯穿洞 · 南北双出口":nearby?"◇ "+nearby.title+" · 按住上浮 · 松开保持深度":mobile?"按住潜水下潜 · 按住「升」上浮":"按住 Shift 下潜 · 按住「升」上浮";
      }
      if(wet&&wet.body.id.startsWith("echo-"))el("route").textContent="西返琉璃暗河 · 东行蓝萤庭";
      el("read").textContent = el("hour").textContent = [
        Math.floor(hour),
        Math.floor(hour * 60) % 60,
      ]
        .map((n) => String(n).padStart(2, "0"))
        .join(":");
      el("count").textContent = String(found.length);
      wayfinding.update(p,layer,game.swim,lens);
      const target=bearing(p.x,p.z,layer);
      const routeHud=el("route");
      routeHud.classList.toggle("chart-tracking",!!target&&!wet);
      if(target&&!wet)routeHud.textContent=target;
      radar(p.x, p.z, yaw, points, open, route, layer, world,wayfinding.plan);
    }
    else el("read").textContent = hour.toFixed(1);
    el("bar").style.width = game.energy * 100 + "%";
    el("hp").style.width = game.health + "%";
    el("wings").style.width = game.wing * 100 + "%";
    for (let k of ["E", "Q", "R"] as const) {
      let e = el(k),
        n = field && game.courtSkills && k !== "R" ? 0 : game.cd[k];
      e.classList.toggle("waiting", n > 0);
      e.querySelector("strong")!.textContent =
        n > 0 ? n.toFixed(1) : k === "R" && game.fly ? (playtest ? "滑翔" : "收翼") : "";
    }
    el("run").textContent =
      game.swim
        ? "潜水"
        : lens
          ? "下降"
          : game.fly || (playtest && game.glide)
            ? "俯冲"
            : game.climb ? "速攀" : "奔跑";
    el("jump").textContent =
      lens || game.fly || game.ascendInWater ? "升" : playtest && game.glide ? "收翼" : game.climb ? "蹬" : "跃";
    const inter = el("context");
    let near =
      game.valley.gate.position.distanceTo(p) < 8 && !game.valley.opened
        ? "星光 · 开启月门"
        : hypot(p.x + 24, p.z - 85) < 11
          ? "风车 · 唤醒风场"
          : phys.props.some((o) => p.distanceTo(o.mesh.position) < 3.5)
            ? "推动物件"
            : "";
    const diveHint =
      underground &&
      ((Math.abs(p.x + 144) < 10.1 && p.z < -146 && p.z > -190) ||
        (Math.abs(p.x + 84) < 4.1 && p.z < -164 && p.z > -192));
    near = world.interact(p)?.prompt || near;
    inter.textContent = near ? (mobile ? "点按 ◇  " : "F　") + near : "";
    if (diveHint)
      inter.textContent = mobile
        ? "按住潜水穿过石幕 · 按住「升」上浮"
        : "按住 Shift 潜过石幕 · 按住「升」上浮";
    inter.hidden = !near && !diveHint;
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
    if (starting) {
      starting = false;
      void finish().catch(fail);
    }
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
        cascades,
        wayfinding,
        waters,
        optics,
        school,
        route,
        simulate,
        world,
        book,
        packs,
        save,
        scene,
        travel,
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
boot().catch(fail);
