// Isolated overlay in a copy of V01-E. No writes to world or app data.
import {withBrowser,manual,ready} from "./browser.mjs";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
const read=p=>JSON.parse(readFileSync(p));
const sha=b=>createHash("sha256").update(b).digest("hex");
const key=o=>sha(JSON.stringify(o));
const cache=process.argv[2];
const channelOnly=process.argv.includes("--channel");
const garden=process.argv.includes("--garden");
const digest=garden?"05f3667fc89c521396fcf5c731682adc222ecb340199fa4df7a42a099123bf58":channelOnly?"a8f2c91cf841c609cb91155381b9e9b001c3afaf6073e6b1b4c8e1fd6b84de1c":"5039b37ef23de32e004dff745b95c94b02ef7c1e402bcfec520b20cc2cbd9f7e";
const raw=readFileSync(join(cache,garden?"batches/garden":channelOnly?"batches/channel":"batches/mechanics",digest+".json"));
assert.equal(sha(raw),digest);
const batch=JSON.parse(raw), district=read("district.json"), base=read("b24.json"), recipe=read("studio/examples/creekwind-layout.json");
assert.equal(key(district),"2ef6898aa8b03c6259b0ee4a069b1fe9f5a9df4e039394588ba539a11d37f135");
assert.equal(key(base),"928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080");
assert.equal(key(recipe),"75c01bfca52bea32f7a476100f40f88d2ecefb5ea17b3f03c02072b62da6a30f");
const reserve=recipe.reserves.find(r=>r.role==="field");
assert(batch.instances.every(({position:[x,,z]})=>Math.hypot(x-reserve.center[0],z-reserve.center[1])<reserve.radius));
const report={schema:"windstars.forge.rural-host.1",base:batch.base,overlay:{
  E:"1eafae16231001a67cdc2735e29d2851e3f040a1", BContact:"9b7a8171553c1dbdde195f2923de2708137d516f",
  district:key(district),baseDistricts:key(base),recipe:key(recipe),reserve,
  files:Object.fromEntries(["src/physics.ts","src/main.ts","studio/forge/rural-contact.ts","studio/forge/rural-frame.ts","tests/v01g-rural-host.mjs",
     "tests/browser.mjs","public/liora.glb","public/scenery.glb"].map(p=>[p,sha(readFileSync(p))]))},
  snapshot:digest,host:"V01-E earth-v1 + V01-B door classification / Chromium software WebGL / DEV single fixtures",
  setup:"one warp per independent fixture; only gate tests two-way traversal",
  contact:[],admission:"HOLD",Android:"NOT RUN",W11:"NOT RUN"};
