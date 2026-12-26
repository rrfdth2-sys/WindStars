// Verify the complete 20-frame production prefix. No replay or clock control here.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const exporting=process.argv[2]==='--export';
assert.equal(process.argv.length,exporting?5:2,'node web.mjs [--export PRIVATE_DIR OUT_DIR]');
const dir=exporting?resolve(process.argv[4]):dirname(fileURLToPath(import.meta.url));
const H=x=>createHash('sha256').update(x).digest('hex');
const get=k=>read(join(dir,k),'utf8'),json=k=>JSON.parse(get(k));
const put=(k,s)=>{
 if(exporting&&!existsSync(join(dir,k)))write(join(dir,k),s,{flag:'wx'});
 assert.equal(H(get(k)),H(s),k);
};
const stage=json('stage.json'),build=json('build-on.json'),inv=json('inventory.json');
assert.equal(H(get('entry.mjs')),'009fd7b13cb9d905f448898dd19ca398db14fb15f196953d20dde5b06cfeba06');
assert.equal(H(get('stage.json')),'e30076fa9d777cdfae32aceda63b36c5f8605801c5a4a91b9e60c293277aa8ae');
assert.equal(stage.web,build.web.sha256);assert.equal(stage.oldWeb,build.baseWeb.sha256);
assert(inv.inputCount===848&&inv.staticByteIdentical===70&&inv.sameWorldReceiptSource&&inv.cssIdentical);
assert.equal(inv.tree65,build.baseSource);assert.equal(inv.tree70,build.source);
assert.equal(inv.rawFilesIdentical,83);assert.equal(inv.identicalAfterFileNameMap,27);
assert.deepEqual(inv.differentAfterFileNameMap,['assets/p0-owner53.js','assets/sealed-cells.js']);
assert.deepEqual(inv.commonModules.filter(x=>x.mapped65!==x.mapped70).map(x=>x.name),inv.differentAfterFileNameMap);
const pins={
 A:['65',stage.oldWeb,stage.oldPlay,'188075aea6557b4e916cd6aaabcc0b15cf7fe151bd791cd40548dec0212c8878',
    '5b84e221b3fffac12d072f2cb19d76f7be7c61a0fe41f227ab9df1457aa289e8'],
 B:['70',stage.web,stage.launcher,stage.dash,'b01dccae2ebfaf2dc17570dada24111200ba0163b24dc59093bf644c817fe558']};
