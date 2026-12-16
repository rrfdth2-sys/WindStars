/** U01: the production B25 touch route, unchanged physical stops, input,
 * route lengths and grounding thresholds. Derived from b5f3f4dffd46c92927a308e423f1d7d2d5a2e234:
 * tests/b25-continuous-touch.mjs (89ae0a16...) + browser helpers from
 * tests/b25-production-replay.mjs (f6d49f64...). Only a disposable profile.
 * No Android, installed version, persistent migration or release claim.
 */
import { lstatSync, readdirSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const origin = "https://appassets.androidplatform.net";
const endpoint = "/__windstars_installed_build.json";
// Optional B25_SIGNED and B26_V2_UNSIGNED after WORK FIELD TAKE.
// The archive path never uses the original settings-import test route.
import {readJourneyArchives,savedOnB25,watchCopy,observerPath,persistentSlot} from './u01-v2-journey-start.mjs';
const lakeShort=process.argv[7]==="--lake-short";
assert([5,7].includes(process.argv.length)||(process.argv.length===8&&lakeShort));
const archives=process.argv.length>=7?readJourneyArchives(process.argv[5],process.argv[6],{lakeShort}):null;
const slot=archives?.persistentSlot??"windstars.u01.windstars.save.2";
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const mime={html:"text/html",js:"application/javascript",css:"text/css",json:"application/json",
  glb:"model/gltf-binary",wasm:"application/wasm",ktx2:"image/ktx2"};
const read = p=>p.evaluate(({k,durable})=>JSON.parse((durable?localStorage:sessionStorage).getItem(k)),{k:slot,durable:!!archives});
const frames = (p,n)=>p.evaluate(k=>new Promise(resolve=>{
  const times=[];
  function next(t) {times.push(t); if(times.length<=k)requestAnimationFrame(next);
    else resolve(times.slice(1).map((x,i)=>x-times[i]));}
  requestAnimationFrame(next);
}),n);

export function assertProgress(a,b) {
  for (const id of ["saveSchemaVersion","worldId","prefs","unlocked","quests","stars","items","visits","enabled"]) {
    assert.deepEqual(b[id],a[id],id);
  }
  for (const id of ["seed","mode","hour","flow"])assert.equal(b.clock[id],a.clock[id],id);
}

async function connectNative(p) {
  // A new, local stand-in for Android's export/haptic message sink.
  await p.evaluate(()=>{
    const channel=new MessageChannel();
    const observed=[];
    channel.port2.onmessage=e=>observed.push(e.data);
    window.testOnlyNativeSink=observed;
    window.postMessage("windstars-export-v1",location.origin,[channel.port1]);
  });
}

async function saveViaUI(p) {
  await p.tap("#settings");
  // This endpoint is a stand-in, then checked against actual aapt2 output.
  await p.waitForFunction(v=>document.querySelector("#installed-build").textContent===v,
     "版本 "+versionName+" · B"+versionCode);
  await p.tap("#close");
  await p.waitForFunction(()=>!document.querySelector("dialog").open);
  await frames(p,2);
  return read(p);
}

async function directExport(p) {
  await p.tap("#settings");
  await p.tap("#content>summary");
  await p.tap("#exportSave");
  await p.waitForFunction(()=>window.testOnlyNativeSink.some(x=>x.startsWith("save:")));
  const raw=await p.evaluate(()=>window.testOnlyNativeSink.find(x=>x.startsWith("save:")));
  const envelope=JSON.parse(Buffer.from(raw.slice(5),"base64").toString("utf8"));
  assert.equal(envelope.kind,"windstars-save");
  assert.equal(envelope.sha256,hash(envelope.payload));
  const saved=JSON.parse(envelope.payload);
  assert.deepEqual(saved, await read(p));
  await p.tap("#close");
  return {saved,payloadSha256:envelope.sha256};
}

export async function nativeSession(profile,dir,metadata,{deviceScaleFactor=1}={}) {
  assert(deviceScaleFactor===1 || deviceScaleFactor===0.5, "unsupported test framebuffer scale");
  const old=!metadata;
  const ctx=await chromium.launchPersistentContext(profile,{
    executablePath:process.env.CHROMIUM,viewport:{width:844,height:390},
    isMobile:true,hasTouch:true,deviceScaleFactor,
    args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--enable-precise-memory-info"]
  });
  try {
    const faults=[],names=new Set();
    let reads=0;
    await ctx.route("**/*",async route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin!==origin||req.method()!=="GET"||url.search||url.pathname.includes("..")){
        faults.push("off-contract request");return route.abort();
      }
      if(url.pathname===endpoint && !old) {
        ++reads;
        return route.fulfill({json:metadata,headers:{"Cache-Control":"no-store"}});
      }
      const name=url.pathname.slice(1);
      try {
        if(dir instanceof Map&&name===observerPath)return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Storage witness</title>'});
        const bytes=dir instanceof Map?dir.get(name):readFileSync(join(dir,name));
        assert(bytes,'missing asset '+name);
        names.add(name);
        return await route.fulfill({body:bytes,headers:{"Cache-Control":"no-store"},
          contentType:mime[name.split(".").at(-1)]??"application/octet-stream"});
      } catch {
        faults.push("unexpected resource "+name);
        return route.fulfill({status:404,body:"Missing"});
      }
    });
    const p=ctx.pages()[0]??await ctx.newPage();
    p.on("pageerror",e=>faults.push(e.message));
    p.on("console",msg=>{ if(msg.type()==="error")faults.push(msg.text()); });
    p.setDefaultTimeout(120000);
    return {ctx,p,names,faults,metadataReads:()=>reads};
  } catch (error) {
    await ctx.close(); throw error;
  }
}

