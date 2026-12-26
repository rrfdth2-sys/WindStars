// Diagnostics are deliberately separate from the timed ABBA drivers.
// Start with that exact driver and insert observations only in an isolated Vite transform.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const [id,kind,...args]=process.argv.slice(2),arm=id[0];
assert(/^[AB][12]$/.test(id)&&['gc','proof','cross','shape','under'].includes(kind)&&args.length===6,
  'node diagnose.mjs A1|B1|B2|A2 gc|proof|cross|shape|under CHECKS57 WORK65 WORK68 REC SEED PRIVATE_RUN');
const [c57,a,b,rec,seed,out]=args.map(p=>resolve(p));
const work=arm==='A'?a:b,root=join(work,'coach'),web=join(work,'web-coach');
const H=x=>createHash('sha256').update(x).digest('hex');
const input=join(c57,'inputs.mjs');
assert.equal(H(read(input)),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,baseEnv,sub,save}=await import(pathToFileURL(input));
const S='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d';
const W='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406';
const tree=source(root),bundle=webInventory(web);
assert.equal(tree.sha256,arm==='A'?S:'5701decd697c8eb84083cef8c22b4d9852c2e09a63ea587c07725cef2e067a7e');
assert.equal(bundle.manifest.sha256,arm==='A'?W:'ce29b6e8ec93eacfb6241c67448f4a2cbaa63235babeb778411af5cc736f02f8');
const lower=kind==='under',ref=join(out,'abba','1-'+(lower?'lower':'grass')+'-'+arm+'1');
const host=read(join(ref,'host.ts'),'utf8');
let code=read(join(ref,'yard.mjs'),'utf8');
assert.equal(H(code.replace(tree.sha256,S).replace(bundle.manifest.sha256,W)+host),lower?
 'a77ebb5523435511db8bbf413d7398468b20b15ccf80a13f8af3c6fd7e9c4c33':'383605f7684f655508401239c50083b27a5c79512ab12088aba2b2c85b82559d');
