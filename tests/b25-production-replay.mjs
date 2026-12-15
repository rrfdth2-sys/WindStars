// Exercise the production entry, not a Vite server. The old save is made by
// actually playing B24 with a touch joystick. Never write or inject a save.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const origin = "https://appassets.androidplatform.net";
const endpoint = "/__windstars_installed_build.json";
const slot = "windstars.save.2";
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const mime={html:"text/html",js:"application/javascript",css:"text/css",json:"application/json",
  glb:"model/gltf-binary",wasm:"application/wasm",ktx2:"image/ktx2"};
const speed = v=>Math.round(v*1000)/1000;
const read = p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot);
const frames = (p,n)=>p.evaluate(k=>new Promise(resolve=>{
  const times=[];
  function next(t) {times.push(t); if(times.length<=k)requestAnimationFrame(next);
    else resolve(times.slice(1).map((x,i)=>x-times[i]));}
  requestAnimationFrame(next);
}),n);

function compare(a,b) {
  assert(a.position && b.position,"missing production position");
  for(const id of ["region","layer"])assert.equal(b.position[id],a.position[id],id);
  const offset = Math.hypot(...a.position.xyz.map((v,i)=>v-b.position.xyz[i]));
  assert(offset<.05,"restored foot error (m): "+offset);
  assertProgress(a,b);
  return speed(1000*offset);
}

export function assertProgress(a,b) {
  for (const id of ["saveSchemaVersion","worldId","prefs","unlocked","quests","stars","items","visits","enabled"]) {
    assert.deepEqual(b[id],a[id],id);
  }
  for (const id of ["seed","mode","hour","flow"])assert.equal(b.clock[id],a.clock[id],id);
}

