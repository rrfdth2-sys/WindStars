import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
let q;
await withBrowser(async page=>{
 await page.goto("/__blank");
 q=await page.evaluate(async()=>{
  const {T,R}=await import("/tests/m01p-host-deps.ts");
  const {railFrame}=await import("/src/cartography/rail-volume.ts");
  const {ridgeNetwork:n}=await import("/src/cartography/rail-network-recipe.ts");
  const {createRailNetworkCart}=await import("/src/cartography/rail-network.ts");
  const {mountNetworkDevices}=await import("/src/cartography/rail-network-view.ts");
  await R.init();
  const world=new R.World({x:0,y:0,z:0}),root=new T.Group(),V=T.Vector3,ids=new Map(),up=new V(0,1,0);
  const shape=new R.Cuboid(1.7,1.025,1.145);
  let hardNumber=0,queries=0,obstacleHits=0;
  const props=(p,size,yaw,hard=false)=>{
    const q=new T.Quaternion().setFromAxisAngle(up,yaw);
    const c=world.createCollider(R.ColliderDesc.cuboid(...size.map(x=>x*.5)).setTranslation(p.x,p.y,p.z).setRotation(q));
    if(hard)ids.set(c.handle,"real.gate."+hardNumber++);
    return c;
  };
  const renderer=mountNetworkDevices(n,root,(p,r,h)=>world.createCollider(R.ColliderDesc.cylinder(h*.5,r).setTranslation(p.x,p.y,p.z)),props);
  const centre=p=>new V(0,1.23,0).applyQuaternion(p.q).add(p.p);
  function probe(a,b,r){
    const N=Math.max(1,Math.ceil(Math.abs(b-a)/.25));let p=railFrame(r.at(a));
    for(let i=1;i<=N;i++){
      const next=railFrame(r.at(a+(b-a)*i/N)),from=centre(p),nextCentre=centre(next);
      const filter=c=>ids.has(c.handle);
      const c=world.castShape(from,p.q,nextCentre.clone().sub(from),shape,.022,1,true,undefined,undefined,undefined,undefined,filter);
      const iC=c?.collider??world.intersectionWithShape(nextCentre,next.q,shape,undefined,undefined,undefined,undefined,filter);queries++;
      if(iC){
        const id=ids.get(iC.handle);
        if(id==="visible.test.crate")obstacleHits++;
        return {freeM:Math.abs(b-a)*(i-1+(c?.time_of_impact??0))/N,blockerId:id};
      }
      p=next;
    }
    return {freeM:Math.abs(b-a),blockerId:null};
  }
  const cart=createRailNetworkCart(probe),dt=1/60;
  const draw=()=>{const visual=renderer.draw(cart.state());world.updateSceneQueries();return visual;};
  draw();
  const run=(order,end)=>{
    for(let i=0;i<25000;i++){cart.input(order());cart.step(dt);const v=draw();if(end(v))return;}
    throw Error(JSON.stringify([cart.state(),cart.view()]));
  };
  const auto=()=>cart.updateAuto(true)==="drive"?"power":"brake";
  cart.destination("arrival",true);run(auto,()=>cart.state().arrived==="arrival");
  if(!cart.operate("closure",true))throw Error("closure choice rejected");
  run(()=>"power",()=>cart.state().arrived==="home");
  if(!cart.operate("outbound",true))throw Error("outbound choice rejected");
  run(()=>"power",()=>cart.view().s>36.8&&cart.view().v>2);
  run(()=>"brake",()=>cart.view().v===0&&cart.state().options.some(x=>x.id==="call-hub"));
  const f=railFrame(cart.at(1));
  const cratePos=f.p.clone().addScaledVector(f.f,1.82).addScaledVector(up,.64);
  const crateSize=[.27,1.28,1.05],crateMesh=new T.Mesh(new T.BoxGeometry(...crateSize),new T.MeshLambertMaterial({color:0x925d50}));
  crateMesh.position.copy(cratePos);crateMesh.quaternion.copy(f.q);root.add(crateMesh);root.updateMatrixWorld(true);
  const crate=props(cratePos,crateSize,Math.atan2(-f.f.z,f.f.x));ids.set(crate.handle,"visible.test.crate");world.updateSceneQueries();
  const refused=cart.operate("call-hub",true)===false&&cart.state().hub.aligned==="west-return"&&cart.state().hub.locked&&cart.view().v===0;
  const holding=cart.at(1).position;
  const before=cart.view().s;
  ids.delete(crate.handle);world.removeCollider(crate,false);root.remove(crateMesh);world.updateSceneQueries();
  if(!cart.operate("call-hub",true))throw Error("cleared physical approach still refused: "+cart.state().note);
  let samples=0,penetration=0,maxMotion=0;
  run(()=>"brake",visible=>{
    const s=cart.state();if(s.phase==="rotaryCall"){
      samples++;if(visible.ports.length)penetration++;
      maxMotion=Math.max(maxMotion,Math.hypot(...cart.at(1).position.map((p,i)=>p-holding[i])));
    }
    return s.phase==="road"&&s.hub.aligned==="west-in"&&visible.ports.length===1&&visible.ports[0]==="west-in";
  });
  const beforeEnter=draw();
  run(()=>"power",()=>cart.state().phase==="rotaryReady");
  const after=cart.state(),s=cart.view().s;
  world.free();
  return {refused,before,s,samples,penetration,maxMotion,queries,obstacleHits,heldAtDestination:after.phase==="rotaryReady",
    authorizedGate:beforeEnter.ports.join(",")};
 });
});
assert(q.refused&&q.obstacleHits>0&&q.samples>30&&q.penetration===0&&q.maxMotion<.00001&&q.heldAtDestination&&q.authorizedGate==="west-in");
const raw=JSON.stringify({schema:"windstars.m01.qa10.call-rapier.v1",...q,
  scope:"Actual generated gate colliders and Rapier sweeps; intentionally inserted rendered matching obstruction in independent scenario."})+"\n";
if(process.env.M01_RAIL_MECH_OUT)writeFileSync(process.env.M01_RAIL_MECH_OUT,raw,{flag:"wx"});
console.log(raw);
