// Reuse the actual mine shell, district, lights, game integrator and station earthworks.
// No rail owner, vehicle or UI in this small seam/assembly fixture.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {m,T,V,R} from '../../source/tests/m03-vault-host-on.mjs';
const scene=new T.Scene(),phys=new m.Physics(),game=new m.Adventure(scene,phys,{},()=>{});
try{
 m.atmosphere(scene);
 phys.fitNextMineShell(()=>({...m.patchMineRock(scene.getObjectByName('network/rock')),bound:m.recordMineRock}));
 m.excavation(scene,phys);m.galleries(scene,phys);
 const root=scene.getObjectByName(m.vaultVeinName);
 assert(root?.isLOD,'galleries did not mount at the verified anchor');
 const route=JSON.parse(read('studio/examples/m02/tide-ledge.route.json')),earth=JSON.parse(read('studio/examples/m02/tide-ledge.earthwork.json'));
 const [west,home]=route.construction.stops,apron=earth.approaches.find(a=>a.stopId===home.id);
 m.mountM02Earthwork(scene,phys,earth.strips,route.construction.stops.map(({id,title,sM,platform})=>({id,title,sM:14-sM,side:-platform.side,center:platform.center})));
 const cases=[];
 for(const pace of [.78,.56,.42]){
   const p=game.p,zero=new V(),dir=new V(),air=[],faults=[];
   game.warp(-95.10,-26,-200,0);
   for(let i=0;i<16;i++)game.tick(zero,false,false,0);
   assert(phys.grounded);
   let tick=0;
   for(const [x,,z] of [[-95.10,-26,-198.24],apron.landAt,apron.platformNose,home.platform.center]){
     const speed=x>apron.landAt[0]?pace:.78;
     while(Math.hypot(p.x-x,p.z-z)>.067){
       assert(++tick<400);
       game.tick(dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(speed),false,false,0);
       const floor=phys.world.castRayAndGetNormal(new R.Ray(new V(p.x,p.y+.35,p.z),new V(0,-1,0)),2,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
       const gap=floor?floor.timeOfImpact-.35:999;
       if(!phys.grounded)air.push({tick,xyz:p.toArray(),gap});
       if(game.fly||game.climb||game.swim||phys.wall||Math.abs(gap)>.32)faults.push({tick,xyz:p.toArray(),gap});
     }
   }
   cases.push({pace,tick,air,faults,stand:phys.canStand(p),end:p.toArray()});
 }
 const result={scope:'R20 native, isolated earthworks and original mine, no trains. Fresh synthetic start per approach, no saved data. Diagnostic only.',cases};
 console.log(JSON.stringify(result));
 const path='../private/seam.json';
 if(existsSync(path))assert.deepEqual(JSON.parse(read(path)),result);
 else write(path,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
}finally{phys.world.free()}
