import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync,lstatSync,readdirSync} from "node:fs";
import {gzipSync} from "node:zlib";
import {resolve,join,extname,sep} from "node:path";
import {origin,namespace,slot,source,json,seedSHA} from "./inputs.mjs";
const mode=process.argv[2];
const [work,out]=process.argv.slice(3).map(x=>resolve(x));
assert(["blank","sample","ride","brake"].includes(mode)&&out&&process.argv.length===5,"node web.mjs blank|sample|ride|brake WORK NEW_PRIVATE_EVIDENCE");
const web=join(work,"web-coach"),host=join(work,"coach");
const proof=json(web+".json");
assert.equal(proof.source,source(host).sha256);assert.equal(proof.mode,"coach");
process.umask(0o077);
const require=createRequire(join(host,"package.json"));
const {chromium}=require("playwright");
mkdirSync(out,{mode:0o700});
const record={mode,status:"HOLD",events:[],errors:[],warnings:[]};
const hash=data=>createHash("sha256").update(data).digest("hex");
const mark=(kind,data={})=>{
 record.events.push({kind,...data});console.log(kind,JSON.stringify(data).slice(0,620));
 writeFileSync(join(out,"receipt.json"),JSON.stringify(record,null,2)+"\n",{mode:0o600});
};
const files=readdirSync(web,{recursive:true}).map(n=>n.replaceAll("\\","/")).sort().flatMap(name=>{
 const file=join(web,name),s=lstatSync(file);assert(!s.isSymbolicLink());
 return s.isFile()?[{name,bytes:s.size,sha256:hash(readFileSync(file))}]:[];
});
record.build=JSON.parse(readFileSync(web+".receipt.json")).result;
assert.deepEqual(record.build,{files:files.length,bytes:files.reduce((a,f)=>a+f.bytes,0),sha256:hash(JSON.stringify(files))});
assert.deepEqual(record.build,proof.manifest);
record.source=proof.source;record.playwright=require("playwright/package.json").version;
const fresh=mode==="blank",entry=origin+"/index.html";
const survey=!fresh&&json(join(work,"survey","receipt.json")),fixture=!fresh&&json(join(work,"survey","approach.json"));
if(!fresh){
 assert.equal(survey.source,proof.source);assert.equal(survey.inputs.seed,seedSHA);
 assert.equal(survey.fixture,hash(JSON.stringify(fixture)));assert.equal(survey.state,"PASS_SURVEY");
 record.fixture=survey.fixture;
}
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",
 ".wasm":"application/wasm",".png":"image/png",".jpg":"image/jpeg",".gltf":"model/gltf+json",".glb":"model/gltf-binary"};
