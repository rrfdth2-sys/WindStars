// Native 65 ride harness. Instrument the driver only, never the source under test.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const [arm,lane,...paths]=process.argv.slice(2);
assert(paths.length===7&&['A','B','off','C'].includes(arm)&&['ride','view','mine','unknown','motion','seal','misalign','cross','broken','partial'].includes(lane),
  'node replay.mjs A|B|off|C ride|view|mine|unknown|motion|seal|misalign|cross|broken|partial CHECKS57 NATIVE65 WORK65 SOURCE REC SEED NEW_DIR');
const [c57,n65,w65,root,rec,seed,out]=paths.map(p=>resolve(p));
const sha=b=>createHash('sha256').update(b).digest('hex');
function pin(p,h){const b=read(p);assert.equal(sha(b),h,p);return b.toString()}
const inputs=join(c57,'inputs.mjs');
pin(inputs,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,baseEnv,save,sub}=await import(pathToFileURL(inputs));
const base='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d';
const orig=source(join(w65,'coach')),live=source(root),web=join(w65,'web-coach');
assert.equal(orig.sha256,base);
assert.equal(webInventory(web).manifest.sha256,'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406');
const edits=['src/world/p0-coach67.ts','src/world/p0-dock55.ts','src/world/p0-owner53.ts','src/cartography/m02-coach-service.local.ts'];
if(arm==='C')edits.push('src/cartography/m02-passenger-preview.ts');
const files=[...new Set([...Object.keys(orig.files),...Object.keys(live.files)])];
assert.deepEqual(files.filter(k=>orig.files[k]!==live.files[k]).sort(),arm==='A'?[]:edits.sort());
assert.equal(live.count,arm==='A'?848:849);
const dir=join(n65,'65-ride');
let code=pin(join(dir,'yard.mjs'),'1756e4474fba154234c51101ef43a777713e30b8c69c1950baa12bbf36e5bd27');
const host=pin(join(dir,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
const input=pin(join(dir,'input.json'),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
const edit=(a,b)=>{code=sub(code,a,b)};
const part=(a,b)=>{const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>=0&&j>i);return code.slice(i,j)};
edit(base,live.sha256);
edit('const flags = {','const flags = {\n  PRIVATE_P0_COACH_67: "'+(arm==='B'?1:0)+'",');
if(lane==='view'){
  assert(['B','C'].includes(arm));
  edit('  PRIVATE_P0_COACH_67: "'+(arm==='B'?1:0)+'",','  PRIVATE_P0_COACH_67: "1", PRIVATE_P0_COACH_VIEW_67: "'+(arm==='C'?1:0)+'",');
}
if(lane==='mine')edit('const lane="ride";','const lane="mine";');
edit('  let firstFallback;report.samples=[];',`  let firstFallback;report.samples=[];
  const audit=(`+audit.toString()+`)(phys,report,createHash('sha256'));
  const state67=createHash('sha256');`);
edit('    const a=q();if(a)watch(a);',`    const a=q();if(a)watch(a);
    state67.update(JSON.stringify([report.ticks,a,game.p,game.v,phys.grounded,game.action,game.anim,game.health,
      game.air,game.climb,game.fly,game.swim,game.queue.length,phys.capsule.isEnabled(),rail.busy()])+'\\n');
    if(a?.door)audit.measure(a);`);
edit("        click('deploy');tick(4);",`        const start67=performance.now();audit.capture(()=>click('deploy'));
        report.deployMs=performance.now()-start67;
        report.atOpen={...p0(),dock:canvas.__p0Coach67?.()};
        console.error('open',JSON.stringify(report.atOpen));tick(4);`);
edit('  report.dock62=canvas.',`  report.state67=state67.digest('hex');report.audit67=audit.finish();
  report.dock67=canvas.__p0Coach67?.();report.final67=p0();
  report.dock62=canvas.`);
if(lane==='view'){
 edit("  const audit=(","  const view=("+viewChecks.toString()+")(scene,elements,w,report,createHash,T,assert);\n  const audit=(");
 edit("    if(a?.door)audit.measure(a);","    if(a?.door)audit.measure(a);view.step(a);");
 edit("        const start67=", "        view.before(arrived);\n        const start67=");
 edit('   assert.equal(created.length,15);','   view.open(created);assert.equal(created.length,15);');
 edit("        assert(ok.offsetM>blocked.offsetM+.4);","        assert(ok.offsetM>blocked.offsetM+.4);view.close();");
 edit("  report.state67=state67.","  view.finish();report.state67=state67.");
}
if((arm==='B'&&lane==='ride')||lane==='view'){
 edit(part("    assert.equal(firstFallback?.why,'dock55-owner');","  }\n  report.path="),`    assert(!firstFallback,JSON.stringify(firstFallback));
    assert.equal(report.guards.dock.epoch,0);
    assert(report.dock67.epoch===2&&report.dock67.refusals===2&&!report.dock67.open);
`);
}
if(!['ride','mine','view'].includes(lane)){
 assert.equal(arm,'B');
 // Faults exist only in this replay. The real handler and all interlocks run.
 if(['unknown','cross','broken','partial'].includes(lane)){
   const fault={
     unknown:'vehicles:{...s.vehicles,passenger:{...s.vehicles.passenger,id:"unknown"}}',
     cross:'vehicles:{...s.vehicles,passenger:{...s.vehicles.passenger,body:["platform","east"]}}',
     broken:'vehicles:{...s.vehicles,passenger:{...s.vehicles.passenger,get body(){throw Error("unreadable proof")}}}',
     partial:'points:{...s.points,east:{...s.points.east,moving:undefined}}'
   }[lane];
   edit("      name: 'pinned-r8-world',",`      name: 'pinned-r8-world',
      transform(code,id){
        if(!id.endsWith('/cartography/m02-coach-service.local.ts'))return;
        const anchor='deploy67(world,rig,train,site,s,';
        assert.equal(code.split(anchor).length,2);
        // Corrupt only the proof forwarded to the optimisation after the desk check.
        return code.replace(anchor,'deploy67(world,rig,train,site,{...s,${fault}},');
      },`);
 }
 if(lane==='misalign'){
   edit('        const start67=',`        const unit=w.bodies.get(arrived.handles[0]),next=unit.nextTranslation();
        unit.setNextKinematicTranslation({...next,x:next.x+.3});
        assert(!p0().fallback);
        const start67=`);
   edit("        report.atOpen=",`        unit.setNextKinematicTranslation(next);
        report.atOpen=`);
 }
 const start=lane==='seal'?"        click('stand');tick(10);":"        walk('aisle',aisle,.085);";
 let test='';
 if(lane==='motion')test=`
        assert(p0().active===106&&!p0().fallback);
        const unit=w.bodies.get(on.handles[1]),next=unit.nextTranslation();
        unit.setNextKinematicTranslation({...next,x:next.x+.3});
        assert.equal(p0().fallback,'dock55-unexpected-rbSetNextKinematicTranslation');
        unit.setNextKinematicTranslation(next);
 `;
 else if(lane==='seal')test=`
        assert(p0().active===106&&!p0().fallback&&q().door&&q().fixed&&!q().lock);
        click('depart');
        assert.equal(p0().fallback,'new-attachment');
 `;
 else test="        assert.equal(report.atOpen.fallback,'dock55-owner');\n";
 test+=`
        const restored=p0();assert(restored.active===7784&&restored.fallback);
        tick(6);
        assert.equal(p0().fallback,restored.fallback);
        assert.equal(p0().active,7784);
        const end=q();
        assert(end.same&&end.receiver&&end.shaft===null&&keysOK()===8);
        report.negative={first:firstFallback,reason:restored.fallback,active:p0().active,legacy:keysOK(),
          phase:end.phase,lock:end.lock,door:end.door,fixed:end.fixed,v:end.v,hold:end.hold};
 `;
 if(lane==='seal')test+=`
        assert(end.lock&&!end.door&&!end.fixed&&end.phase==='outbound'&&end.v>0&&!end.hold);
 `;
 else test+=`
        assert(!end.lock&&end.door&&end.fixed&&end.phase==='docked'&&end.v===0&&!end.hold);
 `;
 edit(part(start,"      }\n    }\n  }\n  report.state67="),test+'\n');
 edit(part("  if(lane==='ride'){\n    assert.equal(firstFallback?.why","  report.path="),"  assert(report.negative&&report.solver.bypass>0);\n");
}
mkdirSync(out);
for(const [k,b] of [['yard.mjs',code],['host.ts',host],['input.json',input]])write(join(out,k),b,{flag:'wx'});
const result=spawnSync(process.execPath,[join(out,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
  {cwd:out,env:baseEnv(),encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','inherit']});
const line=result.stdout?.split('\n').find(l=>l.startsWith('C03_REPORT '));assert(line,result.error);
const r=JSON.parse(line.slice(11));r.arm=arm;r.lane67=lane;
save(join(out,'private.json'),r);
assert.equal(result.status,0,r.error);
assert.equal(r.test,sha(code+host));assert.equal(r.source,live.sha256);
assert.equal(r.main,orig.files['src/main.ts']);assert(r.settlement&&r.path.noRescueWarp);
assert.equal(r.path.worldSteps,r.ticks);assert.equal(r.ticks,r.samples.length);assert.equal(r.ticks,r.solver.steps);
assert.equal(source(root).sha256,live.sha256);
console.log({arm,lane,state:r.state,ticks:r.ticks,hash:r.state67,path:r.path,local:r.dock67,audit:r.audit67,firstFallback:r.firstFallback});

// Direct pair distances after each timed fixed step. No extra scene queries.
function audit(phys,report,hash){
 const w=phys.world,created=[];
 const counts={walk:0,carried:0,ungrounded:0,plate:0,floor:0,checks:0,penetrations:0,minM:null,maxFloorGapM:0};
 return {
  capture(fn){
   const create=w.createCollider;
   w.createCollider=function(...args){const c=create.apply(this,args);created.push(c);return c};
   try{fn()}finally{w.createCollider=create}
   assert.equal(created.length,15);assert.equal(created.filter(c=>!c.parent()).length,1);
  },
  measure(a){
   const hull=w.colliders.get(a.handles[3]),plate=created.find(c=>!c.parent());
   assert(hull.parent().numColliders()===15&&plate.isEnabled()&&created.every(c=>c.isValid()&&c.isEnabled()&&!c.isSensor()));
   if(!phys.capsule.isEnabled()){counts.carried++;assert(a.seat.phase!=='walk');return}
   counts.walk++;if(!phys.grounded)counts.ungrounded++;
   for(const c of [hull,...created]){
    const hit=phys.capsule.contactCollider(c,.04);
    counts.checks++;hash.update(JSON.stringify(hit?.distance??null)+'\n');
    if(!hit)continue;
    assert(Number.isFinite(hit.distance));
    counts.minM=Math.min(counts.minM??Infinity,hit.distance);
    if(hit.distance<0)counts.penetrations++;
    if(c===plate)counts.plate++;
    if(c===hull){counts.floor++;counts.maxFloorGapM=Math.max(counts.maxFloorGapM,hit.distance)}
   }
  },
  finish(){return {...counts,pairHash:hash.digest('hex'),removed:created.filter(c=>!c.isValid()).length}}
 };
}

// Same source replay with optional passenger presentation probes.
// Hash all actual visible assembly transforms without recomputing or overriding them.
function viewChecks(scene,elements,w,report,createHash,T,assert){
 const root=scene.getObjectByName('m02.ridge-tide.exchange.physical-lab')?.getObjectByName('m02.vehicle.surface-passenger.01');
 assert(root,'missing physical passenger view');
 const nodes=[];root.traverse(o=>nodes.push(o));
 const wheels=nodes.filter(o=>o.name==='wheel'),doors=nodes.filter(o=>/^coach\.(left|right)-door$/.test(o.name));
 assert.equal(wheels.length,12);assert.equal(doors.length,2);
 const matrices=createHash('sha256'),controls=createHash('sha256'),contact=createHash('sha256');
 const data=new Float64Array(nodes.length*27),bytes=Buffer.from(data.buffer);
 const stat=report.presentation={wheels:wheels.length,panels:doors.length,nodes:nodes.length,updates:0,openFrames:0,poses:0};
 const refresh=root.updateMatrixWorld;
 root.updateMatrixWorld=function(...args){stat.updates++;return refresh.apply(this,args)};
 const asVec=p=>new T.Vector3(p.x,p.y,p.z);
 const local=(h,x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(h.rotation()).add(asVec(h.translation()));
 let hull,front,count,solids,bodyCount;
 return {
   step(a){
     let offset=0;
     for(const o of nodes){
       data.set(o.matrixWorld.elements,offset);offset+=16;
       o.position.toArray(data,offset);offset+=3;o.quaternion.toArray(data,offset);offset+=4;
       o.scale.toArray(data,offset);offset+=3;data[offset++]=+o.visible;
     }
     assert.equal(offset,data.length);matrices.update(bytes);stat.poses++;
     if(!a)return;
     const panel=elements.get('m02-unified-yard-controls'),actions=panel.querySelector('.coach-actions');
     const labels=[...actions.children.values()].map(b=>[b.dataset.yard,b.hidden,b.disabled,b.textContent]);
     controls.update(JSON.stringify([a.tick,panel.hidden,panel.querySelector('output').textContent,labels])+'\n');
     if(a.door){stat.openFrames++;assert.deepEqual(doors.map(o=>o.position.x).sort(),[0,.78])}
     else assert(doors.every(o=>o.position.x===0));
   },
   before(a){
     [front,hull]=a.handles.slice(2,4).map(h=>w.colliders.get(h));
     count=w.colliders.len();bodyCount=w.bodies.len();
     assert(front.parent().numColliders()===1&&hull.parent().numColliders()===1);
     assert(hull.containsPoint(local(hull,0,0,-.845)));
     stat.closedUnits=2;
   },
   open(added){
     assert.equal(w.colliders.len()-count,15);assert.equal(w.bodies.len(),bodyCount);
     assert(hull.parent().isFixed()&&hull.parent().numColliders()===15);
     solids=[front,hull,...added];
     assert.equal(new Set(solids).size,17);
     // Each solid has at least one interior point that no other solid owns.
     for(const c of solids){
       const p=c===hull?local(hull,0,-.93,0):c.translation();
       const hits=solids.filter(k=>k.containsPoint(p));assert.equal(hits.length,1);assert.equal(hits[0],c);
       contact.update(JSON.stringify([c.shapeType(),c.translation(),c.rotation(),c===hull?[...c.vertices()]:c.halfExtents()]));
     }
     assert(!solids.some(c=>c.containsPoint(local(hull,0,0,-.845))));
     for(const [x,z] of [[0,.845],[-1.33,-.845],[1.33,-.845]])
       assert(solids.some(c=>c.containsPoint(local(hull,x,0,z))));
     stat.openUnique=solids.length;stat.addedBodies=w.bodies.len()-bodyCount;
     stat.openAperture=true;stat.oppositeAndSidesSolid=true;
   },
   close(){
     assert.equal(w.colliders.len(),count);assert.equal(w.bodies.len(),bodyCount);
     assert(hull.parent().numColliders()===1&&front.parent().numColliders()===1&&hull.containsPoint(local(hull,0,0,-.845)));
     assert(solids.slice(2).every(c=>!c.isValid()));
     stat.closedSolid=true;
   },
   finish(){
     Object.assign(stat,{visual:matrices.digest('hex'),controls:controls.digest('hex'),geometry:contact.digest('hex')});
   }
 };
}

