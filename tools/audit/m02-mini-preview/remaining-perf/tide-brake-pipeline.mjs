import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {chromium} from "playwright";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync} from "node:fs";
import {extname,join,resolve} from "node:path";
const [mode,...conditions]=process.argv.slice(2), out=resolve("private");
const app=resolve(out,mode+"-final"),origin="https://appassets.androidplatform.net";
const seed=read(resolve("seed.json"),"utf8"), key="windstars.save.2";
const browser=await chromium.launch({executablePath:"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
const hold=ms=>new Promise(r=>setTimeout(r,ms));
try{for(let seq=0;seq<conditions.length;seq++){
 const cond=conditions[seq],profile=cond==="bufferOff";
 const ctx=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.42,isMobile:true,hasTouch:true,serviceWorkers:"block"});
 await ctx.addInitScript(({origin,seed,key,profile,cond})=>{
  if(location.origin!==origin)return;
  if(!sessionStorage.getItem("perf-seeded")){localStorage.setItem(key,seed);sessionStorage.setItem("perf-seeded","1");}
  let phase="",row=null,previous=0,activeForecast=0;const samples=[],controls=[];
  window.__perf={
   begin(t){if(!phase)return;row={phase,ms:previous?t-previous:null,frameStart:performance.now(),steps:0,simMs:0,rapierMs:0,rapierSteps:0,submitMs:0,railMs:0,gameMs:0,zoneMs:0,waterMs:0,followMs:0,queryRebuildMs:0,queryRebuilds:0,forecastMs:0,forecastN:0,travelMs:0,travelN:0,castMs:0,castN:0,overlapMs:0,overlapN:0,detail:{}};previous=t;},
   time(k,f){if(!row)return f();const t=performance.now();try{return f();}finally{row[k]+=performance.now()-t;if(k==="simMs")row.steps++;if(k==="forecastMs")row.forecastN++;if(k==="travelMs")row.travelN++;if(k==="castMs")row.castN++;if(k==="overlapMs")row.overlapN++;if(k==="rapierMs")row.rapierSteps++;if(k==="queryRebuildMs")row.queryRebuilds++;}},
   forecast(f){if(!row)return f();activeForecast++;try{return this.time('forecastMs',f);}finally{activeForecast--;}},
   inner(k,f){if(!row||!activeForecast)return f();const t=performance.now();try{return f();}finally{const a=row.detail[k]??=[0,0];a[0]++;a[1]+=performance.now()-t;}},
   done(draw,tri){if(!row)return;row.jsMs=performance.now()-row.frameStart;delete row.frameStart;row.draw=draw;row.tri=tri;if(samples.length<1000)samples.push(row);row=null;},
  };
  document.addEventListener("pointerdown",e=>{if(phase)controls.push({phase,tag:e.target.id,trusted:e.isTrusted});},true);
  window.wsPerf={count(s){return samples.filter(x=>x.phase===s&&x.ms!==null).length;},phase(s){phase=s;previous=0;row=null;},data(){return {samples:samples.filter(x=>x.ms!==null),long:[],controls,old:localStorage.getItem(key)===seed};}};
 },{origin,seed,key,profile,cond});
 const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json"};
 const root=app;
 const expected={shaft:"e5bd12e8b2afb1fa7b12a4b9452f07fb8f89a52d5e245d751b5b7ea30729fafb",yard:"a1d0455aa2a8147d5a10e61906d45291abbb2a88d0c443396f29b7169d2f8233"}[mode];
 const digest=x=>createHash("sha256").update(x).digest("hex");
 const entries=readdirSync(root,{recursive:true}).sort().flatMap(name=>{const f=join(root,name);return statSync(f).isFile()?[{name,bytes:statSync(f).size,sha256:digest(read(f))}]:[]});
 assert.equal(digest(JSON.stringify(entries)),expected);
 let instrumented=0;
 const instrument=s=>{
  const sub=(before,after,n=1)=>{assert.equal(s.split(before).length,n+1,before);s=s.replaceAll(before,after);};
  const mark=mode==="yard"?"il":"al";
  sub("a.info.reset(),$l+="+mark,"a.info.reset(),window.__perf.begin(K),$l+="+mark);
  sub(")c6(h1),Kn-=h1",")window.__perf.time('simMs',()=>c6(h1)),Kn-=h1");
  sub("this.world.step()","window.__perf.time('rapierMs',()=>this.world.step())",4);
  sub("const Zl=O?.tick(K)","const Zl=window.__perf.time('railMs',()=>O?.tick(K))");
  sub("I.tick(W0,Jl,U2||!!Xn(\"Space\"),ml)","window.__perf.time('gameMs',()=>I.tick(W0,Jl,U2||!!Xn(\"Space\"),ml))");
  sub("z.tick(P),N.tick(K,P,f)","window.__perf.time('zoneMs',()=>z.tick(P)),window.__perf.time('waterMs',()=>N.tick(K,P,f))");
  sub("m.draw(Kn/h1),d6("+mark+")","m.draw(Kn/h1),window.__perf.time('followMs',()=>d6("+mark+"))");
  sub("a.render(d,i),f>=2","window.__perf.time('submitMs',()=>a.render(d,i)),window.__perf.done(a.info.render.calls,a.info.render.triangles),f>=2");
  return s;
 };
 await ctx.route("**/*",r=>{
  const u=new URL(r.request().url()), f=join(root,decodeURIComponent(u.pathname));
  if(u.origin!==origin||!f.startsWith(root+"/"))return r.abort();
  let body;try{body=read(f)}catch{return r.fulfill({status:404});}
  if(/^\/assets\/index-.*\.js$/.test(u.pathname)){instrumented++;body=instrument(body.toString());}
  if(/^\/assets\/m02-dual-entry-.*\.js$/.test(u.pathname)){
    let f=body.toString();
    const sub=(a,b)=>{assert.equal(f.split(a).length,2,a);f=f.replace(a,b);};
    sub("Tt(l,l+ne*be)","window.__perf.forecast(()=>Tt(l,l+ne*be))");
    const matches=[...f.matchAll(/Tt\(l,l\+[^)]+\)/g)].map(x=>x[0]);
    assert.equal(matches.length,2,JSON.stringify(matches));
    sub(matches[1],"window.__perf.time('travelMs',()=>"+matches[1]+")");
    sub("y.intersectionWithShape(me,_.q,W,void 0,void 0,void 0,void 0,fe)","window.__perf.time('overlapMs',()=>y.intersectionWithShape(me,_.q,W,void 0,void 0,void 0,void 0,fe))");
    const cast=[...f.matchAll(/y\.castShape\([^;]*?\bfe\)/g)].map(x=>x[0]).filter(x=>x.length<200);
    assert.equal(cast.length,1,JSON.stringify(cast));
    sub(cast[0],"window.__perf.time('castMs',()=>"+cast[0]+")");
    const bracket=(a,k)=>sub(a,"window.__perf.inner('"+k+"',()=>"+a+")");
    sub("I=xe(ne.at(t))","I=window.__perf.inner('sampleStart',()=>xe(ne.at(t)))");
    bracket("a.stream(I.p)","stream");

    sub("function _e(t,n){","function _e(t,n){return window.__perf.inner('worldQuery',()=>_eg(t,n));}function _eg(t,n){");
    body=f;
  }
  if(/^\/assets\/m02-shaft-entry-.*\.js$/.test(u.pathname)){
    let T=body.toString();
    const sub=(a,b)=>{assert.equal(T.split(a).length,2,a);T=T.replace(a,b);};
    const wrap=(a,k)=>sub(a,"window.__perf.inner('"+k+"',()=>"+a+")");
    wrap("Y.probe(n,r,u)","junction");
    wrap("t.query(n,r,u)","checkedWorldDispatch");
    wrap("G(a+E<2*i.seam?0:1)","portalDockProof");
    wrap("o.admitted(m.link,()=>k(y))","fixedSeamProof");
    sub("Y.bind(w);","Y.bind((...args)=>window.__perf.inner('checkedGate',()=>w(...args)));");
    sub('const x=(n,r,u)=>s()?', "const x=(n,r,u)=>window.__perf.inner('outerLease',()=>s())?");
    body=T.replaceAll(/([A-Za-z_$0-9]+)\.updateSceneQueries\(\)/g,(s)=>"window.__perf.time('queryRebuildMs',()=>"+s+")");

  }
  return r.fulfill({status:200,body,contentType:mime[extname(f)]??"application/octet-stream"});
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
 for(let i=1;i<=7;i++){await touch("touchMove",x0+i*7,y0);await hold(90);}
 await touch("touchEnd",x0,y0);
 await budget("turn",12);await set("");phases.afterLook=await readPose();
 console.log(JSON.stringify({mode,cond,stage:"trusted view swipe recorded"}));
 if(mode==="shaft"){
   phases.afterLookRail=await shaftState();
   assert.equal(phases.afterLookRail.phase,"ride");assert.equal(phases.afterLookRail.v,0);
   assert.equal(phases.afterLookRail.s,startRail.s);assert.equal(phases.afterLookRail.player,startRail.player);
 }
 await set("depart"); 
 const forward=await page.locator('#m02-rail-controls [data-m02="forward"]').boundingBox();
 assert(forward);
 await touch("touchStart",forward.x+forward.width/2,forward.y+forward.height/2);
 await budget("depart",10); await touch("touchEnd",0,0);
 await set(""); phases.depart=await shaftState();
 const d=await page.evaluate(()=>window.wsPerf.data());
 assert(d.controls.some(t=>t.trusted&&t.phase==="turn"&&t.tag==="world")); assert(d.controls.some(t=>t.trusted&&t.phase==="depart"));
 assert.deepEqual(errors,[]);assert(d.old);assert.equal(instrumented,1);
 const quant=(a,q)=>a.length?a.sort((x,y)=>x-y)[Math.ceil(a.length*q)-1]:null;
 write(join(out,"remaining-perf/"+mode+"-"+seq+"-"+cond+".partial.json"),JSON.stringify({phases,...d},null,2)+"\n");
 const stats={};
 for(const phase of ["still","turn","depart"]){
  const rows=d.samples.filter(x=>x.phase===phase), N=d.long.filter(x=>x.phase===phase);
  assert(rows.length>=10,JSON.stringify({phase,n:rows.length,boot}));
  stats[phase]={n:rows.length,p50:quant(rows.map(x=>x.ms),.5),p95:quant(rows.map(x=>x.ms),.95),draw50:quant(rows.map(x=>x.draw),.5),tri50:quant(rows.map(x=>x.tri),.5),long:N.length,longMs:N.reduce((s,x)=>s+x.ms,0)};
 }
 const result={status:"PASS_CHROMIUM_DIAGNOSTIC",mode,cond,seq,phases,stats,raw:d,browser:browser.version(),notAndroid:true};
 write(join(out,"remaining-perf/"+mode+"-"+seq+"-"+cond+".json"),JSON.stringify(result,null,2)+"\n");
 console.log(JSON.stringify({...result,raw:{gpuCtx:d.gpuCtx,paint:d.paint,controls:d.controls}}));
 await ctx.close();
}}finally{await browser.close();}
