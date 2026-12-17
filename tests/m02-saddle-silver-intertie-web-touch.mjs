/** Exact isolated production Web. Ordinary v2 seed then real landscape
 * touch only. Neither navigation grants nor device/installation claims. */
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {createHash} from "node:crypto";
import {mkdirSync,readFileSync as read,readdirSync,lstatSync,writeFileSync as write} from "node:fs";
import {join,extname,resolve} from "node:path";
const [base,target,task="ride"]=process.argv.slice(2),web=resolve(base),out=resolve(target),
 sh=x=>createHash("sha256").update(x).digest("hex"),json=p=>JSON.parse(read(p));
const baked=json(web+".receipt.json"),A=json("studio/examples/m02/ridge-link.candidate.json"),
  S=json("studio/examples/m02/silver-foothills.route.json"),region="windstars.base.site.silver";
assert(baked.source.intertie?.authorization===false&&["ride","boot"].includes(task));
const F=new Map(),files=readdirSync(web,{recursive:true}).sort().flatMap(n=>{
 const p=join(web,n),v=lstatSync(p);assert(!v.isSymbolicLink());
 if(!v.isFile())return [];const bytes=read(p);F.set(n,bytes);return [{name:n,bytes:bytes.length,sha256:sh(bytes)}];
});
assert.equal(sh(JSON.stringify(files)),baked.result.sha256);
assert.equal(sh(F.get("v01f/saddle-silver-civil.json")),baked.source.intertie.civil);
const first="windstars.m02-saddle-silver.windstars.save.2",center=A.stop.platform.center,
 anchor=[-144,9.479578680761199,-12],origin="https://appassets.androidplatform.net",s0=center.map((v,i)=>v-anchor[i]);
const seed={worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow","windstars.base.site.mirror","windstars.base.site.jade"],
 stars:["windstars.base.star.006","windstars.base.star.021"],quests:[],items:[],visits:[],enabled:[],
 clock:{hour:10.35,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region,layer:"L0",xyz:s0,yaw:Math.PI*.73}};
const legacy=Object.fromEntries(["windstars.save.2","windstars.u01.windstars.save.2","windstars.u01-g-copy-v2.windstars.save.2",
   "windstars.m02-dual.windstars.save.2","windstars.u01-g-ridge-link-copy-v2.windstars.save.2"].map((k,i)=>[k,JSON.stringify({...seed,visits:["windstars.test.frozen-"+i]})]));
const report={schema:"windstars.m02.saddle-silver.game-touch.v1",build:baked.result,source:baked.source.intertie,
 status:"HOLD",selection:"literal sector from old South Saddle station to old Silver Foothills station",actualTouchDriven:true,
 android:"NOT RUN",signing:"NOT RUN",release:"HOLD",task,events:[],shots:{},errors:[],samples:[]};
mkdirSync(out,{mode:0o700});const flush=()=>write(join(out,"result.json"),JSON.stringify(report,null,2)+"\n");
const event=(name,value)=>{report.events.push({name,...value});flush();console.log(name,JSON.stringify(value).slice(0,550));};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",headless:true,
 args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
  "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
