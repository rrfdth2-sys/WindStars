// Run only in the same tab and verified overlay as v01g-rural-host.mjs.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";

export async function testWell({page,report,payload,cache,sha,recipe,step,draw,orientation}){
  const digest="cb0ac20e523b30d8daf2235cd62ceb7fa2cbe30a6a7f486888210b83375a8d55";
  const raw=readFileSync(join(cache,"batches/well",digest+".json"));
  assert.equal(sha(raw),digest);
  const batch=JSON.parse(raw), [inst]=batch.instances, model=batch.models[inst.modelId];
  const reserve=recipe.reserves.find(r=>r.role==="gathering");
  assert(Math.hypot(inst.position[0]-reserve.center[0],inst.position[2]-reserve.center[1])<reserve.radius);
  for(const f of ["src/cartography/active.ts","studio/forge/rural-windlass.ts","tests/v01g-windlass.mjs"])
    report.overlay.files[f]=sha(readFileSync(f));
  assert.equal(report.overlay.files["src/cartography/active.ts"],"bb0b4ccd6daa744f56ba8733284535ff562c1f727d838e36239b0be405fa8162");
  const {lod0,col}=model.lods;
  const files=Object.fromEntries([[lod0.sha256,payload(lod0.sha256)],[col.sha256,payload(col.sha256)],
       ...lod0.textures.map(h=>[h,payload(h,true)])]);
  const heading=Math.round(-inst.yawDeg*Math.PI/180/.005);
  await page.mouse.move(370,166);await page.mouse.down({button:"right"});
  await page.mouse.move(370+heading-orientation,166,{steps:8});await page.mouse.up({button:"right"});
  const result=await page.evaluate(async({inst,model,files})=>{
    const {mountWindlass}=await import("/studio/forge/rural-windlass.ts");
    const {contactFit}=await import("/studio/forge/rural-contact.ts");
    const {height}=await import("/src/land.ts");
    const {scene,phys,p,game,world}=debug;
    const source=Object.fromEntries(Object.entries(files).map(([h,b])=>[h,Uint8Array.from(atob(b),c=>c.charCodeAt(0))]));
    const yaw=inst.yawDeg*Math.PI/180, up=p.clone().set(0,1,0);
    const outside=p.clone().set(0,0,2.3).applyAxisAngle(up,yaw).add(p.clone().set(...inst.position));
    game.warp(outside.x,height(outside.x,outside.z),outside.z,yaw);
    const before=phys.world.colliders.len();
    const fitPhys=contactFit(model,inst,(x,z)=>phys.surface(x,height(x,z),z));
    const old={tick:world.tick,interact:world.interact};
    const probe=await mountWindlass(scene,phys,model,inst,source,height);
    const state=probe.state(), m=model.local.mechanical_pivots[0].metadata;
    const stats={steps:0,peakMismatchM:0,peakAngleRad:0,maxLengthErrorM:0,maxTravelStepM:0,air:0,climb:0,
                 sumControlMs:0,maxControlMs:0,maxCableToBailM:0,tilt:0};
    let prev=0,block;
    const at=(x,y,z)=>probe.world(p.clone().set(x,y,z));
    world.tick=function(p){
      old.tick.call(this,p);const begin=performance.now();
      probe.tick(p,1/60);
      const dt=performance.now()-begin;stats.sumControlMs+=dt;stats.maxControlMs=Math.max(stats.maxControlMs,dt);
      const s=probe.state();
      stats.steps++;
      stats.peakMismatchM=Math.max(stats.peakMismatchM,s.error);
      stats.maxCableToBailM=Math.max(stats.maxCableToBailM,s.joined);
      stats.peakAngleRad=Math.max(stats.peakAngleRad,s.angular);
      stats.maxTravelStepM=Math.max(stats.maxTravelStepM,Math.abs(prev-s.travel));
      stats.tilt=Math.max(stats.tilt,s.bucketUpright);
      stats.maxLengthErrorM=Math.max(stats.maxLengthErrorM,Math.abs(s.paid-s.rotation*m.tangent_m-m.drop_m));
      stats.air+=+(stats.steps>30&&game.air);stats.climb+=+game.climb;
      prev=s.travel;
      if(!Object.values(stats).every(Number.isFinite))throw Error("rig nonfinite");
    };
    world.interact=function(p){return old.interact.call(this,p)??probe.interaction(p);};
    window.fieldTest={
      run(n,goal){
        for(let i=0;i<n;i++){
          debug.simulate(1/60);
          if(goal&&probe.localOf(p).z<goal.to)break;
        }
        const s=probe.state();
        return {p:probe.localOf(p).toArray().map(x=>+x.toFixed(4)),travel:s.travel,dest:s.dest,cycles:s.cycles,
          refused:s.refused,rotation:s.rotation,paid:s.paid,blocked:s.blocked,prompt:world.interact(p)?.prompt};
      },
      obstruction(on){
        if(on){
          const v=at(.1,.88,m.tangent_m);
          block=phys.box(v.x,v.y,v.z,.03,.05,.03);
        }else{phys.world.removeCollider(block,false);block=undefined;}
        phys.world.updateSceneQueries();
      },
      probe(){
        const hit=(x,y,z,dx,dy,dz,d)=>+phys.ray(at(x,y,z),p.clone().set(dx,dy,dz).applyAxisAngle(up,yaw),d).toFixed(5);
        return {bore:hit(.28,.9,.27,0,-1,0,.7),rim:hit(0,.94,.5,0,-1,0,.6),
          eye:hit(.06,1.14,m.tangent_m,0,-1,0,.8),crank:hit(m.post_x_m+.16,1.13,-.19,0,0,1,.38)};
      },
      details(){
        const c=debug.camera.clone();
        c.position.copy(at(1.64,1.85,1.83));c.lookAt(at(0,1.09,0));debug.renderer.render(scene,c);
      },
      release(){
        const pose=world.locate(p,yaw), restored=world.restore(pose), count=phys.world.colliders.len();
        Object.assign(world,old);probe.release();
        return {restore:pose.region,errorMm:restored?+(restored.distanceTo(p)*1000).toFixed(4):null,
          removed:count-phys.world.colliders.len(),delta:phys.world.colliders.len()-before,stats};
      }
    };
    return {id:inst.instanceId,position:inst.position,yawDeg:inst.yawDeg,fit:probe.fit,fitPhys,state,
      negative:[],sequence:[],shots:{},deployment:"dry windlass, no aquifer or water abstraction"};
  },{inst,model,files});
  result.snapshot=digest;result.reserve=reserve;
  const press=async(n=72)=>{await page.keyboard.press("f");return step(n);};
  const check=async(label,promise)=>{
    const value=await promise;
    console.error("well",label,JSON.stringify(value));
    result.sequence.push({label,...value});return value;
  };
  const probe=async()=>page.evaluate(()=>window.fieldTest.probe());
  await check("settle",step(36));
  await check("walk to rim",step(42,"w"));
  const ready=await check("handle",step(16));assert(ready.p[2]>.82&&ready.p[2]<1&&ready.prompt==="提起吊桶");
  result.down=await check("down",probe());
  assert(result.down.bore===.7&&Math.abs(result.down.rim-.16)<.0001&&Math.abs(result.down.eye-.42)<.0001&&result.down.crank<.2);
  result.shots.down=await draw("cw-well-down");
  await page.evaluate(()=>window.fieldTest.obstruction(true));
  await page.tap("#F");await step(5);
  const latched=await check("moving-reverse",press(60));
  assert.equal(latched.refused,1);assert(latched.blocked&&latched.travel>0&&latched.travel<.135);
  result.negative.push("reverse while moving","rig obstruction");
  await page.evaluate(()=>window.fieldTest.obstruction(false));
  const hold=await check("manual reset required",step(20));
  assert(hold.blocked&&hold.travel===latched.travel);
  const up=await check("re-arm",press(85));assert(!up.blocked&&up.travel===.3&&up.cycles===1);
  result.up=await check("up",probe());
  assert(Math.abs(result.up.eye-.12)<.0001&&result.up.crank===.38&&result.up.bore===.7);
  result.shots.up=await draw("cw-well-up");
  assert.equal((await check("lower",press(85))).travel,0);
  assert.deepEqual(await probe(),result.down);
  for(let i=0;i<4;i++){
    assert.equal((await press(85)).travel,.3);
    assert.equal((await press(85)).travel,0);
  }
  const end=await check("five complete cycles",step(5));assert.equal(end.cycles,10);
  await step(20,"s");await step(17);
  result.release=await page.evaluate(()=>window.fieldTest.release());
  const {restore,errorMm,stats:v,removed,delta}=result.release;
  console.error("well release",JSON.stringify(result.release));
  assert(restore==="windstars.base.network.creekwind"&&errorMm!==null&&errorMm<50&&removed===4&&delta===0);
  assert(v.peakMismatchM<.0001&&v.peakAngleRad<.0001&&v.maxLengthErrorM<.0001&&v.maxCableToBailM<.0001
    &&v.maxTravelStepM<.008&&v.tilt===0&&v.air+v.climb===0);
  report.well=result;
}
