// Independent structural and visibility tests. No WebGL or walking claim.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {clearance,other,railSource} from '../m03-rail-vein/clearance.mjs';
import {sign,arc,paintedPlan,plan} from './route.mjs';
import {horizontal,parkedGap} from './measure.mjs';
const [run,output]=process.argv.slice(2);
assert([run,output].every(n=>/^private\/[a-z0-9-]+\.json$/.test(n)));
const points=JSON.parse(read(run)),rows=JSON.parse(read(run.replace(/\.json$/,'.trace')));
assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),points.trace);
assert(points.which==='silver'&&points.mode==='on');
const path=[points.snaps.find(q=>q.k==='exit-end').xyz,...rows.map(q=>q[0])],radius=points.walk.rail.radius;
assert(process.env.M03_OWNER==='silver');
process.chdir('source');
const {m,T,V,R,open,sha}=await import('../../source/tests/m03-moon-world.mjs');
const f=await open(),{scene,phys,canvas,d}=f;
try{
  // Use real pavilion and terrain contacts to test the path, before any
  // marker is attached. The old painted centreline is not a walkability map.
  const groundProbe=([label,x,z])=>{
    const y=m.height(x,z);
    phys.stream(new V(x,y,z));
    const tile=phys.chunks.get(Math.floor(x/32)+','+Math.floor(z/32))?.[0];
    assert(tile);
    const hit=phys.world.castRayAndGetNormal(new R.Ray({x,y:y+1,z},{x:0,y:-1,z:0}),2,true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule,undefined,c=>c.handle===tile.handle);
    assert(hit);
    const p=new V(x,y+1-hit.timeOfImpact+.015,z),xyz=p.toArray();
    return {label,xyz,stand:phys.canStand(p),horizontal:f.corners.map(c=>parkedGap(xyz,c,radius))};
  };
  const original=groundProbe(paintedPlan(m.dist).find(q=>q[0]==='ring-36'));
  const reroute=plan(m.dist).filter(q=>['ring-40','ring-39','ring-38','ring-36','ring-32'].includes(q[0])).map(groundProbe);
  assert(!original.stand&&original.horizontal[0]<0);
  assert(reroute.length===5&&reroute.every(p=>p.stand&&Math.min(...p.horizontal)>1.2));
  assert.deepEqual(f.corners,points.pavilion.map(({min,index,xyz,...box})=>box));
  const pavilion={at:[-34,-81],source:sha(read('src/valley.ts')),boxes:f.corners,original,reroute};
  const view=new T.PerspectiveCamera(56,16/9,.07,950);
  const refs=[[sign,'m03SilverTrailhead',new V(-51.5,11.01251,-77)],[arc,'m03MirrorNorth',new V(28.5,3.373629,-76.45)]];
  const unique=n=>scene.getObjectsByProperty('name',n).length;
  const counts=()=>[phys.world.colliders.len(),phys.world.bodies.len()];
  const light=()=>{let point=0,all=0;scene.traverse(o=>{if(o.isLight)all++;if(o.isPointLight)point++});return {all,point}};
  const before=light(),data=[],draw=m.createMoonWalk(scene,phys,canvas,m.waters);
  assert(draw&&!m.createMoonWalk(scene,phys,canvas,m.waters));
  const shown=root=>{
    let meshes=0,triangles=0;
    root.traverseVisible(o=>{
      if(!o.isMesh)return;
      const g=o.geometry;
      assert(!Array.isArray(o.material)&&o.material.visible);
      meshes++;triangles+=(o.isInstancedMesh?o.count:1)*(g.index?.count??g.attributes.position.count)/3;
    });
    return [meshes,triangles];
  };
  for(const [name,key,target]of refs){
    view.position.copy(target).add(new V(0,0,3));assert(!unique(name));
    phys.stream(target);const pre=counts();
    draw(target,view,0,true);assert(!unique(name));
    draw(target,view,0,false);assert.equal(unique(name),1);
    const root=scene.getObjectByName(name),result=JSON.parse(d[key]);
    assert.equal(result.status,'VISUAL_ONLY');
    assert.deepEqual(result,points.births.find(x=>x.i===(name===sign?0:1)).result);
    const materials=new Map(),geometries=[],probes=[];
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.isMesh)return;
      const mat=o.material,g=o.geometry;assert(!mat.transparent&&!o.castShadow);
      const bytes=(g.index?.array.byteLength??0)+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0);
      geometries.push({name:o.name,vertices:g.attributes.position.count,instances:o.isInstancedMesh?o.count:1,
        bytes,instanceMatrixBytes:o.instanceMatrix?.array.byteLength??0,receiveShadow:o.receiveShadow});
      if(!materials.has(mat))materials.set(mat,{type:mat.type,vertexColors:mat.vertexColors,opaque:!mat.transparent,
        map:mat.map?[mat.map.type,mat.map.image.width,mat.map.image.height,mat.map.colorSpace]:null});
    });
    const box=new T.Box3().setFromObject(root,true),bounds=[box.min.toArray(),box.max.toArray()];
    const spatial=clearance(bounds);
    assert(spatial.sites.every(q=>q.gap>30)&&spatial.after1_28m>0&&spatial.buffer3d>50);
    const gaps=path.map(p=>horizontal(p,bounds,radius)),gap=Math.min(...gaps),nearest=gaps.indexOf(gap);
    assert(gap>1);
    // Test near/mid/far hysteresis, a hidden interior, and re-entry for Q0 through Q3.
    for(const quality of [0,1,2,3]){
      const n=quality===0?10:14,f=quality===0?22:27;
      const sequence=[[3,false,0],[n+.5,false,0],[n+1.1,false,1],[n+.5,false,1],
        [f+1,false,1],[f+2.1,false,-1],[f+1,false,-1],[f-.5,false,1],[n-.5,false,0],
        [3,true,-1],[3,false,0]];
      const steps=[];
      for(const [dist,under,expected]of sequence){
        view.position.copy(target).add(new V(0,0,dist));draw(target,view,quality,under);
        const level=+d[key+'Lod'],[draws,triangles]=shown(root);
        assert.equal(level,expected);assert.equal(draws,level<0?0:name===sign&&level===1?1:2);
        assert(level<0?triangles===0:triangles>0&&triangles<600);
        steps.push([dist,under,level,draws,triangles]);
      }
      probes.push({quality,steps});
    }
    const negative={};
    for(const test of ['water','support','occupied','tileAbsent']){
      const copy=new T.Scene(),report={dataset:{}};
      // Only the negative fixtures substitute read results. Never add a test collider.
      const fake={world:{castRayAndGetNormal:()=>null},capsule:phys.capsule,chunks:phys.chunks};
      const w=test==='water'?{surface:()=>({})}:m.waters;
      if(test==='occupied')fake.world={castRayAndGetNormal:(...q)=>phys.world.castRayAndGetNormal(...q),intersectionWithShape:()=>true};
      if(test==='tileAbsent')fake.chunks=new Map();
      const isolated=m.createMoonWalk(copy,test==='water'?phys:fake,report,w);
      isolated(target,view,0,false);assert(!copy.getObjectByName(name));
      negative[test]=report.dataset[key]?JSON.parse(report.dataset[key]):null;
    }
    assert.deepEqual(negative,{water:{status:'HOLD',reason:'wet'},support:{status:'HOLD',reason:'unsupported'},
      occupied:{status:'HOLD',reason:'blocked'},tileAbsent:null});
    const post=counts();assert.deepEqual(post,pre);assert.deepEqual(light(),before);
    assert.equal(unique(name),1);
    data.push({name,xyz:root.position.toArray(),yaw:root.rotation.y,bounds,materials:[...materials.values()],geometries,
      pre,post,negative,probes,spatial,nearest:{tick:nearest,xyz:path[nearest],xzToBoxAfterRadius:gap}});
  }
  assert.equal(data[0].materials.length,2);assert.equal(data[1].materials.length,1);
  const report={scope:'R20 native structure and local LOD only. Geometry submissions count visible mesh batches before frustum culling.',
    pavilion,railSource,protectedSites:other.ref,trace:points.trace,implementation:sha(read('src/cartography/m03-moon-walk.local.ts')),
    arc:sha(read('src/cartography/m03-mirror-north.local.ts')),before,after:light(),steps:'distance, underground, LOD, visible mesh draws, triangles',data};
  write('../'+output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(data.map(v=>[v.name,v.nearest,v.spatial.nearest,v.probes[0].steps.slice(0,3)])));
}finally{phys.world.free()}