// Exact frozen input and the B25 survey. No relay to a DEV server.
const [work,districtFile,take] = process.argv.slice(2);
assert(/^[a-z][a-z0-9-]{1,31}$/.test(take??'')&&process.env.CHROMIUM);
const dpr=.5,root=join(work,"village-"+take),newRoot=archives?.to.files??join(work,"web-f");
const versionName="0.4.0",versionCode=26;
const json=f=>JSON.parse(readFileSync(f));
const scope=json('checks/u01/scope-f.json');
assert.equal(hash(readFileSync('checks/u01/scope-f.json')),'9c40149e9b6ec6454625dba9de40face7c5cff94508ed3c331417186de037dea');
const build={web:archives?.to.web??scope.web,activation:origin+"/index.html",upstream:lakeShort?"12e1d480e206f2ce0fa5263b5fd696dbd326aeb9":archives?"edab8636b52ca7d9e024aae40f2772168fdb49bb":"234b9dc59b88befce09c1df23ac5657ecd13f4ed"};
const inventory=archives?.to.inventory??readdirSync(newRoot,{recursive:true}).sort().flatMap(name=>{
 const file=join(newRoot,name),s=lstatSync(file);
 assert(s.isFile()||s.isDirectory());
 return s.isFile()?[{name,bytes:s.size,sha256:hash(readFileSync(file))}]:[];
});
assert.equal(hash(JSON.stringify(inventory)),build.web.sha256);
const privateCount=lakeShort?42:41;
assert.equal(inventory.filter(q=>q.name.startsWith("v01f/")).length,privateCount);
assert.equal(hash(readFileSync(districtFile)),scope.district);
const land=json(districtFile).find(q=>q.id==='creekwind');
const summary={extension:hash(JSON.stringify([land]))};
const pin=(f,h)=>{assert.equal(hash(readFileSync(f)),h);return json(f);};
const seed=pin('checks/v01-f/private/seam.json','d3f3b1b1e1c83451df68c439e0028be835847cb0575e60113c76aa3bbcfce67f').runs[0].position;
const survey=pin('checks/v01-f/lots/settlement.json','9b93fdb5421a8f21d0de3aa34aeb4318fde8d2a0e76f2dfe695df78112fa4bae');
const plot=pin('checks/v01-f/e/layout.json','4dec71b39312455d1710e6d63563123849175258bfd100b27c98183aaffc1859').plots;
const legacy='windstars.base.site.meadow',ext='windstars.base.network.creekwind';
assert.equal(survey.pair,summary.extension);
assert.equal(survey.status,'PASS scoped only');
const anchored=survey.stops.find(q=>q.tag==='old B24 start');
assert(anchored.grounded&&anchored.region===seed.region&&anchored.layer===seed.layer);
assert(anchored.xyz[0]===seed.xyz[0]&&Math.abs(anchored.xyz[2]-seed.xyz[2]-115)<1e-9);
mkdirSync(root,{mode:0o700});
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const xy = ([x, , z]) => [x, z];
const valid = (p) => [p.xyz[0], p.xyz[2] + (p.region === legacy ? 115 : 0)];
const y = (p) => p.xyz[1] + (p.region === legacy ? 18.279682575062147 : 0);
const mark = (k) => {
  const s = survey.stops.find((q) => q.tag === k);
  assert(s?.grounded && s.layer === "L0", "missing grounded " + k);
  return s.xyz;
};
const at = (k) => xy(mark(k)),
  rev = (l) => l.slice().reverse();
