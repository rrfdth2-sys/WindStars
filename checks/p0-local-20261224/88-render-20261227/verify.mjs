// Offline only. A stopped baseline capture is never a paired result.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {manifest,sha} from './app.mjs';
const file=k=>read(new URL(k,import.meta.url));
const local=k=>JSON.parse(file(k));
const on=local('on.json'),gate=local('gate.json'),undo=local('reverse.json');
function builds(){
 const patch=file('pair-on-69.patch');
 assert.equal(sha(patch),on.patch.sha256);assert.equal(patch.length,on.patch.bytes);
 for(const x of [on,gate,undo]){
   assert.equal(x.baseCommit,'f9ce431b961a466cb44cfa655973a391966fcc55');
   assert.deepEqual(x.patch,on.patch);assert.deepEqual(x.three,on.three);
   assert(x.unmodifiedInputs&&x.typecheck&&x.recovery);assert.equal(x.scope,30);assert.equal(x.fixed,70);assert.equal(x.rejected,6);
   assert.equal(x.originalWeb.sha256,manifest);assert.equal(x.original,undo.source);
 }
 assert.equal(on.flags,35);assert.equal(on.extra,'VITE_WS_PRIVATE_P0_PAIR88');
 for(const x of [gate,undo]){assert.equal(x.flags,34);assert.equal(x.sameByName,100);assert.deepEqual(x.manifest,on.originalWeb)}
 assert.equal(undo.count,849);assert.equal(on.count,850);assert.equal(gate.source,on.source);
}

builds();
const tests=local('cases.json');
assert.equal(tests.helper,on.changed['src/world/p0-pair88.ts']);
assert.equal(tests.pairs,291);assert.equal(tests.numbersCompared,125712);assert.equal(tests.mismatch,0);
const raw=local('partial-A.json');
assert.equal(raw.stop,'SIGINT');assert.equal(raw.exit,130);
assert.equal(raw.B,0);assert.equal(raw.comparisons,0);
for(const [k,v] of Object.entries(raw.scripts))assert.equal(sha(file(k)),v);
assert.equal(sha(Buffer.from(raw.console)),raw.consoleSHA);
const lines=inflateSync(Buffer.from(raw.zlib,'base64'));
assert.equal(lines.length,raw.bytes);assert.equal(sha(lines),raw.sha256);
const records=lines.toString().trim().split('\n').map(JSON.parse);
const select=k=>records.filter(r=>r.kind===k).map(r=>r.item);
const frames=select('frame'),attach=select('attach');
assert.equal(attach.length,1);assert.match(attach[0].gl,/SwiftShader/);
assert(attach[0].owner&&attach[0].edge&&!attach[0].backup);
assert.deepEqual(select('menu').map(m=>[m.q,m.hour,m.auto,m.flow]),[
 [2,'10.35',false,false],[1,'10.35',false,false],[1,'21.85',false,false],[1,'10.35',false,false]]);
assert.deepEqual(frames.map(f=>f.tag),['q2-high','meadow','turn-right','turn-left','turn-back',
 'walk-1','walk-2','walk-3','strafe','night','shore','edge-in','edge-out','far-in','far-out','return']);
