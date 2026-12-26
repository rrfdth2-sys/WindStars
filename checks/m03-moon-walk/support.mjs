// At observed foot positions, compare a centre ray with the shape's first
// downward hit. Query only. Never add a collider or correct the controller.
import {V,R,open,sha} from '../../source/tests/m03-moon-world.mjs';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
const [file,out]=process.argv.slice(2);
assert(/^\.\.\/private\/[a-z0-9-]+\.trace$/.test(file)&&/^\.\.\/private\/[a-z0-9-]+\.json$/.test(out));
const tide=process.env.M03_OWNER==='tide',rows=JSON.parse(read(file));
assert(tide||process.env.M03_OWNER==='silver');
const r=JSON.parse(read(new URL(tide?'native-s12.json':'native-silver.json',import.meta.url)));
assert.equal(sha(JSON.stringify(rows)),r.trace);
const f=await open(),{phys}=f;
try{
  const h=phys.capsule.halfHeight(),radius=phys.capsule.radius(),shape=new R.Capsule(h,radius);
  assert(Math.abs(h+radius-.86)<1e-6);
  const down=new V(0,-1,0),filters=R.QueryFilterFlags.EXCLUDE_SENSORS;
  const probe=i=>{
    const [[x,y,z],grounded,gap,,label,way]=rows[i];
    phys.stream(new V(x,y,z));phys.world.updateSceneQueries();
    const ray=phys.world.castRayAndGetNormal(new R.Ray({x,y:y+.35,z},down),2,true,filters,undefined,phys.capsule);
    assert(ray&&Math.abs(ray.timeOfImpact-.35-gap)<.0001);
    const c=phys.world.castShape(new V(x,y+.86,z),{x:0,y:0,z:0,w:1},down,shape,0,.5,true,filters,undefined,phys.capsule);
    assert(c&&Number.isFinite(c.time_of_impact));
    const xyz=v=>[v.x,v.y,v.z];
    return {i,way,label,position:[x,y,z],grounded,rayGap:gap,travel:c.time_of_impact,
      priorDy:y-rows[i-1][0][1],sameSupport:c.collider.handle===ray.collider.handle,
      rayNormal:xyz(ray.normal),hitNormal:xyz(c.normal1),rayShape:ray.collider.shapeType(),hitShape:c.collider.shapeType()};
  };
  const candidates=tide?r.air.map(q=>q.i):['out','return'].map(way=>rows.reduce(
    (a,q,i)=>q[5]===way&&(a===-1||q[2]>rows[a][2])?i:a,-1));
  const samples=[...new Set(candidates.flatMap(i=>[i-1,i,i+1]))].sort((a,b)=>a-b).map(probe);
  const result={scope:'R20 WorldCore and single rail service. Static replay queries at recorded poses, not a replacement for measured controller contacts.',
    source:r.trace,h,radius,step:r.step,candidates,samples,release:'HOLD'};
  write(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(candidates,samples.map(q=>[q.i,q.grounded,q.rayGap,q.travel,q.priorDy,q.sameSupport]));
}finally{phys.world.free()}
