// Focused L1 camera probe, not a game / GPU or Android result.
// Use the real glTF positions, instance transform, track and witness pose.
import * as T from 'three';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {createServer} from 'vite';
import {RiderSight} from '../src/world/rider-sight.ts';
import {compileFixedRailLane} from '../src/cartography/rail-line.ts';
const [web,world]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const bin=read(web+'/scenery.glb'),field=read(world);
const baseline=JSON.parse(read('checks/u01/scope-d.json'));
assert.equal(sha(bin),baseline.sceneryGLB);assert.equal(sha(field),baseline.district);
const source=JSON.parse(read('src/world/plots.json')).plants;
const [x,z,size,angle]=source.find(([x,z])=>Math.hypot(x-171.47,z-207.78)<.01);
const snapshot=JSON.parse(field);
globalThis.location={search:"?studio=2",hash:"",origin:"http://local-test",pathname:"/"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:snapshot,id:"creekwind",start:snapshot.find(q=>q.id==="creekwind").start})};
const vite=await createServer({root:process.cwd(),configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
let y;
try{y=(await vite.ssrLoadModule('/src/land.ts')).height(x,z)-.1;}
finally{await vite.close();delete globalThis.location;delete globalThis.sessionStorage;}
const node=new T.Object3D();node.position.set(x,y,z);node.scale.setScalar(1.24*size);node.rotation.set(0,angle,0);node.updateMatrix();
const g=JSON.parse(bin.subarray(20,20+bin.readUInt32LE(12)).toString('utf8'));
const tree=g.nodes.find(q=>q.name==='CommonTree_1');
const get=(id,kind,n)=>{
 const a=g.accessors[id],v=g.bufferViews[a.bufferView];
 assert.equal(a.componentType,kind===Uint16Array?5123:5126);assert(!v.byteStride);
 return new kind(bin.buffer,bin.byteOffset+28+bin.readUInt32LE(12)+(v.byteOffset??0)+(a.byteOffset??0),n*a.count);
};
const meshes=[],solver=new RiderSight();
function build(t){
 if(t.mesh!=null)for(const p of g.meshes[t.mesh].primitives){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(get(p.attributes.POSITION,Float32Array,3),3));
   geo.setIndex(new T.BufferAttribute(get(p.indices,Uint16Array,1),1));
   const src=g.materials[p.material],mat=new T.MeshBasicMaterial({side:src.doubleSided?T.DoubleSide:T.FrontSide});
   mat.name=src.name;
   const inst=new T.InstancedMesh(geo,mat,1);inst.setMatrixAt(0,node.matrix);inst.computeBoundingSphere();inst.updateMatrixWorld();
   solver.add(inst);meshes.push(inst);
 }
 for(const i of t.children??[])build(g.nodes[i]);
}
build(tree);assert.equal(meshes.length,2);
const run=JSON.parse(read('studio/examples/m02/jade-south.route.json')).map.runs[0];
const lane=compileFixedRailLane('main',run.edges,run.maxGrade,run.minRadiusM,0);
const oldTree=meshes.map(m=>sha(m.instanceMatrix.array));
function probe(s,yaw=0,free=(_p,_d,l)=>l){
 const seat=new T.Vector3(...lane.at(s).position).add(new T.Vector3(-.18,.999,0));
 const target=seat.clone().add(new T.Vector3(0,1.46,0)),before=target.clone();
 const back=new T.Vector3(0,0,1).applyEuler(new T.Euler(-.115,-yaw,0,'YXZ'));
 const range=solver.resolve(seat,target,back,6.25,1/60,free);
 assert(range>=1.28&&range<=6.25);
 if(range===6.25)assert(target.equals(before));
 const dir=seat.clone().sub(target).add(new T.Vector3(0,.58,0)).addScaledVector(back,-range);
 const cam=target.clone().addScaledVector(back,range);
 const ray=new T.Raycaster(cam,dir.clone().normalize(),0,dir.length()-.10);
 const unresolved=ray.intersectObjects(meshes.filter(m=>m.visible),false,[]).length;
 return {s,range,hits:solver.view.hits,blocked:solver.view.blocked,unresolved,material:solver.view.material};
}
const trace=[];
for(let i=0;i<=160;i++)trace.push(probe(3.6+i*.04));
solver.reset();
const witness=probe(4.801484180845278);
assert(witness.hits>0&&witness.range<6.25);
const visible=trace.filter(t=>t.hits>0);assert(visible.length);
assert.equal(trace.filter(t=>t.unresolved).length,0,"seated sightline still occluded");
const recovered=trace.at(-1);assert.equal(recovered.range,6.25);
solver.reset();assert.equal(probe(4.8,Math.PI).range,6.25);
assert.equal(probe(4.8,0,()=>.05).range,6.25);assert(solver.view.blocked);
for(const q of meshes)q.visible=false;
assert.equal(probe(4.8).range,6.25);
for(const q of meshes)q.visible=true;
assert(probe(4.8).range<6.25);solver.reset();assert.equal(probe(8.5).range,6.25);
assert.deepEqual(oldTree,meshes.map(m=>sha(m.instanceMatrix.array)));
console.log(JSON.stringify({scope:'L1 geometry only, no wind shader or wall-clock GPU inference',tree:{x,y,z,size,angle,glb:sha(bin)},witness,samples:trace.length,hitSamples:visible.length,after:trace.filter(t=>t.unresolved).length,
 start:trace[0],recovered,controls:['turned away','wall in front','hidden LOD','reset','same instance transforms']},null,2));
