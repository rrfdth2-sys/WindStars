import assert from 'node:assert/strict';
import {createServer} from 'vite';import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';import {readFileSync} from 'node:fs';import * as T from 'three';
const input=JSON.parse(readFileSync(process.argv[2]??"checks/m02/discovery-north-dry-corridor.survey.json")).chosen;
const rp=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const loader=await createServer({configFile:false,appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},logLevel:'error'});
try{
 const R=(await loader.ssrLoadModule(rp)).default;await R.init();
 const world=new R.World({x:0,y:-9.81,z:0}),ids=new Map(),V=T.Vector3,up=new V(0,1,0),rows=input.chain.map(p=>new V(...p));
 const parts=[],box=(kind,p,q,sz)=>{
  const c=world.createCollider(R.ColliderDesc.cuboid(...sz.map(x=>x/2)).setTranslation(...p.toArray()).setRotation(q));
  parts.push({kind,p:p.toArray(),q:q.toArray(),sz});ids.set(c.handle,kind);return c;
 };
 const down=new V(0,-1,0),relative=new T.Quaternion(),walk=new R.Capsule(.53,.27);
 const center=p=>p.clone().addScaledVector(up,.83);
 let floorReads=0,capsuleCasts=0,maxGrade=0,maxLandingErrorM=0;
 const samples=[];
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],mid=a.clone().lerp(b,.5),t=b.clone().sub(a).normalize(),side=t.clone().cross(up).normalize();
  const u=side.clone().cross(t),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(t,u,side)),len=a.distanceTo(b);
  maxGrade=Math.max(maxGrade,Math.abs(a.y-b.y)/Math.hypot(a.x-b.x,a.z-b.z));
  const placed=(kind,x,y,sz)=>box(kind,mid.clone().addScaledVector(side,x).addScaledVector(u,y),q,sz);
  placed("native-dry-walking-floor",0,-.18,[len+.39,.36,2.4]);
  placed("socketed-floor-backing",0,-.75,[len+.39,.80,2.75]);
  for(const sign of [-1,1])placed("dry-wall",sign*1.15,1.27,[len+.10,2.55,.25]);
  placed("reinforced-crown",0,2.72,[len+.35,.36,2.55]);
  for(let j=0;j<7;j++)samples.push(a.clone().lerp(b,j/7));
 }
 samples.push(rows.at(-1));world.updateSceneQueries();
 const filter=c=>!ids.get(c.handle).includes('floor');
 for(const p of samples){
  const hit=world.castRay(new R.Ray(p.clone().addScaledVector(up,.4),down),.52,true,
    undefined,undefined,undefined,undefined,c=>ids.get(c.handle)==='native-dry-walking-floor');
  assert(hit,'unsupported floor '+p.toArray());
  maxLandingErrorM=Math.max(maxLandingErrorM,Math.abs(hit.timeOfImpact-.4));
  assert(Math.abs(hit.timeOfImpact-.4)<.085);floorReads++;
 }
 for(const order of [samples,[...samples].reverse()])for(let i=1;i<order.length;i++){
  const a=center(order[i-1]),b=center(order[i]),hit=world.castShape(a,relative,b.clone().sub(a),walk,.011,1,true,undefined,undefined,undefined,undefined,filter);
  assert(!hit,JSON.stringify({i,obstacle:ids.get(hit?.collider.handle),where:a.toArray()}));capsuleCasts++;
 }
 const m=Math.floor(samples.length/2),p=samples[m],ob=box("unexcavated-hard-stop",center(p),relative,[.80,2,2.2]);world.updateSceneQueries();
 const a=center(samples[m-8]),b=center(samples[m+8]);
 assert.equal(world.castShape(a,relative,b.clone().sub(a),walk,.011,1,true,undefined,undefined,undefined,undefined,filter)?.collider.handle,ob.handle);
 console.log(JSON.stringify({scope:'Independent Rapier floor/roof and player capsule at surveyed real coordinates; old wall not cut and spiral not opened.',input,floorReads,capsuleCasts,maxGrade,maxLandingErrorM,negative:'uncut-rock-blocked',parts:parts.reduce((out,p)=>(out[p.kind]=(out[p.kind]??0)+1,out),{})},null,2));
 world.free();
}finally{await loader.close();}
