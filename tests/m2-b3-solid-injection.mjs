import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createServer} from 'vite';
import {makeRig} from './m2-native-rig.mjs';
import {oneAssembly,gates} from './m2-b3-assembly.mjs';
// From repository root: node tests/m2-b3-solid-injection.mjs PRIVATE_COL.glb
// To inspect the pre-fix witness, copy only this file to the same location
// in a detached checkout at c07545d. The expected result there is a failure.
const bytes=readFileSync(process.argv[2]);
if(createHash('sha256').update(bytes).digest('hex')!=='f0fb2754e543c2854dd81df1b0aafee818433524a3863631627dba7dd13fcc0a')
 throw Error("expected private B3 host v6 collision");
const server=await createServer({configFile:false,logLevel:"error",ssr:{noExternal:["@dimforge/rapier3d-compat"]},server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
const {Physics,step,initPhysics}=await server.ssrLoadModule('/src/physics.ts');
const {R}=await server.ssrLoadModule('/tests/m01p-host-deps.ts');await initPhysics();await server.close();
const models={steelRod:true,single:(await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,"")).scene};
const scene=new T.Scene();
const host={R,T,Physics,step};
let faults=0;

const shrinkHull=c=>{
 if(c.shapeType()!==R.ShapeType.ConvexPolyhedron)throw Error("not a hull: "+c.shapeType());
 const v=c.vertices();for(let i=1;i<v.length;i+=3)v[i]*=.6;
 c.setShape(new R.ConvexPolyhedron(v))
};
const relative=[
 ["closure_branch:9",shrinkHull],
 ["wing_branch_in:0",shrinkHull],
 ["switch_blade_div_side:4",shrinkHull],
 ["switch_blade_str_side:4",c=>c.setTranslationWrtParent({x:0,y:-.016,z:0})],
 ["switch_blade_div_side:4",c=>c.setRotationWrtParent({x:0,y:Math.sin(.12),z:0,w:Math.cos(.12)})]
];
const fixed=[
 ["branch_runout_1", c=>c.setSensor(true)],
 ["runout_right", c=>c.setEnabled(false)],
 ["entry_left", c=>c.setSolverGroups(0)],
 ["branch_tie_0.25", c=>c.setCollisionGroups(0)],
 ["closure_branch:9", c=>{const p=c.translation();c.setTranslation({x:p.x,y:p.y-.006,z:p.z});}],
 ["wing_branch_in:0", c=>{c.setRotation({x:0,y:0,z:0,w:1});}]
];
// --mount probes five more defects, even with matching kinds and handles.
const cases=process.argv[3]==="--mount"?relative:fixed;
for(const [role,mutate] of cases){
 const a=makeRig(host,models,scene,{layout:oneAssembly,substeps:6,deepSolve:true,localFrame:true}),tr=a.assembly;
 try{
 const wind=n=>{for(let i=0;i<n;i++)a.advance(0,{free:true,tickBefore(j){tr.drive(j)}})};
 wind(50);const g=gates();for(let tick=0;tick<14;tick++){
  const r=g.step(tr.m2Input(tick,tr.sensors(),a.sample()));
  if(r.permit||!!r.handshake!==(tick===13))throw Error("gate not primed");
  wind(1);
 }
 const [h]=[...a.steelNames,...a.other].find(([h,r])=>r===role)??[];
 if(h===undefined)throw Error('no collider '+role);
 const c=a.w.getCollider(h);
 mutate(c);wind(2);
 const t=tr.sensors(),q=g.step(tr.m2Input(14,t,a.sample(),{tick:14,turnout:'main',routeId:tr.ids.main,direction:1,moveGrantM:.01,targetSpeedMps:.5}));
 console.log(JSON.stringify({role,locked:t.locked,same:tr.sameSet(),missing:t.missing,trip:tr.state().trip,grant:q.permit,brake:q.brake}))
 if(t.locked!==null||tr.sameSet()||!t.missing.length||tr.state().trip!=='MISSING_SOLID'||q.permit||q.brake!=='emergency')faults++;
 }finally{a.free()}
}
if(faults)throw Error(`${faults} failed rejections`);
