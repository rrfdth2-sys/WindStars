// Observe the real fixed exchange and exercise isolated copies of its two
// measured switches and the shaft turnout. No synthetic route grants.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export async function carrier({R,T,scene,mounts,write}){
 const V=T.Vector3;
 assert.deepEqual(mounts.map(m=>m.id).sort(),['m02.ridge-tide.exchange.points.east','m02.ridge-tide.exchange.points.west','m02.ridge-tide.switch']);
 const fixed=createHash('sha256');let batches=0,count=0;
 scene.updateMatrixWorld(true);
 scene.traverse(m=>{
  if(!m.name.startsWith('m02.ridge-tide.exchange.fixed-track.region.'))return;
  assert(m.isInstancedMesh&&m.visible&&m.material.visible&&!m.material.transparent);
  fixed.update(JSON.stringify([m.name,m.count,m.material.type,m.material.color.toArray(),m.matrixWorld.elements,m.castShadow,m.receiveShadow,m.frustumCulled]));
  fixed.update(m.instanceMatrix.array);
  for(const a of [m.geometry.index,...Object.values(m.geometry.attributes)])fixed.update(a.array);
  count+=m.count;batches++;
 });
 assert(count>1374&&batches>0);
 const fixedHash=fixed.digest('hex'),result=[],visual=[];
 for(const mount of mounts){
  const w=new R.World({x:0,y:-9.81,z:0}),s=new T.Scene();
  try{
   const part=mount.make(w,s),a=part.carriers().engage(),n=mount.id.endsWith('.switch')?55:71;
   const steel=a.rows.filter(row=>Math.abs(row.c.halfExtents().y-.016)<1e-6);
   assert.equal(steel.length,2*n);assert([2*n,6*n].includes(a.rows.length));
   assert(a.pin.isEnabled()&&a.pin.isValid()&&!a.pin.isSensor());
   const batches=[];s.traverse(o=>{if(o.isInstancedMesh)batches.push(o)});
   assert.equal(batches.reduce((n,m)=>n+m.count,0),6*n);
   const away=new V(0,-500,0),body=w.createCollider(R.ColliderDesc.cuboid(1.2,.36,.65).setTranslation(...away.toArray()));
   const q={s:0,v:0,arm:'brake',body};
   const place=p=>{body.setTranslation(p);w.updateSceneQueries()};
   place(away);a.update(1/60,q);
   const hardware=[],states=[],poses=[],hits=[];
   function capture(){
    const t=a.observe();
    states.push(t);hardware.push([a.pin.translation(),a.pin.rotation(),...steel.map(r=>[r.c.translation(),r.c.rotation()])]);
    assert(t.brakeHeld&&t.speedMps===0);
    for(const b of batches){
     assert(b.visible&&b.material.visible&&!b.material.transparent&&b.count===2*n);
     const m=b.instanceMatrix.array;assert(m.every(Number.isFinite));
     visual.push(Buffer.from(Buffer.from(m.buffer,m.byteOffset,m.byteLength)));
     poses.push([b.name,b.count,b.material.color.toArray(),b.castShadow,b.receiveShadow,b.frustumCulled]);
    }
    return t;
   }
   const start=capture();
   assert(start.locked==='main'&&start.railProved&&!start.moving&&!start.occupied);
   // Same body, offset through both branches and outside the clearance box.
   for(const k of [0,1])for(let i=0;i<17;i++)for(const side of [-8,-4,-2,0,2,4,8]){
    const p=part.at(k,.16+.30*i,.68,side);place(p);
    const occ=a.observe().occupied;hits.push(occ);
    if(side===0){assert(occ);assert(!a.nativeThrow('west'))}
    if(Math.abs(side)===8)assert(!occ);
   }
   place(away);
   const shifts=[];
   for(const goal of ['west','main']){
    assert(a.nativeThrow(goal));let ticks=0,pause=0;
    for(;ticks<80&&a.stage!=='dock';ticks++){
     if(ticks===10)place(part.at(goal==='west'?1:0,2.5,.68,0));
     if(ticks===15)place(away);
     a.update(1/60,q);w.step();
     const t=capture();
     if(ticks>=10&&ticks<15){
      assert(t.occupied&&t.moving);pause++;
      assert.deepEqual(hardware.at(-1).slice(2),hardware.at(-2).slice(2));
     }
    }
    assert.equal(pause,5);
    const locked=capture();
    assert(a.stage==='dock'&&locked.locked===goal&&!locked.moving&&locked.railProved&&!locked.occupied);
    const pin=a.pin.parent(),at=pin.translation();
    pin.setTranslation(new V().copy(at).add(new V(0,.1,0)),true);w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries();
    assert.equal(a.observe().locked,null);
    pin.setTranslation(at,true);w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries();
    assert.equal(a.observe().locked,goal);
    for(const r of steel)r.c.setEnabled(false);
    w.updateSceneQueries();assert(!a.observe().railProved);
    for(const r of steel)r.c.setEnabled(true);
    w.updateSceneQueries();assert(a.observe().railProved);
    shifts.push([goal,ticks,pause]);
   }
   assert(!hits.every(Boolean)&&hits.some(Boolean));
   result.push({id:mount.id,heads:steel.length,bodies:a.rows.length,captures:states.length,visuals:6*n,probes:hits.length,occupied:hits.filter(Boolean).length,
    shifts,removedPinRejected:2,disabledHeadsRejected:2,occupancy:digest(hits),hardware:digest(hardware),status:digest(states),visualOrder:digest(poses)});
  }finally{w.free()}
 }
 const buffer=Buffer.concat(visual);
 writeFileSync(new URL('matrices.local.bin',import.meta.url),buffer,{flag:'wx'});
 write('carrier.json',{fixedHash,count,batches,result,matrixBytes:buffer.length,matrices:createHash('sha256').update(buffer).digest('hex')});
}
