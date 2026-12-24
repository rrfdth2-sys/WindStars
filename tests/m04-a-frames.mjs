// Only after the single cloud Chromium slot has explicitly been assigned to M04-A.
// No persistent browser profile, external request, real save, pack or Android build.
import {chromium} from "playwright";
import {atTurn} from "../tools/m04-a/entry.mjs";
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from "node:fs";
import {resolve,join,sep,extname} from "node:path";
import {hash,digest,json,inventory,pins} from "../tools/m04-a/pins.mjs";
const [web,dir,before,exe,syntheticFile,out]=process.argv.slice(2);
assert(out&&process.env.WS_M04_BROWSER_SLOT==="M04-A","Wait for the coordinated single Chromium slot.");
const origin="https://appassets.androidplatform.net",root=resolve(web);
const actual=inventory(root),proof=json(join(dir,"native.json")),sight=json(join(dir,"sight.json"));
assert.deepEqual(actual,json(root+".receipt.json").result);
assert.equal(proof.status,"PASS_NATIVE_R8");assert.equal(proof.build.sha256,pins.r8);
assert.equal(sight.planSHA256,proof.planSHA256);
assert.equal(hash(read(join(root,"scenery.glb"))),pins.scenery);
const html=read(join(root,"index.html"),"utf8");
const entry=read(join(root,html.match(/<script[^>]+src="(.*?)"/)[1]),"utf8");
assert(entry.includes("M04_A_CAPTURE")&&entry.includes("m04-a/lichen")&&entry.includes(proof.planSHA256));
const seed=json(syntheticFile);
assert.equal(seed.worldId,"windstars");assert(seed.visits.includes("windstars.test.unmodified"));
seed.position=null;Object.assign(seed.prefs,{quality:0,adaptive:false,volume:0});Object.assign(seed.clock,{hour:10.35,flow:false});
assert(!existsSync(out));mkdirSync(out,{mode:0o700});
const report={world:proof.world,lane:"M04-A",layer:"L0",build:actual,planSHA256:proof.planSHA256,status:"HOLD",
  test:"tests/m04-a-frames.mjs",errors:[],warnings:[],stills:[],timings:[],scenes:{},android:"NOT RUN",
  scope:"Raw local WebGL canvas pairs, fixed still simulation time. Live requestAnimationFrame intervals in a separate sequence. Whole renderer.info after all passes. Cloud SwiftShader, no Android extrapolation."};
const save=(suffix,x)=>write(join(out,suffix),JSON.stringify(x,null,2)+"\n",{flag:"wx",mode:0o600});
const mime={".html":"text/html",".js":"text/javascript",".json":"application/json",".css":"text/css",".glb":"model/gltf-binary",
  ".png":"image/png",".jpg":"image/jpeg",".wasm":"application/wasm",".ktx2":"image/ktx2"};
const browser=await chromium.launch({executablePath:resolve(exe),headless:true,args:[
  "--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
  "--disable-background-timer-throttling","--disable-renderer-backgrounding","--mute-audio",
  "--disable-background-networking","--renderer-process-limit=1"]});
