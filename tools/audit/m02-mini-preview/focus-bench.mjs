import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {extname,join,resolve} from "node:path";
const [mode,...conditions]=process.argv.slice(2), out=resolve("private");
const app=resolve("../perf-preview/evidence",mode+"-apk"),origin="https://appassets.androidplatform.net";
const seed=read(join("../perf-preview/evidence",mode+"-seed.json"),"utf8"), key="windstars.save.2";
const browser=await chromium.launch({executablePath:"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
const hold=ms=>new Promise(r=>setTimeout(r,ms));
try{for(let seq=0;seq<conditions.length;seq++){
 const cond=conditions[seq],profile=cond==="bufferOff";
 const ctx=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.42,isMobile:true,hasTouch:true,serviceWorkers:"block"});
 await ctx.addInitScript(({origin,seed,key,profile,cond})=>{
  if(location.origin!==origin)return;
  if(!sessionStorage.getItem("perf-seeded")){localStorage.setItem(key,seed);sessionStorage.setItem("perf-seeded","1");}
  let g=null,draw=0,tri=0,gpuCtx=null,phase="",last=0;
  const samples=[],long=[],controls=[];
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,opt,...rest){
    const world=this.id==="world"&&kind.startsWith("webgl");
    const use=world&&profile?{...opt,preserveDrawingBuffer:false}:opt;
    const result=Reflect.apply(original,this,[kind,use,...rest]);
    if(world&&result&&result!==g){
      g=result;gpuCtx={requested:opt?.preserveDrawingBuffer,webgl:kind,attrs:g.getContextAttributes(),renderer:g.getParameter(g.RENDERER)};
      for(const fn of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"]){
        const orig=g[fn]; if(!orig)continue;
        g[fn]=function(...args){
          if(phase){draw++;if(args[0]===g.TRIANGLES)tri+=(fn.startsWith("drawElements")?args[1]:args[2])*(fn.endsWith("Instanced")?args.at(-1):1)/3;}
          return Reflect.apply(orig,this,args);
        };
      }
    }
    return result;
  };
  const sample=t=>{
    if(phase&&draw){if(last)samples.push({phase,ms:t-last,draw,tri});last=t;}
    draw=tri=0;requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
  new PerformanceObserver(list=>{
    if(phase)for(const e of list.getEntries())long.push({phase,t:e.startTime,ms:e.duration});
  }).observe({type:"longtask",buffered:false});
  document.addEventListener("pointerdown",e=>{if(phase)controls.push({phase,tag:e.target.id,trusted:e.isTrusted,t:performance.now()});},true);
  window.wsPerf={count(s){return samples.filter(x=>x.phase===s).length;},phase(s){phase=s;last=0;draw=tri=0;},data(){return {samples,long,controls,gpuCtx,paint:{width:g?.drawingBufferWidth,height:g?.drawingBufferHeight},old:localStorage.getItem(key)===seed};}};
 },{origin,seed,key,profile,cond});
 const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json"};
 const root=cond==="mini"?resolve(out,mode+"-final"):app;
 await ctx.route("**/*",r=>{
  const u=new URL(r.request().url()), f=join(root,decodeURIComponent(u.pathname));
  if(u.origin!==origin||!f.startsWith(root+"/"))return r.abort();
  try{return r.fulfill({status:200,body:read(f),contentType:mime[extname(f)]??"application/octet-stream"});}catch{return r.fulfill({status:404});}
 });
 const page=await ctx.newPage(), cdp=await ctx.newCDPSession(page), errors=[];
 page.on("pageerror",e=>errors.push(String(e)));
 await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:240000});
 const boot=await page.evaluate(()=>({ready:document.body.dataset.ready,load:document.querySelector("#loading")?.textContent}));assert.equal(boot.ready,"1",JSON.stringify(boot));
 const readPose=()=>page.locator("#world").evaluate(e=>e.dataset.m02UnifiedYard?JSON.parse(e.dataset.m02UnifiedYard).dock?.player:e.dataset.m02Player);
 const shaftState=()=>page.locator("#world").evaluate(e=>({phase:e.dataset.m02RidePhase,v:Number(e.dataset.m02Speed),s:Number(e.dataset.m02RailS),player:e.dataset.m02Player,cart:e.dataset.m02Cart,seatedFeet:e.dataset.m02Feet,board:e.dataset.m02CanBoard}));
 let startRail;
 if(mode==="shaft"){
   await page.locator('#m02-rail-controls [data-m02="board"]').tap({timeout:50000});
   await page.waitForFunction(()=>document.querySelector("#world").dataset.m02RidePhase==="ride",null,{timeout:45000});
   startRail=await shaftState();assert.equal(startRail.v,0);assert.equal(startRail.phase,"ride");
 }
 let phases={start:await readPose(),startRail};const set=p=>page.evaluate(p=>window.wsPerf.phase(p),p);
 const touch=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y,id:1}]});
 const budget=(p,n)=>page.waitForFunction(([p,n])=>window.wsPerf.count(p)>=n,[p,n],{timeout:90000,polling:500});
 console.log(JSON.stringify({mode,cond,stage:"prepared"}));
 await set("still");await budget("still",12);await set("");
 console.log(JSON.stringify({mode,cond,stage:"still recorded"}));
 await set("turn");
 const screen=await page.locator("#world").boundingBox();
 const x0=Math.floor(screen.width*.68),y0=Math.floor(screen.height*.40);
 assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==="world",[x0,y0]));
 await touch("touchStart",x0,y0);
 for(let i=1;i<=10;i++){await touch("touchMove",x0+i*7,y0);await hold(90);}
 await touch("touchEnd",x0,y0);
 await budget("turn",16);await set("");phases.afterLook=await readPose();
 console.log(JSON.stringify({mode,cond,stage:"trusted view swipe recorded"}));
 if(mode==="shaft"){
   phases.afterLookRail=await shaftState();
   assert.equal(phases.afterLookRail.phase,"ride");assert.equal(phases.afterLookRail.v,0);
   assert.equal(phases.afterLookRail.s,startRail.s);assert.equal(phases.afterLookRail.player,startRail.player);
   await page.locator('#m02-rail-controls [data-m02="exit"]').tap({timeout:50000});
   await page.waitForFunction(()=>document.querySelector("#world").dataset.m02RidePhase==="walk",null,{timeout:45000});
 }
 await set("stick");
 const stick=await page.locator("#stick").boundingBox(),sx=stick.x+stick.width/2,sy=stick.y+stick.height/2;
 await touch("touchStart",sx,sy);await touch("touchMove",sx,sy-28);
 await budget("stick",10);await touch("touchEnd",sx,sy);
 await set("");phases.afterWalk=await readPose();
 const d=await page.evaluate(()=>window.wsPerf.data());
 assert(d.controls.some(t=>t.trusted&&t.phase==="turn"&&t.tag==="world")); assert(d.controls.some(t=>t.trusted&&t.phase==="stick"));
 assert.deepEqual(errors,[]);assert(d.old);
 const quant=(a,q)=>a.length?a.sort((x,y)=>x-y)[Math.ceil(a.length*q)-1]:null;
 write(join(out,"focus-"+mode+"-"+seq+"-"+cond+".partial.json"),JSON.stringify({phases,...d},null,2)+"\n");
 const stats={};
 for(const phase of ["still","turn","stick"]){
  const rows=d.samples.filter(x=>x.phase===phase), N=d.long.filter(x=>x.phase===phase);
  assert(rows.length>=10,JSON.stringify({phase,n:rows.length,boot}));
  stats[phase]={n:rows.length,p50:quant(rows.map(x=>x.ms),.5),p95:quant(rows.map(x=>x.ms),.95),draw50:quant(rows.map(x=>x.draw),.5),tri50:quant(rows.map(x=>x.tri),.5),long:N.length,longMs:N.reduce((s,x)=>s+x.ms,0)};
 }
 const result={status:"PASS_CHROMIUM_DIAGNOSTIC",mode,cond,seq,phases,stats,raw:d,browser:browser.version(),notAndroid:true};
 write(join(out,"focus-"+mode+"-"+seq+"-"+cond+".json"),JSON.stringify(result,null,2)+"\n");
 console.log(JSON.stringify({...result,raw:{gpuCtx:d.gpuCtx,paint:d.paint,controls:d.controls}}));
 await ctx.close();
}}finally{await browser.close();}
