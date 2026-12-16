// Real production origin; no source imports, geometry hooks or actor warps.
// Existing M02 pose observables and the ordinary touch joystick own results.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {statSync,readFileSync as read,writeFileSync as write,mkdirSync,readdirSync,copyFileSync} from "node:fs";
import {dirname,resolve,join,extname} from "node:path";
import {chromium} from "playwright";
const [before,after,out,terrain,reusableBaseline]=process.argv.slice(2).map(x=>resolve(x));
assert(before&&after&&out&&terrain,"before Web after Web fresh evidence directory field.json");
const hash=b=>createHash("sha256").update(b).digest("hex");
const origin="https://appassets.androidplatform.net";
const controls=JSON.parse(read(terrain)).find(r=>r.id==="creekwind");
const g=process.env.WS_U01_G==="1";
const fieldMargin=process.env.WS_U01_FIELD_MARGIN==="1";
assert(!g||fieldMargin,"G scenery touch scope is the village field-margin batch");
const w=controls.ways.find(q=>q.id===(fieldMargin?"cw-main":"cw-east"));
const points=fieldMargin?w.points.filter(([x])=>x>=303.386&&x<=311.188):w.points;
const lane=points.map(([x,,z])=>[x,z]);
const at=points[fieldMargin?0:4],yaw=fieldMargin?2.09:2.635;
const view=fieldMargin?"field-margin":"east-verge";
const idle=[["m02.creekwind-south",3.6,0,0],["m02.jade-south",3.6,0,0]];
const expected=fieldMargin?[idle[0],g?["m02.jade-west-return",34.70903610252798,0,0]:idle[1],
  ["m02.silver-ridge",3.6,0,0],["m02.tide-ledge",1.8,0,0],[g?"m02.silver-foothills":"m02.north-ring",3.6,0,0]]:idle;