const order=['A1','B1','B2','A2'],labels=['idle','first','walk','after'],counts=[8,6,5,1];
const times=['cpu','sim','solver','rapier','readMs','render','wall','prevRAF','nextRAF'];
const select=(o,ks)=>ks.map(k=>o[k]);
const activity=['label','i','steps','solves','delta','simulated','active','untiered','scan','reused','ground','anim','action','metres','rise'];
const graphics=['programs','added','draw','tri'];
const other=['owner','full','reads'];
const orderIds=['label','i','steps','solves','delta','simulated','owner','active','untiered','scan','reused','ground','anim','action','metres','rise','programs','added','draw','tri','full','reads'];
const frames={},runs={},record={},timeline={};
const rounded=v=>+v.toFixed(3),sum=v=>v.reduce((s,x)=>s+x,0);
const median=(v,p=.5)=>v.toSorted((x,y)=>x-y)[Math.ceil(p*v.length)-1];
const metric=v=>({n:v.length,p50:rounded(median(v)),p95:rounded(median(v,.95)),max:rounded(Math.max(...v)),mean:rounded(sum(v)/v.length)});
function stats(rows){
 const seq=Object.fromEntries(times.map(k=>[k,metric(rows.map(x=>x[k]).filter(Number.isFinite))]).filter(([,v])=>v.n));
 const count=sum(rows.map(x=>x.steps));
 return {frames:rows.length,steps:count,simulated:rounded(sum(rows.map(x=>x.delta))),
    elapsedPerStep:Object.fromEntries(['sim','solver','rapier','readMs'].map(k=>[k,rounded(sum(rows.map(x=>x[k]))/count)])),...seq,
    observedWallMs:rounded(sum(rows.map(x=>x.wall)))};
}
function segment(rows,s){
 const all=rows.filter(x=>x.label===s.label),first=all[0],last=all.at(-1);
 assert(all.length===s.frames&&s.steps===s.frames*6);
 assert(s.metres===last.metres&&s.rise===last.rise&&s.endActive===last.active&&s.ground===last.ground);
 const elapsed=sum(all.map(x=>x.wall)),simulation=sum(all.map(x=>x.delta)),moved=all.find(x=>x.metres>.002);
 return {count:s.frames,simMs:simulation,observedMs:rounded(elapsed),metres:s.metres,rise:s.rise,simMps:rounded(1000*s.metres/simulation),
   observedMps:+(1000*s.metres/elapsed).toFixed(6),responseMs:first.responseMs,first:first.action,
   displacementFrame:moved?.i??null,displacementMs:first.responseMs===null||!moved?null:rounded(moved.elapsed-first.elapsed+first.responseMs)};
}
let last=null;
for(const id of order){
 const arm=id[0],key='entry-'+id+'.json';
 if(exporting){
  const raw=resolve(process.argv[3],'entry-'+id),e=read(join(raw,'entry.json'),'utf8');
  assert.equal(H(read(join(raw,'short-driver.mjs'))),pins[arm][4]);
  assert(!/\/tmp\/|\/workspace\/|[A-Z]:\\|file:\/\/|(?:token|password|keyfile|credential)\s*=/i.test(e));
  put(key,e);
 }
 const r=json(key),s=r.rows;
 assert.equal(id,r.item);assert.deepEqual(select(r,['version','web','launcher','driverSource','prefixDriver']),pins[arm]);
 assert.deepEqual(r.size,[1280,720]);assert(r.dpr===1&&r.quality===2&&r.sun===10.35&&r.weather===0);
 assert.equal(r.entry,'https://appassets.androidplatform.net/index.html');
 assert(r.offline&&r.closed&&r.legacyAbsent&&r.terrain&&!r.fallback&&r.errors.length===0&&r.assets===88);
 assert(r.forge===52211&&r.regions===10&&r.bones===65&&r.clips===28&&r.schema===2&&r.pins===2&&r.services===3);
 assert(r.engine.includes('SwiftShader')&&!r.warm&&!r.khr&&!r.queue&&r.browser==='158.0.8127.0');
 assert.equal(s.length,20);assert.deepEqual(r.segments.map(x=>x.label),labels);
 assert.deepEqual(r.segments.map(x=>x.frames),counts);assert(r.compare.prefixOnly);
 assert(Date.parse(r.finish)>Date.parse(r.start)&&(!last||Date.parse(last)<=Date.parse(r.start)));last=r.finish;
 const expected=labels.flatMap((k,i)=>Array.from({length:counts[i]},(_,j)=>[k,j+1]));
 let elapsed=0;
 s.forEach((x,i)=>{
  assert.deepEqual([x.label,x.i],expected[i]);assert.equal(x.serial,s[0].serial+i);assert.equal(x.owner,s[0].owner+6*i);
  assert(x.steps===6&&x.solves===6&&x.ground&&x.delta===100&&x.simulated===100*(i+1));
  assert(x.masked===x.untiered+x.tier&&x.rejected===''&&(arm==='A'?x.tier===0:x.tier>0));
  assert(x.scan===232*6&&x.reused===1182*6&&x.draw>0&&x.tri>0&&x.programs>0);
  assert(x.active===(i<9?106:i===9?1181:2119));
  assert.equal(x.nextRAF,s[i+1]?.prevRAF??null);
  assert(x.cpu>=x.sim&&x.sim>=x.rapier&&x.rapier>=x.solver&&x.readMs>0&&x.solver>0&&x.render>0);
  assert(x.wall>100&&x.prevRAF>100);
  elapsed+=x.wall;assert(Math.abs(x.elapsed-elapsed)<=1.1);
  if(i===8||i===14)assert(x.responseMs>0&&x.responseMs<=x.wall);else assert.equal(x.responseMs,null);
 });
 assert(s.slice(0,8).every(x=>x.reads===2267&&x.action==='idle'));
 assert(s[8].action==='lunge'&&s[8].metres===0&&s[9].metres>1&&s[14].action==='start'&&s[14].metres>0);
 assert(s[19].action==='brake'&&s.at(-1).simulated===2000);
 assert.equal(r.segments[1].metres,2.83);assert.equal(r.segments[2].metres,1.619);
 if(id!=='A1'){
   const ref=frames.A1;
   assert.deepEqual(s.map(x=>select(x,activity)),ref.map(x=>select(x,activity)),id+' state');
   assert.deepEqual(s.map(x=>select(x,graphics)),ref.map(x=>select(x,graphics)),id+' render');
   assert.deepEqual(s.map(x=>select(x,other)),ref.map(x=>select(x,other)),id+' counters');
   assert.deepEqual(r.segments,record.A1.segments);
 }
 frames[id]=s;record[id]=r;
 runs[id]={file:H(get(key)),fromSerial:s[0].serial,fromOwner:s[0].owner,finishOwner:s.at(-1).owner,
  observedMs:s.at(-1).elapsed,simulatedMs:s.at(-1).simulated,ratio:+(s.at(-1).simulated/s.at(-1).elapsed).toFixed(6),
  segments:Object.fromEntries(r.segments.map(x=>[x.label,segment(s,x)])),all:stats(s),
  exactStateAndDraw:H(JSON.stringify(s.map(x=>select(x,orderIds))))};
}
for(const [key,subset] of Object.entries({all:labels,idle:['idle'],Q:['first'],walk:['walk']})){
 timeline[key]={};
 for(const arm of ['A','B'])timeline[key][arm]=stats(order.filter(id=>id.startsWith(arm)).flatMap(id=>frames[id].filter(x=>subset.includes(x.label))));
}
const report={unit:'ms, nearest rank. cpu in frame rows means JS frame elapsed time, including stalls, not OS CPU time. Intervals nest.',
 source:'Independent cold launches, 1280 x 720 quality 2, SwiftShader. Start of event dispatch to the first JS observation, no scan-out measurement.',
 order,branch:'isolated HOLD',steps:480,frames:80,clamped:80,alignedFields:orderIds,serialOffsets:order.map(id=>runs[id].fromSerial-runs.A1.fromSerial),
 runs,timeline};
assert.equal(new Set(order.map(id=>runs[id].exactStateAndDraw)).size,1);
put('web.json',JSON.stringify(report,null,1)+'\n');
console.log('PASS 4 launches, 80 frames, 480 solves, equal motions, commands and counters. All frames clamped.');
for(const id of order)console.log(id,'ms for 2s',runs[id].observedMs,'Q',runs[id].segments.first.responseMs,'W',runs[id].segments.walk.responseMs);
for(const [tag,g] of Object.entries(timeline))console.log(tag,...['sim','solver','readMs','render','cpu','wall'].map(k=>k+' '+[g.A[k].p50,g.B[k].p50,g.A[k].p95,g.B[k].p95].join('/')));
