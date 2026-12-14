// Pair two immutable walk receipts before evaluating the separate Rapier fixture.
import { withBrowser } from './browser.mjs';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const sha=buffer=>createHash("sha256").update(buffer).digest("hex");
const read=dir=>{
  const raw=readFileSync(join(dir,"walk.json")), data=JSON.parse(raw);
  assert.equal(data.status,"PASS scoped only");
  assert.equal(data.camera.length,18);
  for(const key of Object.keys(data.shots)){
    assert.match(key,/^cw-(home|loft)-(facade|room|yaw0|yaw4)$/);
    assert.equal(sha(readFileSync(join(dir,key+".png"))),data.shots[key].sha256);
  }
  return {sha:sha(raw),data};
};
const before=read(process.argv[2]), after=read(process.argv[3]);
for(const key of ["base","pair","contracts","start","assets","chromium","water","waterEnd"]){
  assert.deepEqual(before.data[key],after.data[key]);
}
const output={schema:"windstars.rustic.camera/1",scope:"Two S101 dwellings, existing camera path, open door yaw at specified standing points only. No G pantry, Android or general camera-smoothing approval.",before:before.sha,after:after.sha,rows:[]};
const gap=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
for(const home of ['cw-home','cw-loft']){
  const near=run=>run.data.camera.filter(f=>f.id===home);
  const neg=near(before), pos=near(after);
  assert.equal(neg.length,9);
  assert.equal(pos.length,9);
  const anchor=home==="cw-home"?[0,.362,-1.005]:[-.67,.412,-1.185];
  for(let i=0;i<9;i++){
    const a=neg[i], b=pos[i];
    assert(gap(a.actor,b.actor)<.03 && gap(a.doorCentre,b.doorCentre)<.001);
    for(const v of [a,b]){
      assert(gap(v.actor,anchor)<.03 && Math.abs(v.delta-.05*i)<.001);
      assert.deepEqual(v.grid,[41,23]);
      assert(v.limit===.7 && v.actorVisible && v.inside && v.door===1 && v.grounded);
      assert.equal(v.visual,v.both);
      assert.equal(v.contacts,v.both);
    }
    assert.equal(b.visual,0);
  }
  if(home==="cw-home"){
    assert.equal(neg[0].visual,0);
    assert(neg[4].visual>41*23*.25 && neg[4].faces['#855635']===neg[4].visual && neg[4].centre.doorHit<0 && neg[4].maxDrift<.0001);
  } else assert(neg.every(r=>r.visual===0));
  const movement=frames=>Math.max(...frames.slice(1).map((r,i)=>gap(r.camera,frames[i].camera)));
  output.rows.push({home,angleRad:.2,gridRays:41*23,maxActorDeltaMm:1000*Math.max(...pos.map((v,i)=>gap(v.actor,neg[i].actor))),control:neg.map(r=>r.visual),guard:pos.map(r=>r.visual),maxNeighborCameraDeltaM:[movement(neg),movement(pos)]});
}
const motionGate = .25; // m per measured 0.05 rad step, scoped to these two measured stops.
if(process.argv[4]){
 const held=read(process.argv[4]);
 output.schema='windstars.rustic.camera/2';
 output.held=held.sha;
 for(const row of output.rows){
  const lower=held.data.camera.filter(f=>f.id===row.home);
  assert.equal(lower.length,9);
  const prior=Math.max(...lower.slice(1).map((r,i)=>gap(r.camera,lower[i].camera)));
  if(row.home==='cw-home')assert(prior>.9,'control no longer exhibits the shoulder jump');
  const [old,newer]=row.maxNeighborCameraDeltaM;
  row.interimJumpM=prior;
  row.gateM=motionGate;
  assert(newer<motionGate && newer<prior && newer<=old+.01,'camera jump or regression: '+row.home);
 }
}
output.fixture=await withBrowser(async page=>{
  await page.goto('/__blank');
  return page.evaluate(async()=>{
    const {guardDoorViews}=await import('/studio/forge/rustic-camera.ts');
    const {initPhysics,Physics}=await import('/src/physics.ts');
    const {V}=await import('/src/art.ts');
    const {check}=await import('/src/core/protocol.ts');
    await initPhysics();
    const phys=new Physics();
    try{
      const leafCollider=phys.box(-.43,1.346,1.931,.05,1.976,.898);
      const home={inside:p=>p.z<0,leafCollider};
      const original=(o,b,d)=>Math.min(d,3.04);
      const lod={clearance:original};
      const player=new V(0,.362,-1.005), arm={lod,player}, radius=phys.capsule.radius();
      const o=new V(.007,1.822,-1.005);
      const b=new V(-Math.sin(.20)*Math.cos(.115),Math.sin(.115),Math.cos(.20)*Math.cos(.115));
      phys.world.updateSceneQueries();
      const denied=[];
      for(const r of [0,NaN,-1]){
        try{guardDoorViews(arm,[home],r)}catch(e){denied.push(String(r));}
        check(lod.clearance===original,'invalid radius accepted');
      }
      const release=guardDoorViews(arm,[home],radius);
      const test=d=>lod.clearance(o,b,d);
      const centre=phys.ray(o,b,3.04), capped=test(4);
      check(centre===3.04 && capped>0 && capped<3.04,'no off-axis leaf');
      check(test(.50)===.50,'overrode nearer host blocker');
      const shoulder=o.clone().add(new V(.92,0,0));
      const shifted=lod.clearance(shoulder,b,3.04);
      const away=lod.clearance(o,b.clone().negate(),3.04);
      check(shifted<=capped+.01,'unsafe overshoot in alternate shoulder');
      check(away===3.04,'look-away should be unchanged');
      player.z=5;
      check(test(4)===3.04,'outside affected');
      player.z=-1;
      leafCollider.setTranslation({x:20,y:1.346,z:1.931});
      check(test(4)===3.04,'stale position');
      release();release();
      check(lod.clearance===original,'lost host function');
      const later=guardDoorViews(arm,[home],radius);
      const third=()=>.4;
      lod.clearance=third;
      later();
      check(lod.clearance===third,'overwrote later owner');
      const identity=(o,b,d)=>d;
      const open={clearance:identity};
      const portal={...home,inside:()=>false,toLocal:p=>p.clone(),anchors:{
        floor_y:.35, walkable_zones:[{level:"ground",max_xyz:[2.68,2.35,2.18]}],
        door_anchors:[{wall:"front",opening_bounds_min:[-.455,.35,2.26],opening_bounds_max:[.455,2.33,2.50],interaction_radius:1.2}],
      }};
      const unbind=guardDoorViews({player,lod:open},[portal],radius);
      const approach=(x,y,z,d=6.47)=>{
        player.set(x,y,z);return open.clearance(o,b,d);
      };
      const path=Array.from({length:31},(_,i)=>approach(.01,.35,2.18+.12*i));
      const slopes=path.slice(1).map((n,i)=>n-path[i]);
      check(Math.abs(path[0]-3.04)<1e-8 && path[30]===6.47 && slopes.every(n=>n>0&&n<.18),'portal interpolation');
      const unaffected=[approach(2,.35,2.3),approach(.01,.35,1.9),approach(.01,1.15,2.4),approach(.01,.35,6.1)];
      check(unaffected.every(n=>n===6.47) && approach(.01,.35,2.3,.25)===.25,'portal leaked beyond local bounds');
      unbind();check(open.clearance===identity,'portal owner retained');
      const exterior={lengthM:3.6,samples:path.length,maxStepM:Math.max(...slopes),unaffected,nearerPreserved:true};
      return {exterior,scope:'separate Rapier fixture with an analytical panel, not the game walk',radius,centre,capped,shifted,away,denied,nearerPreserved:true,outsidePreserved:true,movedPreserved:true,releaseTwice:true,laterOwnerPreserved:true};
    }finally{phys.world.free();}
  });
});
console.log(JSON.stringify({...output,status:'PASS scoped only'},null,2));