const folder=join(out,kind+'-'+id);
mkdirSync(folder);
const put=(k,v)=>write(join(folder,k),v,{flag:'wx'});
if(lower){
 const buf=read(join(ref,'input.json'));assert.equal(H(buf),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
 put('input.json',buf);
}
const edit=(a,b)=>code=sub(code,a,b);
const section=(a,b)=>{const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>=0&&j>i);return code.slice(i,j)};
function profile(code,id){
 if(!id.endsWith('/world/p0-owner53.ts'))return;
 const add=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)};
 add('    const plan=planner.planFrame(', '    const t68=performance.now();const plan=planner.planFrame(');
 add('    stats.halos=plan.halos;','    if(globalThis.__timing68)globalThis.__timing68.plan=performance.now()-t68;stats.halos=plan.halos;');
 return code;
}
function audit(code,id){
 const add=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)};
 if(id.endsWith('/studio/forge/p0-playable-guarded.ts')){
   add(' return keys;\n}', ' if(globalThis.__audit68)globalThis.__audit68.generated.push(keys);return keys;\n}');
   add('if(!ks)return false;for(const k of ks)', 'if(!ks)return false;if(globalThis.__audit68)globalThis.__audit68.used.push([a,ks,cover!==undefined]);for(const k of ks)');
   add('    playerCover={motion:m,keys};','    if(globalThis.__audit68)globalThis.__audit68.player=keys;playerCover={motion:m,keys};');
   return code;
 }
 if(id.endsWith('/world/p0-owner53.ts')){
   add('    stats.halos=plan.halos;', '    if(globalThis.__audit68)globalThis.__audit68.plan=plan;stats.halos=plan.halos;');
   return code;
 }
 if(id.endsWith('/world/sealed-cells.ts')){
   add('    held=next;', '    if(globalThis.__audit68)globalThis.__audit68.protection=[handles,sweeps,[...next].map(c=>c.handles)];held=next;');
   add('    regions?.end();','    if(globalThis.__audit68)globalThis.__audit68.live=cells.filter(c=>c.live).map(c=>[c.handles,c.releaseAt]);regions?.end();');
   return code;
 }
}
const plugin=kind==='gc'?profile:audit;
edit("      name: 'pinned-r8-world',","      name: 'pinned-r8-world',transform: "+plugin.toString()+",");
if(kind==='gc'){
 edit('const { createServer } = await import(', "const {GCProfiler,getHeapStatistics}=await import('node:v8');const { createServer } = await import(");
 edit('  tick(78,6);',`  const profile68=new GCProfiler(),heapStart=getHeapStatistics().used_heap_size;
  profile68.start();
  tick(78,6);`);
 edit('      meter.begin();', '      globalThis.__timing68={plan:0};meter.begin();');
 edit('      const row=report.samples.at(-1),state=status();','      const row=report.samples.at(-1),state=status();row.plan=globalThis.__timing68.plan;globalThis.__timing68=null;');
 edit('  report.dock62=',`  const heapEnd=getHeapStatistics().used_heap_size;
  const profileRows=profile68.stop().statistics.map(x=>[x.gcType,x.beforeGC.heapStatistics.usedHeapSize,
    x.afterGC.heapStatistics.usedHeapSize,Math.round(x.cost)]);
  report.gc68={heapStart,heapEnd,profileRows};
  report.dock62=`);
}else{
 edit('      meter.begin();','      const audit68=globalThis.__audit68={generated:[],used:[]};meter.begin();');
 edit('      const row=report.samples.at(-1),state=status();',`      const row=report.samples.at(-1),state=status();
      globalThis.__audit68=null;
      const {generated,used,plan,protection,player,live}=audit68;
      const ordinary=used.filter(([,keys])=>keys!==player);
      const n=ordinary.length;
      if(plan&&!plan.fallback){
        assert.equal(used.length,44);
        assert(protection&&live);
        assert.deepEqual(protection[0],plan.handles);
        assert.equal(generated.length,n+ordinary.filter(x=>!x[2]).length);
        let extra=n;
        for(let j=0;j<n;j++){
          const [box,keys,retained]=ordinary[j];
          assert.deepEqual(keys,generated[j]);
          assert.equal(keys,retained?generated[j]:generated[extra++]);
          const min=box.min.map(v=>Math.floor(v/6)),max=box.max.map(v=>Math.floor(v/6));
          let k=0;
          for(let x=min[0];x<=max[0];x++)for(let y=min[1];y<=max[1];y++)for(let z=min[2];z<=max[2];z++)
            assert.equal(keys[k++],[x,y,z].join(','));
          assert.equal(k,keys.length);
        }
      }else assert.equal(used.length,0);
      const props=phys.props.map(({body})=>[body.handle,body.translation(),body.rotation(),body.linvel(),body.angvel(),body.isSleeping()]);
      assert.equal(props.length,18);
      const digest=x=>sha(JSON.stringify(x));
      row.audit={built:generated.length,builtKeys:generated.reduce((n,a)=>n+a.length,0),
        lists:n,keys:ordinary.reduce((n,[,a])=>n+a.length,0),
        retained:ordinary.filter(x=>x[2]).length,reusedKeys:ordinary.reduce((n,[,a,r])=>n+(r?a.length:0),0),
        sparse:player?.length??-1,failed:!!plan?.fallback,
        keysHash:digest(used.map(([bounds,keys])=>[bounds,keys])),
        protectedHash:digest([plan,protection,live]),propsHash:digest(props),
        indexHash:digest([canvas.__p0SealedRead(),canvas.__p0Guard53(),canvas.__p0SolverRead(),canvas.__p0DockSweepRead(),canvas.__p0LocalRead()]),
        saveHash:digest([[...localStorage.data],localStorage.writes,copy.book.data])};`);
}
if(kind==='shape'){
 edit(section("  tick(30,6);mark('restored'",'  report.dock62='),`  {
  tick(30,6);
  const R=(await v.ssrLoadModule(es)).default;
  const at=canvas.__p0SealedRead(),plane=new R.HalfSpace(new V(0,1,0));
  assert(!at.fallback&&at.active<7784&&!plane.halfExtents&&plane.radius===undefined&&!plane.vertices);
  const hit=phys.world.intersectionWithShape(game.p,{x:0,y:0,z:0,w:1},plane);
  const now=canvas.__p0SealedRead();
  assert(now.queries===at.queries+1&&now.fallback==='query:intersectionWithShape'&&now.active===7784);
  assert(hit?.isValid());
  report.event68={shape:'HalfSpace',prior:at.active,onReturn:now.active,nativeHit:!!hit,legacy:keysOK()};
  tick(3,6);assert.equal(p0().active,7784);
  }
`);
}
if(kind==='cross'){
 edit(section("  tick(30,6);mark('restored'",'  report.dock62='),`  {
  tick(30,6);
  const prop=phys.props.find(p=>p.kind===2&&p.old.distanceTo(game.p)<18);
  const target=prop.body,origin=new V().copy(target.translation());
  const grid=p=>Math.floor(p.x/6),initial=grid(origin);
  assert(target.isDynamic()&&target.isEnabled()&&!p0().fallback);
  target.applyImpulse(new V(8,3,0).multiplyScalar(target.mass()),true);
  let peak=0,crossed=0,steps=0;
  for(let i=0;i<84;i++){
    tick(1,6);const p=target.translation();
    peak=Math.max(peak,Math.abs(p.x-origin.x));
    if(grid(p)!==initial){crossed++;if(!steps)steps=report.ticks}
    assert(!p0().fallback&&target.isEnabled()&&target.isDynamic());
  }
  assert(crossed>0&&peak>1);
  const before=p0(),plans=canvas.__p0Guard53().plans;
  target.setLinvel(new V(23,0,0),true);
  tick(1,6);
  const after=p0(),g=canvas.__p0Guard53();
  assert(g.plans===plans+1&&g.fallbacks===1&&g.selected===7784&&g.halos.every(Boolean));
  assert.equal(after.fallback,'out-of-domain-or-motion');assert.equal(after.active,7784);
  target.setLinvel(new V(0,0,0),true);
  tick(3,6);assert.equal(p0().active,7784);
  report.event68={type:'existing-dynamic',firstCrossing:steps,crossed,peakX:round(peak),
    prior:before.active,firstOver:after.active,selected:g.selected,halos:g.halos,legacy:keysOK()};
  }
`);
}
edit('  report.dock62=',`  report.save68=sha(JSON.stringify([[...localStorage.data],localStorage.writes,copy.book.data]));
  report.legacy68=keysOK();report.dock62=`);