try{
  const context=await browser.newContext({viewport:{width:960,height:540},deviceScaleFactor:.80,isMobile:true,hasTouch:true,serviceWorkers:"block"});
  await context.addInitScript(({origin,data})=>{
    if(location.origin!==origin)return;
    const k="windstars.save.2",old={[k]:data,"wind-stars-v1":JSON.stringify({open:[0,1],found:[5,20]}),
      "windstars.backup.pre2":JSON.stringify({open:[0],found:[5]}),"windstars.backup.import":data,
      ["windstars.u01-g-copy-v2."+k]:data,["windstars.u01-g-ridge-link-copy-v2."+k]:data};
    for(const [name,v] of Object.entries(old))localStorage.setItem(name,v);
    window.__m04TestSeed=old;
  },{origin,data:JSON.stringify(seed)});
  await context.route("**/*",route=>{
    const u=new URL(route.request().url()),p=join(root,decodeURIComponent(u.pathname));
    if(u.origin!==origin||!p.startsWith(root+sep)||route.request().method()!=="GET")return route.abort();
    if(!existsSync(p))return route.fulfill({status:404});
    return route.fulfill({body:read(p),contentType:mime[extname(p)]??"application/octet-stream"});
  });
  const page=await context.newPage();
  page.on("pageerror",e=>report.errors.push(String(e).slice(0,550)));
  page.on("response",r=>{if(r.status()>=400)report.errors.push("HTTP "+r.status()+" "+new URL(r.url()).pathname);});
  page.on("console",m=>{
    const t=m.text();
    if(m.type()==="error"||/shader error|invalid_operation|context lost/i.test(t))report.errors.push(t.slice(0,420));
    if(m.type()==="warning"&&report.warnings.length<5)report.warnings.push(t.slice(0,180));
  });
  await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded",timeout:200000});
  await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.innerText.includes("加载失败"),null,{timeout:240000,polling:300});
  const check=()=>page.evaluate(()=>{
    const canvas=document.querySelector("#world"),guard=canvas.forgeColdReadOnly();
    return {ready:document.body.dataset.ready,probe:typeof canvas.M04_A_CAPTURE,renderer:canvas.getContext("webgl2")?.getParameter(0x1f01),
      guard:{armed:guard.armed,cold:guard.cold,active:guard.activeForge,retained:guard.retained,buffers:guard.buffersEnabled},
      legacy:Object.values(Object.fromEntries(Object.entries(window.__m04TestSeed).map(([name,v])=>[name,localStorage.getItem(name)===v]))).every(Boolean)};
  });
  report.start=await check();
  assert.equal(report.start.ready,"1");assert.equal(report.start.probe,"function");
  assert(report.start.legacy&&report.start.guard.buffers);
  const perform=jobs=>page.evaluate(tasks=>Promise.race([
    document.querySelector("#world").M04_A_CAPTURE(tasks),
    new Promise((_,reject)=>setTimeout(()=>reject(Error("capture timeout")),210000))
  ]),jobs);
  const pair=async (poses,still,n=9)=>{
    const rows=await perform([false,true].map(enabled=>({enabled,pose:poses,still,warm:still?2:3,frames:still?1:n})));
    const a=rows.slice(0,rows.length/2),b=rows.slice(a.length);
    assert.equal(a.length,still?1:n);assert.equal(b.length,a.length);
    for(let i=0;i<a.length;i++){
      for(const k of ["camera","projection","pixels","quality","scale","hour"])assert.deepEqual(a[i][k],b[i][k],k);
      assert(!a[i].enabled&&b[i].enabled);
      if(still)assert.equal(a[i].clock,b[i].clock);
      for(const r of [a[i],b[i]]){
        assert.equal(r.quality,0);assert.equal(r.scale,1);
        assert(r.calls>0&&r.triangles>0&&r.intervalMs>0);
        report.resolution??=r.pixels;assert.deepEqual(r.pixels,report.resolution);
      }
    }
    return [a,b];
  };
  const viewNames=["wide","close","reverse","distance","far-approach","outside","approach"];
  const summaries=frames=>{
    const agg=k=>{
      const v=frames.map(r=>r[k]).sort((a,b)=>a-b);
      return {min:v[0],p50:v[Math.ceil(v.length*.5)-1],p95:v[Math.ceil(v.length*.95)-1],max:v.at(-1)};
    };
    return {n:frames.length,intervalMs:agg("intervalMs"),calls:agg("calls"),triangles:agg("triangles")};
  };
  const measure=async (id,poses)=>{
    const [a,b]=await pair(poses,false);
    // These are complete live frame records, not screenshot readback times.
    const rows=[...a,...b].map(({camera,projection,...r})=>({...r,matricesSHA256:digest([camera,projection])}));
    save(id+"-live.json",rows);
    report.timings.push({id,rowsSHA256:digest(rows),off:summaries(a),on:summaries(b)});
  };
  const seen=new Set();
  for(const record of sight.sight){
    const {site,sweep}=record;
    const beforeRecord=json(join(before,site+"-before.json"));
    assert.equal(beforeRecord.build.sha256,pins.r8);
    const views=[...beforeRecord.cameras,atTurn(beforeRecord)];
    const entries=[];
    for(const i of [1,6,5,0,4]){
      const id=site+"-"+viewNames[i],pose=views[i];
      if(seen.has(digest(pose)))continue;
      seen.add(digest(pose));entries.push(id);
      const data=await pair([pose],true);
      const shots=[];
      for(const [r] of data){
        assert(r.image.startsWith("data:image/png;base64,"));
        const image=Buffer.from(r.image.split(",")[1],"base64");delete r.image;
        assert.equal(image.readUInt32BE(16),r.pixels[0]);assert.equal(image.readUInt32BE(20),r.pixels[1]);
        const file=id+(r.enabled?"-on.png":"-off.png");
        write(join(out,file),image,{flag:"wx",mode:0o600});
        shots.push({...r,file,sha256:hash(image)});
      }
      assert.deepEqual(shots[0].camera.slice(12,15),pose.position);
      if(i===1)assert.notEqual(shots[0].sha256,shots[1].sha256,"No visible close-up delta");
      report.stills.push({id,index:i,pose,shots});
      if([1,6,5].includes(i))await measure(id,[pose]);
      console.log("Paired",id,shots.map(s=>[s.calls,s.triangles]));
    }
    await measure(site+"-edge",sweep.map(p=>p.pose));
    report.scenes[site]={entries,angles:sweep.map(p=>p.angle),reference:digest(beforeRecord.cameras)};
  }
  report.end=await check();
  assert(report.end.legacy&&report.end.guard.buffers);
  assert.deepEqual(report.end.guard,report.start.guard);
  assert.deepEqual(report.errors,[]);
  report.status="PASS_BROWSER_CAPTURE_ONLY";
}finally{
  save("browser.json",report);
  await browser.close();
}