const lanes=['main','mirror','shadow'];
const metrics=['draw','tri','tests','fail','ordinaryDraw','ordinaryTri','ordinaryTests'];
const sums=Object.fromEntries(lanes.map(k=>[k,Object.fromEntries(metrics.map(m=>[m,0]))]));
const pixels={main:0,mirror:0,shadow:0},calls={};
let n=0,changes=0,draw=0,tri=0,solver=0,reads=0;
for(const [i,f] of frames.entries()){
 const {tag,trace,settings,actor,between}=f,high=i===0,mirror=tag!=='far-out';
 assert.equal(trace.serial,i+1);assert.equal(settings.q,high?2:1);assert.equal(settings.dpr,1);
 assert.equal(settings.scale,1);assert.equal(settings.weather,0);assert.equal(actor.layer,'L0');
 assert.equal(settings.clock,tag==='night'?'21:51':'10:21');
 assert(trace.pins&&!trace.fallback&&!actor.oldSave&&!actor.busy);
 assert.equal(trace.fixed,6);assert.equal(trace.steps,6);assert.equal(trace.solverCalls,6);
 assert.equal(trace.ownerSteps,6*(i+2));assert.equal(trace.ownerSteps,actor.steps);
 assert.equal(actor.active,106);assert.equal(trace.active,106);assert.equal(actor.bodies,1414);
 assert.equal(actor.colliders,trace.colliders);assert.equal(trace.colliders,i<8?21798:21792);
 solver+=trace.solverCalls;reads+=trace.reads;draw+=trace.draw;tri+=trace.tri;
 assert.equal(f.main.oneShot,false);assert.equal(Boolean(f.images.mirror),mirror);
 assert.equal(Boolean(between),mirror);
 assert.deepEqual(f.predict.eligible,high?[1805,7269]:[1765,7269]);
 if(mirror){
   assert.equal(f.mirror.oneShot,false);assert.equal(between.locals,1);assert.equal(between.worlds,1);
   assert.equal(between.binds+between.topology,0);changes+=between.instances;
 }
 for(const k of lanes){
   const lane=f[k],img=f.images[k];assert.equal(lane.unknown,0);
   for(const m of metrics)sums[k][m]+=lane[m];
   if(k==='mirror'&&!mirror){assert.equal(lane.tests+lane.draw,0);continue}
   if(k!=='shadow'){
     const sig=lane.signature;assert.equal(sig.nodes,high?14703:14663);
     for(const m of ['tree','skin','instances','versions','transforms'])assert.match(sig[m],/^[a-f0-9]{64}$/);
     assert.equal(sig.bytes,12441856);
   }
   assert.match(lane.order,/^[a-f0-9]{64}$/);assert.match(img.sha,/^[a-f0-9]{64}$/);
   assert(img.varied>0);
   assert.deepEqual([img.width,img.height],k==='main'?[1280,720]:k==='shadow'?
     (high?[1536,1536]:[1024,1024]):(high?[768,480]:[512,320]));
   pixels[k]+=img.width*img.height;n++;
 }
 const sum=m=>lanes.reduce((a,k)=>a+f[k][m],0);
 assert.equal(sum('draw')+Number(high),trace.draw);assert.equal(sum('tri')+2*Number(high),trace.tri);
 if(i>=10){
   const c=Object.fromEntries(f.coverage.map(r=>[r.method,r.count]));
   assert.equal(c.intersectsObject,sum('tests'));
   assert.equal(c.updateMatrixWorld,14663*(1+Number(mirror))+c.cameraUpdate);
   assert.equal(c.renderBufferDirect,trace.draw+1+Number(mirror));
   calls[tag]=[c.updateMatrixWorld,c.cameraUpdate,c.compose,c.multiplyMatrices,c.intersectsObject,c.renderBufferDirect];
 }
}
for(const i of [2,3,4])assert(frames[i].trace.cameraMoves===1&&frames[i].inputs.some(a=>a[0]==='pointermove'&&a[3]===2));
assert(frames[3].between.instances>0&&frames[4].between.instances>0);
assert(frames[7].actor.p[2]<frames[1].actor.p[2]-.3&&frames[7].actor.p[0]<0&&frames[8].actor.p[0]>0);
assert(frames[11].main.edge&&!frames[12].main.edge&&frames[11].eye[0]<32&&frames[12].eye[0]>32);
assert(frames[13].eye[2]<163&&frames[14].eye[2]>163);
const range=k=>{const v=frames.map(f=>f.memory[k]);return [Math.min(...v),Math.max(...v)]};
const memory=Object.fromEntries(['geometries','textures','programs'].map(k=>[k,range(k)]));
const result={status:'HOLD',A:frames.length,B:0,paired:0,draw,tri,solver,reads,changes,n,pixels,sums,calls,memory};
if(process.argv[2]!=='--print')assert.deepEqual(result,local('result.json'));
console.log(JSON.stringify(result,null,2));
