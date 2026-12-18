import assert from "node:assert/strict";
import {Scene, InstancedMesh} from "three";
import {mountRailWalkBeacons} from "../studio/forge/m03-rail-walk-beacons.ts";
const path=Array.from({length:24},(_,i)=>[i*.35,-25+i*.018,-170]);
const scene=new Scene();
const v=mountRailWalkBeacons(scene,path,[{at:5,side:1,kind:"survey",yawOffset:.1},{at:9,side:-1,kind:"lamp",yawOffset:.3},{at:13,side:1,kind:"work",yawOffset:0}]);
assert.equal(v.actual.length,3);
assert.equal(v.colliders,0);
assert(scene.children[0].children.every(x=>x instanceof InstancedMesh));
assert.deepEqual(v.actual[1].position,[path[9][0],path[9][1]-.018,path[9][2]-.43]);
assert.equal(v.instances,7);
for(const q of [{at:5,side:0,kind:"lamp",yawOffset:0},{at:0,side:1,kind:"lamp",yawOffset:0}]){
 const untouched=new Scene();
 assert.throws(()=>mountRailWalkBeacons(untouched,path,[q]),/Invalid/);
 assert.equal(untouched.children.length,0);
}
console.log("PASS: world-coordinate, instanced props, no collision or partial mount");
