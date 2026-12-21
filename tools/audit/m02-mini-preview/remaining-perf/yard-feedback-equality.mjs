import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {chromium} from "playwright";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync} from "node:fs";
import {extname,join,resolve} from "node:path";
const [mode,...conditions]=process.argv.slice(2), out=resolve("private");
const app=resolve(out,mode+"-final"),origin="https://appassets.androidplatform.net";
const seed=read(join("../perf-preview/evidence",mode+"-seed.json"),"utf8"), key="windstars.save.2";
const browser=await chromium.launch({executablePath:"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
const hold=ms=>new Promise(r=>setTimeout(r,ms));
try{for(let seq=0;seq<conditions.length;seq++){
 const cond=conditions[seq],profile=cond==="bufferOff";
 const ctx=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.42,isMobile:true,hasTouch:true,serviceWorkers:"block"});
 await ctx.addInitScript(({origin,seed,key,profile,cond})=>{
  if(location.origin!==origin)return;
  if(!sessionStorage.getItem("perf-seeded")){localStorage.setItem(key,seed);sessionStorage.setItem("perf-seeded","1");}
  let phase="",row=null,previous=0;const samples=[],controls=[];
  window.__perf={
   begin(t){if(!phase)return;row={phase,ms:previous?t-previous:null,frameStart:performance.now(),steps:0,simMs:0,rapierMs:0,rapierSteps:0,submitMs:0,railMs:0,gameMs:0,zoneMs:0,waterMs:0,followMs:0,queryRebuildMs:0,queryRebuilds:0,turnoutMs:0,liftLogicMs:0,installedPortMs:0,yardPrepareMs:0,yardDeskMs:0,yardFloorMs:0,yardBodyMs:0,yardObstacleMs:0,yardHardwareMs:0,pointObserveMs:0,pointOccupiedMs:0,pointScopeCalls:0,pointNativeShapeReads:0,pointExactRepeatedInputs:0,pointRepeatHitMismatches:0,pointRepeatedPresentHits:0};previous=t;},
   time(k,f){if(!row)return f();const t=performance.now();try{return f();}finally{row[k]+=performance.now()-t;if(k==="simMs")row.steps++;if(k==="rapierMs")row.rapierSteps++;if(k==="queryRebuildMs")row.queryRebuilds++;}},
   stats(n,d,m,h){if(row){row.pointScopeCalls++;row.pointNativeShapeReads+=n;row.pointExactRepeatedInputs+=d;row.pointRepeatHitMismatches+=m;row.pointRepeatedPresentHits+=h;}},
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
  if(/^\/assets\/m02-loaded-field-preview-.*\.js$/.test(u.pathname)){
    const T=body.toString(), n=/(\.lift\.step\([^;]*\);)([A-Za-z_$0-9]+\.world\.updateSceneQueries\(\))/g;
    assert.equal([...T.matchAll(n)].length,1);
    body=T.replace(n,(_,a,b)=>a+"window.__perf.time('queryRebuildMs',()=>"+b+")");
    const n2=/([A-Za-z_$0-9]+\.lift\.step\([^;]*\));window\.__perf/g;
    assert.equal([...body.matchAll(n2)].length,1);
    body=body.replace(n2,(_,a)=>"window.__perf.time('liftLogicMs',()=>"+a+");window.__perf");
    const n3=/([A-Za-z_$0-9]+)=([A-Za-z_$0-9]+\.installed\(\)),/g;
    assert([...body.matchAll(n3)].length>=1);
    body=body.replace(n3,(_,a,b)=>a+"=window.__perf.time('installedPortMs',()=>"+b+"),");
  }
  if(/^\/assets\/m02-shaft-entry-.*\.js$/.test(u.pathname)){
    const T=body.toString(),n="return Y.update(n,r),i.step(n,r)";
    assert.equal(T.split(n).length,2);
    body=T.replace(n,"return window.__perf.time('turnoutMs',()=>Y.update(n,r)),i.step(n,r)");
  }
  if(/^\/assets\/m02-unified-yard\.local-.*\.js$/.test(u.pathname)){
    let T=body.toString();
    for(const [q,k] of [["F.prepareFixed(z)","yardPrepareMs"],["x.step(F.tick)","yardDeskMs"]]){
      assert.equal(T.split(q).length,2);
      T=T.replace(q,`window.__perf.time('${k}',()=>${q})`);
    }
    const f='y("call").disabled=!l()';
    assert.equal(T.split(f).length,2);
    body=T.replace(f,`y("call").disabled=!window.__perf.time('yardFloorMs',()=>l())`).replace('y("park").disabled=!l()',`y("park").disabled=!window.__perf.time('yardFloorMs',()=>l())`);
    T=body;
    const h="const l={west:h(\"west\"),east:h(\"east\")},o={passenger:E(\"passenger\",l)";
    assert.equal(T.split(h).length,2);
    T=T.replace(h,`const l={west:window.__perf.time("yardHardwareMs",()=>h("west")),east:window.__perf.time("yardHardwareMs",()=>h("east"))},o={passenger:E("passenger",l)`);

    const owners='passenger:E("passenger",l),mine:E("mine",l)';
    assert.equal(T.split(owners).length,2);
    T=T.replace(owners,'passenger:window.__perf.time("yardBodyMs",()=>E("passenger",l)),mine:window.__perf.time("yardBodyMs",()=>E("mine",l))');
    const orig='for(const V of Q){if(m[V.zone])continue;const Z=Ye({position:V.p,tangent:V.t}),n=Z.p.clone().addScaledVector(Z.u,1.03);g.intersectionWithShape(n,Z.q,new oe.Cuboid(.19,.79,1.12),void 0,void 0,void 0,void 0,y)&&(m[V.zone]=!0)}';
    assert.equal(T.split(orig).length,2);
    let use=orig;
    if(cond==="geometry") {
      T=T.replace("function j(S){const l=", "const immutableDeskShapes=Q.map(V=>{const Z=Ye({position:V.p,tangent:V.t});return {zone:V.zone,p:Z.p.clone().addScaledVector(Z.u,1.03),q:Z.q,shape:new oe.Cuboid(.19,.79,1.12)}});function j(S){const l=");
      use='for(const V of immutableDeskShapes){if(m[V.zone])continue;g.intersectionWithShape(V.p,V.q,V.shape,void 0,void 0,void 0,void 0,y)&&(m[V.zone]=!0)}';
    }
    const occupancy='const T=a=>{const d=b[a],w=new Set;for(const[v,M]of[[d.old,d.at],[d.branch,0]])for(let O=0;O<5.01;O+=.22){const P=Ye(v.at(M+O)),I=c.intersectionWithShape(P.p.clone().addScaledVector(P.u,.7),P.q,new oe.Cuboid(.23,.9,1.38),';
    assert.equal(T.split(occupancy).length,2);
    T=T.replace(occupancy,'const T=a=>{const d=b[a],w=new Set,pr=new Map,buf=new DataView(new ArrayBuffer(4));let sr=0,sm=0,sh=0;for(const[v,M]of[[d.old,d.at],[d.branch,0]])for(let O=0;O<5.01;O+=.22){const P=Ye(v.at(M+O)),jp=P.p.clone().addScaledVector(P.u,.7);sr++;const ik=[jp.x,jp.y,jp.z,P.q.x,P.q.y,P.q.z,P.q.w].map(x=>{buf.setFloat32(0,x);return buf.getUint32(0)}).join("/");const I=c.intersectionWithShape(jp,P.q,new oe.Cuboid(.23,.9,1.38),');
    const tail='return[...w]};function W(a){const d=q[a];';
    assert.equal(T.split(tail).length,2);
    const qtail='I&&w.add(I)}return[...w]};function W(a){const d=q[a];';
    assert.equal(T.split(qtail).length,2);
    T=T.replace(qtail,'if(pr.has(ik)){if(pr.get(ik)!==I)sm++;if(I)sh++;}else pr.set(ik,I);I&&w.add(I)}window.__perf.stats(sr,sr-pr.size,sm,sh);'+tail);
    const obs='const w=d.observe(),v={main:"through",west:"store"}';
    assert.equal(T.split(obs).length,2);
    T=T.replace(obs,'const w=window.__perf.time("pointObserveMs",()=>d.observe()),v={main:"through",west:"store"}');
    const occ='occupied:T(a).map(M=>l.get(M.handle).id)';
    assert.equal(T.split(occ).length,2);
    T=T.replace(occ,'occupied:window.__perf.time("pointOccupiedMs",()=>T(a)).map(M=>l.get(M.handle).id)');
    body=T.replace(orig,"window.__perf.time('yardObstacleMs',()=>{"+use+"});");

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
 await set("still");await budget("still",10);await set("");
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
 assert.deepEqual(errors,[]);assert(d.old);assert.equal(instrumented,1);
 const quant=(a,q)=>a.length?a.sort((x,y)=>x-y)[Math.ceil(a.length*q)-1]:null;
 write(join(out,"remaining-perf/"+mode+"-"+seq+"-"+cond+".partial.json"),JSON.stringify({phases,...d},null,2)+"\n");
 const stats={};
 for(const phase of ["still","turn","stick"]){
  const rows=d.samples.filter(x=>x.phase===phase), N=d.long.filter(x=>x.phase===phase);
  assert(rows.length>=10,JSON.stringify({phase,n:rows.length,boot}));
  stats[phase]={n:rows.length,p50:quant(rows.map(x=>x.ms),.5),p95:quant(rows.map(x=>x.ms),.95),draw50:quant(rows.map(x=>x.draw),.5),tri50:quant(rows.map(x=>x.tri),.5),long:N.length,longMs:N.reduce((s,x)=>s+x.ms,0)};
 }
 const result={status:"PASS_CHROMIUM_DIAGNOSTIC",mode,cond,seq,phases,stats,raw:d,browser:browser.version(),notAndroid:true};
 write(join(out,"remaining-perf/"+mode+"-"+seq+"-"+cond+".json"),JSON.stringify(result,null,2)+"\n");
 console.log(JSON.stringify({...result,raw:{gpuCtx:d.gpuCtx,paint:d.paint,controls:d.controls}}));
 await ctx.close();
}}finally{await browser.close();}
