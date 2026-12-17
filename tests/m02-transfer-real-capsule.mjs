import assert from "node:assert/strict";
import * as T from "three";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},resolve:{alias:{"@dimforge/rapier3d-compat":es}},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {default:R}=await v.ssrLoadModule("/node_modules/@dimforge/rapier3d-compat/rapier.es.js");await R.init();
 const {createM02PassengerPreview}=await v.ssrLoadModule("/src/cartography/m02-passenger-preview.ts");
 const {mountTransferCoachContact}=await v.ssrLoadModule("/src/cartography/m02-transfer-coach-contact.ts");
 const world=new R.World({x:0,y:-9.81,z:0});const car=createM02PassengerPreview();
 const a=.61,c=Math.cos(a),s=Math.sin(a),position=[-64.994737,30.465897,-201.941859];
 car.pose(0,0,d=>({position:[position[0]+c*d,position[1],position[2]+s*d],tangent:[c,0,s]}));
 const coach=car.root.getObjectByName("coach");
 const W=(x,y,z)=>coach.localToWorld(new T.Vector3(x,y,z));
 const hull=W(0,1.50,0);
 const envelope=world.createCollider(R.ColliderDesc.cuboid(2.2,1.05,.88).setTranslation(...hull.toArray()).setRotation(coach.getWorldQuaternion(new T.Quaternion())));
 const roof=coach.getObjectByName("coach.roof"),baselineRoof=roof.position.y+roof.scale.y/2;
 const fixture=mountTransferCoachContact(world,car.root,new Set([envelope.handle]));
 const capsule=new R.Capsule(.56,.30),q=new T.Quaternion(),height=.206+.56+.86+.013;
 function cast(side,filter,x=-.08){
   const start=W(x,height,1.57*side),stop=W(x,height,.15*side);
   return world.castShape(start,q,stop.sub(start),capsule,0,1,true,undefined,undefined,undefined,undefined,filter);
 }
 const cases=[];assert.equal(roof.position.y+roof.scale.y/2,baselineRoof);
 for(const side of [-1,1]){
   fixture.sync(0,true,true);assert(cast(side,fixture.avatarFilter));cases.push([side,"closed blocks"]);
   fixture.sync(side,true,true);assert.equal(cast(side,fixture.avatarFilter),null);assert(cast(-side,fixture.avatarFilter));
   assert(cast(side,x=>x.handle===envelope.handle));cases.push([side,"open native capsule clear; opposite door and sweep intact"]);
   fixture.sync(side,false,true);assert(cast(side,fixture.avatarFilter));cases.push([side,"moving blocks"]);
   fixture.sync(side,true,false);assert(cast(side,fixture.avatarFilter));cases.push([side,"undocked blocks"]);
 }
 console.log(JSON.stringify({result:"PASS",scope:"native passenger compartment threshold only; no avatar host, Web or shaft",capsule:[.56,.30],floorMarginM:.013,cases},null,2));
 fixture.dispose();world.free();
}finally{await v.close();}
