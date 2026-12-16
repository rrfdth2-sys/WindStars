/** Exact private production Web. A normal copy of a legacy save and only
 * genuine landscape touch after cold start. No Android claims. */
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdirSync,readFileSync as read,readdirSync,lstatSync,writeFileSync as write} from "node:fs";
import {join,extname} from "node:path";
const [web,out]=process.argv.slice(2);
assert(web&&out);
const json=f=>JSON.parse(read(f)),sha=b=>createHash("sha256").update(b).digest("hex");
const manifest=json(web+".receipt.json"),files=new Map(),west=json("studio/examples/m02/jade-west-return.geometry.json"),
 dock=west.construction.stops[0],bank=manifest.source.jadeBankConstruction;
const inspect=manifest.source.westProbe;
assert(bank&&bank.externalClosed);
const inventory=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),st=lstatSync(p);assert(!st.isSymbolicLink());
 if(!st.isFile())return [];
 const b=read(p);files.set(name,b);return [{name,bytes:b.length,sha256:sha(b)}];
});
assert.deepEqual(manifest.result,{files:inventory.length,bytes:inventory.reduce((a,f)=>a+f.bytes,0),sha256:sha(JSON.stringify(inventory))});
const ORIGIN="https://appassets.androidplatform.net",old="windstars.save.2",ordinary="windstars.u01-g-copy-v2."+old,
 previousBank="windstars.u01-g-jade-bank-next-copy-v2."+old,
 copy=inspect?.chain?.saddles?"windstars.u01-west-runoff-saddle-copy-v2."+old:inspect?.chain?.runoff?"windstars.u01-west-runoff-build-copy-v2."+old:inspect?.chain?.mode==="cut"?"windstars.u01-west-chain-build-copy-v2."+old:inspect?.pineTransplant?"windstars.u01-west-pine-inspect-copy-v2."+old:inspect?"windstars.u01-west-rev2-inspect-copy-v2."+old:previousBank;
const MIME={".html":"text/html",".js":"application/javascript",".css":"text/css",".json":"application/json",".glb":"model/gltf-binary",".png":"image/png",".wasm":"application/wasm",".ktx2":"image/ktx2"};
const spawn=[138.8344268798828,8.00416,200.28009],fixture={worldId:"windstars",saveSchemaVersion:2,
 unlocked:["windstars.base.site.meadow","windstars.base.site.mirror","windstars.base.site.jade"],
 stars:["windstars.base.star.006","windstars.base.star.021"],quests:[],items:[],visits:[],enabled:[],
 clock:{hour:10.35,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region:"windstars.base.network.jade-valley",layer:"L0",xyz:spawn,yaw:0}};
const source=JSON.stringify(fixture),legacy=JSON.stringify({...fixture,visits:["unchanged-g"]});
mkdirSync(out,{recursive:true,mode:0o700});
const witness={schema:"windstars.u01.jade-bank-next-web-touch.v1",result:"HOLD",manifest,android:"NOT RUN",signing:"NOT RUN",events:[],faults:[]};
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(witness,null,2)+"\n",{mode:0o600});
const log=(name,q)=>{witness.events.push({name,q});flush();console.log(name,JSON.stringify(q).slice(0,700));};
flush();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",args:[
 "--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
 "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const ctx=await browser.newContext({viewport:{width:720,height:405},deviceScaleFactor:.45,isMobile:true,hasTouch:true,serviceWorkers:"block"});