const profile={worldId:"windstars",saveSchemaVersion:2,
  unlocked:["windstars.base.site.meadow","windstars.base.site.mirror"],stars:[],quests:[],items:[],visits:[],enabled:[],
  clock:{hour:10.5,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
  prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
  position:{region:"windstars.base.network.creekwind",layer:"L0",xyz:at.slice(0,3),yaw}};
const slot="windstars.save.2";
const joint=fieldMargin||process.env.WS_U01_JOINT==="1";
const candidateSlot=(g?"windstars.u01-g-copy-v2.":joint?"windstars.u01.":"windstars.m02-dual.")+slot;
const legacy=g?{"wind-stars-v1":"legacy-unused","windstars.backup.pre2":"keep-pre2","windstars.backup.import":"keep-import",
  "windstars.u01-copy-v2.windstars.save.2":"keep-old-candidate"}:{};
const originalEntries=[[slot,JSON.stringify(profile)],...Object.entries(legacy)];
const rule={candidateSlot,scenario:fieldMargin?"sealed U01 "+(g?"G":"F")+", village northwest road, synthetic scoped v2 fixture":"sealed dual M02, first bridge footpath, synthetic v2 fixture",source:hash(read(terrain)),
  camera:profile.position,truth:"Chromium WebGL / SwiftShader; NOT a phone FPS result.",
  overall:"HOLD",android:"NOT RUN",productionRelease:"NOT RUN",runs:[]};
const options={mode:0o700};
mkdirSync(dirname(out),{recursive:true,...options});mkdirSync(out,options);
const flush=()=>write(join(out,"receipt.json"),JSON.stringify(rule,null,2)+"\n");
const files=root=>readdirSync(root,{recursive:true}).sort().flatMap(name=>{
  const f=join(root,name); return statSync(f).isFile()?[{name,bytes:statSync(f).size,sha256:hash(read(f))}]:[];
});
const baseFiles=files(before),afterFiles=files(after);
const assets=a=>a.filter(f=>f.name!=="index.html"&&f.name!=="sw.js"&&!f.name.startsWith("assets/"));
assert.deepEqual(assets(afterFiles),assets(baseFiles),"scene dressing cannot add package resources");
rule.inventory=[baseFiles,afterFiles].map(a=>({files:a.length,bytes:a.reduce((s,f)=>s+f.bytes,0),sha256:hash(JSON.stringify(a))}));
if(fieldMargin){
  assert.equal(rule.inventory[0].sha256,g?"7bca4d008c0df747db74e904cfb8912fde6782d773d4ffa38c54a15b35857598":
    "e100ddf918718ae1a11a2b06ad61d23a953f39cbe2b0480f9bcd6ef553729a05");
  const payload=JSON.parse(read(after+".receipt.json"));
  assert.deepEqual(payload.result,rule.inventory[1]);
  assert.equal(payload.source.regional?.at(-1)?.name,g?"jade-west-return":"north-ring");
  if(g){
    const baseline=JSON.parse(read(before+".receipt.json"));
    assert.equal(payload.source.saveScope,"read-only-v2-to-u01-g-v1");
    assert.equal(payload.source.world,rule.source);
    assert.equal(payload.source.sceneryDerivative,"b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7");
    const {fieldMargin:append,surfaceFlora,...source}=payload.source;
    assert.equal(append.additional,18);
    assert.equal(append.prior,baseline.source.surfaceFlora);
    assert.equal(surfaceFlora,"05ed1640f07ff2b53d984402b32820d9be3aca64f696ddf76f58f08931abfd53");
    const {surfaceFlora:east,...oldSource}=baseline.source;
    assert.deepEqual(source,oldSource);
  }
}
rule.assetsUnchanged=assets(baseFiles).length;flush();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??"/usr/bin/chromium",headless:true,
  args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding"]});
rule.browser=browser.version();
const types={".html":"text/html",".js":"application/javascript",".css":"text/css",".json":"application/json",
  ".wasm":"application/wasm",".png":"image/png",".gltf":"model/gltf+json",".glb":"model/gltf-binary",".jpg":"image/jpeg",".txt":"text/plain"};
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
function nearest(x,z){
  let best=Infinity;
  for(let i=1;i<lane.length;i++){
    const a=lane[i-1],b=lane[i],u=b[0]-a[0],v=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v)));
    best=Math.min(best,Math.hypot(x-a[0]-u*t,z-a[1]-v*t));
  }
  return best;
}
async function witness(root,name) {
  const ctx=await browser.newContext({viewport:fieldMargin?{width:844,height:450}:{width:960,height:526},deviceScaleFactor:fieldMargin?.72:.8,
    hasTouch:true,isMobile:true,serviceWorkers:"block",
    storageState:{cookies:[],origins:[{origin,localStorage:originalEntries.map(([name,value])=>({name,value}))}]}});
  const page=await ctx.newPage(), cdp=await ctx.newCDPSession(page), faults=[];
  const found=new Map();
  const record={name,faults,steps:[],photos:{}};rule.runs.push(record);flush();
  await ctx.route(origin+"/**",async r=>{
    const s=decodeURIComponent(new URL(r.request().url()).pathname);
    const p=join(root,s),t=types[extname(p)]??"application/octet-stream";
    try{assert(p.startsWith(root+"/"));const bytes=read(p);found.set(s,bytes.length);await r.fulfill({status:200,contentType:t,body:bytes});}
    catch(e){if(!["/favicon.ico","/sw.js","/__windstars_installed_build.json"].includes(s))faults.push("missing "+s);
      await r.fulfill({status:404,body:"missing authorized deploy file"});}
  });
  await ctx.route(/^https?:\/\/(?!appassets\.androidplatform\.net)/,r=>r.abort());
  page.on("pageerror",e=>faults.push(String(e).slice(0,700)));
  page.on("console",m=>{if(m.type()==="error"&&!m.text().includes("Failed to load resource"))faults.push(m.text().slice(0,700));});
  const state=()=>page.locator("#world").evaluate(c=>{const d=c.dataset;return {
    xyz:(d.m02Player??"").split(",").map(Number),onGround:d.m02Feet==="true",collider:d.m02AvatarCollider==="true",
    trains:JSON.parse(d.m02DualTrains??"[]"),active:d.m02DualActive??"",
    inWater:/游泳|潜水/.test(document.querySelector("#jump")?.textContent??"")};});
  const touch=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id:17,radiusX:6,radiusY:6,force:1}]});
  try {
    // This existing dual candidate reads its isolated session save slot, not
    // the ordinary phone save. Seed precisely that native v2 entry before boot.
    // G must do its actual cold copy. Seed only the original synthetic keys
    // in context storage, and never pre-fill or force the G destination.
    if(!g)await page.addInitScript(({origin,candidateSlot,profile})=>{
      if(location.origin===origin&&!sessionStorage.getItem(candidateSlot))
        sessionStorage.setItem(candidateSlot,JSON.stringify(profile));
    },{origin,candidateSlot,profile});
    const bootError=page.waitForEvent("pageerror",{timeout:135000}).then(e=>{throw e;});
    await Promise.race([bootError,(async()=>{
      await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("加载失败"),null,{timeout:135000});
    })()]);
    const ready=await page.evaluate(()=>[document.body.dataset.ready,document.querySelector("#loading")?.textContent]);
    assert.equal(ready[0],"1",String(ready[1]));
    await page.waitForFunction(()=>document.querySelector("#perf")?.textContent?.includes("次绘制"),null,{timeout:30000});
    const seed=await state();
    if(g){
      record.joint=await page.locator("#world").evaluate(c=>{
        const d=c.dataset;
        return {lines:JSON.parse(d.m02GRegions??"[]"),
          water:[d.m02ProtectedWater,d.m02JadeReturnProtectedWater,d.m02LakeProtectedWater,d.m02NorthProtected,d.m02FoothillsProtected],
          webGL:!!c.getContext("webgl2"),realProduction:typeof window.debug==="undefined"};
      });
      assert(record.joint.realProduction&&record.joint.webGL);
      const lines=record.joint.lines;
      assert.deepEqual(lines.map(l=>l.owner),expected.map(e=>e[0]));
      assert.equal(lines.flatMap(l=>l.stations).length,14);
      assert.equal(lines.flatMap(l=>l.seams).length,4);
      assert.equal(new Set(lines.map(l=>l.vehicle)).size,5);
      assert(record.joint.water.every(v=>/^[a-f0-9]{64}$/.test(v)));
      const delta=Math.hypot(...seed.xyz.map((v,i)=>v-at[i]));
      assert(delta<.05,"restored synthetic v2 not at local fixture");record.restoreErrorM=delta;
    }
    record.seed=seed;flush();
    assert.deepEqual(seed.trains,expected);assert(!seed.active&&seed.collider);
    assert(Math.hypot(seed.xyz[0]-at[0],seed.xyz[2]-at[2])<.035,"unintended spawn change");
    const perf=(await page.locator("#perf").textContent()).match(/(\d+) 次绘制\s+(\d+) 三角面\s+(\d+) 刚体\s+(\d+) 碰撞体/);
    assert(perf,"native render witness missing");record.samePoseRender={draws:+perf[1],triangles:+perf[2],bodies:+perf[3],colliders:+perf[4]};
    const shot=join(out,name+"-"+view+".png");
    record.photos.verge=hash(await page.screenshot({path:shot,timeout:22500}));
    flush();
    const k=await page.locator("#stick").boundingBox();assert(k);
    const ux=k.x+k.width*.5,uy=k.y+k.height*.5;
    let prev=seed.xyz;
    for(const i of fieldMargin?[4,8,12,8,4,0]:[8,12,15,12,8,4]){
      const [gx,gz]=lane[i];
      let current,down=false;
      const start=Date.now();
      try{
        do{
          current=await state();
          if(!current.xyz.every(Number.isFinite)||current.xyz.length!==3)throw Error("missing live current position");
          const [x,,z]=current.xyz,dx=gx-x,dz=gz-z,m=Math.hypot(dx,dz);
          record.steps.push({xyz:current.xyz,lateralM:nearest(x,z),onGround:current.onGround,collider:current.collider,
            twoServicesUnchanged:JSON.stringify(current.trains)===JSON.stringify(seed.trains),notRiding:!current.active,water:current.inWater,
            distanceSinceSampleM:Math.hypot(x-prev[0],z-prev[2])});
          prev=current.xyz;
          if(m<.28)break;
          const r=m<.85?10:m<1.7?17:26, c=Math.cos(yaw),s=Math.sin(yaw);
          const X=ux+r*(c*dx+s*dz)/m,Y=uy+r*(-s*dx+c*dz)/m;
          await touch(down?"touchMove":"touchStart",X,Y);down=true;
          assert(Date.now()-start<27500,"touch cannot reach terrain-checked shoulder "+i+" from "+JSON.stringify(current));
          await sleep(m<1.7?120:160);
        }while(true);
      }finally{if(down)await touch("touchEnd");}
    }
    const finish=await state();
    assert.deepEqual(finish.trains,seed.trains);
    record.travelM=record.steps.reduce((n,s)=>n+s.distanceSinceSampleM,0);
    record.maxLateralM=Math.max(...record.steps.map(s=>s.lateralM));
    record.groundedFraction=record.steps.filter(s=>s.onGround).length/record.steps.length;
    record.returnM=Math.hypot(finish.xyz[0]-at[0],finish.xyz[2]-at[2]);
    assert(record.travelM>10&&record.returnM<.39&&record.maxLateralM<.70&&record.groundedFraction>=.93&&
      record.steps.every(s=>s.collider&&!s.water&&s.twoServicesUnchanged&&s.notRiding));
    assert.equal(faults.length,0,faults.join("\n"));
    const finalSave=await page.evaluate(({candidateSlot,g,keys})=>{
      return {original:keys.map(k=>[k,localStorage.getItem(k)]),
        scoped:JSON.parse((g?localStorage:sessionStorage).getItem(candidateSlot))};
    },{candidateSlot,g,keys:originalEntries.map(([k])=>k)});
    assert.deepEqual(finalSave.original,originalEntries,"ordinary save/backup collided with candidate");
    assert.equal(finalSave.scoped.position?.region,profile.position.region);
    assert.equal(finalSave.scoped.position?.layer,"L0");
    record.saveIsolation=true;
    if(g)record.originalSlotsByteIdentical=originalEntries.length;
    record.requests={files:found.size,bytes:[...found.values()].reduce((a,b)=>a+b,0)};
    record.result="PASS";
    flush();
    console.log(name,record.samePoseRender,"path",record.travelM,record.returnM,"ground",record.groundedFraction);
  }catch(e){record.result="HOLD";record.error=String(e.stack??e);flush();throw e;}
  finally{await ctx.close();}
}
try{
  if(reusableBaseline) {
    // Reuse only an identical, proved comparison half; avoids repeating a
    // production Web cold start when the synthetic save and control did not change.
    const old=JSON.parse(read(reusableBaseline)), control=old.runs.find(r=>r.name==="before");
    assert.equal(old.source,rule.source);
    if(joint)assert.equal(old.candidateSlot,candidateSlot,"cannot reuse a different save namespace");
    assert.equal(old.browser,rule.browser);
    assert.deepEqual(old.camera,rule.camera);
    assert.deepEqual(old.inventory[0],rule.inventory[0]);
    assert(control?.result==="PASS"&&control.saveIsolation&&control.faults.length===0&&control.steps.length>20);
    const photo=join(dirname(reusableBaseline),"before-"+view+".png");
    assert.equal(hash(read(photo)),control.photos.verge);
    copyFileSync(photo,join(out,"before-"+view+".png"));
    rule.controlReceiptSha256=hash(read(reusableBaseline));
    rule.runs.push(control);flush();
  }else await witness(before,"before");
  await witness(after,"after");
  const [a,b]=rule.runs;
  if(g){
    assert.deepEqual(a.joint,b.joint,"visual overlay changed live service or water identity");
    assert(a.seed.xyz.every((v,i)=>Math.abs(v-b.seed.xyz[i])<.002),"same-camera start diverged");
    assert.notEqual(a.photos.verge,b.photos.verge,"no independently captured pose frames");
  }
  assert.equal(a.samePoseRender.colliders,b.samePoseRender.colliders,"nonblocking batch changed physical scene");
  assert.equal(a.samePoseRender.bodies,b.samePoseRender.bodies,"bad physical scene baseline");
  rule.diff={draws:b.samePoseRender.draws-a.samePoseRender.draws,
    triangles:b.samePoseRender.triangles-a.samePoseRender.triangles,
    worldArchiveBytes:rule.inventory[1].bytes-rule.inventory[0].bytes,
    textureBytes:0,colliders:0};
  rule.overall="PASS";
  flush();
}finally{await browser.close();}
