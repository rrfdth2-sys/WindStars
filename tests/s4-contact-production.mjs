// Private production Web only: same B25 offline origin and assets before/after.
// Fresh synthetic mirror Lake v2 save. Trusted touch input; the render hook
// observes Three only. No game exports, clock edits, warps or physics writes.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read, writeFileSync as write, readdirSync, lstatSync,
  mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const sha = b => createHash("sha256").update(b).digest("hex");
const [base, next, out] = process.argv.slice(2).map(x => resolve(x));
assert(process.argv.length === 5 && process.env.CHROMIUM && process.env.WS_B25_QA_DRIVER);
const driver = resolve(process.env.WS_B25_QA_DRIVER);
assert.equal(sha(read(driver)), "f6d49f6440f311ce62d58ce4748ecb1d369ff4f233d37d6cb3f8131100e7164e");
const { nativeSession, frames } = await import(pathToFileURL(driver));
const url = "https://appassets.androidplatform.net/index.html";
const inventory = root => readdirSync(root,{recursive:true}).sort().flatMap(name=>{
  const path=join(root,name), stat=lstatSync(path);
  if(stat.isDirectory())return [];
  assert(stat.isFile() && !stat.isSymbolicLink());
  const b=read(path);
  return [{name,bytes:b.length,sha256:sha(b)}];
});
const web = join(next,"web"), before = inventory(base), after = inventory(web);
const contract = JSON.parse(read(join(next, "summary.json")));
const stock = sha(JSON.stringify(before));
assert.equal(stock, "ad6dddd474e6c7fcc9b96c6bbfa19121eceb178d22dc265bb9a702d8ceab71e4");
assert.equal(sha(JSON.stringify(after)), contract.web.sha256);
assert.equal(contract.mode,"production");
assert.equal(contract.dev,false);
assert.equal(contract.origin,url);
assert.equal(contract.embedded,"8c3a97a351ec219d93c62e3eb485aaba898cdd961a7a9e9edf0a4ec2f1422c06");
assert.equal(before.length,71);
assert.equal(after.length,71);
const stable = rows=>rows.filter(a=>a.name!=="index.html"&&!/^assets\/(index|settlement-trial)-/.test(a.name));
assert.deepEqual(stable(before),stable(after));
const three = before.find(a=>/^assets\/three-.*\.js$/.test(a.name)).name;
const raw = read(join(base,three),"utf8");
const klass = raw.match(/class ([$\w]+) extends [$\w]+\{constructor\(\)\{super\(\),this.isScene=!0/)[1];
const alias = raw.slice(raw.lastIndexOf("export{")).match(new RegExp("\\b"+klass+" as ([$\\w]+)(?:,|})"))[1];
const fixture={
  worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow","windstars.base.site.mirror"],
  stars:[],quests:[],items:[],visits:[],enabled:[],
  clock:{hour:10,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
  prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
  // mirror origin (-15,ground(-15,72),72) → world (6,-0.64,43).
  position:{region:"windstars.base.site.mirror",layer:"L0",xyz:[21,-1.1132153555135375,-29],yaw:0},
};
function observe({three,alias,fixture,url}) {
  if(location.href!==url)return;
  localStorage.setItem("windstars.save.2",JSON.stringify(fixture));
  const q=window.wakeQA={trace:[],images:{},inputs:[],issues:[]};
  document.addEventListener("pointerdown",e=>q.inputs.push([e.target.id,e.pointerType,e.isTrusted]),true);
  import("/"+three).then(m=>{
    const proto=m[alias].prototype, orig=proto.onAfterRender;
    proto.onAfterRender=function(renderer,scene,camera){
      const result=orig.call(this,renderer,scene,camera);
      if(this!==scene||renderer.getRenderTarget()!==null||renderer.domElement?.id!=="world"||document.body.dataset.ready!=="1")return result;
      try {
        const rings=scene.getObjectByName("s4/interaction/wake");
        let actor=scene.getObjectByName("Liora");
        while(actor?.parent&&actor.parent!==scene)actor=actor.parent;
        const p=actor.position.toArray(), n=rings.count, gpu=renderer.info;
        const shape=rings.geometry.getAttribute("pulse");
        const f={t:performance.now(),p,camera:camera.position.toArray(),look:camera.quaternion.toArray(),
          n, pool:rings.instanceMatrix.count, shapes:shape?[...shape.array.slice(0,2*n)]:null,
          calls:gpu.render.calls,tris:gpu.render.triangles,textures:gpu.memory.textures,
          geometries:gpu.memory.geometries,heap:performance.memory?.usedJSHeapSize??null};
        q.trace.push(f);
        if(p[1]>.48)q.jumped=true;
        if(q.jumped && !q.touchdown && p[1]<-.15)q.touchdown=q.trace.length;
        function capture(name){
          if(q.images[name])return;
          q.images[name]={at:q.trace.length-1,uri:renderer.domElement.toDataURL()};
        }
        if(q.touchdown && q.trace.length>=q.touchdown+2)capture("entry");
        if(p[2]<37.5 && p[1]>-1 && n>=2)capture("stroke");
      }catch(e){q.issues.push(String(e));}
      return result;
    };
  }).catch(e=>q.issues.push(String(e)));
}
mkdirSync(out,{mode:0o700});
const report={schema:"windstars.s4.contact-web.1",stock,candidate:contract.web,fixture,entry:url,
  scope:"Chromium SwiftShader, production Web, synthetic save, native RAF and CDP touch; observations after render, no DEV",
  extraBytes:contract.web.bytes-before.reduce((s,v)=>s+v.bytes,0),stableFiles:stable(before).length,
  runs:[],state:"HOLD",android:"NOT RUN",release:"HOLD"};
const flush=()=>write(join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
async function run(name,root) {
  const row={name}, profile=mkdtempSync(join(out,"private-profile-"));
  report.runs.push(row);
  flush();
  let ctx,p,faults;
  try{
    ({ctx,p,faults}=await nativeSession(profile,root,{versionName:"0.4.0",versionCode:25}));
    row.chrome=ctx.browser()?.version();
    await p.addInitScript(observe,{three,alias,fixture,url});
    await p.goto(url,{waitUntil:"domcontentloaded"});
    await p.waitForFunction(()=>window.wakeQA?.trace.length>=5,null,{timeout:180000});
    const lane=async()=>p.evaluate(()=>({
      f:wakeQA.trace.at(-1), name:document.querySelector("#name").textContent,
      hud:document.querySelector("#run").textContent, jump:document.querySelector("#jump").textContent,
      flags:[typeof window.debug,sessionStorage.getItem("windstars.studio.trial.2")],
      pixels:[document.querySelector("#world").width,document.querySelector("#world").height],
    }));
    row.loaded=await lane();
    assert.deepEqual(row.loaded.flags,["undefined",null]);
    assert.equal(row.loaded.hud,"潜水");
    assert.equal(row.loaded.jump,"跃");
    const touch=await ctx.newCDPSession(p);
    const send=(type,x,y)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id:13,force:1}]});
    try{
      // Same real finger drag, looking down at the swimmer from behind.
      await send("touchStart",410,75);
      await send("touchMove",410,273);
      await send("touchEnd");
      await frames(p,3);
      row.rest=await lane(); flush();
      if(name==="candidate")assert.equal(row.rest.f.n,0,"restore must not be an entry");
      await p.tap("#jump");
      await p.waitForFunction(()=>wakeQA.images.entry && wakeQA.trace.at(-1).p[1]>-.83);
      row.landed=await lane(); flush();
      assert(await p.evaluate(()=>!!wakeQA.images.entry),"surface jump and re-entry");
      const b=await p.locator("#stick").boundingBox();
      await send("touchStart",b.x+55,b.y+55);
      await send("touchMove",b.x+55,b.y+12);
      try{await p.waitForFunction(()=>!!wakeQA.images.stroke);}finally{await send("touchEnd");}
      row.traversed=await lane(); flush();
      assert(await p.evaluate(()=>!!wakeQA.images.stroke),"swim lane reached");
      const d=await p.locator("#run").boundingBox();
      await send("touchStart",d.x+d.width/2,d.y+d.height/2);
      try{await p.waitForFunction(()=>wakeQA.trace.at(-1).p[1]<-2);}finally{await send("touchEnd");}
      await p.waitForFunction(()=>wakeQA.trace.at(-1).n===0);
      await frames(p,3);
      row.deep=await lane();
      assert(row.deep.f.p[1]<-1.6 && row.deep.f.n===0,"no new wakes at depth");
    }finally{await touch.detach();}
  }finally {
    if(p && !p.isClosed()){
      const q=await p.evaluate(()=>window.wakeQA).catch(()=>null);
      if(q){
        row.traceHash=sha(JSON.stringify(q.trace));
        write(join(out,name+"-trace.json"),JSON.stringify(q.trace));
        row.inputs=q.inputs; row.issues=q.issues;
        row.frames=q.trace.length;
        row.peakInstances=Math.max(...q.trace.map(f=>f.n));
        row.events={};
        for(const [k,{at,uri}] of Object.entries(q.images)){
          const bytes=Buffer.from(uri.split(",")[1],"base64"),file=name+"-"+k+".png";
          write(join(out,file),bytes);
          row.events[k]={...q.trace[at],at,file,sha256:sha(bytes)};
        }
      }
      row.faults=faults;
    }
    await ctx?.close(); rmSync(profile,{recursive:true,force:true});flush();
  }
  assert.deepEqual(row.issues,[]);
  assert.deepEqual(faults,[]);
  assert(row.inputs.length>=4 && row.inputs.every(([,k,ok])=>k==="touch" && ok));
  assert(row.peakInstances<=12 && row.events.stroke.pool===12);
  assert(row.events.entry.n>0&&row.events.stroke.n>0);
  if(name==="candidate"){
    const types=key=>row.events[key].shapes.filter((v,i)=>i%2===0);
    assert(types("entry").some(s=>s<-.2),"landing ripple");
    assert(types("stroke").some(s=>s>.6),"strong wake from actual crawl");
  }
  console.log(name,"PASS",row.frames,row.peakInstances);
}
await run("stock",base);
await run("candidate",web);
const [a,b]=report.runs;
report.comparison={};
for(const name of ["entry","stroke"]){
  const A=a.events[name],B=b.events[name];
  const gap=key=>Math.hypot(...A[key].map((v,i)=>v-B[key][i]));
  report.comparison[name]={cameraDistanceM:gap("camera"),quaternionDelta:gap("look"),playerDistanceM:gap("p"),
    callsDelta:B.calls-A.calls,trisDelta:B.tris-A.tris,texturesDelta:B.textures-A.textures,geometriesDelta:B.geometries-A.geometries};
}
report.state="PASS production Web touch slice only";
flush();
console.log(JSON.stringify(report.comparison));
