import { chromium } from "playwright";
import { readFileSync,writeFileSync,readdirSync,statSync,mkdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
const [orig,preview,out,mode]=process.argv.slice(2);
assert(orig&&preview&&out&&(process.argv.length===5||(process.argv.length===6&&["nooks","gear"].includes(mode)))&&orig!==preview,"node tests/s6b-tide-camera.mjs B14_WEB_ASSETS PREVIEW_WEB .studio-build/PORTRAITS [nooks|gear]");
const url="https://appassets.androidplatform.net/index.html",fixtureUrl=url.replace("index.html","__fixture"),slot="windstars.save.2";
const map=(r)=>new Map(readdirSync(r,{recursive:true}).filter(n=>statSync(join(r,n)).isFile()).map(n=>[n,readFileSync(join(r,n))]));
const types={js:"application/javascript",html:"text/html",json:"application/json",css:"text/css",glb:"model/gltf-binary",ktx2:"image/ktx2",wasm:"application/wasm"};
const {migrate}=await loadForge("/src/core/save.ts");
const saved=migrate({open:[0],found:[]});
const notes=[];
const cases=mode==="gear"?[{id:"loop",name:"miners-loop",layer:"L-1",pos:[0,0,-18.45],yaw:2.86,pitch:-62}]:mode==="nooks"?[
 {id:"prism",name:"prism-atrium",layer:"L-1",pos:[6.4,0,2.95],yaw:2.9,pitch:-16},
 {id:"loop",name:"miners-loop",layer:"L-1",pos:[0,0,-18.45],yaw:2.86,pitch:-62},
]:[
 {id:"joint",name:"dry-descent",pos:[.05,-16.288,-85.85],yaw:1.69},
 {id:"hall",name:"tide-hall",pos:[9.6,.012,-2.45],yaw:1.29},
 {id:"forward",name:"tide-hall",pos:[14.4,.012,0],yaw:1.59},
];
mkdirSync(out,{recursive:false});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const label of ["B14","patina"]){
  const assets=map(label==="B14"?orig:preview), ctx=await browser.newContext({serviceWorkers:"block",isMobile:true,hasTouch:true,viewport:{width:1024,height:512},deviceScaleFactor:1});
  const touched=new Set();
  await ctx.route("**/*",async r=>{
   const u=new URL(r.request().url());if(u.origin!=="https://appassets.androidplatform.net")return r.abort();
   const k=u.pathname.slice(1);
   if(k==="__fixture")return r.fulfill({contentType:"text/html",body:"<!doctype html><title>Fixed camera</title>"});
   const file=assets.get(k);if(!file)return r.fulfill({status:404,body:"missing"});
   touched.add(k);
   return r.fulfill({status:200,body:file,contentType:types[k.split(".").at(-1)]??"application/octet-stream",headers:{"Cache-Control":"no-store"}});
  });
  const p=await ctx.newPage(), errors=[]; p.setDefaultTimeout(180000);
  p.on("pageerror",e=>errors.push(e.message));
  // Same canonical format and authored poses as B14, with synthetic save data.
  for(const f of cases){
   await p.goto(fixtureUrl);
   const save={...saved,position:{region:"windstars.base.network."+f.name,layer:f.layer??"L-2",xyz:f.pos,yaw:f.yaw},
    prefs:{...saved.prefs,quality:0,adaptive:false,shake:false},clock:{...saved.clock,flow:false,hour:10.5,mode:0,snow:0,wet:0}};
   await p.evaluate(({slot,save})=>{
     localStorage.setItem(slot,JSON.stringify(save));
     localStorage.setItem("windstars.backup.import","test-backup-unchanged");
   },{slot,save});
   await p.goto(url);
   await p.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("加载失败"));
   const state=await p.evaluate(slot=>{
    const now=JSON.parse(localStorage.getItem(slot));
    return {ready:document.body.dataset.ready,title:document.querySelector("#name")?.textContent,
      position:now.position,debug:!!window.debug, trial:!!sessionStorage.getItem(slot),backup:localStorage.getItem("windstars.backup.import"),
      error:document.querySelector("#loading")?.textContent};
   },slot);
   assert(state.ready==="1"&&!state.debug&&!state.trial&&state.backup==="test-backup-unchanged",JSON.stringify(state));
   assert.deepEqual([state.position.region,state.position.layer],[save.position.region,f.layer??"L-2"]);
   if(f.pitch){
     await p.mouse.move(640,223);await p.mouse.down({button:"right"});
     await p.mouse.move(640,223+f.pitch,{steps:4});await p.mouse.up({button:"right"});
     await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   }
   await p.screenshot({path:join(out,label+"-"+f.id+"-low.png")});
   if(f.id==="joint"){
    await p.tap("#settings");await p.selectOption("#quality",{index:2});await p.tap("#close");
    await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    await p.screenshot({path:join(out,label+"-"+f.id+"-high.png")});
   }
   notes.push({label,f,state});
   console.log("Actual",label,f.id,state.title,JSON.stringify(state.position));
  }
  assert.equal([...touched].filter(k=>k.startsWith("e10b-assets/")).length,label==="patina"?(mode==="nooks"?8:mode==="gear"?6:3):3);
  assert.deepEqual(errors,[]);
  await ctx.close();
 }
 for(const z of cases){
  const [before,after]=notes.filter(x=>x.f.id===z.id);
  const delta=Math.hypot(...before.state.position.xyz.map((v,i)=>v-after.state.position.xyz[i]));
  assert(delta<.035,JSON.stringify({z,delta}));
 }
 writeFileSync(join(out,"fixed-camera.json"),JSON.stringify(notes,null,2)+"\n");
 console.log("PASS exact B14-origin low/high viewport; unchanged linked positions, formal synthetic slot/backup, no runtime debug");
}finally{await browser.close();}
