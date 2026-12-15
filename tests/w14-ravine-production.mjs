import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,mkdirSync,mkdtempSync,rmSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
const sha=data=>createHash("sha256").update(data).digest("hex");
const [disabled,active,out]=process.argv.slice(2).map(v=>resolve(v));
assert.equal(process.argv.length,5);
const driver=resolve(process.env.WS_B25_QA_DRIVER);
assert.equal(sha(read(driver)),"f6d49f6440f311ce62d58ce4748ecb1d369ff4f233d37d6cb3f8131100e7164e");
const {nativeSession,frames}=await import(pathToFileURL(driver));
const origin="https://appassets.androidplatform.net/index.html";
const localBank=process.env.W14_RAVINE_LOCAL_BANK==="1";
const diagnosticWalk=process.env.W14_RAVINE_UNSCOPED_WALK==="1";
assert(!(localBank&&diagnosticWalk));
const fixture={
 worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow","windstars.base.site.jade"],
 stars:[],quests:[],items:[],visits:[],enabled:[],
 clock:{hour:10,elapsed:112,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 // From the actual S4/Forge survey: Jade origin (107,4.1,34.97366230699).
 position:{region:"windstars.base.site.jade",layer:"L0",xyz:[69,-4.74,-42.655662306992554],yaw:Math.PI},
};
if(localBank)fixture.position.xyz=[66.20,-4.70,.78-34.97366230699255];
const json=(root,name)=>JSON.parse(read(join(root,name)));
const bins={};
for(const dir of [disabled,active]){
 const summary=json(dir,"summary.json"),index=json(dir,"inventory.json");
 assert(summary.mode==="production"&&summary.dev===false&&summary.origin===origin);
 assert.equal(summary.embedded,"8c3a97a351ec219d93c62e3eb485aaba898cdd961a7a9e9edf0a4ec2f1422c06");
 assert.equal(sha(JSON.stringify(index)),summary.web.sha256);
 for(const entry of index)assert.equal(sha(read(join(dir,"web",entry.name))),entry.sha256);
 const pack=index.find(r=>/^assets\/three-.*\.js$/.test(r.name)), raw=read(join(dir,"web",pack.name),"utf8");
 const key=raw.match(/class ([$\w]+) extends [$\w]+\{constructor\(\)\{super\(\),this.isScene=!0/)[1];
 const alias=raw.slice(raw.lastIndexOf("export{")).match(new RegExp("\\b"+key+" as ([$\\w]+)(?:,|})"))[1];
 bins[dir]={index,three:pack.name,alias,web:summary.web,threeSHA256:pack.sha256};
}
function stable(b){return b.index.filter(r=>r.name!=="index.html"&&!/^assets\/(index|settlement-trial|three)-/.test(r.name));}
assert.deepEqual(stable(bins[disabled]),stable(bins[active]));
function witness({origin,fixture,three,alias}) {
 if(location.href!==origin)return;
 localStorage.setItem("windstars.save.2",JSON.stringify(fixture));
 const q=window.ravineWitness={rows:[],want:"",images:{},input:[],errors:[],programs:null};
 document.addEventListener("pointerdown",e=>q.input.push([e.pointerType,e.isTrusted,e.target.id]),true);
 import("/"+three).then(m=>{
  const p=m[alias].prototype,old=p.onAfterRender;
  p.onAfterRender=function(r,scene,camera){
   const result=old.call(this,r,scene,camera);
   if(scene!==this||r.getRenderTarget()!==null||r.domElement?.id!=="world"||document.body.dataset.ready!=="1")return result;
   try{
    let actor=scene.getObjectByName("Liora");
    while(actor?.parent&&actor.parent!==scene)actor=actor.parent;
    const s=scene.getObjectByName("s4/silt"), beam=scene.getObjectByName("s4/shafts"),
      wake=scene.getObjectByName("s4/interaction/wake");
    const l={t:performance.now(),p:actor.position.toArray(),eye:camera.position.toArray(),look:camera.quaternion.toArray(),
      viewport:[r.domElement.width,r.domElement.height],
      dust:s.visible?s.geometry.drawRange.count:0,shaft:beam.visible?beam.count:0,wake:wake.count,
      flow:s.material.uniforms.velocity.value.toArray(),styleDust:s.material.uniforms.riverDust?.value??0,
      density:scene.fog.density,calls:r.info.render.calls,tris:r.info.render.triangles,
      textures:r.info.memory.textures};
    q.rows.push(l);
    const matches={
     surface:f=>f.p[1]>-.90&&f.p[1]<-.30&&f.eye[1]>.12&&!f.dust,
     dive:f=>f.p[1]<-1.48&&f.eye[1]<-.28&&f.dust>0,
     rise:f=>f.p[1]>-1.14&&f.eye[1]>.23&&!f.dust,
     bank:f=>f.p[1]>.23&&f.p[2]>0&&f.eye[1]>.6&&!f.dust,
     approach:f=>f.p[2]>1.20&&f.p[2]<2.35&&f.p[1]>-.86&&f.p[1]<-.27,
     shore:f=>f.p[0]>168&&f.p[0]<181&&f.p[1]>.23&&f.p[2]>2.25&&f.eye[1]>.60&&!f.dust,
    };
    if(q.want && !q.images[q.want] && matches[q.want](l)){
     q.images[q.want]={index:q.rows.length-1,png:r.domElement.toDataURL()};
     if(q.want==="dive"){
      const gl=r.getContext();
      const programs=(r.info.programs||[]).map(p=>({ok:gl.getProgramParameter(p.program,gl.LINK_STATUS),
       w14:(gl.getAttachedShaders(p.program)||[]).some(s=>gl.getShaderSource(s)?.includes("w14Mask")),
       river:(gl.getAttachedShaders(p.program)||[]).some(s=>gl.getShaderSource(s)?.includes("riverDust"))}));
      const counts={silt:0,shaft:0,lights:0,flora:0};
      scene.traverse(o=>{
       if(o.name==="s4/silt")counts.silt++;
       if(o.name==="s4/shafts")counts.shaft++;
       if(o.isLight)counts.lights++;
       if(o.name.endsWith("/w14-r2-lod1"))counts.flora++;
      });
      q.programs={compiled:programs.length,linked:programs.filter(p=>p.ok).length,
       w14:programs.filter(p=>p.ok&&p.w14).length,river:programs.filter(p=>p.ok&&p.river).length,counts};
     }
     q.want="";
    }
   }catch(e){q.errors.push(String(e));}
   return result;
  }
 }).catch(e=>q.errors.push(String(e)));
}
mkdirSync(out,{mode:0o700});
const report={state:"HOLD",scope:"Isolated actual offline WebGL/Chromium, LOW, touch, device scale .5. Android NOT RUN.",
 fixture,localBank,diagnosticWalk,disabled:bins[disabled].web,active:bins[active].web,commonFiles:stable(bins[active]).length,runs:[]};
const flush=()=>write(join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
async function run(name,dir){
 const r={name},tmp=mkdtempSync(join(out,"fresh-"));
 report.runs.push(r);flush();
 let ctx,p,faults;
 try{
  ({ctx,p,faults}=await nativeSession(tmp,join(dir,"web"),{versionName:"0.4.0",versionCode:25},{deviceScaleFactor:.5}));
  const {three,alias}=bins[dir];
  await p.addInitScript(witness,{origin,fixture,three,alias});
  await p.goto(origin,{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>window.ravineWitness?.rows.length>=6,null,{timeout:180000});
  assert.deepEqual(await p.evaluate(()=>[typeof window.debug,sessionStorage.getItem("windstars.studio.trial.2")]),["undefined",null]);
  const get=()=>p.evaluate(()=>ravineWitness.rows.at(-1));
  r.initial=await get();flush();
  assert(Math.abs(r.initial.p[0]-107-fixture.position.xyz[0])<1 &&
    Math.abs(r.initial.p[2]-34.97366230699255-fixture.position.xyz[2])<.6,"must restore the real river, not fallback to meadow");
  const touch=await ctx.newCDPSession(p);
  const send=(type,x,y)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id:17,force:1}]});
  const wait=stage=>p.waitForFunction(k=>!!ravineWitness.images[k],stage,{timeout:90000});
  const aim=stage=>p.evaluate(k=>{ravineWitness.want=k},stage);
  const hold=async(id,stage)=>{
   const b=await p.locator(id).boundingBox();assert(b,id);
   await aim(stage);await send("touchStart",b.x+b.width/2,b.y+b.height/2);
   try{await wait(stage)}finally{await send("touchEnd")}
   r[stage+"Checked"]=true;flush();
  };
  try{
   await send("touchStart",410,130);
   await send("touchMove",410,107);
   await send("touchEnd");
   await frames(p,2);
   await aim("surface");await wait("surface");
   r.surfaceChecked=true;flush();
   assert.equal(await p.locator("#run").textContent(),"潜水");
   if(localBank){
    const b=await p.locator("#stick").boundingBox(),j=await p.locator("#jump").boundingBox();
    assert(b&&j);
    const stick={x:b.x+44,y:b.y+8,id:17,force:1},
      jump={x:j.x+j.width/2,y:j.y+j.height/2,id:18,force:1};
    await aim("approach");
    await send("touchStart",b.x+55,b.y+55);
    await send("touchMove",stick.x,stick.y);
    await wait("approach");
    r.approachChecked=true;flush();
    assert.equal(await p.locator("#jump").textContent(),"跃","must use the existing surface jump affordance");
    await aim("shore");
    await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[stick,jump]});
    try{await wait("shore")}finally{await send("touchEnd")}
    await frames(p,22);
    r.settled=await get();
    assert(r.settled.p[0]>168&&r.settled.p[0]<181&&r.settled.p[1]>.25&&r.settled.p[2]>2.25);
    assert.equal(await p.locator("#run").textContent(),"奔跑");
    r.shoreChecked=true;flush();
   }else{
   await hold("#run","dive");
   const A=await get();await frames(p,8);const B=await get();
   r.neutral={dx:B.p[0]-A.p[0],dy:B.p[1]-A.p[1],dz:B.p[2]-A.p[2],from:A.p,to:B.p};
   assert(r.neutral.dx<-.06&&r.neutral.dy<.12&&B.p[1]<-1.22,"real downhill current drift/neutral swimming");
   await hold("#jump","rise");
   // Expensive historical diagnostic only; it leaves the scoped reach.
   if(diagnosticWalk){
    const b=await p.locator("#stick").boundingBox();assert(b);
    await aim("bank");
    await send("touchStart",b.x+55,b.y+55);await send("touchMove",b.x+43,b.y+9);
    try{await wait("bank")}finally{await send("touchEnd")}
    r.bankChecked=true;flush();
   }
   }
  }finally{await touch.detach();}
 }finally{
  if(p&&!p.isClosed()){
   const q=await p.evaluate(()=>window.ravineWitness).catch(()=>null);
   if(q){
    r.programs=q.programs;r.frames=q.rows.length;r.last=q.rows.at(-1);r.events={};r.inputs=q.input;r.errors=q.errors;r.faults=faults;
    r.traceSHA256=sha(JSON.stringify(q.rows));write(join(out,name+"-trace.json"),JSON.stringify(q.rows));
    for(const [event,img] of Object.entries(q.images)){
     const png=Buffer.from(img.png.split(",")[1],"base64"),file=name+"-"+event+".png";
     write(join(out,file),png);r.events[event]={...q.rows[img.index],file,sha256:sha(png)};
    }
   }
  }
  await ctx?.close();rmSync(tmp,{recursive:true,force:true});flush();
 }
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.faults,[]);
 assert(r.inputs.length>=(diagnosticWalk?4:3)&&r.inputs.every(([type,ok])=>type==="touch"&&ok));
 if(localBank){assert(r.events.shore.styleDust===0&&r.events.shore.dust===0&&r.settled.dust===0);}
 else{
 const d=r.events.dive;assert(r.programs.linked===r.programs.compiled);
 assert.equal(r.programs.counts.silt,1);assert.equal(r.programs.counts.shaft,1);assert.equal(r.programs.counts.flora,0);
 if(name==="active"){assert(d.dust>0&&d.dust<=36&&d.styleDust===1&&r.programs.w14>0&&r.programs.river>0);}
 else assert(d.dust===52&&d.styleDust===0&&r.programs.w14===0&&r.programs.river===0);
 assert(d.flow[0]<-.4&&r.events.rise.styleDust===0&&r.events.rise.dust===0);
 if(diagnosticWalk)assert(r.events.bank.styleDust===0&&r.events.bank.dust===0);
 }
 console.log(name,r.frames,r.neutral,r.programs);
}
await run("disabled",disabled);
await run("active",active);
const [a,b]=report.runs;
if(!localBank)assert.equal(a.programs.counts.lights,b.programs.counts.lights);
report.comparison={};
for(const phase of localBank?["surface","approach","shore"]:diagnosticWalk?["surface","dive","rise","bank"]:["surface","dive","rise"]){
 const A=a.events[phase],B=b.events[phase];
 report.comparison[phase]={cameraDeltaM:Math.hypot(...A.eye.map((v,i)=>v-B.eye[i])),
  quaternionDelta:Math.hypot(...A.look.map((v,i)=>v-B.look[i])),
  particles:[A.dust,B.dust],calls:[A.calls,B.calls],tris:[A.tris,B.tris],textures:[A.textures,B.textures]};
}
report.state="PASS existing ravine S4 / experimental W14 Web visuals only";
flush();console.log(JSON.stringify(report.comparison));