async function drag(p, dx, dy, until) {
  const b = await p.locator("#stick").boundingBox();
  assert(b && b.width>=95 && b.height>=95);
  const session=await p.context().newCDPSession(p);
  const point=(x,y)=>({x:b.x+55+x,y:b.y+55+y,id:17,radiusX:3,radiusY:3,force:1});
  const dispatch=(type,touchPoints)=>session.send("Input.dispatchTouchEvent",{type,touchPoints});
  try {
    await dispatch("touchStart",[point(0,0)]);
    await dispatch("touchMove",[point(dx,dy)]);
    await until();
  } finally {
    await dispatch("touchEnd",[]);
    await session.detach();
  }
  await frames(p,7);
  assert.equal(await p.locator("#stick>div").evaluate(d=>d.style.transform),"");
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

async function measure(p) {
  // Same viewport and rendering presets; real unmodified frame loop. Host
  // load varies. These samples are diagnostic, NOT a mobile threshold.
  const sample=(await frames(p,16)).sort((a,b)=>a-b);
  const val=await p.evaluate(()=>({
    display:document.querySelector("#perf").textContent,
    renderer:[document.querySelector("#world").width,document.querySelector("#world").height],
    jsHeapBytes:performance.memory?.usedJSHeapSize??null
  }));
  const metrics=val.display.match(/(\d+) 次绘制\s+(\d+) 三角面\s+(\d+) 刚体\s+(\d+) 碰撞体/);
  assert(metrics,val.display);
  return {frameSampleCount:sample.length,rafMedianMs:speed((sample[7]+sample[8])/2),
    rafMaxMs:speed(sample.at(-1)),drawCalls:+metrics[1],triangles:+metrics[2],rigidBodies:+metrics[3],
    colliders:+metrics[4],jsHeapBytes:val.jsHeapBytes,renderPixels:val.renderer};
}

// Use the same host transport for ordinary upgrade and boundary import tests.
export async function nativeSession(profile,dir,metadata,{deviceScaleFactor=1}={}) {
  assert(deviceScaleFactor===1 || deviceScaleFactor===0.5, "unsupported test framebuffer scale");
  const old=!metadata;
  const ctx=await chromium.launchPersistentContext(profile,{
    executablePath:process.env.CHROMIUM,viewport:{width:844,height:390},
    isMobile:true,hasTouch:true,deviceScaleFactor,
    args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--enable-precise-memory-info"]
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
        const bytes=readFileSync(join(dir,name));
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
export {read,frames,compare,drag,connectNative,saveViaUI,directExport,measure};

export async function replay(oldDir, newDir, metadata, {variant="version-only", expectedLocal=[]}={}) {
  assert(variant==="version-only" ? expectedLocal.length===0 : expectedLocal.length===38);
  const profile=mkdtempSync(".studio-build/.b25-browser-");
  let previous=null, initial=null;
  const receipt={schema:"windstars.b25.appassets-touch.v1",url:origin+"/index.html",
    environment:"Chromium SwiftShader; no injected saves, debug, time control, flag or query",
    substituted:"appassets transport, metadata from aapt2 and message sink only; no Android runtime",
    viewportCSS:[844,390],runs:[],device:"NOT RUN",actualUserSave:"NOT RUN"};
  try {
    for (const phase of ["B24",variant,variant+"-reopen"]) {
      const old=phase==="B24", fresh=phase===variant;
      const dir=old?oldDir:newDir;
      const {ctx,p,names,faults,metadataReads}=await nativeSession(profile,dir,old?null:metadata);
      try {
        const started=performance.now();
        await p.goto(receipt.url);
        await p.waitForFunction(()=>document.body.dataset.ready==="1"||
          document.querySelector("#loading")?.textContent.includes("加载失败"));
        const bootMs=speed(performance.now()-started);
        assert.equal(p.url(),receipt.url);
        const state=await p.evaluate(k=>({
          ready:document.body.dataset.ready,preview:/隔离试走/.test(document.body.innerText),
          debug:typeof window.debug,sessionSave:sessionStorage.getItem(k),
          noGL:document.querySelector("#world").getContext("webgl2").isContextLost(),
          graphics:navigator.userAgent, label:document.querySelector("#installed-build")?.textContent??null,
          count:document.querySelector("#count").textContent
        }),slot);
        assert(state.ready==="1"&&!state.preview&&state.debug==="undefined"&&state.sessionSave===null&&!state.noGL,
          JSON.stringify({state,faults}));
        assert.equal(state.label,old?null:"");
        assert.equal(metadataReads(),0);
        receipt.userAgent=state.graphics;
        const bootSave=await read(p);
        const row={phase,bootMs,restoreErrorMm:previous?compare(previous,bootSave):null};
        if (old) {
          initial=bootSave;
          assert.equal(initial.stars.length,0);
          // Start (0,115); the first trail collectible is near (-7.88,106).
          await drag(p,-30,-34,()=>p.waitForFunction(()=>+document.querySelector("#count").textContent>0,
            null,{timeout:100000,polling:150}));
          await p.tap("#settings");
          for(const action of ["#flow","#shake","#adaptive"]) {
            assert(await p.isChecked(action));
            await p.tap(action);
          }
          await p.tap("#close");
          await frames(p,2);
        } else {
          await p.tap("#settings");
          const expected="版本 "+metadata.versionName+" · B"+metadata.versionCode;
          await p.waitForFunction(label=>document.querySelector("#installed-build").textContent===label,expected);
          const visible=await p.locator("#installed-build").evaluate(n=>{
            const r=n.getBoundingClientRect();
            return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&n.scrollWidth<=n.clientWidth+1;
          });
          assert(visible,"installed label must be visible on opening settings");
          row.settings=expected;
          await p.tap("#close");
          if (fresh) {
            await p.tap("#map");
            assert(await p.locator("dialog").evaluate(d=>d.open));
            if (expectedLocal.length) {
              const chart=async()=>p.evaluate(async()=>{
                const c=document.querySelector("#atlas"),ctx=c.getContext("2d");
                const image=ctx.getImageData(0,0,c.width,c.height).data;
                const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",image));
                return Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("");
              });
              await p.locator("#chartBase").waitFor({state:"visible"});
              assert.equal(await p.getAttribute("#chartBase","aria-pressed"),"true");
              const base=await chart();
              await p.tap("#chartAll");
              await p.waitForFunction(()=>document.querySelector("#chartAll")?.getAttribute("aria-pressed")==="true");
              const expanded=await chart();
              assert.notEqual(base,expanded);
              await p.tap("#chartBase");
              await p.waitForFunction(()=>document.querySelector("#chartBase")?.getAttribute("aria-pressed")==="true");
              assert.equal(await chart(),base);
              row.atlas={base,expanded,baseRestored:true};
            }
            await p.tap("#close");
            row.mapOpened=true;
          }
        }
        await connectNative(p);
        row.metrics=await measure(p);
        if(fresh) {
          await p.tap("#attack");
          await p.waitForFunction(()=>window.testOnlyNativeSink.includes("haptic:slash"));
          row.attackCue="haptic:slash";
          await frames(p,8);
          await drag(p,0,40,()=>frames(p,9));
        }
        const last=await saveViaUI(p);
        const displacement=Math.hypot(last.position.xyz[0]-bootSave.position.xyz[0],last.position.xyz[2]-bootSave.position.xyz[2]);
        row.walkM=speed(displacement);
        if (old) assert(displacement>9);
        if(fresh)assert(displacement>.3);
        for(const flag of [last.prefs.shake,last.prefs.adaptive,last.clock.flow]) assert.equal(flag,false);
        assert(last.stars.includes("windstars.base.star.001"));
        const out=await directExport(p);
        previous=out.saved;
        row.region=previous.position.region;row.layer=previous.position.layer;
        row.persistedStarCount=previous.stars.length;
        row.exportedSha256=out.payloadSha256;
        row.installMetadataGETs=metadataReads();
        assert.equal(metadataReads(),old?0:1);
        assert(names.has("liora.glb") && names.has("scenery.glb") && names.has("index.html"));
        const local=[...names].filter(x=>x.startsWith("v01f/")).sort();
        assert.deepEqual(local,old?[]:expectedLocal);
        if(expectedLocal.length)row.localResources=local.length;
        row.resources=names.size;
        row.assetFailures=faults.length;
        assert.deepEqual(faults,[]);
        receipt.runs.push(row);
        console.error(phase+" verified",JSON.stringify(row));
      } finally {await ctx.close();}
    }
    return receipt;
  } finally {rmSync(profile,{recursive:true,force:true});}
}