const line = (key) => land.ways.find((w) => w.id === key).points.map(xy);
const main = line("cw-main"),
  west = line("cw-west"),
  ring = line("cw-ring"),
  east = line("cw-east"),
  span = line("cw-brook-span");
const idx = (a, p) => a.findIndex((q) => dist(q, p) < 0.001);
const near = (a, p) =>
  a.reduce((j, q, i) => (dist(q, p) < dist(a[j], p) ? i : j), 0);
const a = idx(main, west[0]),
  b = idx(ring, east[0]);
assert(a > 0 && b > 0 && dist(main.at(-1), ring[0]) < 0.001);
const home = plot.find((p) => p.id === "cw-home"),
  loft = plot.find((p) => p.id === "cw-loft");
const wline = west.slice(0, near(west, home.laneXZ) + 1),
  rline = rev(ring);
const lline = rline.slice(0, near(rline, loft.laneXZ) + 1);
const bridgeMid = near(span, at("over brook"));
assert(bridgeMid > 0 && bridgeMid < span.length - 1);
assert.equal(seed.region, legacy);
// Closing position is derived from the exact live assembly, rather than
// weakening the existing swept capsule or moving the character via test code.
const fieldManifest = inventory.filter((r) => /^v01f\/g\/[a-f0-9]{64}\.json$/.test(r.name));
assert.equal(fieldManifest.length, 1);
const fieldBatch = archives?JSON.parse(newRoot.get(fieldManifest[0].name)):json(join(newRoot, fieldManifest[0].name));
const gate = fieldBatch.instances.find((r) => r.instanceId === "creekwind/cw-crop-gate");
const gateModel = fieldBatch.models[gate.modelId];
assert.equal(gateModel.local.asset_type, "fence_gate");
assert.equal(gateModel.approved, false);
const gateAngle = gate.yawDeg * Math.PI / 180,
  [gateX, , gateZ] = gate.position,
  gCos = Math.cos(gateAngle), gSin = Math.sin(gateAngle);
const gateLocal = ([x, z]) => [
  (x - gateX) * gCos - (z - gateZ) * gSin,
  (x - gateX) * gSin + (z - gateZ) * gCos,
];
const gateWorld = ([x, z]) => [gateX + x * gCos + z * gSin, gateZ - x * gSin + z * gCos];
const gateLatch = gateModel.local.interaction_anchors.find((a) => a.id === "gate_latch");
assert(gateLatch && gateLatch.radius >= 1.05 && gateLocal(at("garden back"))[1] > 0.55);
const closeStance = gateWorld([0.15, 0.86]);


const phase = {
  schema: lakeShort?"windstars.u01.g-lake-village-seam/1":archives?"windstars.u01.village-touch-archive/1":"windstars.u01.village-touch/1",
  ...(archives?{archive:archives.proof}:{}),
  entry: build.activation,
  web: build.web,
  upstream: build.upstream,
  privateScope: "LOCAL UNSIGNED ONLY",
  terrain: summary.extension,
  stageStyle: lakeShort?"U01 G + Mirror Lake from exact unsigned archive: old map to surveyed village border and back only":archives?"U01-V2 unsigned archive; same 38 B25 assets and three private local shells":"U01-F private candidate; 38 B25 assets plus 3 local exterior shells",
  observer: hash(readFileSync(new URL(import.meta.url))),
  endpoint: { kind:"stand-in; check against unsigned badging",versionName,versionCode },
  testHost: { viewportCSS: [844, 390], deviceScaleFactor: dpr, engine: "Chromium SwiftShader; not Android performance evidence" },
  method:archives?"Direct Web entry from archive; automatic v2 copy, one uninterrupted map, native CDP touch and read-only public radar transforms":
    "native CDP touch and read-only public radar transform; one world and no pause/warp after importing one synthetic v2 old-world slot",
  legs: [],
  house: [],
  operations: [],
  status: "HOLD",
  release: "HOLD",
  android: "NOT RUN",
};
const receipt = join(root, "continuous-" + take + ".json"),
  trace = join(root, "continuous-" + take + "-trace.json");