put('host.ts',host);put('yard.mjs',code);
const run=spawnSync(process.execPath,[join(folder,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
 {cwd:folder,env:baseEnv(),encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','inherit']});
const line=run.stdout?.split('\n').find(x=>x.startsWith('C03_REPORT '));
assert(line,run.error);const r=JSON.parse(line.slice(11)),s=r.samples;
save(join(folder,'private.json'),r);
assert.equal(run.status,0,r.error);assert.equal(r.test,H(code+host));
assert.equal(r.source,tree.sha256);assert.equal(r.inputs.manifest,bundle.manifest.sha256);
assert.equal(r.fixed,'9e86dc1a5ad90286d8425d716555ef25ece6616aac01933f77868aa367cadf96');
assert.equal(r.state,'PASS_'+r.lane.toUpperCase());
assert(r.path.noRescueWarp&&r.path.worldSteps===r.ticks&&r.solver.steps===r.ticks&&s.length===r.ticks);
assert(s.every(x=>x.health===100&&x.solves===1&&x.outers===1&&x.sim>0&&x.cpu>0));
const trace=H(JSON.stringify(s.map(x=>[x.tick,x.pose,x.layer,x.active,x.scans,x.reused,x.masked,x.fallback,x.yard,x.health])));
if(kind==='shape'||kind==='cross'){
 const n=kind==='shape'?3:4;
 assert(s.slice(-n).every(x=>x.active===7784&&x.fallback&&x.bypass>=1));
 assert(s.slice(0,-n).every(x=>!x.fallback&&x.bypass===0));
 assert.equal(r.solver.bypass,n);
}else{
 assert(!r.firstFallback&&r.solver.bypass===0);
 assert.equal(trace,lower?'f21141c4015a728e4c44ddf2cdaac5c4a60a0315f29a427990cbd4dbd3f9c8ad':'0efc8a8dd29a4e4b9d12cec1a141a05d1c6eeaaf667f0bc3d3a166c758eecaaa');
}
assert.equal(source(root).sha256,r.source);
console.log('PASS',kind,id,r.ticks,trace.slice(0,12),r.event68??r.gc68?.profileRows.length??r.motion);

