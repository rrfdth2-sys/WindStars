// One disposable Windows Edge process. Fresh context per host. No access to a browser profile.
// Uses P0's measured platform and synthetic eight-key fixture, with R20's actual production entry.
import fs,{readFileSync as read} from "node:fs";
import os from "node:os";
import {resolve,join,extname,sep} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {createHash} from "node:crypto";
const d="checks/m02/local-m02-train-ux-20261224/",next="Unified-Map-7ee4e10-M02",prior="Unified-Core-7ee4e10-M02";
const sha=b=>createHash("sha256").update(b).digest("hex"),get=p=>JSON.parse(read(p));
const p0Lock="../P0-Performance/checks/p0/work/p0-browser.lock";
const viewport={width:1280,height:720},quality=1;
export const url="https://appassets.androidplatform.net";
export async function fixtures(work){
  const district=resolve("../../inputs/field-habitat-v1/districts.json").replaceAll("\\","/");
  const prev=process.env.NODE_ENV;
  process.env.NODE_ENV="production";
  globalThis.location=new URL(url+"/index.html");
  const v=await createServer({mode:"production",configFile:false,root:resolve(next),cacheDir:resolve(work,"ssr-cache"),
    logLevel:"error",define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},
    plugins:[{name:"pinned",enforce:"pre",resolveId(id,src){
      return id==="./districts.json"&&src?.endsWith("/cartography/active.ts")?district:null;
    }}],server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
  try{
    const {SLOT,OLD,ORIGINAL,RESTORE,SITE_IDS,migrate}=await v.ssrLoadModule("/src/core/save.ts");
    const {ground}=await v.ssrLoadModule("/src/land.ts");
    const g=ground(0,115);
    const positions={meadow:null};
    // Derive the synthetic v2 landing from surveyed deck geometry. A settled
    // capsule's runtime Y can be below the restore clearance threshold.
    const {buildTransferSite}=await v.ssrLoadModule("/studio/forge/m02-transfer-site.ts");
    const recipe=JSON.parse(read(next+"/studio/examples/m02/ridge-transfer.candidate.json"));
    const {map}=JSON.parse(read(next+"/studio/examples/m02/ridge-tide-link.candidate.json"));
    const donor=map.runs.find(r=>r.id===recipe.source.mineLead);
    const station=buildTransferSite(recipe,donor,"2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090");
    const [x,y,z]=station.deck.center;
    positions.yard={region:SITE_IDS[0],layer:"L+1",xyz:[x,y+.015-g,z-115],yaw:0};
    positions.home={region:SITE_IDS[0],layer:"L0",xyz:[-.01,.015,0],yaw:0};
    return function(name,q){
      assert(Object.hasOwn(positions,name));
      const seed=migrate({open:[0,1],found:[5,20]});
      Object.assign(seed.clock,{hour:10.35,flow:false,mode:0});
      Object.assign(seed.prefs,{quality:q,adaptive:false,volume:0,blur:false,shake:false});
      seed.position=positions[name];seed.visits=["windstars.test.unmodified"];
      const old={[SLOT]:JSON.stringify(seed),[OLD]:JSON.stringify({open:[0,1],found:[5,20]}),
        [ORIGINAL]:JSON.stringify({open:[0],found:[5]}),[RESTORE]:JSON.stringify({...seed,visits:[]})};
      for(const scope of ["g","g-ridge-link","g-ridge-tide-shaft","g-jade-mirror"])
        old["windstars.u01-"+scope+"-copy-v2."+SLOT]=JSON.stringify({...seed,visits:["windstars.test."+scope]});
      return {seed,old,slot:"windstars.u01-g-m02-unified-copy-v2."+SLOT};
    };
  }finally{
    await v.close();delete globalThis.location;
    if(prev===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=prev;
  }
}

const mime={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".glb":"model/gltf-binary",".gltf":"model/gltf+json",".png":"image/png",".jpg":"image/jpeg",".mp3":"audio/mpeg",".ogg":"audio/ogg",".wav":"audio/wav",".ktx2":"image/ktx2",".svg":"image/svg+xml"};
const checkpoint=()=>{const gib=os.freemem()/2**30;assert(gib>1.75,"memory headroom low: "+gib);return gib;};

export async function run(tag,cases,step){
 assert(/^[a-z0-9-]+$/.test(tag));assert(!fs.existsSync(p0Lock),"P0 browser currently in use");
 checkpoint();
 const work=fs.mkdtempSync(resolve("evidence/map-p014/edge-")),output=join(work,"receipt.json");
 const report={scope:"isolated Edge, desktop quality 1 fixed, no game code changes, synthetic saves only",tag,viewport,
  quality,adaptive:false,deviceScaleFactor:1,when:new Date(),android:"NOT RUN",status:"HOLD",cases:[],
  driver:sha(read(new URL(import.meta.url))),test:sha(read(process.argv[1]))};
 const flush=()=>fs.writeFileSync(output,JSON.stringify(report,null,2)+"\n");
 console.log("private evidence",work.split(/[\\/]/).at(-1));flush();
 process.env.TMP=process.env.TEMP=process.env.TMPDIR=work;
 const seed=await fixtures(work);
 const {verify}=await import(pathToFileURL(resolve(next,"tests/m02-r20-summon-build.local.mjs")));
 const {chromium}=await import("playwright");let browser;
 try{
  browser=await chromium.launch({executablePath:"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
   headless:true,timeout:45000,downloadsPath:work,args:["--disable-background-networking","--disable-sync","--mute-audio","--no-first-run","--disable-extensions"]});
  report.browser=browser.version();
  for(const [mode,site] of cases){
   assert(!fs.existsSync(p0Lock),"P0 browser currently in use");checkpoint();
   assert(["ordered-abd","joint"].includes(mode));
   const web=resolve(mode==="joint"?"Map-AB-16-R20":next,"evidence/web-"+mode);
   const {receipt,inv}=verify(web);
   const build=get(d+(mode==="joint"?"33-joint":"29-ordered-abd")+".json");
   assert.deepEqual(receipt.result,build.inventory);
   const {old,slot,seed:source}=seed(site,quality);
   const row={mode,site,source:build.inventory,seed:sha(JSON.stringify(old)),errors:[],faults:[],warnings:[],events:[],status:"HOLD"};
   report.cases.push(row);flush();
   const ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:false,serviceWorkers:"block"});
   const mark=(stage,data)=>{row.events.push({stage,data});flush();console.log(mode,stage)};
   try{
    await ctx.addInitScript(({url,old})=>{
     if(location.origin!==url)return;
     if(!sessionStorage.getItem("m02-isolated-seed")){
      for(const [key,value] of Object.entries(old))localStorage.setItem(key,value);
      sessionStorage.setItem("m02-isolated-seed","1");
     }
     window.receivedInputs=[];
     // Sample one already rendered primary pass in the production canvas. Never step or pause the game.
     const capture=()=>{
       const c=document.getElementById("world"),s=c?.__p0SealedRead?.();
       if(!s||s.steps<20||document.body?.dataset.ready!=="1"){requestAnimationFrame(capture);return}
       const gl=c.getContext("webgl2"),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
       const rgba=new Uint8Array(w*h*4),rgb=new Uint8Array(w*h*3);
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
       for(let i=0,j=0;i<rgba.length;i+=4){rgb[j++]=rgba[i];rgb[j++]=rgba[i+1];rgb[j++]=rgba[i+2]}
       const stamp={fixed:s.steps,res:[w,h],pixels:w*h,error:gl.getError(),
        player:JSON.parse(c.dataset.m02UnifiedYard).dock.player,nonempty:rgb.some(x=>x>0)};
       crypto.subtle.digest("SHA-256",rgb).then(h=>window.mapShot={...stamp,
        rgb:Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,"0")).join("")});
     };
     requestAnimationFrame(capture);
     for(const k of ["pointerdown","pointerup","keydown","keyup","click"])document.addEventListener(k,e=>{
       if(e.isTrusted)window.receivedInputs.push([e.type,e.target.id||e.target.dataset?.yard||e.target.tagName,e.code??"",e.clientX,e.clientY])
     },true);
    },{url,old});
    const loaded=new Set(),allowed=new Set(inv.map(x=>"/"+x.name));
    await ctx.route("**/*",async route=>{
     const u=new URL(route.request().url()),name=decodeURIComponent(u.pathname);
     if(u.origin!==url){row.faults.push("non-local URL blocked");return route.abort()}
     if(!allowed.has(name)){
      if(!["/favicon.ico","/sw.js","/__windstars_installed_build.json"].includes(name))row.faults.push(name);
      return route.fulfill({status:404});
     }
     const file=resolve(web,"."+name);assert(file.startsWith(web+sep));
     if(name.endsWith(".js"))loaded.add(name);
     await route.fulfill({body:read(file),contentType:mime[extname(file)]??"application/octet-stream"});
    });
    const page=await ctx.newPage();page.setDefaultTimeout(40000);
    page.on("pageerror",e=>{row.errors.push(String(e).slice(0,300));flush()});
    page.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))row.errors.push(m.text().slice(0,300));
     if(m.type()==="warning"&&row.warnings.length<8)row.warnings.push(m.text().slice(0,260))});
    const check=()=>{assert.deepEqual(row.errors,[]);assert.deepEqual(row.faults,[])};
    const state=()=>page.evaluate(()=>{
     const c=document.querySelector("#world"),d=c.dataset,gl=c.getContext("webgl2"),ext=gl?.getExtension("WEBGL_debug_renderer_info");
     const j=k=>JSON.parse(d[k]??"null"),yard=j("m02UnifiedYard"),shaft=j("m02TideShaft"),seal=j("m02RecoveredForge");
     return {ready:document.body.dataset.ready,loading:document.querySelector("#loading")?.textContent,
      gpu:gl?.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),res:[c.width,c.height],lost:gl?.isContextLost(),
      sealed:{parts:seal?.parts,regions:seal?.regions,endBuffers:seal?.endBuffers,routable:seal?.routable},owners:j("m02Unified")?.owners?.length,
      shaft:{id:shaft?.id,noPublicRouting:shaft?.noPublicRouting,port:shaft?.closedPort,cap:shaft?.externalCap?.id,hit:shaft?.externalCap?.hit},
      yard:{receiver:yard?.receiver,grant:yard?.routeGrant,player:yard?.dock?.player,grounded:yard?.grounded,vehicle:yard?.mine?.id},
      station:d.m02Station,jade:j("m02JadeMirror")?.authorized,m03:[j("m03CreekwindFork")?.status,j("m03MirrorNorth")?.status],
      cells:c.__p0SealedRead?.()??null,local:c.__p0LocalRead?.()??null,feet:d.m02Feet};
    });
    async function verifySave(){
        const stored=await page.evaluate(({keys,slot})=>({old:keys.map(k=>localStorage.getItem(k)),copy:localStorage.getItem(slot)}),
          {keys:Object.keys(old),slot});
        assert.deepEqual(stored.old,Object.values(old));assert(stored.copy);
        const copy=JSON.parse(stored.copy);
        for(const k of ["worldId","saveSchemaVersion","stars","unlocked","enabled"])assert.deepEqual(copy[k],source[k],k);
        assert.equal(copy.prefs.quality,quality);assert.equal(copy.prefs.adaptive,false);return {unchanged:Object.keys(old).length,hashes:stored.old.map(sha),copyHash:sha(stored.copy),position:copy.position,quality:copy.prefs.quality};
      }

    async function boot(reload=false){
     const start=Date.now();
     if(reload)await page.reload({waitUntil:"domcontentloaded",timeout:90000});
     else await page.goto(url+"/index.html",{waitUntil:"domcontentloaded",timeout:90000});
     await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:170000,polling:250});
     const ms=Date.now()-start,v=await state();
     mark(reload?"reload":"entry",{ms,...v});check();
     assert.equal(v.ready,"1",v.loading);assert.equal(v.lost,false);assert.deepEqual(v.res,[1280,720]);
     assert.equal(v.owners,3);assert.deepEqual(v.sealed,{parts:52211,regions:10,endBuffers:2,routable:false});
     assert(v.shaft.id==="m02.ridge-tide.loaded"&&v.shaft.noPublicRouting&&v.shaft.port==="m02.ridge-link.run.end");
     assert(v.shaft.cap==="m02.ridge-link.saddle.limit"&&v.shaft.hit>0&&v.shaft.hit<1);
     assert.deepEqual(v.yard.receiver,{closed:true,donorMounted:false,bufferEnabled:true,bufferSolid:true,authority:false});assert(!v.yard.grant&&!v.jade);
     return v;
    }
    const start=await boot();
    row.modules=[...loaded].filter(l=>/\/m0[34]|\/ridge-|habitat\.plan/.test(l)).sort();
    for(const id of ["m03-creekwind-fork","m03-jade-link","m03-mirror-north","m04-a-surface","m04b-lamina","m04-c-cottages","/ridge-"])
     assert.equal(row.modules.filter(x=>x.includes(id)).length,1,id);
    row.before=await verifySave();flush();
    await step({mode,site,page,ctx,row,mark,state,check,flush,verifySave,start,boot,work});
    row.after=await verifySave();row.final=await state();assert.deepEqual(row.final.res,start.res);
    assert.deepEqual(row.after.hashes,row.before.hashes);check();
    row.inputs=await page.evaluate(()=>window.receivedInputs);row.status="PASS";flush();
   }catch(e){row.error=String(e).slice(0,360);row.where=String(e.stack).split("\n").filter(x=>x.includes("local-m02-train-ux")).map(x=>x.split(/[\\/]/).at(-1)).slice(0,3);flush();throw e}
   finally{await ctx.close().catch(()=>{})}
  }
  report.status="PASS";flush();
 }finally{await browser?.close();flush()}
 return report;
}
async function paired({page,row,mode,mark,check,state}){
 const joint=mode==="joint";
 const physical=v=>{
  const w=v.cells,k=v.local;
  assert(w&&w.total===52211&&!w.fallback&&w.buffers.length===2&&w.buffers.every(Boolean));
  assert.equal(!!k,joint);
  if(k){assert.equal(k.steps,w.steps);assert.equal(k.stepBuilds+k.deferred,k.steps);assert.equal(1+k.stepBuilds+k.explicit,w.fullIndexes)}
 };
 await page.waitForFunction(()=>!!window.mapShot,null,{timeout:40000});
 const frame=await page.evaluate(()=>window.mapShot);
 assert.deepEqual(frame.res,[1280,720]);assert(frame.error===0&&frame.nonempty);mark("visible-frame",frame);
 await page.waitForTimeout(1300);row.pre=await state();physical(row.pre);mark("physical-begin",row.pre.cells);
 await page.locator("#ws-full-perf-run").tap({timeout:65000});
 await page.waitForFunction(()=>!!document.querySelector("#ws-full-perf-raw")?.value,null,{timeout:60000});
 const perf=await page.evaluate(()=>JSON.parse(document.querySelector("#ws-full-perf-raw").value));row.perf=perf;
 row.post=await state();physical(row.post);
 mark("measurement",{fps:perf.stats.fps,p95:perf.stats.raf.p95,ms:perf.captureMs,frames:perf.frames.length,draw:perf.stats.draw.p50,
   tri:perf.stats.tri.p50,steps:row.post.cells.steps-row.pre.cells.steps,fullIndexes:row.post.cells.fullIndexes-row.pre.cells.fullIndexes});
 console.log(mode,JSON.stringify(row.events.at(-1)));check();
 assert.equal(perf.status,"complete");assert(perf.frames.length>0);assert.deepEqual(perf.resolution,[1280,720]);assert.equal(perf.renderScale,1);
 assert(perf.frames.every(f=>f.fixed===f.steps&&f.steps===f.solverCalls&&
    (joint?f.queryStepCalls>=0&&f.queryStepCalls<=f.solverCalls:f.solverCalls===f.queryStepCalls)&&f.colliders===66225&&f.draw>0));
 if(joint)assert(row.post.local.deferred>row.pre.local.deferred);
}
const result=await run("ordered-vs-joint",[["ordered-abd","meadow"],["joint","meadow"]],paired);
const [a,b]=result.cases;assert.equal(a.seed,b.seed);assert.equal(a.before.unchanged,8);assert.equal(b.before.unchanged,8);
const [left,right]=[a,b].map(x=>x.events.find(o=>o.stage==="visible-frame").data);
console.log("measured",a.perf.stats.fps,b.perf.stats.fps,"same RGB",left.rgb===right.rgb,"steps",left.fixed,right.fixed);
