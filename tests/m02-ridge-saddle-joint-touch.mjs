/* Real pinned production Web: native mobile joystick/taps, only the simulated
 * Android version endpoint and synthetic old slot. No commands in the game,
 * teleport during play, weather/camera overrides, or hidden rail timing. */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync as read,readdirSync,lstatSync,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
const [web,out,which="walk"]=process.argv.slice(2);
assert(["walk","ride"].includes(which));
const sha=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const dir="studio/examples/m02/",file=n=>dir+n+".json",link=json(file("ridge-link.candidate")),west=json(file("ridge-west.candidate")),
  foot=json(file("silver-ridge.earthwork")),stock=json(file("ridge-link-canopy.candidate")),apron=json(file("ridge-link-apron.candidate"));
const build=json(web+".receipt.json"),files=new Map(),inventory=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
  const path=join(web,name),s=lstatSync(path);
  assert(!s.isSymbolicLink());if(!s.isFile())return [];
  const bytes=read(path);files.set(name,bytes);
  return [{name,bytes:bytes.length,sha256:sha(bytes)}];
});
assert.equal(sha(JSON.stringify(inventory)),build.result.sha256);
assert.equal(inventory.length,build.result.files);
assert.equal(build.source.saveScope,"read-only-v2-to-u01-g-ridge-saddle-joint");
assert.deepEqual(build.source.ridgeSaddleTrial,{apron:sha(read(file("ridge-link-apron.candidate"))),
 canopy:sha(read(file("ridge-link-canopy.candidate"))),terrain:link.terrain,stock:sha(files.get("scenery.glb"))});
assert.equal(build.source.ridgeLink,apron.owner);
assert.equal(build.source.world,link.terrain);assert.equal(stock.source.owner,apron.owner);
const center=link.stop.platform.center,north=foot.dryGroundLinks[0].endXYZ.slice(0,3);
const start=which==="walk"?center:north,yaw=0;
const offset=which==="walk"?[-144,9.479578680761199,-12]:[0,18.279682575062147,115],origin="https://appassets.androidplatform.net",id="m02.silver-ridge";
const fixture={worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow","windstars.base.site.mirror","windstars.base.site.jade"],
 stars:["windstars.base.star.006","windstars.base.star.021"],quests:[],items:[],visits:[],enabled:[],
 clock:{hour:10.35,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region:which==="walk"?"windstars.base.site.silver":"windstars.base.site.meadow",layer:"L0",xyz:start.map((v,i)=>v-offset[i]),yaw}};
const oldKeys=["windstars.save.2",...["windstars.","windstars.u01-copy-v2.","windstars.u01-g-copy-v2.",
 "windstars.u01-g-ridge-west-copy-v2.","windstars.u01-g-ridge-link-copy-v2.","windstars.u01-g-dual-end-copy-v2."]
 .flatMap(s=>[s+"windstars.save.2",s+"wayfinding.1"])];
const legacy=Object.fromEntries(oldKeys.map((k,i)=>[k,i?"prior-"+i:JSON.stringify(fixture)])),
 trialPrefix="windstars.u01-g-ridge-saddle-joint-copy-v2.";
const report={schema:"windstars.m02.ridge-saddle-joint-touch.v1",mode:which,status:"HOLD",build:build.result,
 source:build.source.ridgeSaddleTrial,script:sha(read(new URL(import.meta.url))),start,fixture:sha(JSON.stringify(fixture)),
 viewport:{width:844,height:390},pixelRatio:.6,release:"HOLD",android:"NOT RUN",signing:"NOT RUN",shots:{},issues:[]};
mkdirSync(out,{mode:0o700});const flush=()=>write(join(out,"result.json"),JSON.stringify(report,null,2)+"\n");
const rec=(k,v)=>{report[k]=v;flush();console.log(k,JSON.stringify(v).slice(0,135));};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle",
 "--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-backgrounding-occluded-windows",
 "--disable-renderer-backgrounding"]});
