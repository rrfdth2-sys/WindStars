// node extract.mjs PRIVATE_RUN > trace.json. Only export numeric columns from a fresh empty-slot game.
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=process.argv[2],get=name=>JSON.parse(read(join(dir,name+'.json'),'utf8'));
const run=get('run'),stock=get('still'),scene=get('inventory'),cpu=get('cpu'),sampled=get('sampled');
const hash=b=>createHash('sha256').update(b).digest('hex');
const round=n=>+n.toFixed(4),num=n=>{assert(Number.isFinite(n));return round(n)};
const distance=(x,y)=>num(Math.hypot(x[0]-y[0],x[2]-y[2]));
const list=(obj,names)=>names.map(k=>num(obj[k]??0));
assert(run.completed&&!run.interrupted&&!run.errors&&run.assetCount===89);
assert.equal(run.web,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
for(const s of [run.pre,run.post]){
 assert(s.q===1&&s.res[0]===1280&&s.res[1]===720&&s.dpr===1&&s.scale===1&&s.ok&&s.checks&&s.pins&&!s.solver&&s.visible&&s.offline&&s.unselected);
 assert(s.flags.every(x=>!x)&&s.sun===10.35&&s.weather===0&&s.parts===52211&&s.regions===10&&s.active===106&&s.total===7784&&s.bones===65&&s.clips===28);
 assert(/RX\s*7700S.*D3D11/.test(s.gpu)&&!/software|swiftshader/i.test(s.gpu));
}
for(const file of ['spawn','returned','walked']){
 const png=read(join(dir,file+'.png'));assert.equal(hash(png),run[file]);
 assert(png.readUInt32BE(16)===1280&&png.readUInt32BE(20)===720);
}
const report={schema:1,web:run.web,launcher:run.launcherSHA,checks:run.logic,hardware:{engine:'RX 7700S / ANGLE D3D11',browser:run.browser,node:run.node,gate:run.gate},
 fresh:true,errors:0,assets:run.assetCount,resolution:[1280,720],q:1,dpr:1,scale:1,sun:10.35,weather:0,optionsOff:['adaptive','shake','flow','blur'],
 scene:{nodes:scene.sceneMembers,roots:scene.roots,autoLocal:scene.local,autoWorld:scene.world,mesh:scene.categories.Mesh,frustumOff:scene.frustumOff,instances:scene.instanceCount,casters:scene.shadowCasters,
 forgeRegions:run.pre.regions,forgeParts:run.pre.parts,active:run.pre.active,total:run.pre.total,bones:run.pre.bones,clips:run.pre.clips},
 png:[run.spawn,run.returned,run.walked],distanceXZ:distance(run.pre.position,run.post.position)};
const check=(row)=>{assert(row.pins&&!row.fallback&&row.active===106&&row.steps===row.solverCalls&&row.steps===row.fixed&&row.draw>0&&row.tri>0)};
const cols=['serial','ownerSteps','steps','frame','sim','rapier','solver','reads','readMs','render','draw','tri','programs'];
const x=stock.a;assert.equal(x.length,97);x.forEach(check);
report.native={columns:[...cols,'nextRAF'],driftXZ:distance(stock.p0,stock.p1),end:x.at(-1).serial,
 rows:x.slice(0,-1).map((e,i)=>{const after=x[i+1];assert(after.serial===e.serial+1&&after.ownerSteps-e.ownerSteps===after.steps);return [...list(e,cols),num(after.raf)]}),
 metrics:Object.fromEntries(Object.keys(stock.begin).map(k=>[k,num(stock.end[k]-stock.begin[k])]))};
const ids=new Map(cpu.nodes.map(n=>[n.id,n])),parents=new Map();
for(const n of cpu.nodes)for(const i of n.children||[])parents.set(i,n.id);
const names={'1084/27438':'loop','1084/23498':'simulation','262/617':'reflection','3839/28549':'renderer','3839/30297':'projectObject','3839/25259':'renderBufferDirect','3839/33911':'getProgram','3839/36434':'setProgram','3787/2367':'getParameters','4/70907':'updateMatrixWorld'};
const samples={};
for(const id of cpu.samples){
 const unique=new Set();let n=ids.get(id);
 while(n){
  const f=n.callFrame,key=f.lineNumber+'/'+f.columnNumber,tag=names[key];
  if(tag&&/\/(three-5nz4uJXg|index-BI3qcpo7)\.js$/.test(f.url))unique.add(tag);
  n=ids.get(parents.get(n.id));
 }
 for(const name of unique)samples[name]=(samples[name]||0)+1;
}
report.profiler={total:cpu.samples.length,us:cpu.endTime-cpu.startTime,from:sampled.a[0].serial,to:sampled.a.at(-1).serial,positions:names,inclusive:samples};
const timeCols=['ms','gpuMs','matrixMs','shadowMs','draw','tri','shadowDraw','shadowTri'];
const countCols=['updateMatrixWorld','sceneMultiplies','tested','culled','instancedTested','direct','instanced'];
const glCols=['useProgram','bindTexture','bindBuffer','bindVertexArray','uniformMatrix4fv','bufferSubData','texSubImage2D','linkProgram','compileShader','drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced'];
const prefix=(name,cols)=>cols.map(k=>name+'_'+k);
report.timeCols=['serial','submit','mixerMs','radarMs',...prefix('mirror',timeCols),...prefix('screen',timeCols)];
report.countCols=['serial','moves','draw','tri','hudWrites','hudSame',...prefix('mirror',countCols),...prefix('screen',countCols),...prefix('shadow',countCols),...glCols];
report.matrixCols=['serial','members','mirrorChanged','mirrorHidden','screenChanged','screenHidden','screenInstanceWrites','node','root'];
report.samples={};
for(const name of ['passes','counts','matrix','turn','walk','walkedPasses','walkedCounts']){
 const log=get(name),a=log.rows;
 assert(log.timer&&!log.disjoint&&!log.invalid&&!log.pending);
 const rows=a.map((f,i)=>{
   const v=f.native,[m,s]=f.passes;
   check(v);assert(f.serial===log.origin+i+1&&v.serial===f.serial);
   assert(f.passes.length===2&&m.kind==='mirror'&&s.kind==='screen'&&m.updates===1&&s.updates===1);
   assert(m.draw+s.draw===v.draw&&m.tri+s.tri===v.tri&&!m.shadowDraw&&f.radar===1&&f.mixer===1);
   if(log.mode==='time'){assert(m.gpuMs>0&&s.gpuMs>0);return [v.serial,num(v.render),num(f.mixMs),num(f.radarMs),...list(m,timeCols),...list(s,timeCols)]}
   if(log.mode==='count'){
     const gl=list(f.gl,glCols);assert.equal(gl.slice(-4).reduce((s,k)=>s+k,0),v.draw);
     return [v.serial,v.cameraMoves,v.draw,v.tri,f.ui,f.uiSame,...list(m.main,countCols),...list(s.main,countCols),...list(s.shadow,countCols),...gl];
   }
   assert(m.delta.compared===s.delta.compared&&s.delta.changed===1&&s.delta.deltas[0][2]==='Mesh');
   return [v.serial,s.delta.compared,m.delta.changed,m.delta.hidden,s.delta.changed,s.delta.hidden,s.delta.instanceWrites,...s.delta.deltas[0].slice(0,2)];
 });
 report.samples[name]={mode:log.mode,metresXZ:distance(a[0].pos,a.at(-1).pos),rows};
}
console.log(JSON.stringify(report));
