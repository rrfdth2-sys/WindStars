import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";
import { openReview } from "./e10b-review.mjs";

const [, , stage, out, previous]=process.argv;
if(!stage||!out||existsSync(out))throw Error("node tools/e10b-render.mjs <staging folder> <NEW WebGL evidence folder>");
const target=resolve(out);
if(["public","dist","src","android","studio",".git"].some(x=>target===resolve(x)||target.startsWith(resolve(x)+"/")))throw Error("not a development-only output");
mkdirSync(target,{recursive:false});
const thumbs=join(target,"thumbs");mkdirSync(thumbs);
mkdirSync(join(target,"sheets"));
const app=await openReview(stage,thumbs);
const verified=[], rejects=[];
const hash=b=>createHash("sha256").update(b).digest("hex");
if(previous){
 const old=JSON.parse(readFileSync(join(previous,"visual.json"),"utf8"));
 assert.equal(old.catalogSha256,hash(readFileSync(join(stage,"index.json"))),"different stage cannot reuse evidence");
 for(const v of old.verified){
  assert(/^[0-9a-f]{24}\.webp$/.test(v.path));
  const b=readFileSync(join(previous,"thumbs",v.path));
  assert.equal(hash(b),v.sha256,"old thumbnail changed");
  writeFileSync(join(thumbs,v.path),b,{flag:"wx"});
  verified.push({...v,rasterTriangles:v.rasterTriangles??v.tris});
 }
}
const priorIds=new Set(verified.map(a=>a.id));
const todo=app.entries.filter(a=>!priorIds.has(a.id));
let browser;
try{
 const start=performance.now();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM??"/usr/bin/chromium",
  args:[...(process.env.WS_BROWSER_SANDBOX?[]:["--no-sandbox"]),"--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const page=await browser.newPage({viewport:{width:1320,height:952},serviceWorkers:"block"});
 page.setDefaultTimeout(180000);
 const errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",r=>{
  const url=new URL(r.request().url());
  return url.origin===app.host||["data:","blob:"].includes(url.protocol)?r.continue():r.abort();
 });
 await page.goto(app.host+"/?batch=1");
 await page.waitForFunction(expected=>window.e10b?.status().ready===expected,app.entries.length);
 const renderStart=performance.now();
 for(let i=0;i<todo.length;i+=8){
  const rows=await page.evaluate(ids=>window.e10b.render(ids),todo.slice(i,i+8).map(x=>x.id));
  for(const row of rows){
   if(!row.ok){rejects.push(row);continue;}
   const {webp,...record}=row;
   const b=Buffer.from(webp,"base64");
   assert.ok(b.length>200&&b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP");
   writeFileSync(join(thumbs,row.path),b,{flag:"wx"});
   verified.push({...record,sha256:hash(b),bytes:b.length});
  }
  if(i%48===0||i+8>=todo.length)console.log("render",verified.length,"/",app.entries.length,"rejects",rejects.length);
 }
 const stageMs=performance.now()-renderStart;
 const catalog=new Map(app.entries.map(a=>[a.id,a]));
 const passed=new Set(verified.map(r=>r.id));
 const priorities=[
  ["天然岩洞",r=>r.category==="岩石"||r.category==="植被",["Rock_Medium_1","Rock_Medium_3","Fern_1","Vine"]],
  ["人工矿道",r=>r.category==="地下设施"||r.category==="家具",["barrier","cage","Prop_Crate","crate","barrel"]],
  ["晶矿洞窟",r=>r.category==="矿物",["Crystal","Quartz","Gold","Copper","Ore"]],
  ["废弃矿区",r=>r.category==="岩石"||r.category==="家具"||r.category==="地下设施",["rubble","barrel","Fuel","crate","torch"]],
  ["地下遗迹",r=>r.category==="遗迹"||r.category==="建筑",["statue","pillar","Column","Arch","Floor_Brick"]],
  ["地下水域参考（干岸用）",r=>r.category==="岩石"||r.category==="植被",["Rock_Medium","Pebble","Fern","Clover"]],
 ];
 const proposed=[];const included=new Set();
 for(const [style,rule,prefer] of priorities){
  const items=app.entries.filter(x=>rule(x)&&passed.has(x.id)&&!included.has(x.id));
  const chosen=[];
  for(const hint of prefer){
   const item=items.find(x=>x.name.toLowerCase().includes(hint.toLowerCase())&&!chosen.some(y=>y.id===x.id));
   if(item)chosen.push(item);
  }
  for(const item of items)if(chosen.length<6&&!chosen.includes(item))chosen.push(item);
  for(const item of chosen.slice(0,6)){included.add(item.id);proposed.push({style,id:item.id,purpose:"art-review reference only"});}
 }
 const note="S6-B 选型参照 · 未批准候选不得进入正式地图；水域不新增生态、固体或游泳碰撞";
 await page.evaluate(({ids,note})=>window.e10b.sheet(ids,"地下六种风格 · 先挑素材",note,"00"),{ids:proposed.map(q=>q.id),note});
 await page.locator("#sheet").screenshot({path:join(target,"sheets","00-s6b-priority.png")});
 const ranked=[...verified].sort((a,b)=>catalog.get(a.id).category.localeCompare(catalog.get(b.id).category,"zh")
  || (a.id<b.id?-1:1));
 let sheets=0;
 for(let i=0;i<ranked.length;i+=48){
  const rows=ranked.slice(i,i+48);
  const ord=String(++sheets).padStart(2,"0");
  await page.evaluate(({ids,ord,total,from})=>window.e10b.sheet(ids,"源模型真实缩略图",
   "技术审阅 "+from+"–"+(from+ids.length-1)+" / "+total,ord),{ids:rows.map(a=>a.id),ord,total:ranked.length,from:i+1});
  await page.locator("#sheet").screenshot({path:join(target,"sheets",ord+"-catalog.jpg"),type:"jpeg",quality:84});
 }
 // Real user entry, shares the same viewer and independently loads from server.
 await page.goto(app.host+"/");
 await page.waitForFunction(()=>window.e10b?.status().ready>0);
 await page.getByRole("textbox",{name:"中文或素材 ID 检索"}).fill("Crate");
 await page.locator('[data-asset="qtn:village:Prop_Crate"]').first().click();
 await page.waitForFunction(()=>e10b.status().selected==="qtn:village:Prop_Crate");
 await page.getByRole("button",{name:"旋转视角"}).click();
 assert.match(await page.locator("#details").innerText(),/运行准入：否/);
 const illegal=await page.request.get(app.host+"/src/resources/registry.ts");
 assert.equal(illegal.status(),404);
 assert.deepEqual(errors,[]);
 await page.screenshot({path:join(target,"review-ui.png"),fullPage:true});
 const sheetFiles=[{path:"00-s6b-priority.png"},...Array.from({length:sheets},(_,i)=>({path:String(i+1).padStart(2,"0")+"-catalog.jpg"}))];
 for(const item of sheetFiles){const b=readFileSync(join(target,"sheets",item.path));item.bytes=b.length;item.sha256=hash(b);}
 writeFileSync(join(target,"visual.json"),JSON.stringify({
  schema:"windstars.e10b.visual.1",hardware:"Chromium WebGL2 / SwiftShader; not fps",
  catalogSha256:hash(readFileSync(join(stage,"index.json"))),
  inventory:app.entries.length,verified:verified.map(({ms,...keep})=>keep),rejects,proposed,
  sheetFiles,totalWallMs:Math.round(performance.now()-start),stageMs:Math.round(stageMs),
 },null,2)+"\n",{flag:"wx"});
 console.log("PASS visual",verified.length,"/",app.entries.length,"sheets",sheets+1,
  "UI 中文/ID 切换、真 3D、受保护路径拒绝、候选无准入");
 if(rejects.length)process.exitCode=1;
}finally{
 await browser?.close();
 await app.close();
}