/** Decode exact GLB world box like rustic-probe.ts and attribute a recorded
 * actual Rapier collision. This comparison is not a running test or admission. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const [web,evidence]=process.argv.slice(2);
assert(web&&evidence,'WEB EXACT_NATIVE_BROWSER_RECEIPT required');
const audit=JSON.parse(readFileSync(evidence)),m=audit.error?.match(/actual host obstruction ({[^\n]+})/);
assert(m,'exact native shape collision missing');
const collision=JSON.parse(m[1]),target=collision.sourceBlocker;
assert.equal(target.type,1);
assert.equal(collision.blocker,'m02.visible.obstruction');
assert(collision.s>260&&collision.s<260.2&&collision.v===0);
const layout=JSON.parse(readFileSync('checks/v01-f/e/layout.json')).plots.find(p=>p.id==='cw-loft');
assert(layout);
const asset='v01f/b/ws_v01b_cottage_loft_s101_col.glb',b=readFileSync(resolve(web,asset));
const jn=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+jn)),bin=28+jn;
const p=g.meshes[0].primitives[0], a=g.accessors[p.attributes.POSITION],i=g.accessors[p.indices];
assert.equal(a.componentType,5126);
assert.equal(a.type,'VEC3');
assert.equal(i.count%36,0);
const start=r=>bin+(r.byteOffset||0)+(g.bufferViews[r.bufferView].byteOffset||0);
assert(!g.bufferViews[a.bufferView].byteStride||g.bufferViews[a.bufferView].byteStride===12);
assert([5123,5125].includes(i.componentType));
const U=n=>i.componentType===5125?b.readUInt32LE(start(i)+n*4):b.readUInt16LE(start(i)+n*2);
const V=j=>Array.from({length:3},(_,k)=>b.readFloatLE(start(a)+U(j)*12+k*4));
const candidates=[];
for(let base=0;base<i.count;base+=36){
 const p=V(base),v=[V(base+1),V(base+5),V(base+7)];
 const c=p.map((x,k)=>(v[0][k]+v[1][k]+v[2][k]-x)*.5),yaw=layout.yaw*Math.PI/180;
 const world=[layout.x+c[0]*Math.cos(yaw)+c[2]*Math.sin(yaw),layout.anchorY+c[1],layout.z-c[0]*Math.sin(yaw)+c[2]*Math.cos(yaw)];
 candidates.push({index:base/36,world,assetCenter:c,axisLengths:v.map(q=>Math.hypot(...q.map((v,k)=>v-p[k]))),distanceM:Math.hypot(...world.map((v,k)=>v-target.at[k]))});
}
candidates.sort((a,b)=>a.distanceM-b.distanceM);
const [match,next]=candidates;
assert(match.distanceM<.000030&&next.distanceM>2&&match.index===i.count/36-1);
assert(match.axisLengths[0]>3.95&&match.axisLengths[1]>.139&&match.axisLengths[2]>5.39);
console.log(JSON.stringify({result:'HOLD actual rail stop attributed to retained original cw-loft outer roof slab',asset,sha256:createHash('sha256').update(b).digest('hex'),plot:{id:layout.id,x:layout.x,y:layout.anchorY,z:layout.z,yaw:layout.yaw},match,nextNearestM:next.distanceM,measuredWorld:target.at,s:collision.s,car:collision.cart,v:collision.v,oldRoofUnchanged:true,worldEndpointClosed:true,routeNotAdmitted:true,android:'NOT RUN'},null,2));
