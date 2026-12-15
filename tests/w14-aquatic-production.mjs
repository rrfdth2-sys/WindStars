// Real unsigned production payload through the same appassets origin as the
// installed Android app. Synthetic save only; trusted touch. Observers do not
// write physics, time, shader uniforms, camera or game state.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read, writeFileSync as write, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
const sha = b => createHash("sha256").update(b).digest("hex");
const [baseline, treatment, out] = process.argv.slice(2).map(v=>resolve(v));
assert.equal(process.argv.length,5);
const driver=resolve(process.env.WS_B25_QA_DRIVER);
assert.equal(sha(read(driver)),"f6d49f6440f311ce62d58ce4748ecb1d369ff4f233d37d6cb3f8131100e7164e");
const {nativeSession,frames}=await import(pathToFileURL(driver));
const origin="https://appassets.androidplatform.net/index.html";
const route=process.env.W14_QA_CASE??"basin";
assert(["basin","bank","flora","optout"].includes(route));
const fixture={
 worldId:"windstars",saveSchemaVersion:2,
 unlocked:["windstars.base.site.meadow","windstars.base.site.mirror"],
 stars:[],quests:[],items:[],visits:[],enabled:[],
 clock:{hour:10,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 // The previously verified S4 mirror-lake v2 restore (6, -.64, 43).
 position:{region:"windstars.base.site.mirror",layer:"L0",xyz:[21,-1.1132153555135375,-29],yaw:0},
};
if(route==="bank") {
 fixture.position.xyz[2]=-12.30;
 fixture.position.yaw=Math.PI;
}
if(route==="flora"||route==="optout") {
 fixture.position.xyz[0]=27;
 fixture.position.xyz[2]=-33;
 fixture.position.yaw=2.01;
}
const summary=p=>JSON.parse(read(join(p,"summary.json")));
const A=summary(baseline), B=summary(treatment);
assert.equal(A.web.sha256,"3e8894ba96d8cb47f2f0cd75590ef61599e411e55b056c7f7f149910138de5c7");
for(const s of [A,B]){
 assert(s.mode==="production" && s.dev===false && s.origin===origin);
 assert.equal(s.embedded,A.embedded);
}
const inv=p=>JSON.parse(read(join(p,"inventory.json")));
const stable=p=>inv(p).filter(q=>!/^assets\/(index|settlement-trial|three)-/.test(q.name)&&q.name!=="index.html");
assert.deepEqual(stable(baseline),stable(treatment));
for(const p of [baseline,treatment]){
 const index=inv(p);
 assert.equal(sha(JSON.stringify(index)),summary(p).web.sha256);
 for(const i of index) assert.equal(sha(read(join(p,"web",i.name))),i.sha256);
}
function sceneModule(dir){
 const three=inv(dir).find(q=>/^assets\/three-.*\.js$/.test(q.name)).name;
 const raw=read(join(dir,"web",three),"utf8");
 const klass=raw.match(/class ([$\w]+) extends [$\w]+\{constructor\(\)\{super\(\),this.isScene=!0/)[1];
 const alias=raw.slice(raw.lastIndexOf("export{")).match(new RegExp("\\b"+klass+" as ([$\\w]+)(?:,|})"))[1];
 return {three,alias,sha256:sha(Buffer.from(raw)),bytes:Buffer.byteLength(raw)};
}
function observe({origin,fixture,three,alias}) {
 if(location.href!==origin)return;
 localStorage.setItem("windstars.save.2",JSON.stringify(fixture));
 const q=window.aquaticWitness={trace:[],inputs:[],errors:[],images:{},target:"",compiled:null};
 document.addEventListener("pointerdown",e=>q.inputs.push({type:e.pointerType,id:e.target.id,trusted:e.isTrusted}),true);
 import("/"+three).then(m=>{
  const proto=m[alias].prototype,after=proto.onAfterRender;
  proto.onAfterRender=function(r,scene,camera){
   const result=after.call(this,r,scene,camera);
   if(this!==scene || r.getRenderTarget()!==null || r.domElement?.id!=="world" ||
      document.body.dataset.ready!=="1")return result;
   try{
    let actor=scene.getObjectByName("Liora");
    while(actor?.parent&&actor.parent!==scene)actor=actor.parent;
    const s=scene.getObjectByName("s4/silt"), beam=scene.getObjectByName("s4/shafts"),
          wake=scene.getObjectByName("s4/interaction/wake");
    const f={tick:performance.now(),p:actor.position.toArray(),eye:camera.position.toArray(),look:camera.quaternion.toArray(),
      image:[r.domElement.width,r.domElement.height],
      dust:s.visible?s.geometry.drawRange.count:0,shafts:beam.visible?beam.count:0,wake:wake.count,
      density:scene.fog.density,fog:scene.fog.color.toArray(),calls:r.info.render.calls,tris:r.info.render.triangles,
      points:r.info.render.points,textures:r.info.memory.textures,geometries:r.info.memory.geometries};
    q.trace.push(f);
    const goals={
      surface: p=>p.p[1]>-.9 && p.p[1]<-.3 && p.eye[1]>.8 && !p.dust,
      swim: p=>p.p[2]<39 && p.p[1]>-1 && p.p[1]<-.3 && p.eye[1]>.5 && p.wake>0,
      deep: p=>p.p[1]<-3.30 && p.eye[1]<-.26 && p.dust>0,
      rise: p=>p.eye[1]>.29 && p.p[1]>-1.45 && !p.dust,
      bankWet: p=>p.p[2]>59&&p.p[2]<61.5&&p.p[1]<-.3&&p.eye[1]>.5,
      bankDry: p=>p.p[2]>65.5&&p.p[1]>.21&&!p.dust,
      optout: p=>p.p[1]<-3.30&&p.eye[1]<-.26&&p.dust>0,
      flora: p=>p.p[1]<-3.30&&p.eye[1]<-.26&&p.dust>0&&
        scene.getObjectByName("s4/kelp/gold-fin/w14-r2-lod1")?.visible,
    };
    if(q.target && !q.images[q.target] && goals[q.target](f)){
     q.images[q.target]={index:q.trace.length-1,raw:r.domElement.toDataURL()};
     if(["deep","flora","optout"].includes(q.target)){
      const flora=scene.getObjectByName("s4/kelp/gold-fin/w14-r2-lod1");
      const base=scene.getObjectByName("s4/kelp/gold-fin");
      const lean=flora?.geometry.getAttribute("flowLean");
      q.flora=flora?{audit:flora.userData.w14RootAudit,visible:flora.visible,count:flora.count,baselineVisible:base?.count,
        maxCurrent:lean?Math.max(...Array.from({length:lean.count},(_,i)=>Math.hypot(lean.getX(i),lean.getY(i)))):null}:
        {fallback:scene.getObjectByName("s4/kelp/gold-fin")?.userData.w14R2??null};
      const gl=r.getContext();
      const programs=(r.info.programs||[]).map(p=>({
        linked:gl.getProgramParameter(p.program,gl.LINK_STATUS),
        w14:(gl.getAttachedShaders(p.program)||[]).some(s=>gl.getShaderSource(s)?.includes("w14Mask")),
        foliage:(gl.getAttachedShaders(p.program)||[]).some(s=>gl.getShaderSource(s)?.includes("w14FloraTime"))
      }));
      q.compiled={programs:programs.length,linked:programs.filter(p=>p.linked).length,w14:programs.filter(p=>p.w14&&p.linked).length,
       foliage:programs.filter(p=>p.foliage&&p.linked).length};
     }
     q.target="";
    }
   }catch(e){q.errors.push(String(e));}
   return result;
  };
 }).catch(e=>q.errors.push(String(e)));
}
mkdirSync(out,{mode:0o700});
const report={state:"HOLD",mode:"Unsigned WebGL production comparison",route,android:"NOT RUN",release:"HOLD",fixture,
 builds:{baseline:A.web,candidate:B.web},source:{driverSHA256:sha(read(driver)),three:[sceneModule(baseline),sceneModule(treatment)]},runs:[]};
const flush=()=>write(join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
async function test(name,dir) {
 const scratch=mkdtempSync(join(out,"browser-"));
 let ctx,p,faults;
 const r={name};
 report.runs.push(r);flush();
 try{
  ({ctx,p,faults}=await nativeSession(scratch,join(dir,"web"),{versionName:"0.4.0",versionCode:25}));
  await p.addInitScript(observe,{origin,fixture,...sceneModule(dir)});
  await p.goto(origin,{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>window.aquaticWitness?.trace.length>=6,null,{timeout:180000});
  r.browser=ctx.browser().version();
  assert.deepEqual(await p.evaluate(()=>[typeof window.debug,sessionStorage.getItem("windstars.studio.trial.2")]),["undefined",null]);
  r.initial=await p.evaluate(()=>aquaticWitness.trace.at(-1));flush();
  assert(Math.abs(r.initial.p[0]+15-fixture.position.xyz[0])<.3 &&
    Math.abs(r.initial.p[2]-72-fixture.position.xyz[2])<.30,"expected exact S4 restore");
  const cdp=await ctx.newCDPSession(p);
  const send=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id:21,force:1}]});
  const aim=name=>p.evaluate(key=>{aquaticWitness.target=key},name);
  const see=async(name)=>p.waitForFunction(key=>!!aquaticWitness.images[key],name,{timeout:240000});
  const hold=async(id,till)=>{
    const d=await p.locator(id).boundingBox();
    assert(d,id);
    await send("touchStart",d.x+d.width*.5,d.y+d.height*.5);
    try{await till();} finally{await send("touchEnd");}
  };
  try {
   await send("touchStart",410,100);
   await send("touchMove",410,155);
   await send("touchEnd");
   await frames(p,2);
   if(route==="bank"){
    await aim("bankWet");await see("bankWet");
    r.bankWetChecked=true;flush();
    const d=await p.locator("#stick").boundingBox();
    await aim("bankDry");
    await send("touchStart",d.x+55,d.y+55);await send("touchMove",d.x+55,d.y+9);
    try{await see("bankDry");}finally{await send("touchEnd");}
    r.bankDryChecked=true;
   }else if(route==="flora"||route==="optout"){
    await aim(route);await hold("#run",()=>see(route));
    r.floraChecked=route==="flora";
   }else{
   await aim("surface"); await see("surface");
   r.surfaceChecked=true;flush();
   const stick=await p.locator("#stick").boundingBox();
   await aim("swim");
   await send("touchStart",stick.x+55,stick.y+55);
   await send("touchMove",stick.x+55,stick.y+9);
   try{await see("swim");}finally{await send("touchEnd");}
   assert.equal(await p.locator("#run").textContent(),"潜水");
   r.swimChecked=true;flush();
   await aim("deep");await hold("#run",()=>see("deep"));
   const get=()=>p.evaluate(()=>aquaticWitness.trace.at(-1));
   const before=await get();await frames(p,5);const still=await get();
   r.neutralVerticalM=still.p[1]-before.p[1];
   assert(still.p[1]<-2.7&&r.neutralVerticalM<.11,"let go once underwater must not automatically surface");
   r.deepChecked=true;flush();
   await aim("rise");await hold("#jump",()=>see("rise"));
   r.riseChecked=true;flush();
   }
  } finally {await cdp.detach();}
 } finally {
   if(p&&!p.isClosed()){
    const q=await p.evaluate(()=>window.aquaticWitness).catch(()=>null);
    if(q){
     r.inputs=q.inputs;r.errors=q.errors;r.faults=faults;r.compiled=q.compiled;r.flora=q.flora;
     r.frames=q.trace.length;r.bounds={dust:Math.max(...q.trace.map(v=>v.dust)),shafts:Math.max(...q.trace.map(v=>v.shafts))};
     r.last=q.trace.at(-1);
     const b=JSON.stringify(q.trace);r.traceSHA256=sha(b);write(join(out,name+"-trace.json"),b);
     r.images={};
     for(const [phase,image] of Object.entries(q.images)){
      const file=name+"-"+phase+".png", bytes=Buffer.from(image.raw.split(",")[1],"base64");
      r.images[phase]={...q.trace[image.index],file,sha256:sha(bytes)};
      write(join(out,file),bytes);
     }
    }
   }
   await ctx?.close(); rmSync(scratch,{recursive:true,force:true});flush();
 }
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.faults,[]);
 assert(r.inputs.length>=(route==="basin"?4:2)&&r.inputs.every(x=>x.type==="touch"&&x.trusted));
 if(route!=="bank"){
  assert(r.compiled.programs===r.compiled.linked);
  assert(name==="candidate"&&route!=="optout"?r.compiled.w14>0:r.compiled.w14===0);
  if(route==="optout")assert(r.compiled.foliage===0&&r.bounds.dust===52&&!r.flora.audit);
  if(route==="flora"){
   assert(r.floraChecked && r.compiled.foliage>0,"R2 plant shader did not run");
   assert(r.flora.audit?.rooted>=12 && r.flora.audit.rootDelta<=.095 && r.flora.audit.triangles===24);
   assert(r.flora.visible && r.flora.count>0 && r.flora.baselineVisible>0 && r.flora.maxCurrent>0);
   assert(r.flora.count+r.flora.baselineVisible<=51,"gold-fin low LOD count grew");
  }
 }
 assert(r.bounds.dust<=(name==="candidate"&&route!=="optout"?36:52)&&r.bounds.shafts===0);
 console.log(name,r.frames,JSON.stringify(r.bounds),JSON.stringify(r.compiled));
}
if(process.env.W14_REUSE_BASELINE && route==="basin"){
 const root=resolve(process.env.W14_REUSE_BASELINE);
 const bytes=read(join(root,"report.json")),previous=JSON.parse(bytes);
 assert.equal(sha(bytes),process.env.W14_REUSE_BASELINE_SHA256);
 const row=previous.runs.find(r=>r.name==="baseline");
 assert.deepEqual(A.web,previous.builds.baseline);
 assert.deepEqual(fixture,previous.fixture);
 assert.equal(previous.source.driverSHA256,report.source.driverSHA256);
 assert.equal(previous.source.three[0].sha256,report.source.three[0].sha256);
 assert(row.surfaceChecked && row.swimChecked && row.deepChecked && row.riseChecked);
 assert.deepEqual(row.errors,[]);assert.deepEqual(row.faults,[]);
 for(const p of Object.values(row.images)){
  const bytes=read(join(root,p.file));assert.equal(sha(bytes),p.sha256);write(join(out,p.file),bytes);
 }
 const trace=read(join(root,"baseline-trace.json"));
 assert.equal(sha(trace),row.traceSHA256);write(join(out,"baseline-trace.json"),trace);
 report.runs.push({...row,reusedReportSHA256:sha(bytes)});flush();
}else if(route!=="flora"&&route!=="optout") await test("baseline",baseline);
await test("candidate",treatment);
const [a,b]=report.runs;report.comparison={};
for(const phase of route==="flora"||route==="optout"?[]:route==="bank"?["bankWet","bankDry"]:["surface","swim","deep","rise"]){
 const x=a.images[phase],y=b.images[phase];
 report.comparison[phase]={cameraDeltaM:Math.hypot(...x.eye.map((v,i)=>y.eye[i]-v)),
  quaternionDelta:Math.hypot(...x.look.map((v,i)=>y.look[i]-v)),
  calls:[x.calls,y.calls],triangles:[x.tris,y.tris],textures:[x.textures,y.textures],dust:[x.dust,y.dust]};
}
report.state="PASS production WebGL visual slice (not Android)";flush();
console.log(JSON.stringify(report.comparison));
