import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync,lstatSync,readdirSync} from "node:fs";
import {gzipSync} from "node:zlib";
import {resolve,join} from "node:path";
import {serve,origin} from "./47-serve.mjs";
const [web,out]=process.argv.slice(2).map(x=>resolve(x));
const require=createRequire(resolve("package.json"));
const {chromium}=require("playwright");
mkdirSync(out,{mode:0o700});
const record={status:"HOLD",events:[],errors:[],warnings:[]};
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
const server=await serve(web);
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM??"/usr/bin/chromium",headless:true,args:[
  "--disable-dev-shm-usage","--disable-audio-output","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
  "--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows"]});
 const ctx=await browser.newContext({viewport:{width:880,height:480},isMobile:true,hasTouch:true,deviceScaleFactor:.35});
 record.browser=browser.version();record.viewport=[880,480,.35];
 record.host={graphics:"ANGLE SwiftShader",input:"CDP touch → native pointer/click",audio:"Chromium --disable-audio-output, playback NOT RUN",testMode:"unmodified game Web output"};
 record.server=hash(readFileSync(new URL("./47-serve.mjs",import.meta.url)));
 record.test=hash(readFileSync(new URL(import.meta.url)));
 const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
 page.setDefaultTimeout(480000);
 const {buildSync}=require("esbuild");
 const mod=buildSync({entryPoints:["src/core/save.ts"],bundle:true,format:"esm",platform:"node",write:false});
 const {migrate,SLOT,OLD,RESTORE,ORIGINAL}=await import("data:text/javascript;base64,"+Buffer.from(mod.outputFiles[0].contents).toString("base64"));
 const legacy={open:[0,1],found:[5,20]},fixture=migrate(legacy);
 fixture.visits=["windstars.test.unmodified"];
 // Give the existing profiles a different clock and inventory from the new service.
 fixture.clock.hour=10.35;fixture.clock.flow=false;
 const old={[OLD]:JSON.stringify(legacy),[SLOT]:JSON.stringify(fixture),
   [ORIGINAL]:JSON.stringify({open:[0],found:[5]}),[RESTORE]:JSON.stringify({...fixture,visits:[]}),
   ["windstars.u01-g-m02-unified-copy-v2."+SLOT]:JSON.stringify({...fixture,visits:["windstars.test.unified"]}),
   ["windstars.u01-g-copy-v2."+SLOT]:JSON.stringify({...fixture,visits:["windstars.test.previous"]}),
   ["windstars.u01-g-ridge-link-copy-v2."+SLOT]:JSON.stringify({...fixture,visits:["windstars.test.ridge"]}),
   "windstars.m02-unified-yard.park.v1":JSON.stringify({sentinel:"old-yard-do-not-import"})};
 const slot="windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.windstars.save.2";
 await ctx.addInitScript(({old,origin})=>{
   if(location.origin!==origin||sessionStorage.getItem("coach-once"))return;
   for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);
   sessionStorage.setItem("coach-once","1");
 },{old,origin});
 const fault=m=>{record.errors.push(String(m));console.error("fault",String(m));};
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
       const el=e.target.closest?.("[data-yard],#stick,#world,button");
       if(!el)return;
       inputs.push({kind,key:e.code,control:el.dataset.yard??el.id,tick:last,trusted:e.isTrusted});
     },true);
   }
 });
 const state=()=>page.evaluate(()=>{
   const d=document.querySelector("#world")?.dataset;
   const q=JSON.parse(d?.m02Coach??"null"),u=document.querySelector("#m02-unified-yard-controls");
   return {q,ready:document.body.dataset.ready,msg:document.querySelector("#loading")?.textContent,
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
     if(Date.now()-t>15000){t=Date.now();console.log(label,a.q?.tick,a.q?.phase,a.q?.v,a.q?.s,a.msg);}
     await pause(80);
   }
 };
 const boot=async()=>{
   await page.goto(origin+"/",{waitUntil:"domcontentloaded",timeout:720000});
   return await wait("boot",a=>a.ready==="1"&&a.q?.deck);
 };
 const shot=async name=>{
   try{
     const png=await page.screenshot({path:join(out,name+".png"),scale:"css",timeout:240000});
     mark("screen",{name,sha256:hash(png),pixels:[png.readUInt32BE(16),png.readUInt32BE(20)]});
   }catch(e){mark("screen-unavailable",{name,reason:String(e.message).split("\n")[0]});}
 };
 const btn=n=>page.locator('[data-yard="'+n+'"]');
 const touch=async (type,x=0,y=0)=>cdp.send("Input.dispatchTouchEvent",{type:"touch"+type,touchPoints:type==="End"?[]:[{x,y,id:7}]});
 const tap=async n=>{
   const b=btn(n),r=await b.boundingBox();assert(r&&r.height>=44&&await b.isEnabled(),n+" unavailable");
   const x=r.x+r.width/2,y=r.y+r.height/2;
   assert(await b.evaluate((e,p)=>document.elementFromPoint(p.x,p.y)===e,{x,y}),"blocked "+n);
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
   assert.deepEqual(a.forge,{metres:1040.450733282509,regions:10,parts:52211,endBuffers:2,routable:false,owners:3,scope:"PHYSICAL INSTALLATION ONLY"});
   assert(a.trains?.length===3&&a.trains.every(t=>t[2]===0));
   assert(a.shaft?.id==="m02.ridge-tide.loaded"&&a.shaft.noPublicRouting&&a.shaft.closedPort==="m02.ridge-link.run.end"&&
     a.shaft.externalCap.id==="m02.ridge-link.saddle.limit"&&a.shaft.externalCap.hit>0&&a.shaft.externalCap.hit<1);
   assert(a.q.receiver&&a.q.shaft===null&&a.q.same&&a.q.hold===""&&a.q.point==="through");
 };
 const base=await boot();inspect(base);
 const brief=(a)=>{
   inspect(a);
   assert.deepEqual(a.trains.map(t=>t.slice(0,3)),base.trains.map(t=>t.slice(0,3)));assert.deepEqual(a.q.mine,base.q.mine);
   const {phase,tick,berth,s,v,legs,xyz,body,seat,ground,deck,lock,fixed,door,player,coachFloor,blocked}=a.q;
   return {phase,tick,berth,s,v,legs,xyz,body,seat,ground,deck,lock,fixed,door,player,coachFloor,blocked,text:a.text,buttons:a.buttons};
 };
 const save=async (label)=>{
   const {legacy,candidate}=await page.evaluate(({keys,slot})=>({
    legacy:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),candidate:JSON.parse(localStorage.getItem(slot))
   }),{keys:Object.keys(old),slot});
   assert.deepEqual(legacy,old);
   assert.equal(candidate.saveSchemaVersion,2);assert(candidate.position);
   assert.deepEqual(candidate.stars,[]);assert.deepEqual(candidate.visits.filter(s=>s.startsWith("windstars.test.")),[]);
   mark(label,{keys:Object.fromEntries(Object.entries(old).map(([k,v])=>[k,hash(v)])),position:candidate.position});
   return candidate.position;
 };
 assert.equal(base.q.id,"m02.ridge-tide.exchange.car.passenger");assert(base.q.deck&&base.q.ground&&base.q.s===0&&base.q.v===0);
 assert.equal(base.q.berth,"surface");assert(!base.q.door&&base.q.seat.capsule);
 mark("ready",{...brief(base),id:base.q.id,handles:base.q.handles,forge:base.forge,stock:base.trains,
    mine:base.q.mine,cap:base.shaft.externalCap,closedPort:base.shaft.closedPort});
 const original=await save("isolated-first-boot");
 assert.equal(Object.keys(old).length,8);
 assert(!base.q.coachFloor&&base.buttons.length===1&&base.buttons[0][0]==="call");
 await tap("call");
 const firstRun=await wait("empty arrival",a=>a.q.phase==="calling"&&a.q.v>.1);
 mark("empty-approach",brief(firstRun));assert(!firstRun.q.door&&firstRun.q.deck);
 const dock=await wait("coach parked",a=>a.q.phase==="docked"&&a.q.legs===1);
 assert(dock.q.s>18&&dock.q.s<19.3&&dock.q.v===0&&dock.q.brake==="brake"&&dock.q.berth==="platform");
 mark("docked",brief(dock));
 await tap("deploy");
 const opened=await wait("open door",a=>a.q.door&&a.q.fixed);
 mark("step-down",{...brief(opened),edge:opened.q.edge,sill:opened.q.sill,stand:opened.q.stand});
 // All movement below uses the native virtual joystick. Resolve touch axes
 // from the first station view, never by writing world or character fields.
 const {foot,sill,edge}=opened.q;
 const n=[sill[0]-edge[0],sill[2]-edge[2]],l=Math.hypot(...n),f=[n[0]/l,n[1]/l],r=[-f[1],f[0]];
 const along=(q,d)=>(q.player[0]-foot[0])*d[0]+(q.player[2]-foot[2])*d[1];
 const at=(q)=>[along(q,r),along(q,f)];
 async function walk(axis,goal,range=.11){
   for(let i=0;i<5;i++){
     const a=await state(),x=at(a.q)[axis],delta=goal-x;
     if(Math.abs(delta)<=range)return a;
     const b=await page.locator("#stick").boundingBox();assert(b);
     const radius=Math.min(21,Math.max(8.2,7.2+Math.abs(delta)*6));
     const dir=Math.sign(delta),shift=dir*radius;
     const p={x:b.x+b.width/2+(axis?0:shift),y:b.y+b.height/2-(axis?shift:0)};
     assert(await page.locator("#stick").evaluate((e,p)=>e.contains(document.elementFromPoint(p.x,p.y)),p));
     const offset=Math.min(Math.abs(delta)*.25,.011*(radius-5));
     const diag={axis:axis?f:r,foot,dir,end:goal-dir*offset,t0:a.q.tick};
     await touch("Start",p.x,p.y);
     try{
       await page.waitForFunction(({axis,foot,dir,end,t0})=>{
         const q=JSON.parse(document.querySelector("#world").dataset.m02Coach);
         const val=(q.player[0]-foot[0])*axis[0]+(q.player[2]-foot[2])*axis[1];
         return !!q.hold||q.tick-t0>350||(val-end)*dir>=0;
       },diag,{polling:"raf",timeout:1200000});
     }finally{await touch("End");}
     const t=(await state()).q.tick;
     const b1=await wait("foot rest",q=>q.q.tick>=t+18&&q.q.ground,420000);
     console.log("walk",axis,goal,at(b1.q),b1.q.tick);
   }
   const final=await state();assert(Math.abs(at(final.q)[axis]-goal)<=range,JSON.stringify({axis,goal,q:final.q,at:at(final.q)}));
   return final;
 }
 const target=at({player:opened.q.stand});
 assert(opened.text.includes("↑")&&!await btn("sit").isEnabled());
 await checkPanel("boarding");await shot("boarding");
 await page.setViewportSize({width:640,height:360});await checkPanel("compact");
 await page.setViewportSize({width:390,height:844});await checkPanel("portrait");
 await page.setViewportSize({width:880,height:480});await checkPanel("resumed");
 const entered=await walk(1,target[1],.15);assert(entered.q.coachFloor&&entered.q.ground&&entered.q.seat.capsule);
 mark("walked-in",brief(entered));
 await tap("retract");
 const reject=await wait("retraction refused",a=>a.q.blocked===1);
 assert(reject.q.door&&reject.q.fixed&&reject.q.coachFloor);
 mark("retract-blocked",brief(reject));
 assert(entered.text.includes("→")&&await btn("sit").isDisabled());
 const seatSide=await walk(0,target[0],.16);
 assert(seatSide.q.coachFloor&&await btn("sit").isEnabled());mark("at-window",brief(seatSide));
 await tap("sit");
 const sat=await wait("occupy",a=>a.q.seat.phase==="seated"&&a.buttons.some(([k,h])=>k==="vista"&&!h));
 assert(!sat.q.seat.capsule&&sat.q.seat.revision===1&&sat.q.fixed);
 mark("seated",brief(sat));await checkPanel("seated");
 await tap("vista");
 const vista=await wait("vista",a=>a.buttons.some(([k,h,t])=>k==="vista"&&!h&&t==="返回车内"),180000);
 mark("outside-view",brief(vista));await tap("depart");
 const out1=await wait("outbound",a=>a.q.phase==="outbound"&&a.q.v>.2);
 assert(out1.q.lock&&!out1.q.door&&!out1.q.fixed);
 assert(await btn("stand").isDisabled()&&await btn("retract").isDisabled()&&await btn("return").isDisabled());
 mark("moving-with-rider",brief(out1));
 assert.deepEqual(await save("underway"),original);
 const east=await wait("east-end",a=>a.q.phase==="east");
 assert(east.q.v===0&&east.q.brake==="brake"&&east.q.berth==="surface"&&east.q.legs===2&&east.q.lock);
 assert(await btn("stand").isDisabled()&&await btn("retract").isDisabled()&&await btn("deploy").isDisabled());
 mark("no-exit-at-east",brief(east));
 await checkPanel("east");await shot("east");
 if(east.buttons.some(([k,h,t])=>k==="vista"&&!h&&t==="返回车内"))await tap("vista");
 const inside=await wait("inside view",a=>a.buttons.some(([k,h,t])=>k==="vista"&&!h&&t==="观景模式"));
 mark("back-inside",brief(inside));await shot("cabin");
 await tap("return");
 const back=await wait("inbound",a=>a.q.phase==="inbound"&&a.q.v>.2);
 mark("rider-return",brief(back));
 const home=await wait("station",a=>a.q.phase==="docked"&&a.q.legs===3&&a.q.fixed&&a.q.door);
 assert(home.q.v===0&&home.q.brake==="brake"&&!home.q.lock&&home.q.seat.phase==="seated");
 mark("reopened-at-platform",brief(home));
 await tap("stand");const up=await wait("stand",a=>a.q.seat.phase==="walk"&&a.q.ground&&a.q.coachFloor);
 assert(up.q.seat.capsule&&up.q.seat.revision===2);mark("up",brief(up));
 assert(up.text.includes("←"));
 const centered=await walk(0,0,.085);
 assert(centered.text.includes("↓"));mark("lined-up-to-leave",brief(centered));
 const off=await walk(1,.22,.18);assert(off.q.deck&&off.q.ground&&!off.q.coachFloor);
 await tap("retract");
 const closed=await wait("walked-off",a=>!a.q.door&&!a.q.fixed&&a.q.deck);
 mark("dry-platform",brief(closed));await checkPanel("off");
 const trip=await page.evaluate(()=>({rows:window.coachSamples,inputs:window.coachInputs}));
 const {rows,inputs}=trip;
 writeFileSync(join(out,"trace.json.gz"),gzipSync(JSON.stringify(trip)),{mode:0o600});
 const controls=inputs.filter(e=>e.kind==="click").map(e=>e.control).filter(x=>x!=="stick");
 for(const key of ["call","deploy","retract","sit","vista","depart","return","stand"])
   assert(controls.includes(key),"missing trusted real button activation: "+key);
 assert(inputs.filter(e=>e.kind==="pointerdown"&&e.control==="stick").length>=4);
 assert(rows.length>2500&&inputs.length>12&&inputs.every(e=>e.trusted));
 const distance=(a,b)=>Math.hypot(...a.map((x,j)=>x-b[j]));
 const vec=p=>[p.x,p.y,p.z];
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
   const phase=(q.phase==="east"&&z.phase==="outbound"||q.phase==="docked"&&z.phase==="inbound")?z.phase:q.phase;
   marks[phase].travelM+=d;bodyStep=Math.max(bodyStep,body);footStep=Math.max(footStep,foot);
   if(q.seat.phase==="walk"&&z.seat.phase==="walk")walkM+=foot;
 }
 assert.equal(rows[0].tick,1,"trace must start at the first game tick");
 assert.equal(closed.q.legs,3);assert.equal(closed.q.blocked,1);
 assert(movingSteps>2200&&lockedSteps>1600&&bodyStep>.01&&walkM>4.8);
 for(const k of ["calling","outbound","inbound"])assert(Math.abs(marks[k].travelM-dock.q.s)<.001);
 assert(Math.abs(closed.q.travel.totalM-3*dock.q.s)<.001&&Math.abs(closed.q.s-closed.q.travel.totalM)<1e-6);
 assert(closed.q.peakGap<.001&&closed.q.travel.maxRemapM<.002&&closed.q.travel.maxStepM<=.07);
 assert(distance(vec(dock.q.body),vec(closed.q.body))<.004&&distance(vec(base.q.body),vec(east.q.body))<.004);
 assert(closed.q.travel.headChecks>1000&&closed.q.travel.shapeChecks>500);
 mark("continuous-fixed-steps",{from:rows[0].tick,to:rows.at(-1).tick,count:rows.length,sha256:hash(JSON.stringify(rows)),
   bodyStep,footStep,walkM,lockedSteps,movingSteps,marks,travel:closed.q.travel,peakGap:closed.q.peakGap,
   handleVectorUnchanged:true,inputs});
 const last=await save("before-reload");assert.deepEqual(last,original);
 await page.reload({waitUntil:"domcontentloaded",timeout:760000});
 const cold=await wait("cold reload",a=>a.ready==="1"&&a.q?.deck&&a.q.ground);
 inspect(cold);
 assert(!cold.q.door&&cold.q.seat.phase==="walk"&&cold.q.seat.capsule&&cold.q.s===0&&cold.q.berth==="surface");
 assert(distance(cold.q.player,base.q.player)<.025);
 const reread=await save("after-reload");assert.deepEqual(reread,original);
 mark("reload-safe-at-deck",{position:cold.q.player,berth:cold.q.berth,seat:cold.q.seat});
 // A second start exercises only the new stop command. It must not complete
 // the approach, allow boarding or emit a half-travelled parked position.
 await tap("call");
 const approach=await wait("abortable",a=>a.q.phase==="calling"&&a.q.v>.45);
 await tap("stop");
 const held=await wait("manual stop",a=>a.q.phase==="hold"&&a.q.v===0,300000,"user-stop");
 assert(held.q.hold==="user-stop"&&held.q.legs===0&&held.q.s>=approach.q.s&&held.q.s<dock.q.s);
 assert(held.q.same&&held.q.receiver&&held.q.shaft===null&&held.q.deck&&!held.q.door&&held.q.ground);
 assert.deepEqual(held.buttons.map(x=>x[0]),["restart"]);
 const still=await wait("stays stopped",a=>a.q.tick>=held.q.tick+24,300000,"user-stop");
 assert.deepEqual(still.q.body,held.q.body);
 assert.deepEqual(still.q.mine,cold.q.mine);
 assert.deepEqual(await save("stopped-safe"),original);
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
 // The only exit from a held service is its visible restart control.
 // Observe a real document load rather than injecting any in-game state.
 await Promise.all([page.waitForEvent("domcontentloaded",{timeout:760000}),tap("restart")]);
 const restarted=await wait("reset control",a=>a.ready==="1"&&a.q?.deck&&a.q.ground);
 assert.equal(page.url(),origin+"/");
 assert(restarted.q.phase==="ready"&&!restarted.q.hold&&restarted.q.legs===0&&restarted.q.s===0&&restarted.q.v===0);
 assert(!restarted.q.door&&restarted.q.berth==="surface"&&restarted.q.seat.phase==="walk"&&restarted.q.seat.capsule);
 assert(distance(restarted.q.player,base.q.player)<.025&&distance(vec(restarted.q.body),vec(base.q.body))<.004);
 assert.deepEqual(restarted.buttons.map(x=>x.slice(0,2)),[["call",false]]);
 mark("new-station-after-stop",brief(restarted));
 assert.deepEqual(await save("restarted-safe"),original);
 assert.deepEqual(record.errors,[]);
 record.status="PASS_PRIVATE_R20_COACH_ROUNDTRIP";
 mark("verified",{isolatedSlot:slot,legacyUnchanged:Object.keys(old).length,realUserSave:"NOT RUN"});
}catch(e){record.status="HOLD";mark("failed",{error:String(e.stack??e)});throw e;}
finally{await browser?.close();server.close();}
