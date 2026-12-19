// Exact built game entry, fixed camera/light projection and reviewed default-off local overlay.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync,mkdirSync} from "node:fs";
import {resolve,join,extname} from "node:path";
import {chromium} from "playwright";
import {createServer} from "vite";
const [web,out,plain]=process.argv.slice(2).map(p=>resolve(p));
assert(web&&out&&plain);
const hash=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
function inventory(root){
 const files=readdirSync(root,{recursive:true}).sort().flatMap(name=>{
  const p=join(root,name),s=statSync(p);return s.isFile()?[{name,bytes:s.size,sha256:hash(read(p))}]:[];
 });
 const pin=json(root+".receipt.json").result;
 assert.equal(hash(JSON.stringify(files)),pin.sha256);
 return {pin,files};
}
const pack=inventory(web),baseline=inventory(plain);
assert(pack.files.some(x=>x.name.includes("m03-surface-style.local"))&&!baseline.files.some(x=>x.name.includes("m03-surface-style.local")));
mkdirSync(out,{mode:0o700});
const result={status:"HOLD",type:"private frozen game Web comparison",origin:[134,8.14,172],scope:"existing Jade residence jade-home-2, L0: visual only",base:"6c0115f1578e3b700776e314fab6adbf5ada1c47",styleBuild:pack.pin,defaultBuild:baseline.pin,errors:[],pairs:[],harness:hash(read(new URL(import.meta.url)))};
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(result,null,2)+"\n",{mode:0o600});
flush();
const vite=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
let user,keys;
try{
 const m=await vite.ssrLoadModule("/src/core/save.ts");
 keys=[m.SLOT,m.OLD,m.ORIGINAL,m.RESTORE];user=m.migrate({open:[0,1],found:[5,20]});
 Object.assign(user.clock,{hour:16.4,flow:false,mode:0});
 Object.assign(user.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
 user.position={region:"windstars.base.network.jade-valley",layer:"L0",xyz:[139.475,8.075,196],yaw:0};
}finally{await vite.close();}
const url="https://appassets.androidplatform.net",types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json",".glb":"model/gltf-binary",".jpg":"image/jpeg"};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/tmp/chromium",headless:true,args:[
 "--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
try{
 const ctx=await browser.newContext({viewport:{width:1120,height:720},deviceScaleFactor:1,hasTouch:true,serviceWorkers:"block"});
 await ctx.addInitScript(({url,key,value})=>{if(location.origin===url&&!sessionStorage.witness){localStorage.setItem(key,JSON.stringify(value));sessionStorage.witness="1";}},{url,key:keys[0],value:user});
 await ctx.route(url+"/**",async r=>{
  const n=new URL(r.request().url()).pathname,p=join(web,decodeURIComponent(n));
  try{assert(p.startsWith(web+"/"));await r.fulfill({status:200,contentType:types[extname(p)]??"application/octet-stream",body:read(p)});}
  catch{if(!["/favicon.ico","/sw.js","/__windstars_installed_build.json"].includes(n))result.errors.push("missing "+n);await r.fulfill({status:404});}
 });
 await ctx.route(/^https?:\/\/(?!appassets\.androidplatform\.net)/,r=>r.abort());
 const page=await ctx.newPage();
 page.on("pageerror",e=>result.errors.push(String(e)));
 page.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))result.errors.push(m.text());});
 await page.goto(url+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:360000});
 assert.equal(await page.locator("body").getAttribute("data-ready"),"1",await page.evaluate(()=>document.querySelector("#loading")?.textContent));
 const canvas=page.locator("#world");assert.equal(await canvas.getAttribute("data-m03-surface-style"),null);
 async function capture(view,on){
  await canvas.evaluate((c,{view,on})=>{c.dataset.m03SurfaceView=String(view); if(on)c.dataset.m03SurfaceStyle="on";else delete c.dataset.m03SurfaceStyle;},{view,on});
  const state=await page.waitForFunction(({view,on})=>{
   const txt=document.querySelector("#world")?.dataset.m03SurfaceReadback;
   if(!txt)return false;const d=JSON.parse(txt);return d.id===String(view)&&d.on===on?d:false;
  },{view,on},{timeout:60000});const values=await state.jsonValue();
  assert.deepEqual(values.origin,[134,8.14,172]); assert.equal(values.clock,16.4);assert.equal(values.quality,0);
  assert.equal(values.overlayAllLights,0);
  const p=join(out,"Surface-"+(view+1)+(on?"-after":"-before")+".png");
  values.screenshot=hash(await canvas.screenshot({path:p,timeout:45000}));
  console.log(JSON.stringify({view,on,...values}));return values;
 }
 for(let view=0;view<3;view++){
  const before=await capture(view,false),after=await capture(view,true);
  for(const name of ["camera","clock","quality","canvas","origin","physics"])assert.deepEqual(before[name],after[name]);
  assert.equal(before.wholeRender.pointLights,after.wholeRender.pointLights);
  assert.equal(before.residence.pointLights,after.residence.pointLights);
  assert.equal(before.overlay.meshes,0);assert(after.overlay.meshes>0&&after.materialsChanged>0);
  assert.notEqual(before.screenshot,after.screenshot);
  result.pairs.push({view,before,after});flush();
 }
 assert.deepEqual(result.errors,[]);
 result.status="PASS_ACTUAL_WEB_FIXED_CAMERA_SURFACE_VISUAL_PREVIEW";
 result.metrics="Residence vertices and triangles are summed over active geometry instances (not submitted vertices); wholeRender measured renderer submitted calls and triangles from its in-game frame at quality 0, excluding grade; point lights count all actual Three PointLight objects in scene incl. invisible; not mobile hardware benchmark.";
 result.defaultOffPositive="frozen non-opt-in build excludes overlay module; on same private build, before uses exact original target materials and no visible overlay";
 flush();
}catch(e){result.error=String(e.stack??e);flush();throw e;}finally{await browser.close();}