const flush = (fresh = false) =>
  writeFileSync(receipt, JSON.stringify(phase, null, 2) + "\n", {
    flag: fresh ? "wx" : "w",
    mode: 0o600,
  });
flush(true);
const profile = mkdtempSync(".studio-build/.u01-continuous-profile-");
let finishAudit;
let ctx,
  page,
  cdp,
  radar = false;
const ready = (p) =>
  p.waitForFunction(() => document.body.dataset.ready === "1", null, {
    timeout: 180000,
  });
try {
  const previous=archives?await savedOnB25(archives,profile,seed,nativeSession,dpr,ready):null;
  const n = await nativeSession(profile, newRoot, archives?.to.metadata??{ versionName, versionCode }, { deviceScaleFactor: dpr });
  ctx = n.ctx;
  page = n.p;
  const p = page;
  let data,prior;
  if(archives){
    finishAudit=await watchCopy(n,previous,phase,archives.copyPrefix);
    data=previous.slot;prior=[previous.state["windstars.save.2"],previous.state["windstars.backup.import"]];
    phase.seedPayload=hash(prior[0]);
  }
  await p.goto(build.activation, { waitUntil: "domcontentloaded" });
  await ready(p);
  if(archives){
    const first=await read(p);
    assertProgress(data,first);
    phase.copyLandingM=Math.hypot(...first.position.xyz.map((n,i)=>n-data.position.xyz[i]));
    assert(phase.copyLandingM<.05);
    assert.equal(await p.evaluate(()=>sessionStorage.getItem("windstars.u01.windstars.save.2")),null);
  }else{
    const boot = await saveViaUI(p);
    data = {
      ...boot,
      position: seed,
      prefs: {
        ...boot.prefs,
        quality: 0,
        adaptive: false,
        shake: false,
        blur: false,
      },
      clock: { ...boot.clock, flow: false, hour: 10.5 },
    };
    assert.equal(data.saveSchemaVersion, 2);
    const payload = JSON.stringify(data);
    phase.seedPayload = hash(payload);
    prior = await p.evaluate(synthetic=>{
      const check=["windstars.save.2","windstars.backup.import"];
      for(const k of check){
        if(localStorage.getItem(k)!==null)throw Error('Expected an unused private profile');
        localStorage.setItem(k,synthetic);
      }
      return check.map(k=>localStorage.getItem(k));
    },JSON.stringify({...data,visits:["u01.legacy-do-not-modify"]}));
    await p.tap("#settings");
    if (!(await p.locator("#content").evaluate((v) => v.open)))
      await p.tap("#content>summary");
    const [pick] = await Promise.all([
      p.waitForEvent("filechooser"),
      p.tap("#importSave"),
    ]);
    await pick.setFiles({
      name: "b25-synthetic-shore.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({
          kind: "windstars-save",
          payload,
          sha256: phase.seedPayload,
        }),
      ),
    });
    const apply = p.locator('#previewPack button[data-action="confirm"]');
    assert.equal(await apply.innerText(), "恢复并重启");
    await Promise.all([p.waitForEvent("domcontentloaded"), apply.tap()]);
    await ready(p);
  }
  assert.equal(p.url(), build.activation);
  const validHost = await p.evaluate(
    () =>
      typeof window.debug === "undefined" &&
      !sessionStorage.getItem("windstars.studio.trial.2") &&
      !sessionStorage.getItem("windstars.save.2") &&
      !document.getElementById("world").getContext("webgl2").isContextLost(),
  );
  assert(validHost);
  phase.testHost.initialFrame = await p.evaluate(() => { const c = document.getElementById("world"); return { dpr: devicePixelRatio, canvas: [c.width,c.height], css: [innerWidth,innerHeight] }; });
  assert.equal(phase.testHost.initialFrame.dpr, dpr);
  assert.deepEqual(phase.testHost.initialFrame.css, phase.testHost.viewportCSS);
  flush();
  const backup = archives?prior[1]:await p.evaluate(() =>
    sessionStorage.getItem("windstars.u01.windstars.backup.import"),
  );
  assert(backup && JSON.parse(backup).saveSchemaVersion === 2);
  phase.backupSHA256 = hash(backup);
  const begin = await saveViaUI(p);
  assertProgress(data, begin);
  assert(begin.position.region === legacy && begin.position.layer === "L0");
  assert(dist(valid(begin.position), at("old B24 start")) < 0.05);
  phase.start = begin.position;
  await connectNative(p);
  await p.evaluate(() => {
    const c = document.getElementById("radar").getContext("2d"),
      s = c.scale,
      t = c.translate;
    const rows = [],
      touches = [];
    let step = 0,
      zoom = 0;
    c.scale = function (a, b) {
      if (step === 1 && a === b && (a === 1.75 || a === 4)) {
        step = 2;
        zoom = a;
      }
      return s.apply(this, arguments);
    };
    c.translate = function (a, b) {
      if (step === 2)
        rows.push([
          performance.now(),
          -a,
          -b,
          document.getElementById("name").textContent,
          document.getElementById("en").textContent,
          document.getElementById("run").textContent,
          zoom,
        ]);
      step = a === 140 && b === 140 ? 1 : 0;
      return t.apply(this, arguments);
    };
    const ack = (e) => {
      if (e.target.closest("#stick,#world,#F"))
        touches.push([
          e.type,
          e.target.id,
          e.clientX,
          e.clientY,
          e.isTrusted,
          performance.now(),
        ]);
    };
    for (const k of ["pointerdown", "pointerup", "pointercancel"])
      document.addEventListener(k, ack, true);
    window.__u01Route = { rows, touches };
  });
  radar = true;
  cdp = await ctx.newCDPSession(p);
  const stick = await p.locator("#stick").boundingBox();
  assert(stick.width >= 95 && stick.height >= 95);
  const sx = stick.x + 55,
    sy = stick.y + 55;
  const drag = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        x === undefined
          ? []
          : [{ x, y, id: 71, radiusX: 3, radiusY: 3, force: 1 }],
    });
  const observe = async (i = 0, count = 1) => {
    const h = await p.waitForFunction(
      ([i, count]) => {
        const d = window.__u01Route?.rows;
        return d?.length >= i + count
          ? { n: d.length, p: d.at(-1).slice(1, 3), t: d.at(-1)[0] }
          : false;
      },
      [i, count],
      { timeout: 90000 },
    );
    try {
      return await h.jsonValue();
    } finally {
      await h.dispose();
    }
  };
  let yaw = 0;
  async function face(angle) {
    const pixels = Math.round((angle - yaw) / 0.005);
    if (!pixels) return;
    assert(Math.abs(pixels) < 350);
    assert.equal(
      await p.evaluate(() => document.elementFromPoint(420, 185).id),
      "world",
    );
    await drag("touchStart", 420, 185);
    try {
      await drag("touchMove", 420 + pixels, 185);
    } finally {
      await drag("touchEnd");
    }
    yaw += pixels * 0.005;
    await frames(p, 2);
  }
  // Keep the settled endpoint gates. Brake earlier using actual low analog
  // amplitudes. A small corrective touch is genuine movement, not a warp.
  async function walk(tag, path, { arrival = 0.16, pass = 0.63 } = {}) {
    assert(path.length > 0);
    console.log('walking',tag);phase.pending = tag;
    flush();
    let s = await observe(),
      points = path.map((q) => q.slice());
    const prior = s.n,
      start = s.p,
      target = points.at(-1),
      cap = arrival + 0.095;
    let i = 0,
      previousIndex = -1,
      best = Infinity,
      noImprovement = 0,
      updates = 0,
      fine = 0,
      stale = 0;
    const m = points.reduce(
      (m, q, j) => m + dist(q, j ? points[j - 1] : start),
      0,
    );
    const limit = Math.ceil(130 + 32 * m);
    for (; fine < 4; fine++) {
      let lastControl = "";
      await drag("touchStart", sx, sy);
      try {
        while (updates++ < limit) {
          while (i < points.length - 1 && dist(s.p, points[i]) < pass) i++;
          const here = points[i],
            d = dist(s.p, here),
            last = i === points.length - 1;
          if (last && d <= arrival) break;
          // Slow near intermediate bends too. Full joystick around a sharp
          // bend can orbit the target, even when there is clear terrain.
          if (i !== previousIndex || d < best - 0.014) {
            previousIndex = i;
            best = d;
            noImprovement = 0;
          } else noImprovement++;
          if (updates % 16 === 0 || noImprovement > 48) {
            phase.progress = { tag, i, n: points.length, xy: s.p, target: here, d, frames: s.n, updates, noImprovement };
            flush();
          }
          assert(noImprovement <= 48, "no meaningful progress " + JSON.stringify(phase.progress));
          const speed = Math.min(1, d / (last ? 1.72 : 1.85), noImprovement >= 8 ? 0.44 : 1);
          const dx = here[0] - s.p[0],
            dz = here[1] - s.p[1];
          const c = Math.cos(yaw),
            z = Math.sin(yaw),
            k = (39.8 * speed) / Math.max(d, 1e-8);
          const vx = sx + k * (dx * c + dz * z),
            vy = sy + k * (dz * c - dx * z);
          const key = [vx.toFixed(1), vy.toFixed(1)].join(",");
          if (lastControl !== key) {
            await drag("touchMove", vx, vy);
            lastControl = key;
          }
          const before = s;
          s = await observe(before.n, last ? (d > 3 ? 3 : 1) : d > 2.4 ? 3 : 1);
          stale = dist(before.p, s.p) < 0.003 && d > arrival ? stale + 1 : 0;
          assert(
            stale < 28,
            "no movement " +
              JSON.stringify({ tag, point: i, pos: s.p, target: here, d }),
          );
        }
      } finally {
        await drag("touchEnd");
      }
      const before = s;
      s = await observe(before.n, 3);
      assert.equal(
        await p.locator("#stick>div").evaluate((v) => v.style.transform),
        "",
        "pointer release",
      );
      if (i === points.length - 1 && dist(s.p, target) <= cap) break;
      assert(
        i === points.length - 1,
        "waypoint limit " + JSON.stringify({ tag, pos: s.p, i }),
      );
      assert(
        dist(s.p, target) < 1.1,
        "large overshoot " + JSON.stringify({ tag, pos: s.p, target }),
      );
    }
    const error = dist(s.p, target);
    phase.legs.push({
      tag,
      from: prior,
      to: s.n,
      xy: s.p,
      target,
      endpointM: error,
      gateM: cap,
      updates,
      corrections: fine,
    });
    flush();
    console.log(
      tag,
      s.p.map((x) => x.toFixed(3)).join(","),
      error.toFixed(3),
      s.n - prior,
    );
    assert(
      fine < 4 && error <= cap,
      "settled endpoint " +
        JSON.stringify({ tag, target, actual: s.p, error, cap }),
    );
    phase.pending = null;
    flush();
  }
  // Keep line topology and corners; avoid stopping at every densely sampled
  // centre-line point. Intermediate point skipping is only along near-collinear
  // samples; endpoints and the already surveyed physical bridge are retained.
  function thin(l) {
    if (l.length < 3) return l;
    const out = [l[0]];
    for (let i = 1; i < l.length - 1; i++) {
      const q = l[i],
        b = l[i + 1],
        a = out.at(-1);
      const [u, v] = [b[0] - a[0], b[1] - a[1]];
      const offset =
        Math.abs(u * (q[1] - a[1]) - v * (q[0] - a[0])) /
        (Math.hypot(u, v) || 1);
      if (offset > 0.035 || dist(a, b) > 1.9) out.push(q);
    }
    out.push(l.at(-1));
    return out;
  }
  const prompt = async (str) => {
    await p.waitForFunction(
      (s) => document.getElementById("context").textContent.includes(s),
      str,
      { timeout: 35000 },
    );
    const t = await p.locator("#context").textContent();
    assert(!t.includes("退后"), t);
    return t;
  };
  async function tap(before, after, label) {
    phase.pending = label;
    flush();
    const a = await prompt(before);
    await p.tap("#F");
    const b = await prompt(after);
    await frames(p, 4);
    console.log('interact',label);phase.operations.push({ label, before: a, after: b });
    phase.pending = null;
    flush();
  }
  async function saved(label, region, k, delta = 0.3) {
    const s = (await saveViaUI(p)).position;
    assert(
      s.region === region && s.layer === "L0",
      JSON.stringify({ label, s }),
    );
    if (k)
      assert(
        dist(valid(s), at(k)) < delta,
        "witness placement " + JSON.stringify({ label, s, target: at(k) }),
      );
    return s;
  }

  await walk("old site to new shore", [[246, 132], main[0]]);
  phase.seam = await saved("seam", ext, "new shore");
  assert(y(phase.seam) > 22);
  flush();
  if(lakeShort){
    const image=await p.screenshot({path:join(root,"village-seam.png"),timeout:60000});
    phase.seamImageSha256=hash(image);flush();
  }else{
  await walk("shore to western junction", thin(main.slice(1, a + 1)));
  await walk("west road to cottage", thin(wline.slice(1)));
  async function visit(h) {
    const k = h.id;
    await walk(k + " outside", [h.laneXZ, at(k + " outside")]);
    await face((-h.yaw * Math.PI) / 180);
    await walk(k + " handle", [at(k + " approach")], { arrival: 0.11 });
    await tap("开门", "关门", k + " open");
    await walk(k + " inside", [at(k + " room")], { arrival: 0.15 });
    const inside = await saved(k, ext, k + " room");
    assert(Math.abs(y(inside) - mark(k + " room")[1]) < 0.09, "floor");
    await walk(k + " exit", [at(k + " approach")], { arrival: 0.11 });
    await tap("关门", "开门", k + " close");
    await walk(k + " rejoin road", [at(k + " outside"), h.laneXZ]);
    await face(0);
    phase.house.push({
      id: k,
      inside,
      opened: true,
      walkedThrough: true,
      closed: true,
    });
    flush();
  }
  await visit(home);
  await walk("west to main", thin(rev(wline)));
  await walk("main to loop", thin(main.slice(a + 1)));
  await walk("loop to loft", thin(lline.slice(1)));
  await visit(loft);
  await walk("loft to main", thin(rev(lline)));
  await walk("main to garden fork", thin(rev(main.slice(a))));
  await walk("garden handle", [at("garden outside"), at("garden handle")], {
    arrival: 0.13,
  });
  await tap("开启", "关闭", "garden gate open");
  await walk("garden inside", [at("garden beyond beds")]);
  const bed = await saved("bed", ext, "garden beyond beds");
  await walk("garden exit", [at("garden back")], { arrival: 0.13 });
  await walk("garden clear closing sweep", [closeStance], { arrival: 0.075 });
  const gateStop = gateLocal((await observe()).p);
  assert(gateStop[1] > 0.67, "player still too near the closing sweep");
  assert(Math.hypot(gateStop[0] - gateLatch.pos[0], gateStop[1] - gateLatch.pos[2]) < gateLatch.radius,
    "player outside the latch interaction radius");
  phase.gardenCloseStance = { targetM: closeStance, localM: gateStop, latchRadiusM: gateLatch.radius };
  flush();
  await tap("关闭", "开启", "garden gate close");
  await walk("garden back to main", [at("garden outside"), main[a]]);
  phase.garden = { bed, dry: true, opened: true, closed: true };
  flush();
  await walk("fork to loop", thin(main.slice(a + 1)));
  await walk(
    "east to bridge",
    thin([...ring.slice(1, b + 1), ...east.slice(1)]),
  );
  await face(
    Math.atan2(span.at(-1)[0] - span[0][0], span[0][1] - span.at(-1)[1]),
  );
  await walk("bridge deck", span.slice(0, bridgeMid + 1), {
    arrival: 0.19,
    pass: 0.55,
  });
  const deck = await saved("deck", ext, "over brook", 0.5);
  assert(y(deck) > 17.6);
  await walk(
    "beyond bridge",
    [...span.slice(bridgeMid + 1), at("beyond bridge")],
    { pass: 0.55 },
  );
  const far = await saved("bank", ext, "beyond bridge");
  await walk("same bridge return", rev(span), { pass: 0.55 });
  const back = (await observe()).p;
  assert(dist(back, span[0]) < 0.27);
  await face(0);
  phase.bridge = { deck, far, back };
  flush();
  await walk(
    "east road back to loop",
    thin([...rev(east), ...rev(ring.slice(0, b + 1))]),
  );
  await walk("loop to new shore", thin(rev(main)));
  }
  await walk("return original site", [[246, 132], at("old B24 start")]);
  const end = await saved("return", legacy, "old B24 start");
  const out = await directExport(p);
  assertProgress(data, out.saved);
  assert(dist(valid(end), valid(out.saved.position)) < 0.05);
  assert.equal(out.saved.position.region, legacy);
  phase.end = out.saved.position;
  phase.exportDigest = out.payloadSha256;
  assert.equal(
    archives ? await p.evaluate(()=>localStorage.getItem("windstars.backup.import")) :
    await p.evaluate(() => sessionStorage.getItem("windstars.u01.windstars.backup.import")),
    backup,
  );
  assert.equal([...n.names].filter((x) => x.startsWith("v01f/")).length, privateCount);
  assert.deepEqual(n.faults, []);
  const used=[...n.names].filter(x=>x.startsWith("v01f/")).sort();
  assert.deepEqual(used,inventory.map(r=>r.name).filter(x=>x.startsWith("v01f/")).sort());
  assert(n.metadataReads()>0);
  phase.requestedPrivateFiles=used.length;
  phase.consumedSHA=hash(JSON.stringify(used));
  phase.versionRequests=n.metadataReads();
  assert.deepEqual(await p.evaluate(()=>["windstars.save.2","windstars.backup.import"].map(k=>localStorage.getItem(k))),prior);
  if(!archives)phase.formalSlotsUnchanged=true;
  phase.pending = null;
  flush();
} catch (error) {
  phase.failure = String(error.stack ?? error)
    .replaceAll(process.cwd(), ".")
    .slice(0, 1600);
  throw error;
} finally {
  try {
    if (radar) {
      const raw = await page.evaluate(() => window.__u01Route);
      const bytes = JSON.stringify(raw);
      writeFileSync(trace, bytes, { flag: "wx", mode: 0o600 });
      const spans = raw.rows
        .slice(1)
        .map((q, i) => dist(q.slice(1, 3), raw.rows[i].slice(1, 3)));
      const seam = raw.rows
        .slice(1)
        .filter((q, i) => q[1] > 248 !== raw.rows[i][1] > 248)
        .map((q) => [q[1], q[2], q[3], q[4]]);
      phase.trace = {
        sha256: hash(bytes),
        bytes: Buffer.byteLength(bytes),
        samples: raw.rows.length,
        actualPathM: spans.reduce((a, b) => a + b, 0),
        maxGapM: Math.max(0, ...spans),
        seam,
        trustedPressAndRelease: raw.touches.every((t) => t[4]),
        disallowedMotion: raw.rows.filter(
          (q) => q[5] !== "奔跑" || q[6] !== 1.75 || !q[4].startsWith("L0"),
        ).length,
        sampledEvery64: raw.rows.filter((_, i) => i % 64 === 0),
      };
      if (!phase.failure) {
        const t = phase.trace;
        assert.equal(t.disallowedMotion, 0);
        assert.deepEqual(
          t.seam.map((q) => q[2]),
          ["溪风村", "风语草原"],
        );
        assert(
          t.trustedPressAndRelease && t.maxGapM < 0.85 && t.actualPathM > (lakeShort?12:235),
        );
        assert(
          lakeShort?phase.legs.length===2&&phase.seam&&phase.end:phase.house.length === 2 && phase.garden && phase.bridge && phase.end,
        );
        if(archives){
          await cdp.detach();cdp=null;
          phase.observed=await finishAudit();
          assert.deepEqual(phase.observed.originalSlotHashes,phase.originWitness);
          phase.formalSlotsUnchanged=true;
        }
        phase.status = lakeShort?"PASS exact APK assets: old map to village border and back with copy-only saves":"PASS one continuous production Web journey";console.log(phase.status);
      }
    }
  } catch (e) {
    if (!phase.failure) {
      phase.failure = String(e.stack ?? e)
        .replaceAll(process.cwd(), ".")
        .slice(0, 1600);
      throw e;
    }
  } finally {
    flush();
    await cdp?.detach().catch(() => {});
    await ctx?.close();
    rmSync(profile, { recursive: true, force: true });
  }
}
