// Exact unified B artifact, sequential clean profiles in one exclusive Chromium.
// Synthetic ordinary v2 saves only before boot; all interaction uses native touch.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync,mkdirSync} from "node:fs";
import {resolve,join,extname} from "node:path";
import {chromium} from "playwright";
import {createServer} from "vite";
const [web,out,witness]=process.argv.slice(2).map(p=>resolve(p)),url="https://appassets.androidplatform.net";
assert(web&&out&&process.env.WS_M03_LOOKOUT_CHROME==="1");
const hash=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),s=statSync(p);return s.isFile()?[{name,bytes:s.size,sha256:hash(read(p))}]:[];
});
assert(witness&&hash(read(witness))==="924ff3c0c6f58fad1324f70abe557890278b5ceaa861b4bf26b553d445046b48");
const route=json(witness);
assert.equal(route.status,"PASS_NATIVE_TIDE_ALIGHT_WALK_ONTO_LOOKOUT_AND_REBOARD");
const deck=route.walk.continuous.deckTarget;
const build=json(web+".receipt.json");
assert.equal(hash(JSON.stringify(files)),build.result.sha256);
assert.equal(hash(read(join(web,"v01f/return-closed.json"))),build.source.closedReturn.sha256);
assert.equal(hash(read(join(web,"v01f/ridge-tide-site.json"))),build.source.shaft.pin);
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json",".glb":"model/gltf-binary",".jpg":"image/jpeg"};
mkdirSync(out,{mode:0o700});
const result={schema:"windstars.m03.river-lookout-touch/1",status:"HOLD",source:build.result,harness:hash(read(new URL(import.meta.url))),
 scope:"M03 private Chromium touchscreen departure from original Tide minecart, actual dry footpath to collision-verified deck and return to same parked minecart. Android NOT RUN.",android:"NOT RUN",checks:[],faults:[],screens:{}};
