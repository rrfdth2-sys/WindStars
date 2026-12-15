import assert from "node:assert/strict";
import {withBrowser} from "./browser.mjs";
let result;
await withBrowser(async page=>{
  await page.goto("/__blank");
  result=await page.evaluate(async()=>{
    const {R,T}=await import("/tests/m01p-host-deps.ts");
    const {ridgeNetwork:n}=await import("/src/cartography/rail-network-recipe.ts");
    const {mountNetworkDevices}=await import("/src/cartography/rail-network-view.ts");
    const {createRailNetworkCart}=await import("/src/cartography/rail-network.ts");
    const {createRailCart}=await import("/src/cartography/rail-cart.ts");
    const {radial}=await import("/src/cartography/rail-rotary.ts");
    await R.init();
    const world=new R.World({x:0,y:0,z:0}),V=T.Vector3,hard=new Set(),root=new T.Group();
    const sc=mountNetworkDevices(n,root,(p,r,h)=>world.createCollider(R.ColliderDesc.cylinder(h/2,r).setTranslation(p.x,p.y,p.z)),
      (p,size,yaw,blocked)=>{
        const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),yaw),c=world.createCollider(R.ColliderDesc.cuboid(...size.map(x=>x/2))
          .setTranslation(p.x,p.y,p.z).setRotation(q));
        if(blocked)hard.add(c.handle);return c;
      });
    const stable=state=>{const view=sc.draw(state);world.updateSceneQueries();return view;};
    const gate=(id)=>{
      const p=n.hub.map.get(id),v=new V(...radial(p.outwardDeg*Math.PI/180)),a=new V(...p.position).addScaledVector(v,.70);
      a.y+=1.16;
      return !!world.castRay(new R.Ray(a,v.negate()),1.40,true,undefined,undefined,undefined,undefined,c=>hard.has(c.handle));
    };
    const check=(id)=>Object.fromEntries(n.hub.ports.map(p=>[p.id,gate(p.id)]));
    const cart=createRailNetworkCart((a,b)=>({freeM:b-a,blockerId:null}),n),start=stable(cart.state());
    const pre=check();
    // Deliberately wrong track authority in the test only: existing single
    // cart integrator encounters the actual physically closed west-return gate.
    const fakeRoad=n.paths.return,wrong=createRailCart({...n.representative,routes:{main:fakeRoad,siding:fakeRoad}},(a,b)=>{
      const f=fakeRoad.at(a),t=fakeRoad.at(b),p=new V(...f.position),q=new V(...t.position);p.y+=1.16;q.y+=1.16;
      const m=q.sub(p),l=m.length(),hit=world.castShape(p,{x:0,y:0,z:0,w:1},m,new R.Ball(.23),.024,1,true,
        undefined,undefined,undefined,undefined,c=>hard.has(c.handle));
      return hit?{freeM:(b-a)*hit.time_of_impact,blockerId:"actual_closed_port_gate"}:{freeM:b-a,blockerId:null};
    },{fixedLane:"siding",startM:0});
    for(let i=0;i<520;i++){wrong.input("power");wrong.step(1/60);}
    const rejected=wrong.view();
    cart.input("power");for(let i=0;i<12000&&cart.state().phase!=="rotaryReady";i++)cart.step(1/60);
    const rejectChoice=!cart.operate("bypass",true),choose=cart.operate("fanout",true);
    const moving=stable(cart.state()),locked=check();
    for(let i=0;i<1200&&cart.state().phase!=="road";i++){cart.step(1/60);if(i===26)stable(cart.state());}
    const tail=stable(cart.state()),after=check();
    const info={pre,locked,after,rejected:{s:rejected.s,v:rejected.v,reason:rejected.reason,obstacle:rejected.blockedBy},
      choose,rejectChoice,initialGates:start.ports,duringGates:moving.ports,finalGates:tail.ports,colliders:hard.size};
    world.free();return info;
  });
});
assert.deepEqual(result.initialGates,["west-in"]);
assert.deepEqual(result.duringGates,[]);
assert.deepEqual(result.finalGates,["east-loop"]);
assert.deepEqual(result.pre,{"west-in":false,"west-return":true,"east-loop":true,"north-in":true});
assert(Object.values(result.locked).every(Boolean));
assert.deepEqual(result.after,{"west-in":true,"west-return":true,"east-loop":false,"north-in":true});
assert(result.rejectChoice&&result.choose);
assert(result.rejected.s<6.59&&result.rejected.s>5&&result.rejected.v===0&&result.rejected.obstacle==="actual_closed_port_gate");
console.log(JSON.stringify({schema:"windstars.rail.network.rapier-gates.v1",...result,
 scope:"actual generated visible-matching colliders in isolated Chromium Rapier; negative route grant test only, no release game or Android claim"}));