assert.equal(report.overlay.files["src/physics.ts"],"9939ae6e6f951c636f1459ad8477eb44562358a54a19b77cf139d9565f3e435a");
function payload(id,texture=false){
  const path=texture?"textures/"+id+".png":"objects/"+id+".glb";
  const buf=readFileSync(join(cache,path));assert.equal(sha(buf),id);return buf.toString("base64");
}
await withBrowser(async(page,context,url,browser)=>{
  report.chromium=browser.version();
  await manual(page);
  await page.addInitScript(cfg=>{
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(cfg));
    localStorage.setItem("windstars.save.2","v01g-isolation-guard");
  },{districts:[...base,district],id:"windstars-underground-review",start:district.start,weather:0,hour:10.5});
  await page.goto("/?studio=2");await ready(page);
  const step=async(n,key,goal)=>{
    if(key)await page.keyboard.down(key);
    try{return await page.evaluate(([n,goal])=>window.fieldTest.run(n,goal),[n,goal]);}
    finally{if(key)await page.keyboard.up(key);}
  };
  const draw=async(label)=>{
    const metrics=await page.evaluate(label=>{
      const start=performance.now();window.tick(performance.now());
      const submit=performance.now()-start;
      if(!label.endsWith("-control"))window.fieldTest.details();
      const {calls,triangles}=debug.renderer.info.render;
      return {calls,triangles,textures:debug.renderer.info.memory.textures,
          normalFrameSubmitMs:+submit.toFixed(2),camera:label.endsWith("control")?"player":"detail"};
    },label);
    const shot=await page.screenshot({path:"v03-shots/"+label+".png",timeout:90000});
    return {sha256:sha(shot),...metrics};
  };
  if(garden){
    const {testGarden}=await import("./v01g-garden-host.mjs");
    await testGarden({page,report,payload,cache,sha,step,draw,batch});
    assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"v01g-isolation-guard");
    return;
  }
  let orientation=0;
  for(const inst of batch.instances) {
    const model=batch.models[inst.modelId], {lod0,col}=model.lods;
    const files=Object.fromEntries([[lod0.sha256,payload(lod0.sha256)],[col.sha256,payload(col.sha256)],
       ...lod0.textures.map(h=>[h,payload(h,true)])]);
    const heading=Math.round(-inst.yawDeg*Math.PI/180/.005);
    await page.mouse.move(370,166);await page.mouse.down({button:"right"});
    await page.mouse.move(370+heading-orientation,166,{steps:12});await page.mouse.up({button:"right"});orientation=heading;
    const s=await page.evaluate(async({model,inst,files})=>{
      const {mountContact,contactFit}=await import("/studio/forge/rural-contact.ts");
      const {height}=await import("/src/land.ts");
      const {scene,phys,p,game,world}=debug;
      const payload=Object.fromEntries(Object.entries(files).map(([h,b])=>[h,Uint8Array.from(atob(b),c=>c.charCodeAt(0))]));
      const negative=[];
      const reject=async(needle,fn)=>{
        try{await fn();}catch(e){if(!e.message.includes(needle))throw e;negative.push(needle);return;}
        throw Error("accepted "+needle);
      };
      const origin=p.clone().set(...inst.position), yaw=inst.yawDeg*Math.PI/180;
      const approach=p.clone().set(0,0,2.3).applyAxisAngle(p.clone().set(0,1,0),yaw).add(origin);
      game.warp(approach.x,height(approach.x,approach.z),approach.z,yaw);
      const before=phys.world.colliders.len();
      await reject("unsupported",()=>contactFit(model,inst,()=>origin.y-1));
      const badFiles={...payload,[model.lods.lod0.sha256]:new Uint8Array(1)};
      await reject("texture hash",()=>mountContact(scene,phys,model,inst,badFiles,height));
      await reject("isolated model",()=>mountContact(scene,phys,model,{...inst,modelId:"bad"},payload,height));
      const fitPhys=contactFit(model,inst,(x,z)=>phys.surface(x,height(x,z),z));
      const probe=await mountContact(scene,phys,model,inst,payload,height);
      const old={tick:world.tick,interact:world.interact};
      const stats={steps:0,motionSteps:0,peakErrorM:0,peakAngleRad:0,climb:0,airAfterSettling:0,fly:0,swim:0,
        contactMs:0,peakContactMs:0};
      world.tick=function(p){
        old.tick.call(this,p);const t=performance.now(), phase=probe.state().phase;
        probe.tick(p,1/60);
        const dt=performance.now()-t;
        const state=probe.state();stats.steps++;stats.motionSteps+=+(state.phase!==phase);
        stats.contactMs+=dt;stats.peakContactMs=Math.max(stats.peakContactMs,dt);
        stats.peakErrorM=Math.max(stats.peakErrorM,state.positionErrorM);
        stats.peakAngleRad=Math.max(stats.peakAngleRad,state.angleErrorRad);
        stats.climb+=+game.climb;stats.airAfterSettling+=+(stats.steps>30&&game.air);
        stats.fly+=+game.fly;stats.swim+=+game.swim;
        if(![...p.toArray(),stats.peakErrorM,stats.peakAngleRad].every(Number.isFinite))throw Error("nonfinite");
      };
      world.interact=function(p){return old.interact.call(this,p)??probe.interaction(p);};
      const local=()=>probe.localOf(p);
      window.fieldTest={
        details(){
          const at=(x,y,z)=>probe.world(p.clone().set(x,y,z));
          const c=debug.camera.clone();
          c.position.copy(at(1.45,1.34,-2.35));c.lookAt(at(0,.55,0));
          debug.renderer.render(scene,c);
        },
        run(n,goal){
          for(let i=0;i<n;i++){
            debug.simulate(1/60);
            if(goal && (local().z-goal.to)*goal.sign>=0)break;
          }
          const q=local();const state=probe.state();
          return {at:q.toArray().map(v=>+v.toFixed(4)),phase:state.phase,target:state.target,
            toggles:state.toggles,refused:state.refused,reopened:state.reopened,
            prompt:world.interact(p)?.prompt??null,grounded:phys.grounded};
        },
        probe(){
          const point=(x,y,z)=>probe.world(p.clone().set(x,y,z));
          const hit=(x,y,z,dx,dy,dz,d)=>+phys.ray(point(x,y,z),p.clone().set(dx,dy,dz)
              .applyQuaternion(probe.visual.quaternion),d).toFixed(6);
          if(model.local.asset_type==="irrigation_trough"){
            const sections=[];
            for(let i=0;i<=24;i++){
              const z=-1.29+2.58*i/24;
              const left=hit(0,.4,z,-1,0,0,.4),right=hit(0,.4,z,1,0,0,.4);
              const bed=hit(0,.44,z,0,-1,0,.4),top=hit(.19,.55,z,0,-1,0,.4);
              const world=point(0,.44-bed,z);
              sections.push({z,width:left+right,bed,top,y:world.y});
            }
            const bedErrors=sections.map(({bed})=>Math.abs(bed-.12));
            const errors=sections.map(({width,bed,top})=>Math.max(
              Math.abs(width-.33),Math.abs(.55-top-(.44-bed)-.16)));
            const drop_m=sections[0].y-sections.at(-1).y;
            return {free:hit(0,.4,-1.4,0,0,1,2.8),bottom:hit(0,.44,0,0,-1,0,.4),
              side:hit(0,.4,0,1,0,0,.4),underside:hit(0,.2,0,0,1,0,.4),
              sections:sections.length,maxBedError_m:Math.max(...bedErrors),
              maxSectionError_m:Math.max(...errors),dropBetweenProbes_m:drop_m,
              dropPct:drop_m/Math.sqrt(2.58**2-drop_m**2)*100};
          }
          if(model.local.asset_type==="sluice_gate")return {slot:hit(0,.24,.3,0,0,-1,.6)};
          if(model.local.asset_type==="cupboard")return {front:hit(.1,.7,.6,0,0,-1,.6)};
          return {bar:hit(0,.864,.6,0,0,-1,1.2),gap:hit(0,.63,.6,0,0,-1,1.2)};
        },
        release(){
          const pose=world.locate(p,yaw), restored=world.restore(pose);
          const count=phys.world.colliders.len();Object.assign(world,old);probe.release();
          return {restore:pose.region,errorMm:restored?+(restored.distanceTo(p)*1000).toFixed(4):null,
            removed:count-phys.world.colliders.len(),delta:phys.world.colliders.len()-before,stats};
        }
      };
      return {id:inst.instanceId,position:inst.position,yawDeg:inst.yawDeg,fit:probe.fit,fitPhys,negative,
          initial:probe.state(),measurements:{},sequence:[],shots:{}};
    },{model,inst,files});
    const kind=model.local.asset_type;
    const trace=async(label,promise)=>{
      const status=await promise;console.error(kind,label,JSON.stringify(status));
      s.sequence.push({label,...status});return status;
    };
    const press=async(n=30)=>{await page.keyboard.press("f");return step(n);};
    const probe=async(label)=>{s.measurements[label]=await page.evaluate(()=>window.fieldTest.probe());
      console.error(kind,label,JSON.stringify(s.measurements[label]));return s.measurements[label]};
    await trace("settle",step(36));
    const closed=await probe("closed");
    if(kind==="fence_gate"){
      s.shots.closed=await draw("cw-gate-closed");
      const stopped=await trace("walk into closed gate",step(54,"w"));
      assert(stopped.at[2]>.25&&stopped.at[2]<.5&&stopped.grounded,"closed gate contact");
      await trace("retreat",step(18,"s",{to:.53,sign:1}));
      const pause=await trace("ready",step(16));assert.equal(pause.prompt,"开启");
      await draw("cw-gate-control");await page.tap("#F");
      const opened=await trace("tap open",step(30));assert.equal(opened.phase,1);
      const open=await probe("open");assert(closed.bar<.65&&open.bar===1.2,"gate ray");
      s.shots.open=await draw("cw-gate-open");
      const centre=await trace("enter",step(30,"w",{to:.07,sign:-1}));
      const guard=await trace("refuse in doorway",press());
      assert(centre.at[2]<.16&&guard.refused>0&&guard.phase===1,"no closing on player");
      const far=await trace("other side",step(45,"w",{to:-1.7,sign:-1}));
      assert(far.at[2]<-1.55,"gate passage");
      const returned=await trace("walk back",step(90,"s",{to:.53,sign:1}));
      assert(returned.at[2]>.48,"gate return");
      await trace("stop",step(15));
      for(let i=0;i<20;i++){
        const shut=await press(), reopened=await press();
        assert(shut.phase===0&&reopened.phase===1,"full cycle "+i);
      }
      s.cycles=20;
      const partial=await trace("begin closing",press(4));
      assert(partial.phase>0&&partial.phase<1);
      const walk=await trace("enter while closing",step(44,"w"));
      assert(walk.reopened>0&&walk.phase===1,"yield during close");
      await trace("last exit",step(95,"s",{to:1.75,sign:1}));
      await step(15);
    }else if(kind==="irrigation_trough"){
      assert(closed.free===2.8&&Math.abs(closed.bottom-.12)<.0001&&Math.abs(closed.side-.165)<.0001
        &&Math.abs(closed.underside-.075)<.0001,"true U channel");
      assert(closed.maxBedError_m<.00005 && closed.maxSectionError_m<.00005 &&
             Math.abs(closed.dropPct-(inst.fallPct??0))<.001,"section mismatch");
    }else{
      if(kind==="cupboard"){ await trace("beside handle",step(8,"d")); await step(12); }
      const distance=kind==="cupboard"?1.22:.96;
      await trace("approach",step(44,"w",{to:distance,sign:-1}));
      const pose=await trace("hold",step(14));assert.equal(pose.prompt,"开启");
      const active=await trace("operate",press());assert.equal(active.phase,1);
      const open=await probe("open");
      if(kind==="sluice_gate")assert(closed.slot<.31&&open.slot===.6,"retracted sluice");
      else assert(Math.abs(open.front-closed.front-.04)<.001,"cabinet face moves");
      assert.equal((await trace("reset",press())).phase,0);
    }
    s.result=await page.evaluate(()=>window.fieldTest.release());
    console.error(kind,JSON.stringify(s.result));
    const v=s.result.stats;
    assert(v.peakErrorM<.0001&&v.peakAngleRad<.0001&&v.climb+v.airAfterSettling+v.fly+v.swim===0,"host stability");
    assert.equal(s.result.removed,s.initial.moving+s.initial.stationary);
    assert.equal(s.result.delta,0);
    assert(s.result.restore==="windstars.base.network.creekwind"&&s.result.errorMm!==null&&s.result.errorMm<=50,
      "host location roundtrip");
    report.contact.push(s);
  }
  if (!channelOnly){
  const {testWell}=await import("./v01g-windlass.mjs");
  await testWell({page,report,payload,cache,sha,recipe,step,draw,orientation});
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"v01g-isolation-guard");
});
console.log(JSON.stringify(report,null,2));
