import {open,m,V,T,sha,R} from '../../source/tests/m03-jade-link-host.local.mjs';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
const f=await open(),{scene,phys,rail,game,d,sync,world}=f;
try{
 const {construction}=JSON.parse(read('studio/examples/m02/tide-ledge.route.json'));
 const station=construction.stops[1],pos=station.platform.center;
 game.warp(...pos,0);
 for(let i=0;i<16;i++){rail.tick(m.step);game.tick(new V(),false,false,0)}
 sync();scene.updateMatrixWorld(true);phys.world.updateSceneQueries();
 console.log('initial',game.p.toArray(),phys.grounded,d.m02Station,d.m02Cart,d.m02DualTrains,d.m02CanBoard,world.locate(game.p,0).region,phys.world.colliders.len());
 const lamps=[],fixture=[];
 const a=new T.Matrix4(),p=new V();
 scene.traverse(o=>{
  if(o.isInstancedMesh&&o.name==='glass-lens'){
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,a);p.setFromMatrixPosition(a.premultiply(o.matrixWorld));
    if(p.x<-100&&p.x>-135&&p.z<-195&&p.z>-205&&p.y<-19)lamps.push(p.toArray());
   }
  }
  if(!o.isMesh||o.isInstancedMesh)return;
  p.setFromMatrixPosition(o.matrixWorld);
  if(p.x<-113&&p.x>-132&&p.z<-195&&p.z>-205&&p.y<-19) fixture.push([o.name,o.geometry.type,p.toArray()])
 });
 const ray=(x,y,z,dx,dy,dz)=>{
  const r=phys.world.castRayAndGetNormal(new R.Ray(new V(x,y,z),new V(dx,dy,dz)),9,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
  return r?[+r.timeOfImpact.toFixed(4),...[r.normal.x,r.normal.y,r.normal.z].map(v=>+v.toFixed(3)),r.collider.shapeType()]:null
 };
 const rows=[];
 for(let i=0;i<=60;i++){
   const x=-113-i*.25;
   rows.push([x,ray(x,-24.6,-200,0,-1,0),ray(x,-24.6,-200,0,1,0),...[-1,1].flatMap(dz=>[-25.8,-24.8,-23.8,-22.8].map(y=>ray(x,y,-200,0,0,dz)))]);
 }
 console.log('lamps',JSON.stringify(lamps.map(v=>v.map(k=>+k.toFixed(3)))),'fixture',fixture.length);
 console.log('walls',rows.filter((r,i)=>i%4===0).map(q=>[q[0],...q.slice(1).map(v=>v?.[0])].join(',')).join('\n'));
 const control={draw:scene.getObjectByName('network/rock')?.geometry.index?.count,position:game.p.toArray(),station:d.m02Station,roster:JSON.parse(d.m02DualTrains),lamps,fixture,rows};
 write('../private/field.json',JSON.stringify(control),{flag:'wx'});
}finally{phys.world.free()}
