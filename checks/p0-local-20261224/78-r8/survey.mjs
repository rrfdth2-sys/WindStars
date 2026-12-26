import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const out=process.argv[2];
let s=read(join(out,'replay.mjs'),'utf8');
const tag='  assert.equal(report.geometry.length,w.colliders.len());';
assert.equal(s.split(tag).length,2);
s=s.replace(tag,tag+`
  const labs=[];scene.traverse(o=>{if(o.name.endsWith('.physical-lab'))labs.push(o)});
  assert.equal(labs.length,1);
  const visual=[],lab=labs[0];let inserts=0,plates=0;
  for(const o of lab.children){
    if(!o.isMesh)continue;
    o.updateMatrix();
    const color=o.material.color.getHex();
    const transforms=o.isInstancedMesh?Array.from(o.instanceMatrix.array):o.matrix.elements;
    if(color===0x948b70)inserts+=o.count??1;
    if(color===0x3e5155)plates+=o.count??1;
    visual.push([o.name,o.visible,o.frustumCulled,o.castShadow,o.receiveShadow,o.geometry.type,o.material.type,color,transforms]);
  }
  report.visual78={meshes:visual.length,inserts,plates,regions:lab.userData.fixedTrackRegions,sha:sha(JSON.stringify(visual))};
  assert.equal(inserts,428);assert.equal(plates,214);
  const probes=[],id='cartography/m02-transfer-native-fixture.ts:';
  w.forEachCollider(c=>{
    if(!owner.get(c)?.[1]?.startsWith(id)||c.parent()||c.shapeType()!==R.ShapeType.Cuboid)return;
    const h=c.halfExtents(),q=c.rotation();
    if([h.x,h.y,h.z].map(x=>Math.round(x*2000)).join()!=='170,28,220')return;
    assert(c.isEnabled()&&!c.isSensor());
    const up=new V(0,1,0).applyQuaternion(q).normalize();
    for(const x of [-.054,.054])for(const z of [-.078,.078]){
      const center=new V(x,0,z).applyQuaternion(q).add(c.translation());
      const ray=new R.Ray(center.clone().addScaledVector(up,.05),up.clone().negate());
      const hit=w.castRayAndGetNormal(ray,.1,true,undefined,undefined,undefined,undefined,o=>o===c);
      assert(hit&&Math.abs(hit.timeOfImpact-.036)<.00005&&up.dot(hit.normal)>.999);
      const all=w.castRayAndGetNormal(ray,.1,true);assert(all&&all.timeOfImpact<=hit.timeOfImpact+.00005);
      probes.push([Math.round(hit.timeOfImpact*1e7),Math.round(all.timeOfImpact*1e7),Math.round(up.dot(all.normal)*1e7)]);
    }
  });
  assert.equal(probes.length,856);
  report.probes78={count:probes.length,sha:sha(JSON.stringify(probes)),maxErrorM:Math.max(...probes.map(p=>Math.abs(p[0]/1e7-.036)))};
`);
write(join(out,'survey.mjs'),s,{flag:'wx'});
