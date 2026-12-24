// Additional targeted contacts in a separate world after the unchanged 56-step test.
// Keep real game dimensions, damping, CCD, material and mass for all four boxes.
import * as T from "three";
import assert from "node:assert/strict";
import {open,id,put,sealed,sha,V} from "./p0-100-lib.mjs";
import {pairRows,bits,atSolve} from "./p0-bolt-pairs.mjs";
const xyz=p=>[p.x,p.y,p.z];
const q4=q=>[...xyz(q),q.w];
export async function focus(mode){
 process.env.NODE_ENV="production";
 globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
 const {v,R,src,chain,track}=await open(false);
 try{
  const {Physics}=await v.ssrLoadModule("/src/physics.ts");
  const {registerSealedCells,armSealedCells}=await v.ssrLoadModule("/src/world/sealed-cells.ts");
  const phys=new Physics(),w=phys.world,canvas={dataset:{}};
  const offset=w.colliders.len(),stage=src.installUndergroundChain(id,sealed,phys,new T.Scene());
  const all=w.colliders.getAll().slice(offset),rows=track(chain.line),pairs=pairRows(R,rows,all,stage);
  const bolt=new Set(pairs.map(t=>t.c.handle)),plate=new Set(pairs.map(t=>t.p.handle));
  const label=h=>bolt.has(h)?"bolt":plate.has(h)?"plate":stage.steel.has(h)?"steel":"other";
  const candidates=pairs.filter(t=>t.same);
  assert.equal(candidates.length,637);assert.equal(w.timestep,Math.fround(1/60));
  const normal=q=>new V(0,1,0).applyQuaternion(q);
  const inv=()=>({x:0,y:0,z:0,w:1}),small=new R.Ball(.02);
  const prediction=w.integrationParameters.normalizedPredictionDistance*w.lengthUnit;
  // Outer, initially separated sphere. Test the actual contact envelope of every pair.
  const gaps=[];
  for(const {i,c,p,same} of pairs){
   const u=normal(new T.Quaternion().copy(c.rotation()).normalize());
   const pos=new V().copy(c.translation()).addScaledVector(u,.014+.02+.00035);
   const x=c.contactShape(small,pos,inv(),prediction),y=p.contactShape(small,pos,inv(),prediction);
   const overlap=w.intersectionWithShape(pos,inv(),small);
   gaps.push([i,+same,x?.distance??null,y?.distance??null,overlap?bits(overlap.handle):null]);
  }
  const valid=gaps.filter(([,same,x,y,h])=>x>0&&y>0&&x>y&&x<=prediction&&!h);
  const range=k=>[Math.min(...valid.map(t=>t[k])),Math.max(...valid.map(t=>t[k]))];
  const envelope={n:gaps.length,positiveBothAndClear:valid.length,eligible:valid.filter(r=>r[1]).length,
   prediction,boltGap:range(2),plateGap:range(3),data:sha(JSON.stringify(gaps))};
  const probes=[],skipped=[];
  for(const [kind,s,gap,speed] of [["box",365,.00035,.45],["box",383,.008,1.0],["box",410,.00035,1.0],["box",454,.022,1.6],["ball",397,.00035,.6],["ball",439,.008,1]]){
   const a=candidates.reduce((t,x)=>Math.abs(x.s-s)<Math.abs(t.s-s)?x:t),{c,p}=a;
   const q=new T.Quaternion().copy(p.rotation()).normalize(),u=normal(q),side=new V(0,0,1).applyQuaternion(q);
   const pos=new V().copy(p.translation()),sign=Math.sign(new V().copy(c.translation()).sub(pos).dot(side));
   const box=kind==="box",shape=box?new R.Cuboid(.46,.46,.46):small;
   if(box)pos.addScaledVector(side,sign*(.46+.066)).addScaledVector(u,.46+.014+gap);
   else pos.copy(c.translation()).addScaledVector(u,.02+.014+gap);
   const overlap=w.intersectionWithShape(pos,box?q:inv(),shape);
   if(overlap){skipped.push({kind,s:a.s,reason:"not exterior",owner:label(overlap.handle)});continue}
   let body;
   if(box){
    const mesh=new T.Object3D();mesh.position.copy(pos);
    phys.addProp(mesh,0);body=phys.props.at(-1).body;body.setRotation(q,true);assert(body.isCcdEnabled());
   }else{
    body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...pos.toArray()));
    w.createCollider(R.ColliderDesc.ball(.02),body);
   }
   body.setLinvel(u.clone().multiplyScalar(-speed),true);w.propagateModifiedBodyPositionsToColliders();
   const obj=body.collider(0);
   const db=c.contactCollider(obj,.1)?.distance,dp=p.contactCollider(obj,.1)?.distance;
   assert(db>0&&dp>0);
   const entry={kind,s:a.s,gap,speed,i:a.i,j:a.j,bolt:bits(c.handle),plate:bits(p.handle),origin:xyz(body.translation()),q:q4(body.rotation()),velocity:xyz(body.linvel()),mass:body.mass(),ccd:body.isCcdEnabled(),db,dp,frames:[]};
   probes.push({entry,obj,body});
  }
  assert(probes.length>0);w.updateSceneQueries();
  for(const {obj} of probes)assert(!w.intersectionWithShape(obj.translation(),obj.rotation(),obj.shape,undefined,undefined,obj));
  const stats=atSolve(w,pairs,mode==="mask");
  registerSealedCells(w,all.map(c=>c.handle),[...stage.buffers]);armSealedCells(phys,canvas);
  for(let step=1;step<=6;step++){
   w.step();
   const st=canvas.__p0SealedRead();assert(!st.fallback&&st.steps===step&&st.buffers.every(Boolean));
   for(const {entry,body,obj} of probes){
    const contacts=[];
    w.narrowPhase.contactPairsWith(obj.handle,h=>{
     w.narrowPhase.contactPair(obj.handle,h,m=>{
      if(!m.numContacts()&&!m.numSolverContacts())return;
      const d=Array.from({length:m.numContacts()},(_,i)=>[m.contactDist(i),m.contactImpulse(i)]);
      const solve=Array.from({length:m.numSolverContacts()},(_,i)=>m.solverContactDist(i));
      contacts.push({h:bits(h),type:label(h),d,solve});
     });
    });
    contacts.sort((a,b)=>a.h.localeCompare(b.h));
    entry.frames.push({step,p:xyz(body.translation()),q:q4(body.rotation()),v:xyz(body.linvel()),a:xyz(body.angvel()),contacts});
   }
  }
  const out={mode,dt:w.timestep,envelope,stats,skipped,actors:probes.map(x=>x.entry),sealed:canvas.__p0SealedRead(),solver:canvas.__p0SolverRead()};
  put("25-"+mode+"-touch",out);
  console.log(mode,envelope,skipped,out.actors.map(t=>[t.kind,t.s,t.frames.flatMap(f=>f.contacts.filter(c=>c.type==="bolt").map(c=>[f.step,c.solve.length,c.d.map(x=>x[1])])).length]));
  w.free();
 }finally{await v.close()}
}
if(process.argv[2]==="base"||process.argv[2]==="mask")await focus(process.argv[2]);
