// The Euler round-trip in footprint.mjs did not reproduce the right turn
// exactly. Use the observed reflection rotation for an identical recorded
// main rotation, retaining this turn's real translation and projection.
// This is an offline cross-check and never changes a live camera.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [source,archive,log,out]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const right=b=>b.toString().trim().split('\n').map(s=>JSON.parse(s)).find(x=>x.key==='frame'&&x.value.tag==='right').value;
const live=right(readFileSync(log));
const prior=inflateSync(Buffer.from(readFileSync(join(archive,'initial.00.b64'),'utf8'),'base64'));
assert.equal(sha(prior),'1c20ef57f3ccace8fd0fdfa9fa7bb3aab3e764b4a07079c2634d172ee43b62e1');
assert.equal(sha(readFileSync(join(archive,'fixture.mjs'))),'1af6ec165006e8f854b028079fa8508cfeccc8c2b3348ca234c65c0eb840a195');
const base=right(prior),cam=live.camera;
assert.deepEqual(base.main.camera.slice(0,12),cam.slice(0,12));
assert.notDeepEqual(base.main.camera.slice(12,15),cam.slice(12,15));
assert.notDeepEqual(base.main.camera.slice(32,48),cam.slice(32,48));
const {load}=await import(pathToFileURL(join(archive,'fixture.mjs')));
const {T,buildShaftLeads,mountRailLift,recipe,low,high}=await load(source,true);
const m=new T.Matrix4().fromArray(base.mirror.camera);
m.setPosition(cam[12],-cam[13],cam[14]);
const inv=m.clone().invert(),projection=cam.slice(32,48);
const fields=[...m.elements,...inv.elements,...projection,1,...cam.slice(49)];
const signature=sha(JSON.stringify(fields));
for(const x of live.targets.mirror.samples){
 assert.equal(signature,x.camera);assert.equal(x.fixed,0);assert.equal(x.packed,0);
}
const {map,plan,c,g}=buildShaftLeads(low.map.runs[0],high.map.runs[0],recipe);
const s=new T.Scene(),root=new T.Group();root.name=map.id;s.add(root);
const lift=mountRailLift(root,{id:c.id,center:g.center,forward:g.forward,riseM:c.measuredRiseM,
 deckLengthM:c.deckLengthM,widthM:c.deckWidthM,gaugeM:1.06},()=>({setTranslation(){}}),2.60,plan.sections);
s.updateMatrixWorld(true);
const boxes=lift.structure.children.filter(o=>o.geometry?.type==='BoxGeometry');
assert.equal(boxes.length,274);
const distances=[];
for(const o of boxes){
 const attr=o.geometry.attributes.position;
 const mv=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
 for(let i=0;i<attr.count;i++)distances.push(-new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(mv).z);
}
assert(Math.max(...distances)<0);
const result={method:'Same measured main orientation in 98. Use the corresponding observed mirror orientation with current eye, inverse and projection. Full camera digest required.',
 orientationMatch:true,priorSerial:base.trace.serial,currentSerial:live.trace.serial,
 signature,fixed:boxes.length,vertices:distances.length,minForward:Math.min(...distances),maxForward:Math.max(...distances)};
writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
