// Self-contained, offline verification of redacted route reports and build receipts.
// Usage: node verify.mjs [optional-private-zip]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const file=k=>read(new URL(k,import.meta.url));
const json=k=>JSON.parse(file(k+'.json'));
const recipe=json('recipe'),src=json('source'),build=json('web-coach'),off=json('off-build');
const proof=json('package-proof'),patch=file('Readiness.patch'),warm='VITE_WS_PRIVATE_P0_WARM59';
const {previous,patches}=recipe;
assert.equal(previous.ref,'0c3ab0e67c68deacfb36aff0034b7f17ab7cdd78');
assert.equal(previous.source,'7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21');
assert.equal(previous.web,'8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e');
assert.equal(patches.at(-2).commit,'a696c13482f9069cfb4bbad714652dc2635f2aa7');
assert.equal(patches.at(-2).sha256,'f21a9bffe33ac21d274002768c4acc59f9e2a9e4508c7a065d76e7f0f106bcb0');
assert.equal(patches.at(-1).sha256,sha(patch));assert.equal(patches.at(-1).bytes,patch.length);
assert.equal(src.original,previous.source);
assert(src.roundTrip&&src.originalRechecked&&src.deleted===0&&src.unchanged===846&&src.changed===1&&src.added===1);
assert.deepEqual(src.paths.map(x=>x.path),['src/main.ts','src/world/p0-warm59.ts']);
assert.equal(recipe.result.sha256,src.modes.coach.sha256);assert.equal(recipe.result.files,848);
assert.equal(build.recipe,sha(file('recipe.json')));assert.equal(src.manifest,build.recipe);
assert.equal(build.manifest.sha256,sha(file('web.manifest.json')));
const index=json('web.manifest');
assert.equal(build.manifest.files,index.length);
assert.equal(build.manifest.bytes,index.reduce((n,f)=>n+f.bytes,0));
assert.equal(index.filter(f=>/^assets\/p0-warm59-.*\.js$/.test(f.name)).length,1);
assert.deepEqual(build.allowList,{...off.allowList,[warm]:'1'});assert(!(warm in off.allowList));
assert.equal(build.graph,27);assert.equal(off.graph,26);
assert.deepEqual(off.manifest,{files:98,bytes:28047213,sha256:previous.web});
for(const b of [off,build]){
 assert.equal(b.source,recipe.result.sha256);
 assert(b.typecheck&&b.status==='PASS_BUILD'&&b.worldSourceIdentical&&b.buildToolsUnmodified);
 assert(b.owners['p0-terrain59']===1&&b.staticIdentical===70&&b.entry.untouched);
 assert(b.scope===30&&b.entry.refusedBeforeRead===6&&b.android==='NOT RUN'&&b.signing==='NOT RUN');
}
assert.equal(proof.build,build.manifest.sha256);assert.equal(proof.webReceipt,build.receipt);
assert.equal(proof.runtimeSHA,'a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99');
assert.deepEqual(Object.keys(proof.tools).sort(),['Check-First-Turn.cmd','probe.mjs','report.mjs','retest.mjs']);
for(const [name,want] of Object.entries(proof.tools)){
 const buf=file(name);
 const value=name.endsWith('.cmd')?Buffer.from(buf.toString().replace(/\r?\n/g,'\r\n')):buf;
 assert.equal(sha(value),want);
}
assert.equal(proof.files,126);assert.equal(proof.web,99);assert.equal(proof.runtime,17);
if(process.argv[2]){const zip=read(process.argv[2]);assert.equal(zip.length,proof.bytes);assert.equal(sha(zip),proof.sha256);}
const guards=json('guards');
assert.equal(guards.source,build.source);assert.equal(guards.module,src.paths[1].after);
assert.equal(guards.dependency,recipe.pinnedThree['build/three.module.js']);
assert.deepEqual(guards.rows.map(x=>x.final?.state??null),[null,'complete','cancelled','outside','disposed','context-lost','complete']);
for(const g of guards.rows){
 assert(g.original&&g.attached&&g.restored);
 assert(!g.earlyLogs&&!g.earlyUniforms&&!g.beforeUse.logs&&!g.beforeUse.shader&&!g.beforeUse.uniforms);
 if(g.mode==='normal'){
  assert(g.actual.links===4&&g.actual.logs===4&&g.actual.shader===8&&g.actual.uniforms===4);
  assert.equal(g.beforeUse.completed,g.khr?4:0);
 }
 if(g.mode==='invalid'){
  assert.equal(g.actual.failedLinks,4);assert.equal(g.expectedShaderErrors,4);assert.equal(g.consoleErrors,4);
 }else assert.equal(g.consoleErrors,0);
}
const times=x=>Math.round(x*100)/100;
const sum=(rows,i)=>times(rows.reduce((s,r)=>s+r[i],0));
const keys=d=>d.programs.map(x=>x[0]).sort();
const digest=k=>/^[a-f0-9]{64}$/.test(k);
const route=[65,130,195,130,65,0,-65,-130,-195,-130,-65,0];
function check(d,candidate){
 const {frames,moves,timing:t,programs,queue:q,guards:g,gl,summary,style,laps,quality}=d;
 assert.equal(d.web,candidate?build.manifest.sha256:previous.web);
 assert.equal(d.launcher,candidate?proof.launcherSHA:'7728bddf72d9c5d562b7d6821b8f2e66db957d6bd34cd013c87d54be8eafe2ef');
 assert.equal(d.entry,build.entry.origin);assert(d.terrain&&/SwiftShader/.test(d.engine));
 assert.deepEqual(d.size,[1280,720]);assert.equal(d.dpr,1);
 assert(d.sun===10.35&&!d.weather&&!d.adaptive&&!d.shake&&!d.blur&&!d.flow&&!d.lead);
 assert(g.closed&&g.checked&&g.offline&&g.oldSlotAbsent&&g.pins.every(Boolean)&&!g.errors);
 assert(g.forge===52211&&g.regions===10&&g.bones===65&&g.clips===28&&g.total===7784);
 assert.equal(d.khr,d.backend==='khr');
 assert.equal(d.warm,candidate&&d.khr);
 assert.equal(!!q,d.warm);
 if(q){
  assert(q.materials<=16&&q.peak<=16&&q.batches<=180&&q.frames<=90);
  assert(q.links===q.pending+q.ready);
  if(style!=='clean'){
   assert(!d.clock.linksBeforeReady&&d.clock.firstPrepLink>=t.ready);
   assert.equal(q.batches,d.batches.length);assert.equal(q.links,gl.prelinks);
   assert.equal(q.ready,gl.polls-gl.falsePolls);
   assert.equal(q.links,sum(d.batches,2));
   assert(d.batches.every(b=>[2,3].includes(b[1])&&b[2]<=4));
   assert.equal(new Set(d.batches.map(b=>b.slice(0,2).join(','))).size,d.batches.length);
  }
 }else assert(!gl.prelinks&&!gl.polls&&!d.batches.length);
 assert(t.ready>0&&t.menu>=t.ready&&t.inputReceived>=t.inputIssued&&t.firstTurnEnd>=t.inputReceived);
 assert.equal(t.firstTurnNext,moves[0][6]);assert.equal(t.firstHotspotNext,moves[Math.min(2,moves.length-1)][6]);
 assert.equal(t.lastLapNext,moves.at(-1)[6]);
 assert(frames.every((r,i)=>r[0]===i+1&&r[5]>=r[4]&&(!i||r[4]>=frames[i-1][5])));
 assert(!gl.failed&&!gl.nonemptyLogs&&!gl.shaderMessages);
 assert.equal(gl.linkChecks,gl.programLogs);assert.equal(gl.shaderLogs,2*gl.programLogs);
 assert.equal(gl.uniformQueries,gl.programLogs);assert.equal(gl.attributeQueries,gl.programLogs);
 assert(keys(d).every(digest));assert.equal(new Set(keys(d)).size,programs.length);
 for(const [key,phase,frame,at,miss,done,ready,used,log,,ok] of programs){
  assert(phase>=0&&phase<=3&&at>=frames[frame-1][4]);
  if(ready!==null)assert(done>frame&&ready>=at&&phase>=2);
  if(used!==null)assert(ok&&log>=at&&used>=frame);
 }
 const count=moves.length/laps;assert([1,3,4,12].includes(count));
 assert.equal(summary.length,laps);
 for(const [i,m] of moves.entries()){
  const [seq,dx,id,issued,received,end,next,raf,render,cpu,sim,rapier,draws,tris]=m;
  const f=frames[id-1];assert.equal(seq,i+1);assert.equal(dx,count===1?195:count===4?[65,130,195,-65][i%count]:route[i%count]);
  assert.equal(f[2],seq);assert(Math.abs(f[3]+dx*.005)<.0001);
  assert(received>=issued&&end>=received&&next>=end&&raf>0);
  assert.deepEqual([end,next,raf,render,cpu,sim,rapier,draws,tris],[f[5],frames[id][4],frames[id][6],f[10],f[7],f[8],f[9],f[12],f[13]]);
  assert(f[15]===1&&draws>0&&tris>0);
  assert.equal(m[15]*2,m[17]);assert.equal(m[15],m[18]);
 }
 for(let i=0;i<laps;i++){
  const part=moves.slice(i*count,(i+1)*count),z=part.at(-1),a=part[0],s=summary[i];
  const span=frames.slice(a[2],z[2]+1);
  assert.equal(s.elapsed,times(z[6]-a[3]));
  assert.equal(s.firstThree,times(part[Math.min(2,count-1)][6]-a[3]));
  assert.equal(s.intervals,span.length);assert.equal(s.rafTotal,sum(span,6));
  for(const [k,col] of Object.entries({movedRender:8,movedNextRAF:7,links:14,logs:15,logMs:16,shaderLogs:17,uniforms:18,uniformMs:19}))
    assert.equal(s[k],sum(part,col));
 }
 assert([1,2].includes(quality));
}
function checkPair(label){
 const a=json('trace-control-'+label),b=json('trace-candidate-'+label);
 check(a,false);check(b,true);
 for(const k of ['backend','style','engine','quality','version','laps','weather','sun','khr'])
  assert.equal(a[k],b[k]);
 assert.deepEqual(a.moves.map(x=>x[1]),b.moves.map(x=>x[1]));
 const third=d=>d.moves[Math.min(d.moves.length-1,2)];
 const metric=d=>({
  ready:d.timing.ready,issued:d.timing.inputIssued,next:d.timing.firstTurnNext,hot:d.timing.firstHotspotNext,
  fromReady:d.clock.readyToHotNext,fromIssued:d.summary[0].firstThree,
  links:d.gl.prelinks,readyBeforeInput:d.clock.completeBeforeIssued,checked:d.gl.linkChecks,
  submit:third(d)[8],nextGap:third(d)[7],log:third(d)[16],uniform:third(d)[19],
  coldNext:d.timing.firstLapNext,warm:d.summary[1]?.elapsed
 });
 for(const d of [a,b]){
  assert.equal(d.clock.issuedToHotNext,d.summary[0].firstThree);
  assert.equal(d.clock.readyToHotNext,times(d.timing.firstHotspotNext-d.timing.ready));
  assert.equal(d.clock.readyToLastColdNext,times((d.timing.firstLapNext??d.timing.lastLapNext)-d.timing.ready));
  assert.equal(d.clock.completeBeforeIssued,d.programs.filter(x=>x[6]!==null&&x[6]<d.timing.inputIssued).length);
  assert(!d.clock.prepProgramLogs&&!d.clock.prepShaderLogs);
 }
 if(label==='clusters'){
  assert.equal(a.moves.length,8);
  assert.deepEqual(a.moves.slice(0,4).map(x=>x[14]),[2,6,18,2]);
  assert.deepEqual(keys(a),keys(json('trace-control-q1')));
  assert.deepEqual(b.moves.slice(0,4).map(x=>x[15]),[2,6,18,2]);
  assert.deepEqual(keys(a),keys(b));assert.equal(keys(a).length,28);
  assert.equal(b.queue.state,'complete');assert.equal(b.queue.links,28);
  assert(!b.clock.linksBeforeReady&&b.clock.firstPrepLink>b.timing.ready);
  assert.equal(b.clock.completeBeforeIssued,17);assert.equal(b.gl.firstInputReady,24);
  assert.equal(b.summary[0].rafMax,600);assert.equal(a.summary[0].rafMax,2499.9);
  assert.equal(a.summary[0].intervals,13);assert.equal(b.summary[0].intervals,13);
  assert.equal(times(a.timing.firstLapNext-b.timing.firstLapNext),3013.2);
  assert.equal(times(b.timing.ready-a.timing.ready),893.9);
  for(const x of b.programs){
   assert(x[1]>=2&&x[6]!==null);
   assert(x[6]<x[8]&&x[6]<x[15]&&x[5]<=x[7]&&x[10]===true);
   assert.equal(x[7],x[14]);assert.equal(x[7],x[16]);assert.equal(x[7],x[17]);
   const y=a.programs.find(k=>x[0]===k[0]);
   assert.equal(x[1]-2,y[1]);assert.equal(x[11],y[11]);assert.equal(x[13],y[13]);
  }
  for(const d of [a,b]){
   assert.equal(d.summary[0].logs,28);assert.equal(d.summary[0].shaderLogs,56);
   assert.equal(d.summary[0].uniforms,28);assert(!d.summary[1].links&&!d.summary[1].logs);
  }
  assert.equal(b.summary[0].links,0);
 }
 if(label==='rush'){
  assert.deepEqual(keys(a),keys(json('initial-rush')).filter(k=>a.programs.some(x=>x[0]===k)));
  assert.deepEqual(keys(a),b.programs.filter(x=>x[7]!==null).map(x=>x[0]).sort());
  assert.equal(b.clock.completeBeforeIssued,6);
 }
 console.log(label+' control',metric(a));console.log(label+' candidate',metric(b));
}
function checkPixels(q){
 const p=json('pixels-q'+q);
 assert.equal(p.web,build.manifest.sha256);assert.equal(p.quality,q);
 assert.equal(p.entryScript,index.find(f=>/^assets\/index-.*\.js$/.test(f.name)).sha256);
 assert(p.restored&&p.noOld&&p.pins.every(Boolean)&&p.start===p.end&&p.world===52211&&!p.errors.length);
 assert.equal(p.queue.state,'complete');assert.equal(p.queue.pending,0);
 assert(p.programs.sameSet&&p.programs.cold===p.programs.after&&p.programs.cleared===p.programs.spawn);
 assert.deepEqual(p.poseIndices,[0,1,2,3,7]);assert.deepEqual(p.passes.map(x=>x.index),[1,2,3,7]);
 assert.equal(p.during.length,p.frames.length);assert.equal(p.frames.length,p.queue.frames);
 const counts={main:1280*720,reflection:q===1?512*320:768*480,shadow:q===1?1024**2:1536**2};
 assert.equal(p.repeats.length,2);
 assert.deepEqual(p.repeats.map(x=>x.index),[0,3]);
 const collect=shots=>{
 const buffers=Object.fromEntries(Object.keys(counts).map(k=>[k,{pixels:0,changed:0,max:0}]));
 for(const shot of shots){
  assert(digest(shot.drawOrder));assert(shot.calls>0&&shot.tri>0);
  assert.equal(shot.calls,sum(Object.values(shot.passes),0));
  assert.equal(shot.tri,sum(Object.values(shot.passes),1));
  for(const [k,count] of Object.entries(counts)){
   const b=shot.buffers[k];assert(digest(b.before)&&digest(b.after));
   assert.equal(b.count,count);assert.equal(b.before===b.after,b.changed===0);
   assert.equal(b.changed===0,b.largest===0);assert(b.changed>=0&&b.changed<=b.count);
   const total=buffers[k];total.pixels+=b.count;total.changed+=b.changed;total.max=Math.max(total.max,b.largest);
  }
 }
 return buffers;
 };
 const baseline=collect([...p.repeats,p.spawnCheck]),candidate=collect([...p.during,...p.passes]);
 console.log('Q'+q+' unarmed',baseline,'Q'+q+' queue',candidate);
 return {quality:q,baseline,candidate,exact:Object.values(candidate).every(x=>x.changed===0)};
}
function checkGL(label){
 const fileName=label.startsWith('initial-')?label:'trace-'+label;
 const d=json(fileName),audit=json('gl-'+label),{phase:P,coverage:c}=audit;
 assert.equal(audit.web,d.web);
 assert.equal(audit.reportSHA,sha(file(fileName+'.json')));
 assert.deepEqual(audit.fields,['link','programLog','shaderLog','linkStatus','uniforms','attributes','completion','batch']);
 assert.deepEqual(P.all.map(a=>a[0]),[d.gl.links,d.gl.programLogs,d.gl.shaderLogs,d.gl.linkChecks,
  d.gl.uniformQueries,d.gl.attributeQueries,d.gl.polls,d.batches.length]);
 for(const phase of Object.values(P)){
  assert.equal(phase.length,8);
  for(const [count,total,max] of phase)assert(Number.isInteger(count)&&count>=0&&total>=max&&max>=0);
 }
 assert.equal(c.preReady,0);assert.equal(P.loading[7][0],0);
 assert.equal(c.used+c.neverRead,d.gl.prelinks);
 assert.equal(c.used,c.completeBeforeRead+c.late);
 if(c.used){
  const used=d.programs.filter(x=>x[1]>=2&&x[7]!==null);
  assert.equal(c.keys,sha(JSON.stringify(used.map(x=>x[0]).sort())));
  assert.equal(c.used,used.length);
  assert(c.completeBeforeRead<=used.filter(x=>x[6]!==null&&x[6]<=x[8]).length);
 }
 if(d.batches.length)assert.equal(P.all[7][1],sum(d.batches,3));
 for(const [i,name] of [[0,'first'],[1,'move2'],[2,'move3'],[6,'move7']]){
  if(!P[name])continue;
  const m=d.moves[name==='move7'&&d.style==='clusters'?3:i],p=P[name];
  assert.equal(m[15],p[1][0]);assert.equal(m[16],p[1][1]);
  assert.equal(m[17],p[2][0]);assert.equal(m[18],p[4][0]);assert.equal(m[19],p[4][1]);
 }
 if(label==='candidate-clusters')assert(c.used===28&&c.completeBeforeRead===28&&!c.late);
 if(label==='candidate-rush')assert(c.used===26&&c.completeBeforeRead===26&&!c.late&&c.neverRead===2);
 if(label==='initial-rush')assert(c.used===26&&c.completeBeforeRead===25&&c.late===1);
 console.log(label,'completed before first read',c.completeBeforeRead,'late',c.late,'unused prelinks',c.neverRead);
}
const labels=['clusters','rush'];
const old=json('trace-control-q1'),firstBuild=json('initial-q1');check(old,false);
assert.equal(old.moves.length,24);assert.equal(firstBuild.moves.length,24);
assert.deepEqual(old.moves.slice(0,12).map(x=>x[14]),[2,6,18,0,0,0,2,0,0,0,0,0]);
assert.equal(firstBuild.clock.completeBeforeIssued,28);
assert.equal(firstBuild.summary[0].links,0);
assert.equal(firstBuild.summary[1].logs,0);
const early=json('initial-rush');
assert.equal(early.web,'b21f590f8199212804b8d7cb0163d5a82d3f84f79300753edf063dfef33f5081');
assert.equal(json('initial-q1').web,early.web);
assert(early.programs.some(x=>x[6]>x[8]&&x[8]!==null&&x[9]===216.1));
assert.deepEqual(keys(json('initial-q1')),keys(json('trace-control-q1')));
for(const label of labels)checkPair(label);
for(const name of ['initial-rush','initial-q1','control-q1','candidate-clusters','control-clusters','candidate-rush'])checkGL(name);
const native=json('native-entry');
check(native,true);
assert.equal(native.backend,'native');
assert(!native.khr&&!native.warm&&!native.queue&&!native.gl.prelinks&&!native.gl.polls);
assert.deepEqual(native.moves.map(m=>m[14]),[2,6,18]);
assert.equal(native.summary[0].logs,26);
assert.equal(native.summary[0].shaderLogs,52);
const pixels=[1].map(checkPixels);
console.log('Evidence internally consistent. Exact three-target match by quality:',pixels.map(p=>p.exact));
console.log('HOLD: no Windows RX 7700S verification or sustained frame-rate claim.');