rec("browser",browser.version());
const mime={html:"text/html",js:"application/javascript",css:"text/css",json:"application/json",glb:"model/gltf-binary",gltf:"model/gltf+json",png:"image/png",wasm:"application/wasm",ktx2:"image/ktx2"};
const ctx=await browser.newContext({viewport:report.viewport,deviceScaleFactor:.6,isMobile:true,hasTouch:true,serviceWorkers:"block"});
const audit=await ctx.newPage(),p=await ctx.newPage(),trace=[];
const len=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const settle=ms=>new Promise(r=>setTimeout(r,ms));
const q=()=>p.locator("#world").evaluate(c=>{
 const d=c.dataset,vec=k=>d[k]?.split(",").map(Number)??[],j=k=>JSON.parse(d[k]??"null");
 return {p:vec("m02Player"),ground:d.m02Feet==="true",body:d.m02AvatarCollider==="true",phase:d.m02RidePhase,
   station:d.m02Station,stand:j("m02SaddleFeet"),canopy:j("m02SaddleCanopy"),rid:j("m02RidgeLink"),
   branch:j("m02Branches"),seam:vec("m02SeamWitness"),checks:j("m02RidgeHeads"),s:+d.m02RailS,speed:+d.m02Speed,
   owners:j("m02DualTrains"),active:d.m02DualActive,board:d.m02CanBoard==="true",blocker:d.m02Blocker??null,
   anim:j("u01RiderSight"),ready:document.body.dataset.ready,webgl:!!c.getContext("webgl2"),debug:typeof window.debug};
});
const snap=async(n)=>{
 const a=await q(), bytes=await p.screenshot({path:join(out,n+".png"),timeout:45000}), b=await q();
 report.shots[n]={sha256:sha(bytes),s:[a.s,b.s],camera:a.canopy?.camera??null,wind:[a.canopy?.clock??0,b.canopy?.clock??0]};flush();return [a,b];
};
async function wait(where,label,ms=125000,withTrace=false){
 const deadline=Date.now()+ms;
 for(;;){
  const x=await q();
  if(withTrace)trace.push(x);
  if(where(x))return x;
  if(Date.now()>deadline)throw new Error(label+" "+JSON.stringify(x));
  await settle(90);
 }
}
let cdp,lastPointer=false;
async function event(type,x,y,number=17){
 await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id:number,radiusX:6,radiusY:6,force:1}]});
}
const btn=v=>p.locator('#m02-rail-controls [data-m02="'+v+'"]');
async function push(button){
 const b=await btn(button).boundingBox();assert(b);
 await event("touchStart",b.x+b.width/2,b.y+b.height/2);
 lastPointer=true;
}
const release=async()=>{if(lastPointer){await event("touchEnd");lastPointer=false;}};
const loaded=new Set();
try{
 await ctx.route("**/*",route=>{
   const req=route.request(),u=new URL(req.url()),name=u.pathname.slice(1);
   if(u.origin!==origin||req.method()!=="GET"||u.search||name.includes("..")){report.issues.push("off contract");return route.abort();}
   if(name==="fixture.html")return route.fulfill({contentType:"text/html",body:"<!doctype html><title>fixture</title>"});
   if(name==="__windstars_installed_build.json")return route.fulfill({json:{versionName:"0.4.0",versionCode:26}});
   if(!files.has(name)){report.issues.push("missing "+name.slice(0,75));return route.abort();}
   loaded.add(name);return route.fulfill({body:files.get(name),contentType:mime[name.split(".").at(-1)]??"application/octet-stream"});
 });
 await audit.goto(origin+"/fixture.html");
 await audit.evaluate(old=>{for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);
    window.writes=[];window.addEventListener("storage",e=>{if(e.storageArea===localStorage)window.writes.push(e.key);});},legacy);
 p.on("pageerror",e=>report.issues.push(e.message.slice(0,180)));
 p.on("console",m=>{if(m.type()==="error")report.issues.push(m.text().slice(0,180));});
 await p.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("加载失败"),null,{timeout:160000});
 const boot=await q();
 rec("boot",{ready:boot.ready,debug:boot.debug,webgl:boot.webgl,p:boot.p,branch:boot.branch,rid:boot.rid,issues:report.issues,loading:
   await p.locator("#loading").count()?await p.locator("#loading").textContent():undefined});
 assert(boot.ready==="1"&&boot.debug==="undefined"&&boot.webgl&&loaded.has("scenery.glb"));
 assert.equal(boot.rid.terrainSeal,link.guard.sha256);assert.equal(boot.rid.externalClosed,link.externalPort.id);
 assert.equal(boot.rid.closure.faces,8);assert.deepEqual(boot.rid.bearing.map(x=>x.checks),[522,396]);
 assert.equal(boot.branch[id].newFloorAndSupportBodies,26);
 assert(boot.branch[id].oldCollidersUnchanged>=923&&boot.branch[id].maxGroundErrorM<.0001);
 const entry=await wait(x=>x.ground&&x.body,"grounded cold boot");
 assert(len(start,entry.p)<.05,JSON.stringify(entry));rec("entry",entry);
 cdp=await ctx.newCDPSession(p);
 const stick=await p.locator("#stick").boundingBox();assert(stick);
 const ux=stick.x+55,uy=stick.y+55;
 const xz=([x,,z])=>[x,z],mid=r=>r.left.map((x,i)=>(x+r.right[i])/2);
 async function walk(seq,tolerance=.13){
  try{for(const [gx,gz] of seq){
   const ends=Date.now()+20000;
   for(;;){
    const previous=await q(),dx=gx-previous.p[0],dz=gz-previous.p[2],d=Math.hypot(dx,dz);
    if(d<tolerance)break;
    if(Date.now()>ends)throw Error("joystick did not reach "+[gx,gz]+" "+JSON.stringify(previous));
    const magnitude=d<.36?12:d<1?17:23,r=magnitude/d;
    await event(lastPointer?"touchMove":"touchStart",ux+dx*r,uy+dz*r);lastPointer=true;
    await settle(d<.36?80:115);
   }
  }} finally {await release();}
 }
 if(which==="walk"){
   const strip=link.strips.find(x=>x.id===apron.strip),whole=strip.rows.map(mid),toe=whole.at(-1),prev=whole.at(-2);
   const d=Math.hypot(toe[0]-prev[0],toe[2]-prev[2]);
   const endpoint=[toe[0]+1.5*(toe[0]-prev[0])/d,toe[2]+1.5*(toe[2]-prev[2])/d];
   const route=[0,3,6,10,15,20,25,30,35,40,45,47].map(i=>xz(whole[i]));
   await snap("walk-deck-start");
   await walk([...route,endpoint]);
   const outside=await wait(q=>q.body&&q.ground&&q.stand?.native>12,"native terrain reached",10000);
   rec("outbound",outside);await snap("walk-ground-turn");
   await walk([...route.toReversed(),xz(start)]);
   const back=await wait(x=>x.ground&&x.body&&len(x.p,start)<.225,"return to intact platform",10000);
   rec("roundtrip",back);await snap("walk-deck-return");
   for(const a of [outside,back])assert(a.body&&a.ground&&a.stand.maxGapM<.07&&a.stand.facilities>100);
   assert(back.stand.n>=360&&back.stand.native>32&&back.stand.distanceM>25&&back.stand.distanceM<30);
   assert.equal(back.stand.miss+back.stand.noRay+back.stand.wall,0,JSON.stringify(back.stand));
   report.status="PASS production Web touch downhill and uphill, continuous native support";
 }else{
   const shape=foot.strips.find(s=>s.kind==="approach"),approach=foot.approaches[0],
     toe=xz(approach.landAt),nose=xz(approach.platformNose),old=xz(start);
   await walk([.92,.75,.50,.25,.055].map(u=>toe.map((x,i)=>x+(old[i]-x)*u)),.26);
   await walk([toe,...[.90,.70,.48,.26].map(u=>xz(mid(shape.rows[Math.round(u*(shape.rows.length-1))]))),nose],.30);
   const oldStop=json(file("silver-ridge.route")).construction.stops[0];
   await walk([xz(oldStop.platform.center)],.30);
   await wait(x=>x.board&&x.station===oldStop.id&&x.active===id,"at original parked vehicle");
   await btn("board").tap();const seated=await wait(x=>x.phase==="ride"&&x.active===id,"actual seated driver");rec("board",seated);
   const idle=seated.owners.filter(x=>x[0]!==id);
   const ride=(v)=>v.phase==="ride"&&v.active===id&&v.speed>0;
   const check=x=>{
     assert.equal(x.active,id);assert.equal(x.phase,"ride");assert.equal(x.body,false);
     assert.deepEqual(x.owners.filter(y=>y[0]!==id),idle);assert.equal(x.blocker,null);
   };
   // One rolling pass only: ~117m from the original parked vehicle, no new full-length proof.
   await push("forward");
   await wait(x=>ride(x)&&x.s>70,"approaching verified ridge extension",245000,true);
   for(const [n,from,to,tree] of [["forest-gap",93.82,97.97,90],["pine-curve",115.33,116.74,51]]){
      const gate=await wait(x=>ride(x)&&x.s>=from,"actual rolling "+n,165000,true);
      check(gate);assert(gate.s<to);assert(gate.canopy?.plants.find(x=>x[0]===tree)?.[1].join()==="near");
      const [a,b]=await snap("ride-"+n);check(a);check(b);assert(a.s>=from&&a.s<to);
      rec(n,{range:[a.s,b.s],speed:a.speed,seams:a.seam,camera:a.canopy.camera,visible:a.canopy.plants,
        physicalHeads:a.checks,visual:"Actual production screenshot. Inspect separately, not auto raster segmentation."});
   }
   const after=await wait(x=>ride(x)&&x.s>=118.1,"cleared both ranges",55000,true);
   check(after);await release();await push("back");
   const halted=await wait(x=>Math.abs(x.speed)<=.03,"manual brake stopped after known ranges",55000,true);
   await release();check(halted);
   assert(halted.s<127&&halted.s>116.74&&halted.seam[1]<.0003);
   rec("halted",halted);rec("drivenM",halted.s-seated.s);
   await snap("ride-post-clear");
   // Detached *native* photo mode, not a controlled camera in the game.
   // No movement commands are sent other than touch gestures.
   report.windStatus="NOT RUN";report.farStatus="NOT RUN";
   try{
     const f=stock.rows.find(row=>row.plot===51).rootM;
     const pitchYaw=({forward:[x,y,z]})=>[Math.atan2(x,-z),Math.asin(Math.max(-1,Math.min(1,-y)))];
     const drag=async(dx,dy)=>{
       const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/130));
       for(let i=0;i<n;i++){
         await event("touchStart",422,203);
         try{await event("touchMove",422+dx/n,203+dy/n);await settle(65);}
         finally{await event("touchEnd");}
       }
     };
     const orient=async(target)=>{
       for(let i=0;i<7;i++){
         const live=(await q()).canopy,c=live.camera,d=target.map((x,j)=>x-c[j]),[yaw,pitch]=pitchYaw(live);
         const angle=Math.atan2(d[0],-d[2])-yaw,dy=Math.atan2(-d[1],Math.hypot(d[0],d[2]))-pitch;
         const dx=Math.atan2(Math.sin(angle),Math.cos(angle));
         if(Math.abs(dx)<.08&&Math.abs(dy)<.08)return;
         await drag(dx/.005,dy/.004);await settle(185);
       }
       throw Error("photo orientation did not settle");
     };
     await p.locator("#photo").tap();await p.locator("body.lens").waitFor({state:"visible",timeout:9000});
     const target=[f[0],f[1]+2.6,f[2]];
     await orient(target);await settle(480);
     const [stillA]=await snap("near-photo-wind-a");await settle(1100);
     const [stillB]=await snap("near-photo-wind-b");
     const supported=(r,w)=>r.canopy.plants.find(x=>x[0]===51)?.[1].join()===w;
     assert(supported(stillA,"near")&&supported(stillB,"near")&&len(stillA.canopy.camera,stillB.canopy.camera)<.012&&
       stillB.canopy.clock>stillA.canopy.clock+.42);
     rec("windPhoto",{localClock:[stillA.canopy.clock,stillB.canopy.clock],camera:stillA.canopy.camera,
       matrices:stillA.canopy.matrices,windEnvelopeModel:stillA.canopy.plants.find(x=>x[0]===51)[2],
       scope:"Same fixed native camera and advancing live shader clock. Pixel assessment separate."});
     report.windStatus="Captured native advancing wind; visual foliage delta not yet adjudicated.";
     // Raise native photo camera above terrain, then use its touch stick to
     // displace toward the east shoulder across the stock LOD threshold.
     const jump=await p.locator("#jump").boundingBox();assert(jump);
     await event("touchStart",jump.x+jump.width/2,jump.y+jump.height/2);lastPointer=true;
     try{await wait(x=>x.canopy?.camera[1]>f[1]+10,"raised camera above canopy",17000);}finally{await release();}
     const goal=[f[0]+63,f[2]+12];
     try{
       const deadline=Date.now()+38000;
       for(;;){
         const live=(await q()).canopy;
         const [x,,z]=live.camera,dx=goal[0]-x,dz=goal[1]-z,n=Math.hypot(dx,dz);
         if(n<.45)break;
         if(Date.now()>deadline)throw Error("far photo camera could not reach visible ground");
         const [yaw]=pitchYaw(live),r=n<2?11:29;
         const right=(dx*Math.cos(yaw)+dz*Math.sin(yaw))*r/n;
         const fore=(dx*Math.sin(yaw)-dz*Math.cos(yaw))*r/n;
         await event(lastPointer?"touchMove":"touchStart",ux+right,uy-fore);lastPointer=true;
         await settle(n<2?75:135);
       }
     }finally{await release();}
     await orient(target);await settle(340);
     const [far]=await snap("far-photo");
     const distance=len(far.canopy.camera,f);
     assert(distance>56&&supported(far,"far")&&far.canopy.q===0,JSON.stringify(far.canopy));
     rec("farPhoto",{distanceM:distance,camera:far.canopy.camera,forward:far.canopy.forward,quality:far.canopy.q,
       roots:far.canopy.plants.find(x=>x[0]===51),scope:"Same prepared tree, native photo mode; not distant onboard camera."});
     report.farStatus="PASS native stock far LOD active on the prepared pine";
   }catch(e){rec("renderDiagnosticHold",e.message?.slice(0,260)??String(e));await release().catch(()=>{}); }
   report.status="PASS local production touch pass and near-view captures; image review separate";
 }
 const saves=await audit.evaluate(({keys,prefix})=>Object.fromEntries([...Object.keys(keys),"_newWrites","_candidate"].map(k=>[
   k,k==="_newWrites"?window.writes:k==="_candidate"?localStorage.getItem(prefix+"windstars.save.2"):localStorage.getItem(k)
 ])),{keys:legacy,prefix:trialPrefix});
 assert(Object.entries(legacy).every(([k,v])=>saves[k]===v)&&saves._candidate);
 assert(saves._newWrites.every(k=>k?.startsWith(trialPrefix))&&saves._newWrites.length>0);
 rec("oldSlots",{unchanged:Object.keys(legacy).length,newWrites:saves._newWrites.length,only:trialPrefix});
 assert.deepEqual(report.issues,[]);
}catch(e){
 report.status="HOLD";report.error=e.message?.slice(0,1800)??String(e);
 await release().catch(()=>{});
 await snap("hold").catch(()=>{});
 throw e;
}finally{
 if(trace.length){const bytes=JSON.stringify(trace);write(join(out,"trace.json"),bytes+"\n");report.trace={samples:trace.length,sha256:sha(bytes)};}
 flush();await browser.close();
}