const audit=await ctx.newPage(),p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);
await ctx.route("**/*",route=>{
 const u=new URL(route.request().url()),path=u.pathname.slice(1);
 if(u.origin!==ORIGIN||route.request().method()!=="GET"||u.search||path.includes(".."))return route.abort();
 if(path==="fixture.html")return route.fulfill({contentType:"text/html",body:"<!doctype html><title>ordinary test save</title>"});
 if(path==="__windstars_installed_build.json")return route.fulfill({json:{versionName:"0.4.0",versionCode:26}});
 if(!files.has(path))return route.fulfill({status:404,body:""});
 return route.fulfill({body:files.get(path),contentType:MIME[extname(path)]??"application/octet-stream"});
});
const c=data=>p.locator('#m02-rail-controls [data-m02="'+data+'"]');
const event=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id:37,radiusX:6,radiusY:6,force:1}]});
const sleep=n=>new Promise(r=>setTimeout(r,n));
const state=()=>p.locator("#world").evaluate(x=>{
 const d=x.dataset,ary=k=>d[k]?.split(",").map(Number)??[];
 return {next:JSON.parse(d.m02JadeBankNext??"null"),refused:d.m02JadeBankExitRefused??null,phase:d.m02RidePhase,
  active:d.m02DualActive,owners:JSON.parse(d.m02DualTrains??"[]"),s:+d.m02RailS,v:+d.m02Speed,station:d.m02Station,
  p:ary("m02Player"),cart:ary("m02Cart"),board:d.m02CanBoard==="true",ground:d.m02Feet==="true",body:d.m02AvatarCollider==="true",
  blocker:d.m02Blocker,seam:ary("m02SeamWitness"),step:ary("m02RailMotion"),water:d.m02JadeReturnProtectedWater};
});
async function wait(eq,name,n=60000){
 const end=Date.now()+n;let q;
 while(Date.now()<end){q=await state();if(eq(q))return q;await sleep(125);}
 throw Error(name+": "+JSON.stringify(q));
}
async function walk(goal,tol=.24){
 const box=await p.locator("#stick").boundingBox();
 assert(box);const x=box.x+55,y=box.y+55;let down=false,q;const end=Date.now()+45000;
 try{while(Date.now()<end){
  q=await state();const dx=goal[0]-q.p[0],dz=goal[1]-q.p[2],d=Math.hypot(dx,dz);
  if(d<=tol)return q;
  const f=(d<.9?9:d<2.1?16:25)/d;await event(down?"touchMove":"touchStart",x+dx*f,y+dz*f);down=true;
  await sleep(d<2.1?115:155);
 }}finally{if(down)await event("touchEnd");}
 throw Error("old real stairs traversal failed: "+JSON.stringify(q));
}
async function drive(key,match,name,others){
 const box=await c(key).boundingBox();assert(box);const until=Date.now()+420000;
 await event("touchStart",box.x+box.width/2,box.y+box.height/2);
 let k=0,q;
 try{for(;Date.now()<until;){
   q=await state();assert.deepEqual(q.owners.filter(v=>v[0]!=="m02.jade-west-return"),others);
   assert.equal(q.active,"m02.jade-west-return");assert.equal(q.body,false);
   if(k++%90===0)log(name+" progress",q);
   if(q.blocker&&q.v===0&&q.blocker!=="m02.jade-bank.physical-buffer")throw Error("actual native obstruction "+JSON.stringify(q));
   if(match(q)){log(name,q);return q;}await sleep(135);
 }}finally{await event("touchEnd");}
 throw Error(name+" timed out "+JSON.stringify(q));
}
try{
 await audit.goto(ORIGIN+"/fixture.html");
 await audit.evaluate(({old,ordinary,source,legacy,previousBank,inspect})=>{localStorage.setItem(old,source);localStorage.setItem(ordinary,legacy);if(inspect)localStorage.setItem(previousBank,legacy);},{old,ordinary,source,legacy,previousBank,inspect});
 p.on("pageerror",e=>witness.faults.push(e.message));
 await p.goto(ORIGIN+"/index.html",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:150000});
 assert.equal(await p.evaluate(()=>document.body.dataset.ready),"1",await p.evaluate(()=>document.querySelector("#loading")?.textContent));
 const init=await wait(q=>q.ground&&q.body,"ordinary West bank load");
 log("existing West bank walking landing",init);
 assert(Math.hypot(...init.p.map((v,i)=>v-spawn[i]))<.05);
 assert.equal(init.water,"8b1d6f210044e50b3dde0d760ab8f803b54a84dc8e8ab0c0c712d799d07d1645");
 if(inspect?.chain){
    const native=await p.locator("#world").evaluate(w=>JSON.parse(w.dataset.m02WestColdChain??"null"));
    log("cold western whole-chain construction/stock control",native);
    const cut=inspect.chain.mode==="cut";
    assert(native&&native.mode===(cut?"cut":"baseline")&&native.trafficAuthorized===false&&native.restoredOrdinaryPose);
    assert(init.owners.length===5&&init.phase==="walk"&&init.v===0&&init.body);assert.equal(native.stops,cut?3:1);
    assert.equal(native.actualRenderRemoved,cut?134:0);assert.equal(native.actualNativeRemoved,cut?134:0);
    assert.equal(native.baselineNativeRays,cut?0:134);
    assert.equal(native.partsMounted>2000,cut);assert.equal(native.matchingTriangles,cut?390:0);
    assert(native.pine.parts.length>=3&&native.pine.duplicatesAtOldRoot===(cut?0:1));
    if(inspect.chain.runoff){
       const water=await p.locator("#world").evaluate(w=>JSON.parse(w.dataset.m02WestRunoff??"null"));
       log("real dry west drainage and original road, trees, S4, physical stops",water);
       assert(water?.count===333&&water.basins.length===2&&water.roleCounts["continuous-gravity-sleeve"]===2);
       assert(water.protectedStockWayAndS4Unchanged&&water.oldTreeAndStopsStillExact&&water.connectedS4===false&&water.routeGranted===false);
       if(inspect.chain.saddles){
         assert.equal(water.saddleRevision,2);assert.equal(water.unchangedInputs,327);
         assert.equal(water.support.length,6);
         assert(water.support.every(s=>s.outerInterfaceRays===6&&s.maxPhysicalGapM<.0008));
         assert(water.bore.every(q=>q.probes===85&&q.overlaps.length===0));
       }
       assert(water.rainfallInput.startsWith("NOT RUN")&&water.continuousRain==="NOT RUN");
    }
    const keys=await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[old,ordinary,previousBank,copy]);
    assert.equal(keys[0],source);assert.equal(keys[1],legacy);assert.equal(keys[2],legacy);assert(keys[3]);
    assert.deepEqual(witness.faults,[]);
    witness.result=inspect.chain.runoff?"PASS sealed dry drainage physical/visual production mount; rainfall and access NOT RUN":cut?"PASS isolated sealed whole-chain physical and visual construction; no traffic":"PASS unchanged stock terrain, objects and original stopper cold control";flush();
 }else if(inspect){
    const read=await p.locator("#world").evaluate(w=>JSON.parse(w.dataset.m02WestRev2Inspection??"null"));
    log("inspection raw native read before test gates",read);
    assert(read?.result.startsWith("PASS scoped mount")&&read.withdrawn===read.positive.mountedTransient);
    assert(read.trafficAuthorized===false&&read.originalTerrainUnchanged&&read.riderPoseUnchanged);
    assert(read.positive.groundRays.some(q=>q.section==="jade-protected-short-bore-rev2"&&q.aboveActualChassisLowerM>.10));
    assert(read.positive.cutApplied===false&&read.positive.branchStillClosed&&read.positive.partsValidated>2300);
    if(read.positive.pine.render){
       const pine=read.positive.pine;
       assert.equal(pine.moved,!!inspect.pineTransplant);
       assert.equal(pine.render.instance,"plots.plants[490]");
       assert(pine.render.parts.some(p=>p.model==="CommonTree_1")&&pine.render.parts.some(p=>p.model==="CommonTree_5"));
       assert.equal(pine.render.duplicatesAtOldRoot,pine.moved?0:1);
       assert.equal(pine.duplicatesAtOtherSite,0);
       const anchor=pine.moved?[122.49785,11.54862084,216.40826]:[124.89785,11.65525295,216.80826];
       assert(Math.hypot(...anchor.map((a,i)=>a-pine.center[i]))<.001);
    }
    assert(init.owners.length===5&&init.v===0&&init.phase==="walk"&&init.body);
    const keys=await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[old,ordinary,previousBank,copy]);
    assert.equal(keys[0],source);assert.equal(keys[1],legacy);assert.equal(keys[2],legacy);assert(keys[3]);
    assert.deepEqual(witness.faults,[]);
    log("exact production native world assembled, old terrain/pine/bumper observed, withdrawn before play",read);
    witness.result="PASS temporary production assembly/rollback; west transport HOLD";flush();
 }else{
 const top=await walk([142.52999,200.30002],.24);assert(top.p[1]>9);
 await walk([142.5299,201.58]);
 await walk([dock.platform.center[0],dock.platform.center[2]],.32);
 const boarding=await wait(q=>q.board&&q.station===dock.id&&q.body,"real old boarding platform");
 assert(boarding.next&&boarding.next.admitted!==bank.withheld&&boarding.next.oldTerminalRetained===bank.withheld,
   JSON.stringify(boarding.next));
 const others=boarding.owners.filter(v=>v[0]!=="m02.jade-west-return");
 assert.equal(others.length,4);log("walked native old steps and boarded original west cart",boarding);
 await c("board").tap();
 const seated=await wait(q=>q.phase==="ride"&&!q.body,"native original Jade vehicle");
 if(bank.withheld){
   const box=await c("back").boundingBox();await event("touchStart",box.x+box.width/2,box.y+box.height/2);
   await sleep(5000);const stop=await state();await event("touchEnd");
   assert.equal(stop.s,seated.s);assert.equal(stop.v,0);assert(stop.next.oldTerminalRetained);
   assert(stop.next.windows.every(x=>x.forward===0&&x.reverse===0));log("uncommissioned old station limit and original-end native stopper retained",stop);
 }else{
   assert(seated.next.shift>20.29&&seated.next.shift<20.30);
   const far=await drive("back",q=>q.blocker==="m02.jade-bank.physical-buffer"&&q.v===0,"three real seams to physical west stop",others);
   assert(far.s>=far.next.cap&&far.s<far.next.cap+.90&&far.next.windows.every(z=>z.reverse>0));
   assert.equal(far.next.nativeObstruction,"m02.jade-bank.physical-buffer");
   await c("exit").tap();
   const refuse=await wait(q=>q.refused==="closed"&&!q.body,"physical closed corridor refuses alighting");
   log("refuses unsafe alighting before protected rock",refuse);
   await c("auto").tap();await p.locator('#m02-rail-controls [data-m02-mode=MANUAL]').tap();
   await p.locator('#m02-rail-controls [data-m02-destination="'+dock.id+'"]').tap();
   const back=await drive("forward",q=>q.station===dock.id&&q.v===0,"same train through all three seams back to old West berth",others);
   assert(Math.abs(back.s-seated.s)<.04&&back.next.windows.every(z=>z.forward>0&&z.reverse>0));
   assert(back.next.native.every(z=>z.proved&&z.checks===16));
   await c("exit").tap();
   const released=await wait(q=>q.phase==="walk"&&q.body&&q.ground,"dismounted old physical deck");
   assert(Math.hypot(released.p[0]-dock.platform.center[0],released.p[2]-dock.platform.center[2])<.35);log("only original deck allowed exit",released);
   await walk([142.53,201.58],.30);await walk([142.53,200.28],.28);const ground=await walk([138.84,200.28],.28);
   assert(ground.ground&&Math.abs(ground.p[1]-8)<.10);log("returned via original stairs to old shore",ground);
 }
 const saves=await audit.evaluate(({old,ordinary,copy})=>[localStorage.getItem(old),localStorage.getItem(ordinary),localStorage.getItem(copy)],{old,ordinary,copy});
 assert.equal(saves[0],source);assert.equal(saves[1],legacy);assert(saves[2]);
 assert.deepEqual(witness.faults,[]);
 witness.result=bank.withheld?"EXPECTED OLD LIMIT":"PASS guarded Jade West three internal seams only";
 witness.saveIsolation="original v2 and original G copies unchanged";
 }
}catch(e){witness.error=String(e.stack??e);process.exitCode=1;}
finally{flush();await browser.close();}
