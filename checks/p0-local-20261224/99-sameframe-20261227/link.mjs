// Establish the link between the independent box projection and the fixed
// members of the real entry. Use only 98's three relevant stored cameras.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [source,archive,log,out]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(readFileSync(join(archive,'fixture.mjs'))),'1af6ec165006e8f854b028079fa8508cfeccc8c2b3348ca234c65c0eb840a195');
const {load}=await import(pathToFileURL(join(archive,'fixture.mjs')));
const {T,buildShaftLeads,mountRailLift,recipe,low,high}=await load(source,true);
const {map,plan,c,g}=buildShaftLeads(low.map.runs[0],high.map.runs[0],recipe);
const s=new T.Scene(),root=new T.Group();root.name=map.id;s.add(root);
const lift=mountRailLift(root,{id:c.id,center:g.center,forward:g.forward,riseM:c.measuredRiseM,
 deckLengthM:c.deckLengthM,widthM:c.deckWidthM,gaugeM:1.06},()=>({setTranslation(){}}),2.60,plan.sections);
s.updateMatrixWorld(true);
const raw=inflateSync(Buffer.from(readFileSync(join(archive,'candidate.00.b64'),'utf8'),'base64'));
assert.equal(sha(raw),'7c798fc6a75fe15fb7c55f47eb51901194f16e4e90cf5ed007bf671a060d851f');
const read=b=>b.toString().trim().split('\n').map(x=>JSON.parse(x)),rows=read(raw),meta=rows[0].value;
const live=read(readFileSync(log)).filter(x=>x.key==='frame').map(x=>x.value);
const members=new Map();let next=meta.shaft;
lift.structure.traverse(o=>{
 if(o.parent===lift.structure&&o.geometry?.type==='BoxGeometry')members.set(next,o);
 next++;
});
assert.deepEqual(new Set(members.keys()),new Set(meta.fixed.map(row=>row[0])));
const cross=[];
for(const f of live){
 if(!['meadow','back','edge-in'].includes(f.tag))continue;
 const old=rows.find(x=>x.key==='frame'&&x.value.tag===f.tag).value;
 for(const k of ['main','mirror']){
   const lane=old[k],view=new T.Matrix4().fromArray(lane.camera,16),buffer=[],seen=new Set();
   for(const [,,material,band,ids] of lane.runs)for(const id of ids){
     assert(!seen.has(id));seen.add(id);
     const b=members.get(id);
     assert.equal(b.material.color.getHexString(),meta.materials.find(x=>x[0]===material)[1]);
     assert.equal(Math.floor(b.position.y/8),band);
     const mv=new T.Matrix4().multiplyMatrices(view,b.matrixWorld);
     const normal=new T.Matrix3().getNormalMatrix(mv);
     buffer.push(...b.matrixWorld.elements,...mv.elements,...normal.elements);
   }
   const signature=sha(new Float32Array(buffer));
   assert.equal(seen.size,274);assert.equal(lane.components,signature);
   const current=f.targets[k].samples[1];
   const groups=lane.runs.filter(x=>x[4].length>1).map(x=>x.slice(2));
   const ids=current.runs.map(x=>x.slice(1));
   const exactCamera=sha(JSON.stringify(lane.camera))===current.camera;
   if(f.tag==='meadow'){
     assert(exactCamera);assert.deepEqual(groups,ids);
     assert.deepEqual(current.runs,lane.runs.filter(x=>x[4].length>1).map(x=>[x[1]-1,...x.slice(2)]));
   }
   cross.push({tag:f.tag,lane:k,fixed:seen.size,components:buffer.length,signature98:signature,
     exactCamera,priorSerial:old.trace.serial,currentSerial:f.trace.serial,
     priorGroups:groups.length,currentGroups:ids.length,sameOrderedGroups:JSON.stringify(groups)===JSON.stringify(ids)});
 }
}
assert.equal(cross.length,6);
const data={note:'Comparison with 98 verifies the independent 274-box assembly and 98 matrix uploads. Only matched camera/tick cases are direct frame links.',cross};
writeFileSync(out,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(cross.map(x=>[x.tag,x.lane,x.exactCamera,x.sameOrderedGroups])));