const seen=new Set(),byName=new Map(files.map(f=>[f.name,f]));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM??"/usr/bin/chromium",headless:true,args:[
  "--disable-dev-shm-usage","--disable-audio-output","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
  "--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows"]});
 const ctx=await browser.newContext({viewport:{width:880,height:480},isMobile:true,hasTouch:true,deviceScaleFactor:.35});
 record.browser=browser.version();record.viewport=[880,480,.35];
 record.host={graphics:"ANGLE SwiftShader",input:"CDP touch → native pointer/click",audio:"Chromium --disable-audio-output, playback NOT RUN",testMode:"unmodified game Web output"};
 record.entry={url:entry,namespace,isolatedBrowserContext:true};
 record.test=hash(readFileSync(new URL(import.meta.url)));
 const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
 const fault=m=>{record.errors.push(String(m));console.error("fault",String(m));};
 // Serve only immutable, hashed output in a private browser context on the exact R8 origin.
 await ctx.route("**/*",async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==origin){fault("external request blocked "+u.origin);return route.abort()}
   const path=decodeURIComponent(u.pathname),file=resolve(web,"."+path);
   if(path==="/favicon.ico")return route.fulfill({status:204});
   const item=byName.get(path.slice(1));
   if(!item||!file.startsWith(web+sep)){fault("unknown file "+path);return route.abort()}
   const body=readFileSync(file);assert.equal(hash(body),item.sha256);
   seen.add(path);await route.fulfill({status:200,body,contentType:mime[extname(file)]??"application/octet-stream"});
 });
 page.setDefaultTimeout(480000);
 const v2=JSON.stringify(fixture);
 const old=fresh?{}:{
   "windstars.save.2":v2,"wind-stars-v1":'{"open":[0,1],"found":[5,20]}',
   "windstars.backup.pre2":'{"open":[0],"found":[5]}',"windstars.backup.import":v2,
   "windstars.u01-g-copy-v2.windstars.save.2":v2,"windstars.u01-g-ridge-link-copy-v2.windstars.save.2":v2,
   "windstars.u01-g-jade-mirror-copy-v2.windstars.save.2":JSON.stringify({...fixture,visits:["windstars.test.jade"]}),
   ["windstars.m02-coach47."+slot]:JSON.stringify({...fixture,visits:["windstars.test.archived"]})};
 assert.equal(Object.keys(old).length,fresh?0:8);assert(!Object.hasOwn(old,slot));
 if(!fresh)await ctx.addInitScript(({old,entry})=>{
   if(location.href!==entry||sessionStorage.getItem("m02-test-initialized"))return;
   if(localStorage.length)throw new Error("expected fresh isolated profile");
   for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);
   sessionStorage.setItem("m02-test-initialized","1");
 },{old,entry});
 page.on("pageerror",e=>fault(e.stack??e));
 page.on("response",r=>{if(r.status()>=400)fault(r.url()+" "+r.status());});
 page.on("console",m=>{if(m.type()==="error")fault(m.text());else if(m.type()==="warning"&&record.warnings.length<8)record.warnings.push(m.text().slice(0,220));});
 page.on("crash",()=>fault("crash"));
 page.on("request",r=>{if(r.url().startsWith("http")&&!r.url().startsWith(origin+"/"))fault("external "+r.url());});
 // Read only the game's DOM diagnostics. Capture old attribute values too,
 // since several fixed steps can be published in the same display frame.
 await page.addInitScript(()=>{
   const samples=[],inputs=[];
   Object.defineProperty(window,"coachSamples",{value:samples});
   Object.defineProperty(window,"coachInputs",{value:inputs});
   let last=0;
   const add=raw=>{
     if(!raw)return;
     const s=JSON.parse(raw);if(s.tick<=last)return;
     last=s.tick;samples.push(s);
   };
   const mo=new MutationObserver(rows=>{
     for(const row of rows)add(row.oldValue);
     if(rows.length)add(rows.at(-1).target.dataset.m02Coach);
   });
   mo.observe(document,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:["data-m02-coach"]});
   for(const kind of ["pointerdown","click","keydown","keyup"]){
     document.addEventListener(kind,e=>{
       if(e.type==="keydown"||e.type==="keyup"){
         inputs.push({kind,key:e.code,control:"keyboard",trusted:e.isTrusted,tick:last});return;
       }
       const el=e.target.closest?.("[data-yard],#stick,#world,button");
       if(!el)return;
       inputs.push({kind,key:e.code,control:el.dataset.yard??el.id,tick:last,trusted:e.isTrusted,x:e.clientX,y:e.clientY});
     },true);
   }
 });
 const state=()=>page.evaluate(()=>{
   const c=document.querySelector("#world"),d=c?.dataset;
   const o=c?.c03ReadOnly,s=c?.__p0SealedRead?.(),g=c?.__p0Guard53?.(),fleet=JSON.parse(d?.m02Unified??"null");
   const p0=s&&g&&o&&fleet?{active:s.active,pins:s.buffers,total:s.total,fallback:s.fallback,steps:s.steps,controllers:s.controllers,
    retirement:s.retirement,vehicles:g.vehicles,lifts:g.lifts,ownerIds:fleet.owners,authority:fleet.authority,
    legacy:!!d.m02ForgeCold,bones:o.bones,clips:o.clips.length,rendered:o.renderer.calls>0&&o.renderer.triangles>0}:null;
   const yard=JSON.parse(d?.m02UnifiedYard??"null");
   const q=JSON.parse(d?.m02Coach??"null"),u=document.querySelector("#m02-unified-yard-controls");
   return {q,p0,yard,hidden:u?.hidden,display:u?.getClientRects().length??0,player:o?.p,ground:o?.grounded,busy:o?.busy,anim:o?.anim,
     preview:!!d?.androidPreviewBoundary,ready:document.body.dataset.ready,msg:document.querySelector("#loading")?.textContent,
     text:u?.querySelector("output")?.textContent,buttons:[...document.querySelectorAll("[data-yard]")].filter(b=>!b.hidden).map(b=>[b.dataset.yard,b.disabled,b.textContent]),
     shaft:JSON.parse(d?.m02TideShaft??"null"),trains:JSON.parse(d?.m02DualTrains??"null"),forge:JSON.parse(d?.m02RecoveredForge??"null")};
 });
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const wait=async (label,fn,ms=5400000,expectedHold="")=>{
   const start=Date.now();let t=0;
   for(;;){
     const a=await state();
     if(a.q?.hold&&a.q.hold!==expectedHold)throw Error(label+" "+JSON.stringify(a.q));
     if(fn(a))return a;
     if(a.msg?.includes("失败")||Date.now()-start>ms||record.errors.some(e=>!e.includes("404")))
       throw Error(label+" "+JSON.stringify({msg:a.msg,state:a.q,errors:record.errors}));
     if(Date.now()-t>15000){t=Date.now();console.log(label,a.p0?.steps,a.q?.phase,a.q?.v,a.q?.s,a.msg);}
     await pause(80);
   }
 };
 const ready=()=>wait("normal R8 entry",a=>a.ready==="1"&&a.p0?.rendered&&a.yard&&a.ground&&!a.busy&&a.anim==="idle",900000);
 const boot=async()=>{
   await page.goto(entry,{waitUntil:"domcontentloaded",timeout:720000});
   const a=await ready();assert.equal(page.url(),entry);return a;
 };
 const shot=async name=>{
   try{
     const png=await page.screenshot({path:join(out,name+".png"),scale:"css",timeout:240000});
     mark("screen",{name,sha256:hash(png),pixels:[png.readUInt32BE(16),png.readUInt32BE(20)]});
   }catch(e){mark("screen-unavailable",{name,reason:String(e.message).split("\n")[0]});}
 };
 const btn=n=>page.locator('[data-yard="'+n+'"]');
 const touch=async (type,x=0,y=0)=>cdp.send("Input.dispatchTouchEvent",{type:"touch"+type,touchPoints:type==="End"?[]:[{x,y,id:7}]});
 // The hit test uses the live stacked layout at the center and 4 px inside every edge.
 // Actual trusted touches alternate between those edges, including the station selector.
 const hit=async n=>{
   const b=btn(n),r=await b.boundingBox();assert(r&&r.width>=44&&r.height>=44,n+" unavailable");
   const x=r.x+r.width/2,y=r.y+r.height/2;
   const points=[[x,y],[r.x+4,y],[r.x+r.width-4,y],[x,r.y+4],[x,r.y+r.height-4]];
   const hits=await b.evaluate((e,ps)=>ps.map(([x,y])=>e.contains(document.elementFromPoint(x,y))),points);
   assert(hits.every(Boolean),"blocked "+n+" "+JSON.stringify({r,hits}));
   return {name:n,rect:r,points};
 };
 let taps=0;
 const tap=async n=>{
   const test=await hit(n);
   assert(await btn(n).isEnabled(),n+" disabled");
   const [x,y]=test.points[1+taps++%4];
   (record.hits??=[]).push({name:n,rect:test.rect,clear:test.points.length,point:[x,y]});
   await touch("Start",x,y);await touch("End");
 };
 // The old HUD styles every <b> as the tiny compass badge. Check the
 // rendered panel against real global CSS before relying on any prompt.
 const checkPanel=async where=>{
   const box=await page.locator("#m02-unified-yard-controls").evaluate(el=>{
     const rect=n=>{const {left,top,right,bottom}=n.getBoundingClientRect();return [left,top,right,bottom];};
     const labels=[...el.querySelectorAll("header>*")];
     const actions=[...el.querySelectorAll("[data-yard]:not([hidden])")];
     return {panel:rect(el),labels:labels.map(rect),titles:labels.map(e=>e.textContent),
       description:rect(el.querySelector("output")),actions:actions.map(e=>[e.dataset.yard,rect(e)]),
       clipped:el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1,
       controls:[...document.querySelectorAll("#stick,#touch button,#skills button")]
        .filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=="hidden").map(n=>[n.id,rect(n)]),
       viewport:[innerWidth,innerHeight]};
   });
   const {panel:p,labels:[a,b],description:d,actions:keys,viewport:[width,height]}=box;
   const within=r=>p[0]<=r[0]&&p[1]<=r[1]&&p[2]>=r[2]&&p[3]>=r[3];
   const clear=(x,y)=>x[2]<=y[0]||y[2]<=x[0]||x[3]<=y[1]||y[3]<=x[1];
   assert.deepEqual(box.titles,["银岭换乘站","东侧观景车"]);
   assert(!box.clipped&&p[0]>=0&&p[1]>=0&&p[2]<=width&&p[3]<=height&&keys.length);
   assert([a,b,d].every(within)&&a[2]<=b[0]&&Math.max(a[3],b[3])<=d[1]&&Math.abs(a[1]-b[1])<2);
   assert(a[2]-a[0]>=50&&b[2]-b[0]>=50&&d[3]>d[1]);
   for(const [k,r] of keys){
     assert(within(r)&&d[3]<=r[1]&&r[3]-r[1]>=44);
     assert(keys.every(([name,q])=>name===k||clear(q,r)));
   }
   for(const [name,bounds] of box.controls)assert(clear(p,bounds),"coach overlaps "+name+" at "+where);
   if(where!=="seated"&&where!=="east")assert(box.controls.some(([name])=>name==="stick"),"expected native joystick at "+where);
   mark("panel-layout",{where,...box});
 };
 const inspect=(a)=>{
   assert.deepEqual(record.errors,[]);
   const p=a.p0;
   assert(p&&p.retirement&&p.total===7784&&p.vehicles===5&&p.lifts===2&&!p.legacy&&p.pins.every(Boolean));
   assert(p.bones===65&&p.clips===28&&p.rendered&&new Set(p.ownerIds).size===3&&p.authority==="native-services-only");
   assert(!a.preview);if(a.q)assert(!a.q.donor&&a.q.receiver&&!a.yard);
   assert.deepEqual(a.forge,{metres:1040.450733282509,regions:10,parts:52211,endBuffers:2,routable:false,owners:3,scope:"PHYSICAL INSTALLATION ONLY"});
   assert(a.trains?.length===3&&a.trains.every(t=>t[2]===0));
   assert(a.shaft?.id==="m02.ridge-tide.loaded"&&a.shaft.noPublicRouting&&a.shaft.closedPort==="m02.ridge-link.run.end"&&
     a.shaft.externalCap.id==="m02.ridge-link.saddle.limit"&&a.shaft.externalCap.hit>0&&a.shaft.externalCap.hit<1);
   if(a.q)assert(a.q.receiver&&a.q.shaft===null&&a.q.same&&a.q.hold===""&&a.q.point==="through");
   else {
     const r=a.yard.receiver;assert(r.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!r.donorMounted);
     assert(!a.yard.routeGrant&&!a.yard.occupiedAvatar&&!a.yard.dock.open);
   }
 };
 const distance=(a,b)=>Math.hypot(...a.map((x,j)=>x-b[j]));
 const horizontal=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
 const vec=p=>[p.x,p.y,p.z];
 const save=async (label)=>{
   const {legacy,candidate,parking}=await page.evaluate(({keys,slot})=>({
    legacy:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),candidate:JSON.parse(localStorage.getItem(slot)),
    parking:localStorage.getItem("windstars.m02-unified-yard.park.v1")
   }),{keys:Object.keys(old),slot});
   assert.deepEqual(legacy,old);assert.equal(parking,null);
   assert.equal(candidate.saveSchemaVersion,2);assert(candidate.position);
   assert.deepEqual(candidate.stars,fresh?[]:fixture.stars);
   assert.deepEqual(candidate.visits.filter(s=>s.startsWith("windstars.test.")),fresh?[]:fixture.visits);
   mark(label,{unchanged:Object.keys(legacy).length,stars:candidate.stars.length,
     visitKept:!fresh&&candidate.visits.includes("windstars.test.unmodified"),parked:false,
     positionSHA:hash(JSON.stringify(candidate.position))});
   return candidate.position;
 };
 const initial=await boot();inspect(initial);
 const playerId="m02.ridge-tide.exchange.car.passenger";
 assert(!initial.q&&initial.hidden&&!initial.display&&!initial.yard.grounded);
 assert.equal(initial.yard.passenger.id,playerId);assert(!initial.yard.mine.moving);
 assert(!initial.p0.fallback&&initial.p0.active<7784);
 const station=initial.yard.originalStation,away=horizontal(initial.player,station);
 assert(away>12);
 assert.equal(await btn("passenger").isVisible(),false);
 const sw=await page.evaluate(async()=>({controlled:!!navigator.serviceWorker?.controller,
  registered:(await navigator.serviceWorker?.getRegistrations())?.length??0}));
 assert(!sw.controlled&&!sw.registered);
 mark("world-ready",{owners:initial.p0,station,away,position:initial.player,hidden:initial.hidden,sw,forge:initial.forge,
  cap:initial.shaft.externalCap,closedPort:initial.shaft.closedPort,stock:initial.trains,mine:initial.yard.mine.id,coach:playerId});
 const original=await save("candidate-initial");
 assert.equal(initial.p0.vehicles,5);
 if(fresh){
   assert(horizontal(initial.player,[0,0,115])<.05);
   const joy=page.locator("#stick"),b=await joy.boundingBox();assert(b&&b.width>50);
   const x=b.x+b.width*(.5+.355*.56),y=b.y+b.height/2;
   assert(await joy.evaluate((e,p)=>e.contains(document.elementFromPoint(p.x,p.y)),{x,y}));
   await touch("Start",x,y);
   let moving;
   try{moving=await wait("meadow stick",a=>horizontal(a.player,initial.player)>.33,160000);}
   finally{await touch("End")}
   const stopped=await wait("meadow ground",a=>a.p0.steps>moving.p0.steps+20&&a.ground&&a.anim==="idle",240000);
   inspect(stopped);assert(!stopped.busy&&stopped.hidden&&!stopped.q&&!stopped.yard.grounded);
   const inputs=await page.evaluate(()=>window.coachInputs);
   assert(inputs.some(e=>e.control==="stick"&&e.kind==="pointerdown"&&e.trusted));
   mark("free-meadow",{movedM:horizontal(stopped.player,initial.player),position:stopped.player,
     active:stopped.p0.active,stationHidden:stopped.hidden,steps:stopped.p0.steps,inputs});
 }else{
   const {route}=survey,{anchor:foot,approach,gate,outer}=route;
   assert.deepEqual(route.origin,station);assert(horizontal(approach,initial.player)<.05);
   assert.equal(original.yaw,route.yaw);
   const f=[-outer[0],-outer[2]],r=[-f[1],f[0]];
   const along=(player,d)=>(player[0]-foot[0])*d[0]+(player[2]-foot[2])*d[1];
   const at=a=>[along(a.player,r),along(a.player,f)];
   async function walk(axis,goal,range=.11){
     for(let i=0;i<6;i++){
       const a=await state(),x=at(a)[axis],delta=goal-x;
       if(Math.abs(delta)<=range&&a.ground)return a;
       const b=await page.locator("#stick").boundingBox();assert(b);
       const radius=Math.min(b.width*.355*.8,Math.max(b.width*.355*.22,7.4+Math.abs(delta)*6));
       const dir=Math.sign(delta),shift=dir*radius;
       const p={x:b.x+b.width/2+(axis?0:shift),y:b.y+b.height/2-(axis?shift:0)};
       assert(await page.locator("#stick").evaluate((e,p)=>e.contains(document.elementFromPoint(p.x,p.y)),p));
       const offset=Math.min(Math.abs(delta)*.25,.010*(radius-5));
       const diag={axis:axis?f:r,foot,dir,end:goal-dir*offset,t0:a.p0.steps};
       await touch("Start",p.x,p.y);
       try{
         const h=await page.waitForFunction(({axis,foot,dir,end,t0})=>{
           const c=document.querySelector("#world"),p=c.c03ReadOnly.p;
           const val=(p[0]-foot[0])*axis[0]+(p[2]-foot[2])*axis[1];
           return !!JSON.parse(c.dataset.m02Coach??"null")?.hold||c.__p0SealedRead().steps-t0>355||(val-end)*dir>=0;
         },diag,{polling:"raf",timeout:1200000});await h.dispose();
       }finally{await touch("End")}
       const t=(await state()).p0.steps;
       const rest=await wait("foot rest",q=>q.p0.steps>=t+18&&q.ground,420000);
       console.log("walk",axis,goal,at(rest),rest.p0.steps);
       if(Math.abs(at(rest)[axis]-x)<.001&&Math.abs(delta)>.22)throw Error("walk blocked "+JSON.stringify({axis,goal,p:rest.player}));
     }
     const final=await state();assert(Math.abs(at(final)[axis]-goal)<=range,JSON.stringify({axis,goal,p:final.player,at:at(final)}));
     return final;
   }
   assert(Math.abs(at(initial)[0]-along(gate,r))<.05);
   await walk(1,-4.1,.15);
   // Uneven hillside can slide the capsule sideways. Re-align with the original ramp.
   const outside=await walk(0,along(gate,r),.125);
   assert(!outside.yard.grounded&&!outside.q&&await btn("passenger").isDisabled());
   mark("outside-ramp",{p:outside.player,deck:outside.yard.grounded,disabled:true,steps:outside.p0.steps});
   await walk(1,0,.095);
   await walk(0,0,.082);
   const choose=await walk(1,0,.09);inspect(choose);
   assert(choose.yard.grounded&&!choose.hidden&&!choose.q&&await btn("call").isEnabled()&&await btn("passenger").isEnabled());
   const miner=await hit("call"),passenger=await hit("passenger");
   mark("original-deck",{p:choose.player,stock:choose.trains,passenger,miner,offset:at(choose),steps:choose.p0.steps});
   const before=await page.evaluate(()=>window.coachInputs);
   assert(before.filter(e=>e.control==="stick"&&e.kind==="pointerdown"&&e.trusted).length>=3);
   await tap("passenger");
   const base=await wait("coach selected",a=>a.q?.phase==="calling"&&a.q.v>.1);
   inspect(base);assert.equal(base.q.id,playerId);assert(base.q.deck&&base.q.ground&&!base.q.door&&base.q.seat.capsule);
   assert.deepEqual(base.trains,initial.trains);
   assert.equal(await page.locator("#m02-unified-yard-controls").count(),1);
   assert.equal(await btn("passenger").count(),0);
   assert((await page.evaluate(()=>window.coachInputs)).some(e=>e.kind==="click"&&e.control==="passenger"&&e.trusted));
   mark("empty-approach",{s:base.q.s,phase:base.q.phase,id:base.q.id,steps:base.p0.steps,handles:base.q.handles.length});
   if(mode==="brake"){
 const approach=await wait("abortable",a=>a.q.phase==="calling"&&a.q.v>.45);
 await tap("stop");
 const held=await wait("manual stop",a=>a.q.phase==="hold"&&a.q.v===0,300000,"user-stop");
 assert(held.q.hold==="user-stop"&&held.q.legs===0&&held.q.s>=approach.q.s&&held.q.s<18.739);
 assert(held.q.same&&held.q.receiver&&held.q.shaft===null&&held.q.deck&&!held.q.door&&held.q.ground);
 assert.deepEqual(held.buttons.map(x=>x[0]),["restart"]);
 const still=await wait("stays stopped",a=>a.q.tick>=held.q.tick+24,300000,"user-stop");
 assert.deepEqual(still.q.body,held.q.body);
 assert.deepEqual(still.q.mine,base.q.mine);
 await save("stopped-safe");
 const {clicks,onStop,next}=await page.evaluate(()=>{
   const clicks=window.coachInputs.filter(e=>e.kind==="click"),t=clicks.find(e=>e.control==="stop")?.tick;
   return {clicks,onStop:window.coachSamples.find(q=>q.tick===t),next:window.coachSamples.find(q=>q.tick===t+1)};
 });
 assert(clicks.every(e=>e.trusted)&&clicks.some(e=>e.control==="stop"));
 assert(onStop.v>0&&onStop.phase==="calling"&&next.hold==="user-stop"&&!next.door);
 assert.deepEqual(next.handles,onStop.handles);
 assert(distance(vec(next.body),vec(onStop.body))<.07);
 mark("emergency-holds",{hold:held.q.hold,speedBefore:onStop.v,speedAfter:still.q.v,legs:held.q.legs,
    clickTick:onStop.tick,nextTick:next.tick,firstHoldSpeed:next.v,firstHoldStepM:distance(vec(next.body),vec(onStop.body)),
    s:still.q.s,door:still.q.door,buttons:still.buttons,stillTicks:still.q.tick-held.q.tick,clicks});
   await Promise.all([page.waitForEvent("domcontentloaded",{timeout:760000}),tap("restart")]);
   const restart=await ready();inspect(restart);
   assert(!restart.q&&!restart.yard.mine.moving&&!restart.yard.dock.open&&restart.yard.passenger.id===playerId);
   assert.deepEqual(restart.trains,initial.trains);assert.equal(page.url(),entry);
   assert(horizontal(restart.player,station)<14&&horizontal(restart.player,[0,0,115])>200);
   mark("reset-control",{idle:true,p:restart.player,service:restart.yard.passenger.id,
     sameStock:JSON.stringify(restart.yard.passenger)===JSON.stringify(initial.yard.passenger),chooser:!restart.hidden});
   assert.deepEqual(restart.yard.passenger,initial.yard.passenger);
   await save("after-restart");
   }else{
 const brief=(a)=>{
   inspect(a);
   assert.deepEqual(a.trains.map(t=>t.slice(0,3)),base.trains.map(t=>t.slice(0,3)));assert.deepEqual(a.q.mine,base.q.mine);
   const {phase,tick,berth,s,v,legs,xyz,body,seat,ground,deck,lock,fixed,door,player,coachFloor,blocked}=a.q;
   return {phase,tick,berth,s,v,legs,body,seat,ground,deck,lock,fixed,door,player,coachFloor,blocked,queued:a.q.queued,action:a.q.action,
    active:a.p0.active,fallback:a.p0.fallback,steps:a.p0.steps,text:a.text,buttons:a.buttons};
 };
 const dock=await wait("coach parked",a=>a.q.phase==="docked"&&a.q.legs===1);
 assert(dock.q.s>18&&dock.q.s<19.3&&dock.q.v===0&&dock.q.brake==="brake"&&dock.q.berth==="platform");
 mark("docked",brief(dock));
 await tap("deploy");
 const opened=await wait("open door",a=>a.q.door&&a.q.fixed);
 if(opened.p0.fallback)assert.equal(opened.p0.active,7784);
 mark("step-down",{owners:opened.p0,...brief(opened),edge:opened.q.edge,sill:opened.q.sill,stand:opened.q.stand});

 const {sill,edge}=opened.q;
 assert(horizontal(opened.q.foot,foot)<.001);
 assert(along(sill,f)>along(edge,f)&&Math.abs(along(sill,r))<.01);
 const target=at({player:opened.q.stand});
 assert(opened.text.includes("摇杆")&&!await btn("sit").isEnabled());
 await checkPanel("boarding");
 const entered=await walk(1,target[1],.15);assert(entered.q.coachFloor&&entered.q.ground&&entered.q.seat.capsule);
 mark("walked-in",brief(entered));
 await tap("retract");
 const reject=await wait("retraction refused",a=>a.q.blocked===1);
 assert(reject.q.door&&reject.q.fixed&&reject.q.coachFloor);
 mark("retract-blocked",brief(reject));
 assert(await btn("sit").isDisabled());
 const seatSide=await walk(0,target[0],.16);
 assert(seatSide.q.coachFloor&&await btn("sit").isEnabled());mark("at-window",brief(seatSide));
 await tap("sit");
 const sat=await wait("occupy",a=>a.q.seat.phase==="seated"&&a.buttons.some(([k,h])=>k==="vista"&&!h));
 assert(!sat.q.seat.capsule&&sat.q.seat.revision===1&&sat.q.fixed);
 mark("seated",brief(sat));await checkPanel("seated");await shot("window");
 // Exercise the production C03 guard with real keyboard events and no state injection.
 const codes=["KeyE","KeyQ","KeyZ","KeyR","Space","KeyX"];
 for(const key of codes)await page.keyboard.press(key);
 const quiet=await wait("passenger owns commands",a=>a.q.tick>=sat.q.tick+12&&a.q.seat.phase==="seated");
 assert(!quiet.q.queued&&!quiet.q.charge);
 mark("command-guard",{...brief(quiet),codes});
 await save("seated-copy");
 await tap("vista");
 const vista=await wait("vista",a=>a.buttons.some(([k,h,t])=>k==="vista"&&!h&&t==="返回车内"),180000);
 mark("outside-view",brief(vista));
 if(mode==="ride"){
 await tap("depart");
 const out1=await wait("outbound",a=>a.q.phase==="outbound"&&a.q.v>.2);
 assert(out1.q.lock&&!out1.q.door&&!out1.q.fixed);
 assert(await btn("stand").isDisabled()&&await btn("retract").isDisabled()&&await btn("return").isDisabled());
 mark("moving-with-rider",brief(out1));
 await save("underway");
 const east=await wait("east-end",a=>a.q.phase==="east");
 assert(east.q.v===0&&east.q.brake==="brake"&&east.q.berth==="surface"&&east.q.legs===2&&east.q.lock);
 assert(await btn("stand").isDisabled()&&await btn("retract").isDisabled()&&await btn("deploy").isDisabled());
 mark("no-exit-at-east",brief(east));
 await checkPanel("east");
 if(east.buttons.some(([k,h,t])=>k==="vista"&&!h&&t==="返回车内"))await tap("vista");
 const inside=await wait("inside view",a=>a.buttons.some(([k,h,t])=>k==="vista"&&!h&&t==="观景模式"));
 mark("back-inside",brief(inside));
 await tap("return");
 const back=await wait("inbound",a=>a.q.phase==="inbound"&&a.q.v>.2);
 mark("rider-return",brief(back));
 const home=await wait("station",a=>a.q.phase==="docked"&&a.q.legs===3&&a.q.fixed&&a.q.door);
 assert(home.q.v===0&&home.q.brake==="brake"&&!home.q.lock&&home.q.seat.phase==="seated");
 mark("reopened-at-platform",brief(home));
 }else{
   await tap("vista");
   const inside=await wait("station view",a=>a.buttons.some(([k,h,t])=>k==="vista"&&!h&&t==="观景模式"));
   mark("inside-again",brief(inside));
 }
 for(const key of codes)await page.keyboard.press(key);
 await page.keyboard.down("KeyW");
 await tap("stand");const up=await wait("stand",a=>a.q.seat.phase==="walk"&&a.q.ground&&a.q.coachFloor);
 assert(up.q.seat.capsule&&up.q.seat.revision===2);mark("up",brief(up));
 const settled=await wait("no stand-up burst",a=>a.q.tick>=up.q.tick+42);
 await page.keyboard.up("KeyW");
 const drift=await page.evaluate(()=>{
   const traces=window.coachSamples;
   const k=traces.findIndex(q=>q.seat.revision===2&&q.seat.phase==="walk");
   const first=traces[k],end=traces[k+40],span=traces.slice(k,k+41);
   const dist=q=>Math.hypot(q.player[0]-first.player[0],q.player[2]-first.player[2]);
   return {from:first.tick,to:end.tick,movedM:dist(end),maxM:Math.max(...span.map(dist)),
     actions:[...new Set(span.map(q=>q.action))],maxQueue:Math.max(...span.map(q=>q.queued)),
     seatedQueue:Math.max(...traces.filter(q=>q.seat.phase==="seated").map(q=>q.queued))};
 });
 mark("stand-40",drift);
 assert(drift.maxM<.005&&!drift.maxQueue&&!drift.seatedQueue&&!drift.actions.includes("lunge"));
 assert(settled.q.coachFloor&&settled.q.seat.capsule&&settled.q.ground);
 const centered=await walk(0,0,.085);
 mark("lined-up-to-leave",brief(centered));
 // Feet are back on dry deck but the avatar capsule still occupies the physical plate pocket.
 const edgeM=at({player:edge})[1];
 const caught=await walk(1,edgeM-.17,.084);
 assert(caught.q.deck&&caught.q.ground&&!caught.q.coachFloor&&caught.q.door);
 await tap("retract");
 const jammed=await wait("plate occupancy",a=>a.q.blocked===2||!a.q.door,240000);
 mark("plate-rejected",{...brief(jammed),offsetM:edgeM-at(jammed.q)[1]});
 assert(jammed.q.door&&jammed.q.fixed&&jammed.q.blocked===2&&jammed.q.deck);
 const off=await walk(1,edgeM-.92,.12);assert(off.q.deck&&off.q.ground&&!off.q.coachFloor);
 await tap("retract");
 const closed=await wait("walked-off",a=>!a.q.door&&!a.q.fixed&&a.q.deck,180000);
 mark("dry-platform",{...brief(closed),offsetM:edgeM-at(closed.q)[1]});await checkPanel("off");
 await tap("deploy");const again=await wait("same coach",a=>a.q.door&&a.q.fixed);
 assert.deepEqual(again.q.handles,dock.q.handles);assert.deepEqual(again.q.body,closed.q.body);
 mark("same-coach-reopened",brief(again));
 const secondEntry=await walk(1,target[1],.13);
 assert(secondEntry.q.coachFloor&&secondEntry.q.same&&secondEntry.q.fixed);
 mark("walked-back-same-car",brief(secondEntry));
 await walk(1,edgeM-.92,.12);
 await tap("retract");await wait("closed again",a=>!a.q.door&&!a.q.fixed&&a.q.deck,180000);
 const trip=await page.evaluate(()=>({rows:window.coachSamples,inputs:window.coachInputs}));
 const {rows,inputs}=trip;
 writeFileSync(join(out,"trace.json.gz"),gzipSync(JSON.stringify(trip)),{mode:0o600});
 const controls=inputs.filter(e=>e.kind==="click").map(e=>e.control).filter(x=>x!=="stick");
 for(const key of ["passenger","deploy","retract","sit","vista","stand",...(mode==="ride"?["depart","return"]:[])])
   assert(controls.includes(key),"missing trusted real button activation: "+key);
 assert(inputs.filter(e=>e.kind==="pointerdown"&&e.control==="stick").length>=4);
 assert(rows.length>(mode==="ride"?2500:680)&&inputs.length>12&&inputs.every(e=>e.trusted));
 for(const key of codes)assert(inputs.filter(e=>e.kind==="keydown"&&e.key===key).length>=2);
 assert(rows.every(q=>!q.donor&&q.receiver));

 let bodyStep=0,footStep=0,walkM=0,lockedSteps=0,movingSteps=0;
 const marks={};
 for(const [k,q] of rows.entries()){
   assert.equal(q.id,base.q.id);assert(q.receiver&&q.shaft===null&&q.same&&!q.hold&&!q.travel.lastFault);
   assert.deepEqual(q.handles,base.q.handles);assert.deepEqual(q.mine,base.q.mine);
   assert.equal(q.point,"through");assert(q.v>=0&&q.v<(q.phase==="calling"?2.400001:1.32));
   if(q.door)assert(q.v===0&&q.fixed&&q.phase==="docked");
   if(q.phase==="outbound"||q.phase==="inbound"||q.phase==="east"){
     assert(q.lock&&!q.door&&!q.seat.capsule&&q.seat.phase==="seated"&&q.seat.revision===1);
     lockedSteps++;
   }
   if(q.phase==="calling")assert(q.deck&&q.ground&&q.seat.capsule&&q.seat.phase==="walk");
   if(q.v>0){movingSteps++;assert(!q.door&&!q.fixed&&q.point==="through");}
   const item=marks[q.phase]??={ticks:0,peak:0,travelM:0};
   item.ticks++;item.peak=Math.max(item.peak,q.v);
   if(k===0)continue;
   const z=rows[k-1];
   assert.equal(q.tick,z.tick+1,"lost fixed sample "+z.tick);
   const d=q.s-z.s,body=distance(vec(q.body),vec(z.body)),foot=distance(q.player,z.player);
   assert(d>=0&&d<=.041&&body<=.07&&foot<=.11,JSON.stringify({t:q.tick,d,body,foot}));
   const phase=["calling","outbound","inbound"].includes(z.phase)?z.phase:q.phase;
   marks[phase].travelM+=d;bodyStep=Math.max(bodyStep,body);footStep=Math.max(footStep,foot);
   if(q.seat.phase==="walk"&&z.seat.phase==="walk")walkM+=foot;
 }
 assert(rows[0].tick>1&&rows[0].s<.001&&rows[0].phase==="calling","begin at actual selector tick");
 assert.equal(closed.q.legs,mode==="ride"?3:1);assert.equal(closed.q.blocked,2);
 assert(distance(vec(dock.q.body),vec(closed.q.body))<.004);
 if(mode==="ride"){
 assert(movingSteps>2200&&lockedSteps>1600&&bodyStep>.01&&walkM>4.8);
 for(const k of ["calling","outbound","inbound"])assert(Math.abs(marks[k].travelM-dock.q.s)<.001);
 assert(Math.abs(closed.q.travel.totalM-3*dock.q.s)<.001&&Math.abs(closed.q.s-closed.q.travel.totalM)<1e-6);
 assert(closed.q.peakGap<.001&&closed.q.travel.maxRemapM<.002&&closed.q.travel.maxStepM<=.07);
 assert(distance(vec(rows[0].body),vec(rows.find(r=>r.phase==="east").body))<.004);
 assert(closed.q.travel.headChecks>1000&&closed.q.travel.shapeChecks>500);
 }else{
   assert(movingSteps>620&&!lockedSteps&&Math.abs(marks.calling.travelM-dock.q.s)<.001);
   assert(!marks.east&&!marks.outbound&&!marks.inbound&&closed.q.travel.maxStepM<.07);
 }
 mark("continuous-fixed-steps",{from:rows[0].tick,to:rows.at(-1).tick,count:rows.length,sha256:hash(JSON.stringify(rows)),
   bodyStep,footStep,walkM,lockedSteps,movingSteps,marks,loadedM:(marks.outbound?.travelM??0)+(marks.inbound?.travelM??0),travel:closed.q.travel,peakGap:closed.q.peakGap,
   handleVectorUnchanged:true,inputs});
 // Walk back into the main world. A normal autosave must override the transient safe reload target.
 await walk(0,along(gate,r),.115);
 await walk(1,-4.1,.15);
 await walk(1,-12.8,.185);
 const exit=await walk(0,along(approach,r),.17);
 assert(exit.hidden&&!exit.display&&exit.ground&&!exit.busy&&!exit.q.door&&horizontal(exit.player,approach)<.45);
 inspect(exit);
 mark("outside-again",{steps:exit.p0.steps,p:exit.player,away:horizontal(exit.player,station),hidden:exit.hidden});
 const last=await wait("normal world autosave",a=>a.p0.steps>=exit.p0.steps+248&&a.anim==="idle");
 const endPosition=await save("world-save");
 assert(horizontal(endPosition.xyz,fixture.position.xyz)<.55&&endPosition.region===fixture.position.region);
 await page.reload({waitUntil:"domcontentloaded",timeout:760000});
 const restored=await ready();inspect(restored);
 assert(!restored.q&&restored.hidden&&!restored.yard.grounded&&horizontal(restored.player,last.player)<.08);
 assert.deepEqual(restored.yard.passenger,initial.yard.passenger);
 assert.deepEqual(restored.trains,initial.trains);await save("world-reloaded");
 mark("outside-restored",{p:restored.player,offsetM:horizontal(restored.player,last.player),yardHidden:true});
   }
 }
 assert.deepEqual(record.errors,[]);
 const loaded=[...seen].filter(k=>/\/assets\/(sealed-cells|m02-forge-cold-cohort\.local)-/.test(k));
 assert(loaded.length===1&&loaded[0].includes("sealed-cells")&&seen.has("/liora.glb"));
 record.network={localFiles:seen.size,owner:loaded,external:0};
 record.status="PASS_R8_P55_WEB_"+mode.toUpperCase();
 mark("verified",{existingCandidateSlot:slot,legacyUnchanged:Object.keys(old).length,realUserSave:"NOT RUN"});
}catch(e){record.status="HOLD";mark("failed",{error:String(e.stack??e)});throw e;}
finally{await browser?.close();}
