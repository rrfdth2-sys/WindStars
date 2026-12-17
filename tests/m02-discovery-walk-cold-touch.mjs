import assert from "node:assert/strict";
import {chromium} from "playwright";
import {createHash} from "node:crypto";
import {readFileSync as read,readdirSync,statSync,writeFileSync as write} from "node:fs";
import {extname,join} from "node:path";
const [dir,expected,receipt]=process.argv.slice(2);assert(dir&&/^[a-f0-9]{64}$/.test(expected)&&receipt);
const digest=b=>createHash("sha256").update(b).digest("hex");
const files=new Map(readdirSync(dir,{recursive:true}).sort().flatMap(n=>statSync(join(dir,n)).isFile()?[[n,read(join(dir,n))]]:[]));
assert.equal(digest(JSON.stringify([...files].map(([n,b])=>[n,b.length,digest(b)]))),expected);
const ORIGIN="https://appassets.androidplatform.net",orig="windstars.save.2",copy="windstars.u01-m02-discovery-walk-test-copy-v2."+orig;
const oldRegion="windstars.base.network.river-balcony",nextRegion="windstars.base.network.m02-discovery-foot-v1";
const initial=[-88,-26,-158],end=[-66,-24.089634229872658,-160];
const fixture={worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow"],stars:["windstars.base.star.006"],
quests:[],items:[],visits:[],enabled:[],clock:{hour:10.35,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
position:{region:oldRegion,layer:"L-2",xyz:[18,0,2],yaw:0}};
const prior=Object.fromEntries([[orig,JSON.stringify(fixture)],...["wind-stars-v1","windstars.backup.pre2","windstars.backup.import","windstars.u01-g-copy-v2."+orig].map((k,i)=>[k,JSON.stringify({...fixture, visits:["unchanged-"+i]})])]);
const events=[],errors=[],report={schema:"windstars.m02.discovery-foot.private-web-v1",artifact:expected,result:"HOLD",android:"NOT RUN",rail:"SEALED",events,errors};
const flush=()=>write(receipt,JSON.stringify(report,null,2)+"\n",{mode:0o600});flush();
const log=(name,event)=>{events.push({name,event});flush();};
const errorsOn=p=>p.on("pageerror",e=>errors.push(e.message));
const wait=async(fn,name,ms=30000)=>{const exp=Date.now()+ms;let v;while(Date.now()<exp){v=await fn();if(v)return v;await new Promise(r=>setTimeout(r,110));}throw Error(name);};
const types={".html":"text/html",".js":"application/javascript",".css":"text/css",".json":"application/json",".glb":"model/gltf-binary",".png":"image/png",".wasm":"application/wasm",".ktx2":"image/ktx2"};
const start=async(storageState)=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
 browsers.push(b);
 const ctx=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,serviceWorkers:"block",storageState});
 await ctx.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin!==ORIGIN||u.search||r.request().method()!=="GET")return r.abort();
 const n=u.pathname.slice(1);if(n==="__windstars_installed_build.json")return r.fulfill({json:{versionName:"0.4.0",versionCode:26}});
 return files.has(n)?r.fulfill({body:files.get(n),contentType:types[extname(n)]??"application/octet-stream"}):r.fulfill({status:404,body:""});});
 const p=await ctx.newPage();errorsOn(p);const cdp=await ctx.newCDPSession(p);
 await p.goto(ORIGIN+"/index.html",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:150000});
 assert.equal(await p.evaluate(()=>document.body.dataset.ready),"1",await p.evaluate(()=>document.querySelector("#loading")?.textContent));
 const state=()=>p.locator("#world").evaluate(x=>{const d=x.dataset;return {p:d.m02Player?.split(",").map(Number),ground:d.m02Feet==="true",body:d.m02AvatarCollider==="true",phase:d.m02RidePhase,ready:d.m02CanBoard==="true",car:d.m02Cart,active:d.m02DualActive,route:JSON.parse(d.m02Discovery??'null')};});
 const getSave=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)??"null"),copy);
 const originals=async()=>assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(prior)),prior);
 return {b,ctx,p,cdp,state,getSave,originals};
};
async function walk(s,goal,t=.19){
 const box=await s.p.locator("#stick").boundingBox();assert(box);
 const cx=box.x+box.width/2,cy=box.y+box.height/2;
 let down=false,last;
 try{
 await wait(async()=>{last=await s.state();assert(last.body&&last.phase==="walk"&&!last.ready);
 const dx=goal[0]-last.p[0],dz=goal[2]-last.p[2],d=Math.hypot(dx,dz);
 if(d<t)return last;
 const f=(d<.4?6:d<.8?10:d<1.7?16:25)/d;
 await s.cdp.send("Input.dispatchTouchEvent",{type:down?"touchMove":"touchStart",touchPoints:[{x:cx+dx*f,y:cy+dz*f,id:37,radiusX:5,radiusY:5,force:1}]});down=true;
 return null;}, "joystick route did not reach "+JSON.stringify(goal),23000);
 }catch(e){log("last observed joystick position",{target:goal,last});throw e;}finally{if(down)await s.cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});}
 return last;
}
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const route=JSON.parse(read("checks/m02/discovery-north-dry-corridor.survey.json")).chosen.chain;
const browsers=[];
try{
 const a=await start({cookies:[],origins:[{origin:ORIGIN,localStorage:Object.entries(prior).map(([name,value])=>({name,value}))}]});
 const spawn=await wait(async()=>{const x=await a.state();return x.ground&&x.body?x:null;},"old river balcony spawn");
 assert(dist(spawn.p,initial)<.05);assert(spawn.route?.phase==='SEALED'&&!spawn.route.routeGrant&&spawn.route.stops===0);await a.originals();log("original synthetic restore",spawn);
 // Exact surveyed local centerline. Keep ample time for real physics ticks and the phone joystick release.
 for(const q of route)await walk(a,q);
 const saved=await wait(async()=>{const save=await a.getSave(),x=await a.state();return x.ground&&save?.position?.region===nextRegion&&dist(save.position.xyz.map((v,j)=>v+[-88,-26,-157][j]),x.p)<.25?{save,x}:null;},"private aligned pad autosave");
 assert(dist(saved.x.p,end)<.30);assert.equal(saved.save.position.layer,"L-2");
 assert.equal(saved.x.car,spawn.car);await a.originals();log("touch enter and autosave",saved.x);
 const storage=await a.ctx.storageState();await a.b.close();browsers.splice(browsers.indexOf(a.b),1);
 const b=await start(storage);const cold=await wait(async()=>{const x=await b.state();return x.ground&&x.body?x:null;},"new browser at private dry anchor");
 const drift=dist(cold.p,saved.save.position.xyz.map((v,j)=>v+[-88,-26,-157][j]));assert(drift<.05);
 assert(cold.route?.phase==='SEALED'&&!cold.route.routeGrant&&cold.route.stops===0);assert(!cold.ready&&cold.phase==="walk"&&cold.car===spawn.car);await b.originals();log("independent cold browser", {drift, cold});
 for(const q of [...route].reverse())await walk(b,q);
 const home=await walk(b,initial);assert(dist(home.p,initial)<.35&&home.car===spawn.car&&home.phase==="walk");
 await wait(async()=>((await b.getSave())?.position?.region===oldRegion),"old region restored after return");
 await b.originals();assert.deepEqual(errors,[]);log("touch return and five keys byte-identical",home);report.result="PASS";
}catch(e){errors.push(String(e));throw e;}finally{flush();await Promise.all(browsers.map(b=>b.close()));}

