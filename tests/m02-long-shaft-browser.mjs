import assert from "node:assert/strict";
import {build} from "vite";
import {chromium} from "playwright";
import {readFile,mkdir,readdir} from "node:fs/promises";
import {resolve,extname} from "node:path";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
const work=resolve(".studio-build/long-shaft"),dist=resolve(work,"web"),pageName="tests/m02-long-shaft-browser.html";
const sha=buf=>createHash("sha256").update(buf).digest("hex");
await mkdir(work,{recursive:true});
await build({configFile:false,base:"./",publicDir:false,logLevel:"error",build:{target:"esnext",
 outDir:dist,emptyOutDir:true,rollupOptions:{input:resolve(pageName)}}});
const types={".html":"text/html;charset=utf-8",".js":"text/javascript;charset=utf-8",".css":"text/css;charset=utf-8"};
const files=new Map();
for(const path of (await readdir(dist,{recursive:true,withFileTypes:true})).filter(f=>f.isFile())){
 const rel=resolve(path.parentPath,path.name).slice(dist.length+1);
 files.set("/"+rel,await readFile(resolve(dist,rel)));
}
assert(files.has("/"+pageName));
const server=createServer((req,res)=>{
 const path=new URL(req.url,"http://localhost").pathname,b=files.get(path);
 if(!b){res.writeHead(404).end();return;}
 res.writeHead(200,{"Content-Type":types[extname(path)]??"application/octet-stream","Cache-Control":"no-store"});res.end(b);
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const root="http://127.0.0.1:"+server.address().port+"/"+pageName;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,
 args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const sample=async(p,key="state")=>JSON.parse(await p.locator("body").getAttribute("data-"+key));
const wait=(p,fn)=>p.waitForFunction(fn,null,{timeout:150000});
const slot="windstars.save.2",old="wind-stars-v1",back="windstars.backup.pre2";
const v1=JSON.stringify({open:[0,4,6],found:[1,13,29]});
const v2=JSON.stringify({worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow"],stars:[],
 quests:[],items:[],visits:[],enabled:[],position:{region:"windstars.base.site.jade",layer:"L0",xyz:[310,20,60],yaw:0},
 clock:{hour:9.1,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:true},
 prefs:{quality:-1,adaptive:true,volume:.42,fps:0,shake:true,blur:false,flash:false}});
const official=async p=>p.evaluate(([slot,old,back])=>[localStorage.getItem(slot),localStorage.getItem(old),localStorage.getItem(back)],[slot,old,back]);
const result=[];
try{
 for(const rise of [20,50,100]){
  const c=await b.newContext({viewport:{width:790,height:455},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  const p=await c.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));
  try{
   const prefix="windstars.m02-long-shaft.m02.long-lab.s"+rise+".";
   await p.addInitScript(({prefix,slot,old,v1,v2})=>{
    if(!localStorage.getItem("m02-long-witness-seeded")){
     localStorage.setItem(slot,v2);localStorage.setItem(old,v1);
     localStorage.setItem(prefix+old,v1);
     localStorage.setItem("m02-long-witness-seeded","1");
    }
   },{prefix,slot,old,v1,v2});
   await p.goto(root+"?rise="+rise);
   await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").traction==="low");
   assert.deepEqual(await official(p),[v2,v1,null]);
   assert.equal(await p.evaluate(([p,b])=>localStorage.getItem(p+b),[prefix,back]),v1);
   assert.deepEqual((await sample(p,"recovery")).legacy,{open:[0,4,6],found:[1,13,29]});
   await p.locator("#port").tap();
   await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").portRead?.[1]===false);
   await p.locator("#up").tap();assert.equal(await p.locator("body").getAttribute("data-accepted"),"false");
   await p.locator("#port").tap();await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").traction==="low");
   await p.locator("#up").tap();assert.equal(await p.locator("body").getAttribute("data-accepted"),"true");
   await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").localM>1.0);
   await p.locator("#save").tap();assert.equal(await p.locator("body").getAttribute("data-accepted"),"false");
   const a=await sample(p);assert(a.closed.every(Boolean)&&!a.open.some(Boolean)&&a.chock);
   await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").traction==="high");
   const hi=await sample(p);assert(Math.abs(hi.localM-rise)<1e-6&&hi.pin[1]&&hi.open[1]&&!hi.open[0]&&hi.v===0);
   await p.locator("#save").tap();assert.equal(await p.locator("body").getAttribute("data-accepted"),"true");
   const shot=rise+"m-high.png",shotBytes=await p.screenshot({path:resolve(work,shot)});
   await p.locator("#down").tap();await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").traction==="low");
   const lo=await sample(p),e=await sample(p,"evidence");
   assert(lo.parked&&lo.localM===0&&lo.pin[0]&&lo.movingWithOpenGate===0&&lo.movingWithPin===0);
   assert(lo.maxDeltaM<.02002&&lo.maxFollowM<.00003&&e.visionValid&&e.maxBays<=3);
   assert(hi.renderer.includes("WebGL 2.0")&&hi.renderedFrames>10&&hi.calls>5&&hi.tris>100);
   assert.equal(e.finish.length,2);assert.equal(e.pin.length,2);
   await p.reload();await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").traction==="low");
   let restored=await sample(p,"recovery");
   assert(restored.restored&&restored.actualActor&&restored.reason==="PHYSICALLY_SUPPORTED");
   assert(Math.abs(restored.actualActor.y-(restored.restored.xyz[1]+.86))<.00001);
   assert.deepEqual(await official(p),[v2,v1,null]);
   await p.evaluate(k=>localStorage.setItem(k,"mismatched-candidate-fixture"),prefix+"tested-profile.sha256");
   await p.reload();await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").traction==="low");
   const wrong=await sample(p,"recovery");assert.equal(wrong.restored,null);assert.equal(wrong.reason,"PROFILE_OR_LAYER_MISMATCH");
   await p.locator("#up").tap();await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").v>1.0);
   await p.locator("#cut").tap();await wait(p,()=>JSON.parse(document.body.dataset.state??"{}").phase==="fault");
   const stop=await sample(p);
   assert(stop.v===0&&stop.localM>0&&stop.localM<rise&&stop.traction===null&&stop.closed.every(Boolean)&&stop.chock);
   assert.deepEqual(await official(p),[v2,v1,null]);assert.deepEqual(errors,[]);
   result.push({riseM:rise,scope:"L2 isolated built WebGL, single lab host",source:"99f900d5fa2cd50c52c8c1b441a4b904dd865d1c",
    viewport:[790,455],touchHeightUp:[hi.y,hi.localM],touchHeightDown:[lo.y,lo.localM],totalFixedSteps:lo.tick,
    renderer:hi.renderer,callsAtHigh:hi.calls,trianglesAtHigh:hi.tris,
    stopWithoutPower:[stop.localM,stop.v],physicalBayReadback:{maxResident:e.maxBays,loaded:e.regionalLoads,released:e.regionalUnloads},
    terminalPins:{movingWithPin:lo.movingWithPin,movingWithOpenGate:lo.movingWithOpenGate},
    heldSaveDuringMotion:true,remoteUnloadedDenied:true,preservedOriginalV1V2:true,scopedOldV1Backup:true,
    safeColdReload:restored,wrongProfileDenied:wrong.reason,shot:{name:shot,sha256:sha(shotBytes)},
    maxFollowM:lo.maxFollowM,maxDeltaM:lo.maxDeltaM});
  }finally{await c.close();}
 }
 console.log(JSON.stringify({schema:"windstars.m02.long-shaft-production-touch.v1",browser:b.version(),
  generated:[...files].sort().map(([file,buf])=>({file,bytes:buf.length,sha256:sha(buf)})),results:result,
  notRun:["Android","signed APK","formal geography","multi-stop single-hoist actuation","cloud/browser frame time as mobile metric"]},null,2));
}finally{await b.close();await new Promise(r=>server.close(r));}