report.browser=browser.version();flush();
try{
 const context=await browser.newContext({viewport:{width:794,height:390},deviceScaleFactor:.43,isMobile:true,hasTouch:true,serviceWorkers:"block"});
 const types={".html":"text/html",".js":"application/javascript",".css":"text/css",".json":"application/json",".png":"image/png",
  ".ktx2":"image/ktx2",".glb":"model/gltf-binary",".gltf":"model/gltf+json",".wasm":"application/wasm"};
 await context.route("**/*",r=>{
   const u=new URL(r.request().url()),n=decodeURIComponent(u.pathname.slice(1));
   if(u.origin!==origin||r.request().method()!=="GET"||n.includes("..")){report.errors.push("out of candidate contract "+u.pathname);return r.abort();}
   if(n==="__windstars_installed_build.json")return r.fulfill({json:{versionName:"0.4.0",versionCode:26}});
   if(F.has(n))return r.fulfill({status:200,contentType:types[extname(n)]??"application/octet-stream",body:F.get(n)});
   if(!["favicon.ico","sw.js"].includes(n))report.errors.push("missing "+n);
   return r.fulfill({status:404,body:"absent"});
 });
 const p=await context.newPage(),cdp=await context.newCDPSession(p);
 p.on("pageerror",e=>report.errors.push(e.message));
 p.on("console",m=>{if(m.type()==="error"&&!m.text().startsWith("Failed to load resource"))report.errors.push(m.text());});
 await p.addInitScript(({legacy,first,seed})=>{
   const get=(s,k,v)=>{if(s.getItem(k)==null)s.setItem(k,v);};
   for(const [k,v] of Object.entries(legacy)){get(localStorage,k,v);get(sessionStorage,k,v);}
   get(sessionStorage,first,JSON.stringify(seed));
 },{legacy,first,seed});
 await p.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 const state=()=>p.locator("#world").evaluate(c=>{
   const d=c.dataset,vec=k=>d[k]?.split(",").map(Number)??[],j=k=>JSON.parse(d[k]??"null");
   return {ready:document.body.dataset.ready,loading:document.querySelector("#loading")?.textContent??null,debug:typeof window.debug,
     proof:j("m02SaddleSilver"),station:d.m02Station,phase:d.m02RidePhase,ground:d.m02Feet==="true",body:d.m02AvatarCollider==="true",
     board:d.m02CanBoard==="true",s:+d.m02RailS,v:+d.m02Speed,p:vec("m02Player"),cart:vec("m02Cart"),
     queries:+d.m02Queries,heads:j("m02RidgeHeads"),revision:+d.m02RideRevision,steps:vec("m02RailMotion"),blocker:d.m02Blocker??null,
     camera:j("m02ReturnCamera"),webgl:!!c.getContext("webgl2")};
 });
 let polls=0,prior=-1;
 const wait=async(accept,n,ms=230000,ride=false)=>{
   const until=Date.now()+ms;let lastMotion=(await state()).s,lastMotionAt=Date.now();
   for(;;){
    const q=await state();
    if(ride){
      if(Math.abs(q.s-lastMotion)>.012){lastMotion=q.s;lastMotionAt=Date.now();}
      else if(Date.now()-lastMotionAt>24000&&Math.abs(q.v)<.035&&!accept(q))throw Error("gameside stopped moving "+n+" "+JSON.stringify(q));
      polls++;
      if(polls%5===0||q.blocker!==report.samples.at(-1)?.blocker||q.s===prior)
        report.samples.push({s:q.s,v:q.v,ground:q.ground,heads:q.heads,revision:q.revision,blocker:q.blocker});
      if(polls%38===0){prior=q.s;flush();console.log("live",n,q.s,q.v,q.blocker);}
    }
    if(q.loading?.includes("加载失败"))throw Error(q.loading+" "+JSON.stringify(report.errors));
    if(q.blocker&&ride&&q.v===0)throw Error("actual hosted rail blocked "+JSON.stringify(q));
    if(accept(q))return q;
    if(Date.now()>until)throw Error(n+" "+JSON.stringify(q));
    await new Promise(r=>setTimeout(r,ride?255:105));
   }
 };
 const boot=await wait(x=>x.ready==="1"&&x.proof,"closed candidate boot",80000);
 event("exact game booted",boot);
 assert(boot.proof.authorized===false&&boot.proof.active&&boot.proof.seamQueries===1330&&boot.webgl&&boot.debug==="undefined");
 const incoming=await wait(x=>x.board&&x.ground&&x.body&&x.station===A.stop.id,"original south saddle physical platform",16000);
 assert(Math.hypot(...incoming.p.map((x,i)=>x-center[i]))<.20);
 event("original South Saddle platform",incoming);
 const snap=async name=>{const bytes=await p.screenshot({path:join(out,name+".png"),timeout:35000});report.shots[name]=sh(bytes);flush();};
 await snap("01-original-south-saddle");
 if(task==="boot"){report.status="PASS private Web boot grounded; ride NOT RUN";flush();}
 else {
  const by=k=>p.locator('#m02-rail-controls [data-m02="'+k+'"]');
  const contact=async(k,kind)=>{
    if(kind==="touchEnd")return cdp.send("Input.dispatchTouchEvent",{type:kind,touchPoints:[]});
    const b=await by(k).boundingBox();assert(b);
    return cdp.send("Input.dispatchTouchEvent",{type:kind,touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,radiusX:5,radiusY:5,force:1,id:17}]});
  };
  await by("board").tap();
  const boarded=await wait(x=>x.phase==="ride","native player seated",22000);event("first real board",boarded);
  assert(!boarded.body&&boarded.station===A.stop.id);
  let here;
  await contact("forward","touchStart");
  try{
    const local=boot.proof.start+3.6+41.154068678774934;
    const after=await wait(x=>x.s>=local+1.6,"passed repaired e12 on real touch",170000,true);
    assert.equal(after.revision,boarded.revision);event("passed e12",after);
    await snap("02-riding-new-bridge-tunnel");
    here=await wait(x=>x.station===S.construction.stop.id&&x.v===0,"arrived at actual original Silver Foothills stop",520000,true);
  }finally{await contact(null,"touchEnd");}
  assert.equal(here.revision,boarded.revision);event("same cart stopped at original Silver Foothills",here);
  assert(Math.abs(here.s-boot.proof.end)<.035&&Math.abs(here.s-boarded.s-boot.proof.stationDistanceM)<.035);
  await snap("03-original-silver-foothills-arrival");
  // The first full round trip cannot silently change carts.
  let returned;
  await contact("back","touchStart");
  try{returned=await wait(x=>x.station===A.stop.id&&x.v===0,"same cart returned to original South Saddle",1500000,true);}
  finally{await contact(null,"touchEnd");}
  event("same cart returned to original South Saddle",returned);
  assert.equal(returned.revision,boarded.revision);
  const berthErrorM=Math.abs(returned.s-boarded.s);
  assert(berthErrorM<.02&&returned.heads.inMotion>here.heads.inMotion&&returned.steps[1]<.08,
    JSON.stringify({berthErrorM,boardedM:boarded.s,returnedM:returned.s,acceptedStation:returned.station,maxActualStepM:returned.steps[1]}));
  report.berthErrorM=berthErrorM;
  await snap("04-south-saddle-return");
  await by("exit").tap();
  const onFoot=await wait(x=>x.phase==="walk"&&x.ground&&x.body,"player reattached to station physics",16000);
  event("returned by station to walking",onFoot);
  const stores=await p.evaluate(({first,keys})=>Object.fromEntries(keys.map(k=>[k,[localStorage.getItem(k),sessionStorage.getItem(k)]]).concat([["candidate",[JSON.parse(sessionStorage.getItem(first))]]])),
    {first,keys:Object.keys(legacy)});
  for(const [k,v] of Object.entries(legacy))assert.deepEqual(stores[k],[v,v]);
  assert(stores.candidate[0].position.layer==="L0");
  assert.deepEqual(report.errors,[]);
  report.status="PASS exact private production Web new intertie same-cart out/back";report.legacyKeysUnchanged=Object.keys(legacy).length*2;
  report.distanceEachM=here.s-boarded.s;report.rideSerial=returned.revision;report.realShapeQueries=returned.queries;
  report.actualStepCount=returned.steps[0];report.nativeHeadChecks=returned.heads.inMotion;report.maxHeadErrorM=returned.heads.maxErrorM;
  flush();
 }
}catch(e){report.failure=String(e.stack??e);flush();throw e;}finally{await browser.close();}
