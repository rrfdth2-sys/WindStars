import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {withBrowser,manual,ready} from "./browser.mjs";

await withBrowser(async page=>{
 await manual(page);
 await page.goto("/");await ready(page);
 const audit=await page.evaluate(async()=>{
  const R=(await import("/node_modules/.vite/deps/@dimforge_rapier3d-compat.js")).default;
  const T=await import("/node_modules/.vite/deps/three.js");
  const {step}=await import("/src/physics.ts");
  const {phys,scene,p,camera,renderer}=debug;
  const storage=()=>[Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]),Object.keys(sessionStorage).sort().map(k=>[k,sessionStorage.getItem(k)])];
  const old=JSON.stringify(storage()),origin=p.toArray(), Y=142, straight=9, radius=8,end=straight+Math.PI*radius/3;
  const set=new T.Group();set.name="m01-test-only-rail";scene.add(set);
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  function track(s,side=0){
   const a=Math.max(0,s-straight)/radius;
   return {p:V(-28+Math.min(straight,s)+radius*Math.sin(a)-side*Math.sin(a),Y,
                29+radius*(1-Math.cos(a))+side*Math.cos(a)),a};
  }
  const mk=(parent,w,h,d,color)=>{
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
   parent.add(m);return m;
  };
  function block(w,h,d,color,p,yaw=0){
   const m=mk(set,w,h,d,color);m.position.copy(p);m.rotation.y=yaw;
   return {m,c:phys.box(p.x,p.y,p.z,w,h,d,yaw)};
  }
  block(26,.4,12,0x61584d,V(-19,Y-.2,31));
  const walls=new Set();
  const count=Math.ceil(end/.25);
  for(let i=0;i<count;i++)for(const side of [-1,1]){
   const s0=end*i/count,s1=end*(i+1)/count;
   const a=track(s0,side*2.50).p,b=track(s1,side*2.50).p;
   const mid=a.clone().lerp(b,.5).setY(Y+1.23);
   const yaw=-Math.atan2(b.z-a.z,b.x-a.x);
   const wall=block(a.distanceTo(b)+.085,2.46,.18,0x525861,mid,yaw);
   walls.add(wall.c.handle);
   const rail=track(s0+(s1-s0)/2,.36*side);
   const m=mk(set,s1-s0+.022,.065,.08,0xcbb998);m.position.copy(rail.p).setY(Y+.07);m.rotation.y=-rail.a;
  }
  for(let s=0;s<=end;s+=.48){
   const t=track(s);
   const m=mk(set,.15,.035,.88,0x876d48);m.position.copy(t.p).setY(Y+.018);m.rotation.y=-t.a;
  }
  // One test-only cart. Physics body and visible footprint share dimensions.
  const cart=new T.Group();cart.name="m01-test-only-cart";set.add(cart);
  const body=phys.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  const dims=[2.7,1.14,1.2], shape=new R.Cuboid(...dims.map(x=>x/2));
  const collider=phys.world.createCollider(R.ColliderDesc.cuboid(...dims.map(x=>x/2)),body);
  mk(cart,...dims,0x845635);const cargo=mk(cart,2.24,.20,.94,0xcb9052);cargo.position.y=.53;
  const pose=s=>{const t=track(s);return {pt:t.p.setY(Y+.71),q:new T.Quaternion().setFromAxisAngle(V(0,1,0),-t.a)}};
  function place(s){
   const {pt,q}=pose(s);
   body.setNextKinematicTranslation(pt);body.setNextKinematicRotation(q);
   phys.world.step();cart.position.copy(body.translation());cart.quaternion.copy(body.rotation());
   return cart.position.distanceTo(pt);
  }
  place(1.65);phys.world.updateSceneQueries();
  function widthAt(s){
   const t=track(s), pt=t.p.setY(Y+1.66), ortho=V(-Math.sin(t.a),0,Math.cos(t.a));
   const distances=[-1,1].map(sign=>{
    const h=phys.world.castRay(new R.Ray(pt,ortho.clone().multiplyScalar(sign)),3.2,true,
     undefined,undefined,undefined,undefined,c=>walls.has(c.handle));
    return h?.timeOfImpact??0;
   });
   return distances;
  }
  const survey=[2,4,8,9,10,12,14,16].map(s=>({s,halves:widthAt(s)}));
  const overlaps=s=>{
   const {pt,q}=pose(s);const out=[];
   phys.world.intersectionsWithShape(pt,q,shape,c=>{out.push(c.handle);return true},undefined,undefined,collider);
   return out;
  };
  const player=track(2,1.62).p.add(V(0,.022,0)), vel=V(1.25,-1,0);
  phys.warp(player);
  let air=0;
  for(let i=0;i<130;i++){vel.y=-1;phys.move(player,vel,step*i);if(!phys.grounded)air++;}
  const sideWalk={p:player.toArray(),air,stand:phys.canStand(player),distance:player.x-track(2).p.x};
  let s=1.65,steps=0,clearHits=0,maxPoseError=0;
  const advance=()=>{s+=1.5*step;steps++;maxPoseError=Math.max(maxPoseError,place(s));};
  while(s<5.35){if(overlaps(s+.62).length)clearHits++;advance();}
  const hazard=block(.5,1.4,.7,0xe16343,track(8).p.setY(Y+.70));
  phys.world.updateSceneQueries();
  const nextHit=()=>Array.from({length:8},(_,i)=>(i+1)*.08).some(d=>overlaps(s+d).length>0);
  let bound=0;
  while(!nextHit()&&bound++<160)advance();
  const hazardAtHalt=overlaps(s).includes(hazard.c.handle), stopped=s;
  let held=0;for(let i=0;i<30;i++){if(nextHit())held++;else advance();}
  const travelWhileHeld=s-stopped;
  const playerAt=track(11.4).p.add(V(0,.022,0));
  phys.warp(playerAt);phys.world.removeCollider(hazard.c,true);hazard.m.removeFromParent();phys.world.updateSceneQueries();
  bound=0;while(!nextHit()&&bound++<230)advance();
  const onPlayerStop={s,detected:overlaps(s+.64).includes(phys.capsule.handle),
   hitNow:overlaps(s).includes(phys.capsule.handle)};
  phys.warp(track(11.4,1.62).p.add(V(0,.022,0)));phys.world.updateSceneQueries();
  const lastHit=nextHit();
  while(s<end-1.46){if(overlaps(s+.025).length)clearHits++;advance();}
  camera.position.set(-14,Y+10,35);camera.lookAt(-20,Y+.2,30);camera.updateMatrixWorld();
  renderer.render(scene,camera);
  return {source:"visible test-only geometry in actual Three/Rapier host; not a WindStars installation or Train Kit",
    step,origin,ordinaryUnchanged:JSON.stringify(storage())===old,nativeAvatarUnchanged:JSON.stringify(p.toArray())===JSON.stringify(origin),
    rendered:set.children.length,renderCalls:renderer.info.render.calls,survey,sideWalk,
    route:{steps,clearHits,maxPoseError,s,curveStart:straight},
    stockObstacle:{stopped,held,travelWhileHeld,hazardAtHalt},playerObstacle:onPlayerStop,clearedAfterSideMove:!lastHit,
    notRun:["real surveyed mine","true train braking","registered carrier/riding","turnout siding hardware","slope","lift","Train Kit geometry or license","storage migration"]};
 });
 console.log(JSON.stringify(audit));
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(audit,null,2)+"\n");
 assert(audit.ordinaryUnchanged&&audit.nativeAvatarUnchanged);
 assert(audit.rendered>100&&audit.renderCalls>100);
 assert(audit.survey.every(x=>x.halves.every(v=>v>2.34&&v<2.49)));
 assert(audit.sideWalk.distance>2.30&&audit.sideWalk.air<4&&audit.sideWalk.stand);
 assert.equal(audit.route.clearHits,0);assert(audit.route.maxPoseError<.002&&audit.route.s>audit.route.curveStart+5);
 assert(audit.stockObstacle.held===30&&!audit.stockObstacle.hazardAtHalt&&audit.stockObstacle.travelWhileHeld===0);
 assert(audit.playerObstacle.detected&&!audit.playerObstacle.hitNow&&audit.clearedAfterSideMove);
});