const log=(label,data={})=>{const e={label,...data};result.checks.push(e);flush();console.log(JSON.stringify(e));};
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(result,null,2)+"\n",{mode:0o600});flush();
const vite=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
let seed,SLOT,OLD,ORIGINAL,RESTORE;
try{
 const m=await vite.ssrLoadModule("/src/core/save.ts");({SLOT,OLD,ORIGINAL,RESTORE}=m);
 seed=m.migrate({open:[0,1],found:[5,20]});
 Object.assign(seed.clock,{hour:10.35,flow:false,mode:0});
 Object.assign(seed.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
}finally{await vite.close();}
const slot="windstars.u01-g-m02-unified-copy-v2."+SLOT;
const [jade,mine]=[
 json("studio/examples/m02/jade-west-return.geometry.json").construction.stops[0],
 json("studio/examples/m02/tide-ledge.route.json").construction.stops.at(-1)
];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:[
 "--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
 "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const owners=["u01.creekwind-meadow","u01.mirror-lake","m02.ridge-tide"];
async function check(site,underground){
 const ctx=await browser.newContext({viewport:{width:850,height:460},deviceScaleFactor:.45,hasTouch:true,isMobile:true,serviceWorkers:"block"});
 const label=underground?"tide":"jade";
 const expected="m02.ridge-tide";
 const fixture=structuredClone(seed),base=underground?[-106,-26,-199]:[0,0,0];
 fixture.position={region:underground?"windstars.base.network.tide-hall":"windstars.base.network.jade-valley",
  layer:underground?"L-2":"L0",xyz:site.platform.center.map((v,i)=>v-base[i]+(i===1?.015:0)),yaw:0};
 const original={[SLOT]:JSON.stringify(fixture),[OLD]:JSON.stringify({open:[0,1],found:[5,20]}),
  [ORIGINAL]:JSON.stringify({open:[0],found:[5]}),[RESTORE]:JSON.stringify(seed)};
 for(const key of ["windstars.u01-g-copy-v2.","windstars.u01-g-ridge-tide-shaft-copy-v2.","windstars.u01-g-jade-mirror-copy-v2."])
  original[key+SLOT]=JSON.stringify({...seed,visits:[label,key]});
 await ctx.addInitScript(({original,url})=>{
  if(location.origin!==url||sessionStorage.getItem("m02-unified-touch-seeded"))return;
  for(const [k,v] of Object.entries(original))localStorage.setItem(k,v);
  sessionStorage.setItem("m02-unified-touch-seeded","1");
 },{original,url});
 await ctx.route(url+"/**",async r=>{
  const n=new URL(r.request().url()).pathname,p=join(web,decodeURIComponent(n));
  try{assert(p.startsWith(web+"/"));await r.fulfill({status:200,contentType:types[extname(p)]??"application/octet-stream",body:read(p)});}
  catch{if(!["/favicon.ico","/sw.js","/__windstars_installed_build.json"].includes(n))result.faults.push("missing "+n);await r.fulfill({status:404});}
 });
 await ctx.route(/^https?:\/\/(?!appassets\.androidplatform\.net)/,r=>r.abort());
 const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
 page.on("pageerror",e=>result.faults.push(String(e)));
 page.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))result.faults.push(m.text());});
 const key=n=>page.locator('#m02-rail-controls [data-m02="'+n+'"]');
 const state=()=>page.locator("#world").evaluate(c=>{
   const d=c.dataset,j=n=>JSON.parse(d[n]??"null");
   return {registry:j("m02Unified"),trains:j("m02DualTrains"),jade:j("m02JadeMirror"),shaft:j("m02TideShaft"),
    points:j("m02TideSwitch"),proof:j("m02TideProofs"),lift:j("m02LiftRide"),
    active:d.m02DualActive,phase:d.m02RidePhase,station:d.m02Station,s:+d.m02RailS,v:+d.m02Speed,
    serial:+d.m02RideRevision,queries:+d.m02Queries,block:d.m02Blocker??null,board:d.m02CanBoard==="true",
    lookout:j("m03RiverLookout"),sealed:JSON.parse(d.m02RecoveredForge??"null"),ground:d.m02Feet==="true",collider:d.m02AvatarCollider==="true"};
 });
 async function wait(note,predicate,ms=275000){
  const t=Date.now();for(;;){const s=await state();assert.deepEqual(result.faults,[]);
   if(predicate(s))return s;
   if(Date.now()-t>ms){log(label+" stalled "+note,s);throw Error(label+" "+note);}
   await sleep(130);}
 }
 async function drive(control,note,predicate){
   const b=await key(control).boundingBox();assert(b);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:8}]});
   try{return await wait(note,predicate);}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});}
 }
 const screenshot=async n=>{try{result.screens[n]=hash(await page.screenshot({path:join(out,n+".png"),timeout:13000}));}catch(e){log("optional screenshot unavailable",{requested:n,error:String(e)});}flush();};
 async function saves(step){
   const s=await page.evaluate(({keys,slot})=>({legacy:keys.map(k=>localStorage.getItem(k)),copy:localStorage.getItem(slot)}),{keys:Object.keys(original),slot});
   assert.deepEqual(s.legacy,Object.values(original));assert(s.copy);
   assert.equal(JSON.parse(s.copy).stars.length,seed.stars.length);
   log(label+" old saves "+step,{preserved:s.legacy.map(hash),candidate:hash(s.copy)});
 }
 try{
  log(label+" opening exact production");await page.goto(url+"/index.html",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:380000});
  assert.equal(await page.locator("body").getAttribute("data-ready"),"1",await page.evaluate(()=>document.querySelector("#loading")?.textContent));
  const before=await wait("original berth",s=>s.board&&s.ground&&s.station===site.id,48000);
  assert.equal(before.registry.owners.length,3);
  const sealed=await page.locator("#world").evaluate(e=>JSON.parse(e.dataset.m02RecoveredForge??"null"));
  assert(sealed&&Math.abs(sealed.metres-1040.450733282509)<1e-7&&sealed.regions===10&&sealed.endBuffers===2&&sealed.owners===3&&!sealed.routable);
  log(label+" sealed construction and unchanged running roster",sealed);assert.deepEqual(before.trains.map(t=>t[0]),before.registry.owners);
  assert.equal(before.active,expected);assert(before.jade.held&&!before.jade.authorized);
  assert.equal(before.shaft.id,"m02.ridge-tide.loaded");
   assert.deepEqual(before.lookout, {parts:7,supportSamples:81,deckM2:1.94*1.44,traffic:false});
  await saves("before");
  await key("board").tap();
  const boarded=await wait("original stationary minecart board",s=>s.phase==="ride"&&s.serial===1&&!s.collider);
  assert.equal(boarded.active,expected);
  await key("exit").tap();
  const landed=await wait("actual safe alight at old berth",s=>s.ground&&s.collider&&s.station===site.id&&s.board);
  assert.deepEqual(landed.trains,before.trains);
  log("same original live mobile browser host boarded and safely alighted",{lookout:landed.lookout,owner:expected,station:landed.station});
  const stick=page.locator("#stick"),b=await stick.boundingBox();
  assert(b);
  const ox=b.x+55,oy=b.y+55;
  const observer=(goal=null)=>page.locator("#world").evaluate((e,goal)=>{
    e.dispatchEvent(new CustomEvent("m03-river-lookout-observe",{detail:goal}));
    return JSON.parse(e.dataset.m03RiverLookoutTrace??"null");
  },goal);
  assert(await stick.evaluate((el,{ox,oy})=>el.contains(document.elementFromPoint(ox,oy)),{ox,oy}));
  const begin=await observer();
  assert(begin?.physicalCapsule&&begin.grounded&&!begin.wet,JSON.stringify(begin));
  const sites=route.path;
  const theta=Math.hypot(begin.xyz[0]-sites.at(-1)[0],begin.xyz[2]-sites.at(-1)[2]);
  assert(theta<.25,JSON.stringify({begin,expected:sites.at(-1)}));
  // Coalesce only exactly collinear positive-direction segments. Keep all
  // original vertices for local height interpolation and telemetry gates.
  function legs(vertices){
   const output=[]; let sites=[vertices[0]],unit=null;
   for(let i=1;i<vertices.length;i++){
    const a=vertices[i-1],b=vertices[i], dx=b[0]-a[0],dz=b[2]-a[2],n=Math.hypot(dx,dz),u=[dx/n,dz/n];
    assert(n>.02&&n<1.7);
    if(unit&&(Math.abs(unit[0]*u[1]-unit[1]*u[0])>1e-7||unit[0]*u[0]+unit[1]*u[1]<0)){
     output.push({sites,unit});sites=[a];unit=null;
    }
    unit??=u;sites.push(b);
   }
   output.push({sites,unit});return output;
  }
  // Arm a browser-side OBSERVER before each real CDP press. Release through
  // CDP when the trusted pointer was captured AND actual game motion advanced
  // in the requested direction while it was held. Never synthesize DOM input.
  let activeAck=null,ackSeq=0;
  await page.exposeBinding("m03ObservedHeldTick",(_source,payload)=>{
   const a=activeAck;if(!a||a.token!==payload.token)return;
   activeAck=null;clearTimeout(a.timer);
   cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]})
    .then(()=>a.finish(payload),a.fail);
  });
  async function acknowledgedCorner({x,y,id,dx,dz,g}){
   const token=++ackSeq, length=Math.hypot(dx,dz);
   await stick.evaluate((el,{token,ux,uz,g})=>{
    function read(){
     const canvas=document.querySelector("#world");
     canvas.dispatchEvent(new CustomEvent("m03-river-lookout-observe",{detail:g}));
     return JSON.parse(canvas.dataset.m03RiverLookoutTrace??"null");
    }
    function onDown(e){
     if(!e.isTrusted||e.pointerType!=="touch")return;
     const initial=read(),pointer=e.pointerId;
     let frames=0,last=null,complete=false;
     function send(ok,reason,a){
      if(complete)return;complete=true;clearTimeout(guard);
      void window.m03ObservedHeldTick({token,ok,reason,initial,observed:a,pointer,frames,
       captured:el.hasPointerCapture(pointer),stick:el.firstElementChild?.style.transform});
     }
     const guard=setTimeout(()=>send(false,"no acknowledged app tick within browser wall budget",last),7000);
     function frame(){
      if(complete)return;
      frames++;const a=read();last=a;
      if(!a?.physicalCapsule||a.wet){send(false,"invalid actual physical pose while held",a);return;}
      const held=el.hasPointerCapture(pointer),dt=a.time-initial.time;
      const vx=a.velocity[0]*ux+a.velocity[2]*uz;
      const displacement=(a.xyz[0]-initial.xyz[0])*ux+(a.xyz[2]-initial.xyz[2])*uz;
      if(held&&dt>=.06&&vx>.06&&displacement>.006){send(true,"trusted held tick",a);return;}
      if(dt>.35){send(false,"actual game advanced without verified directed held motion",a);return;}
      requestAnimationFrame(frame);
     }
     requestAnimationFrame(frame);
    }
    el.addEventListener("pointerdown",onDown,{capture:true,once:true});
   },{token,ux:dx/length,uz:dz/length,g});
   assert.equal(activeAck,null);
   const event=new Promise((finish,fail)=>{
    const timer=setTimeout(()=>{
     if(activeAck?.token!==token)return;
     activeAck=null;
     cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]}).catch(()=>{});
     fail(Error("trusted touch pointerdown/held-tick acknowledgement timed out"));
    },18500);
    activeAck={token,timer,finish,fail};
   });
   const kick=cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id}]});
   try{const [,result]=await Promise.all([kick,event]);return result;}
   catch(e){
    if(activeAck?.token===token){clearTimeout(activeAck.timer);activeAck=null;}
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]}).catch(()=>{});
    throw e;
   }
  }
  async function routeWalk(vertices,note){
   const spans=legs(vertices),samples=[];
   let previous=(await observer()).xyz,m=0;
   let tid=11;
   const press=async (dx,dz,mag)=>{
    const length=Math.hypot(dx,dz),x=ox+mag*dx/length,y=oy+mag*dz/length;
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:++tid}]});
   };
   const release=()=>cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   for(let i=0;i<spans.length;i++){
    const {sites,unit:[ux,uz]}=spans[i],start=sites[0],g=sites.at(-1);
    const atProgress=a=>(a[0]-start[0])*ux+(a[2]-start[2])*uz;
    const extent=atProgress(g), projected=sites.map(atProgress);
    const slowLocalReturn=(note==="dry return to original berth"&&i===5);
    if(slowLocalReturn)assert(sites.length===14&&Math.abs(extent-7.8)<1e-8&&ux>0.99999);
    const holdMagnitude=slowLocalReturn?16:18;
    const check=(a,tail=false)=>{
     assert(a?.physicalCapsule&&!a.wet,JSON.stringify({note,i,a}));
     const d=Math.hypot(...a.xyz.map((v,j)=>v-previous[j]));
     assert(d<1.65,JSON.stringify({note,i,from:previous,to:a.xyz,d}));
     if(d>.005){samples.push(a.xyz);if(slowLocalReturn)log("diagnosed return leg real pose",{i,position:a.xyz,velocity:a.velocity,grounded:a.grounded,wall:a.wall,climb:a.climb,ground:a.ground,sweep:a.swept});}
     m+=d;previous=a.xyz;
     const x=a.xyz[0]-start[0],z=a.xyz[2]-start[2],along=x*ux+z*uz,across=Math.abs(x*uz-z*ux);
     const j=projected.findIndex(t=>t>=Math.max(0,along)),f=j<=0?0:(along-projected[j-1])/(projected[j]-projected[j-1]);
     const ht=j<0?g[1]:j===0?start[1]:sites[j-1][1]+f*(sites[j][1]-sites[j-1][1]);
     // Same foot-path height and width limits, never steer across a bend.
     // Normal stopping travel along the same line is bounded and measured.
     assert(across<.24&&Math.abs(a.xyz[1]-ht)<.35&&along>-.33&&along<extent+(tail?.62:.24),
      JSON.stringify({note,i,a,along,across,heightError:a.xyz[1]-ht,extent}));
     return along;
    };
    let a=await observer(); check(a,true);
    log("collinear leg start",{note,i,count:spans.length,points:sites.length,extent,distanceM:m});
    let mark=0;
    for(let holds=0;holds<=15;holds++){
     const dx=g[0]-a.xyz[0],dz=g[2]-a.xyz[2],delta=Math.hypot(dx,dz),along=check(a,true);
     if(delta<(i===spans.length-1?.17:.24)&&a.grounded){log(note,{i,count:spans.length,position:a.xyz,distanceM:m});break;}
     if(holds===15)throw Error(JSON.stringify({note,leg:i,delta,extent,a,g,holds}));
     if(extent-along>.88){
      const projection=Math.min(extent,Math.max(0,along)+1.6);
      const target=[start[0]+ux*projection,g[1],start[2]+uz*projection];
      const dir=[target[0]-a.xyz[0],target[2]-a.xyz[2]];
      await press(dir[0],dir[1],holdMagnitude);
      try{
       const wall=Date.now();let best=along,last=wall;
       for(;;){
        const t=atProgress(a.xyz),q=Math.min(extent,Math.max(0,t)+.75);
        a=await observer([start[0]+ux*q,a.xyz[1],start[2]+uz*q]);
        const current=check(a,true);
        if(current-mark>=2){mark=current;log("actual touch leg progress",{note,i,current,extent,distanceM:m,sweep:a.swept});}
        if(current>best+.06){best=current;last=Date.now();}
        if(extent-current<=.84)break;
        if(Date.now()-last>16000||Date.now()-wall>210000)throw Error(JSON.stringify({note,i,stalled:a,current,extent}));
        const alongAim=Math.min(extent,current+1.6), dx=start[0]+ux*alongAim-a.xyz[0],dz=start[2]+uz*alongAim-a.xyz[2];
        if(Math.abs((a.xyz[0]-start[0])*uz-(a.xyz[2]-start[2])*ux)>.075){
         const d=Math.hypot(dx,dz);
         await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:ox+holdMagnitude*dx/d,y:oy+holdMagnitude*dz/d,id:tid}]});
        }
       }
      }finally{await release();}
     }else{
      const mag=delta>.37?10:7, x=ox+mag*dx/delta,y=oy+mag*dz/delta;
      const ack=await acknowledgedCorner({x,y,id:++tid,dx,dz,g});
      log("actual asynchronous held-tick ack",{note,i,holds,delta,ack});
      assert(ack.ok&&ack.captured,JSON.stringify({note,i,holds,ack}));
      check(ack.observed,true);
     }
     const wall=Date.now();let t=null;
     do{a=await observer(g);check(a,true);t??=a.time;if(Date.now()-wall>18000)throw Error("leg release clock stalled");}
     while(Math.hypot(a.velocity[0],a.velocity[2])>.16&&a.time-t<.42);
    }
   }
   return {m,samples};
  }
  result.outbound=await routeWalk([...sites].reverse().concat([deck]),"open-world dry approach");
  const atop=await observer();
  assert(atop.grounded&&atop.onDeck&&!atop.wet,JSON.stringify(atop));
  await screenshot("lookout-deck-physical");
  result.walkedOnDeck=atop;
  result.back=await routeWalk([deck,...sites],"dry return to original berth");
  const bench=await observer();
  assert(!bench.onDeck&&bench.grounded&&bench.physicalCapsule&&!bench.wet);
  const atBerth=await wait("arrive on foot within the original Tide berth",s=>s.ground&&s.collider&&s.station===site.id&&s.board,12000);
  assert.deepEqual(atBerth.trains,before.trains);
  await screenshot("tide-berth-after-return");
  await key("board").tap();
  const reboard=await wait("same-cart reboard",s=>s.phase==="ride"&&s.serial===3&&!s.collider);
  assert.deepEqual(reboard.trains,before.trains);
  await saves("after");
 }catch(e){result.error=String(e.stack??e);flush();throw e;}
 finally{await ctx.close();}
}
try{
 await check(mine,true);
 result.status="PASS_M03_LOOKOUT_WALK_ON_DECK_RETURN_AND_REBOARD_TOUCH";assert.deepEqual(result.faults,[]);flush();
}finally{await browser.close();}
