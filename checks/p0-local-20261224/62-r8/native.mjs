// Pin the original R8-61 controller harness. Only the temporary replay driver
// is instrumented. Keep the production input tree and its clocks untouched.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const [mode,lane,...paths]=process.argv.slice(2);
assert(paths.length===8&&['A','B','off'].includes(mode)&&['grass','slope','brake','fault','switch','wall','door','dash'].includes(lane),
 'node native.mjs A|B|off LANE CHECKS57 NATIVE61 WORK61 WORK62 REC SEED CHECKS56 NEW_DIR');
const [checks,native,a,b,rec,seed,c56,out]=paths.map(p=>resolve(p));
const local=dirname(fileURLToPath(import.meta.url));
const hash=x=>createHash('sha256').update(x).digest('hex');
const inputs=join(checks,'inputs.mjs');
assert.equal(hash(readFileSync(inputs)),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {sub,text,json,save,baseEnv,source,webInventory}=await import(pathToFileURL(inputs));
const stage=mode==='A'?a:b,root=join(stage,'coach'),web=join(stage,'web-coach');
const s=source(root),w=webInventory(web),proof=json(join(stage,'web-coach.json'));
const source61='7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21',web61='8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e';
assert.equal(s.sha256,mode==='A'?source61:'a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931');
assert.equal(w.manifest.sha256,mode==='A'?web61:'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707');
assert.equal(proof.source,s.sha256);assert.equal(proof.receipt,w.receipt);assert.equal(s.count,847);
const ref=['brake','slope','door'].includes(lane)?'brake':lane==='fault'?'fault':'dash';
const dir=join(native,ref),host=text(join(dir,'host.ts'));
assert.equal(hash(host),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
let code=text(join(dir,'yard.mjs'));
assert.equal(hash(code),{dash:'4cb6b5d1f7b913409044b96af060707c0fd7dbedec65f3ae17da6394d93ca826',
 brake:'2dfab60160099df7931043cb46d141b53deca165c52f9d2e828649f28dc889eb',
 fault:'89bf903e7966b96f2573a1e77251fc0f5b7e8d0fe4b24ca3712af02d0dd6d525'}[ref]);
mkdirSync(out);const put=(name,data)=>writeFileSync(join(out,name),data,{flag:'wx'});
if(ref==='brake'){
 const input=readFileSync(join(dir,'input.json'));
 assert.equal(hash(input),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
 put('input.json',input);
}
const edit=(a,b)=>code=sub(code,a,b);
const part=(a,b)=>{const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>=0&&j>i);return code.slice(i,j)};
edit(source61,s.sha256);edit(web61,w.manifest.sha256);
edit('R8-61 P0-58.1 + P0-59','R8-61 + S43-62 test '+mode);
if(mode!=='A')edit('  M02_UNIFIED: \'1\',','  PRIVATE_P0_S43_62: '+JSON.stringify(mode==='B'?'1':'0')+',\n  M02_UNIFIED: \'1\',');
const arm='  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);';
edit(arm,'  const meter=('+meters.toString()+')(phys,canvas,game,rail,world,school,report,'+JSON.stringify(mode)+');\n'+arm+'\n  meter.arm();');
edit('      io.simulate(step);','      const t62=performance.now();io.simulate(step);');
edit('      report.ticks++;','      meter.end(performance.now()-t62);report.ticks++;');
edit('    report.samples.push({tick:report.ticks,active:s.active,masked:z.masked,bypass:z.bypass,buffers:s.buffers,full:s.fullIndexes});',
 '    assert(s.buffers.length===2&&s.buffers.every(Boolean));');
edit('  report.guards={proof:', '  report.dock62=canvas.__p0DockSweepRead?.()??null;report.solver=canvas.__p0SolverRead();report.guards={proof:');
if(lane==='grass'){
 edit('  tick(24,4);','  tick(120,4);');
 edit("  }else if(lane==='fault'){",[
  '    const resting=game.p.clone();tick(180,6);',
  '    assert(phys.grounded&&!game.air&&horizontal(game.p,resting)<.04);',
  '    mark("after-grace",{drift:round(horizontal(game.p,resting))});',
  "  }else if(lane==='fault'){"
 ].join('\n'));
}
if(lane==='slope'){
 const climb=text(join(c56,'55-r8','slope.mjs'));
 assert.equal(hash(climb),'0e0a9ac978937c8101810621eb3ba9db7417d4899403c0d1237df023ff4895ed');
 edit('initialYaw:initial?.yaw??0,','initialYaw:0,');
 edit('    const start=world.restore(initial);assert(start&&phys.canStand(start));',[
   '    const at=new V(-106,-25.9879,-156.14079);Object.assign(initial,world.locate(at,0));',
   '    const start=world.restore(initial);assert(start&&start.distanceTo(at)<.08&&phys.canStand(start));'
 ].join('\n'));
 edit("      name: 'pinned-r8-world',",[
  "      name: 'pinned-r8-world',",
  '      transform(code,id){',
  '        if(!id.endsWith("/cartography/m02-forge-p054.local.ts"))return;',
  '        const key="canvas.dataset.m02RecoveredForge=";assert.equal(code.split(key).length,2);',
  '        return code.replace(key,"canvas.__testForge={solids:s.owned.map(h=>phys.world.getCollider(h)),pins:s.buffers.map(h=>phys.world.getCollider(h))};"+key);',
  '      },'
 ].join('\n'));
 edit(part('  tick(24,4);','  report.dock62='),[
  '  tick(22,4);assert(phys.grounded&&!game.air&&!game.swim&&world.layer(game.p)==="L-2");',
  climb.slice(climb.indexOf('export function climb')).replace('export function','function'),
  '  climb({game,phys,canvas,world,rail,tick,io,old,localStorage,copyPrefix,report,note,sha,mode:"62"});',
  '  assert(report.slope.checked===668&&report.slope.exitRestorable);assert.equal(keysOK(),8);'
 ].join('\n')+'\n');
}
if(lane==='door'){
 // Only follow the original empty-call, stop and door controls. Stop before
 // boarding. The R8-61 passenger owner still takes over from the mine owner.
 edit('const lane="brake";','const lane="ride";');
 edit(part("        walk('aisle',aisle,.085);","      }\n    }\n  }\n  report.dock62="),[
  '        assert(firstFallback&&firstFallback.why==="dock55-owner"&&p0().active===7784);',
  '        assert.equal(keysOK(),8);assert(q().v===0&&q().fixed&&q().door);',
  '        tick(2);assert(q().door&&q().fixed&&q().ground&&!q().hold&&q().v===0);',
  '        mark("door-held",{unchanged:keysOK()});'
 ].join('\n')+'\n');
}
if(lane==='switch'||lane==='wall'){
 const extra=text(join(local,'stress.mjs'));
 edit("      name: 'pinned-r8-world',","      name: 'pinned-r8-world',\n    transform:"+extra.slice(extra.indexOf('function expose('),extra.indexOf('function exercise(')).trim()+',');
 edit(part("  if(lane==='dash'){",'  report.dock62='),extra.slice(extra.indexOf('function exercise('))+
   '\n  const R=(await v.ssrLoadModule(es)).default;exercise({lane:'+JSON.stringify(lane)+',mode:'+JSON.stringify(mode)+',w,game,phys,canvas,tick,report,R,tapKey,V,horizontal,keysOK});\n');
}
put('host.ts',host);put('yard.mjs',code);
const child=spawnSync(process.execPath,[join(out,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
 {cwd:out,env:baseEnv(),encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','inherit']});
const line=child.stdout?.split('\n').find(l=>l.startsWith('C03_REPORT '));assert(line,child.error);
const r=JSON.parse(line.slice(11));save(join(out,'private.json'),r);
assert.equal(child.status,0,r.error);assert.equal(r.state,'PASS_'+(lane==='door'?'RIDE':ref.toUpperCase()));
assert.equal(r.main,s.files['src/main.ts']);assert.equal(r.test,hash(code+host));assert(r.settlement);
assert.equal(r.path.worldSteps,r.ticks);assert.equal(r.ticks,r.samples.length);assert.equal(r.ticks,r.solver.steps);
assert.equal(!!r.dock62,mode==='B');assert(r.path.noRescueWarp);
if(!['fault','switch','door'].includes(lane))assert(!r.firstFallback&&r.solver.bypass===0);
if(['dash','fault','brake'].includes(lane)){
 const pin=json(join(native,'native.json')).lanes[lane];
 assert.equal(r.path.trace,pin.trace);assert.equal(r.ticks,pin.ticks);
 if(lane==='brake')assert.deepEqual(r.events.at(-1),pin.emergency);
 if(lane==='fault')assert.deepEqual(r.firstFallback,pin.firstFallback);
}
if(lane==='grass')assert.equal(r.path.trace&&r.ticks,375);
if(lane==='slope')assert.equal(r.ticks,690);
assert.equal(source(root).sha256,s.sha256);
console.log(JSON.stringify({lane,mode,ticks:r.ticks,trace:r.path.trace,dock:r.dock62,firstFallback:r.firstFallback,stress:r.stress}));

function meters(phys,canvas,game,rail,world,school,report,mode){
 const w=phys.world,p=w.physicsPipeline,q=w.queryPipeline;
 const reset=()=>({inner:0,world:0,solve:0,tree:0,index:0,query:0,controller:0,rail:0,game:0,scene:0,school:0,
   reads:0,solves:0,trees:0,outers:0});
 let m=reset(),readDepth=0,armAt=0;
 function time(obj,name,k,n){
   const original=obj[name];assert.equal(typeof original,'function',name);
   obj[name]=function(...a){
     if(k==='query'&&readDepth)return original.apply(this,a);
     if(k==='query')readDepth++;
     const t=performance.now();
     try{return original.apply(this,a)}
     finally{m[k]+=performance.now()-t;if(n)m[n]++;if(k==='query')readDepth--}
   };
 }
 // R8's frame meter is installed when Physics is constructed. Its inner
 // timer runs after the pre-step sweeps. Also time the complete wrapper.
 time(w,'step','inner');time(p,'step','solve','solves');time(q,'update','tree','trees');
 armAt=performance.now();
 return {
   arm(){
     report.armMs=performance.now()-armAt;
     assert.equal(m.trees,1);
     const d=canvas.__p0DockSweepRead?.();
     if(mode==='B')assert(d?.initial===1182&&d.leaves===1182&&d.revoked===0,JSON.stringify(d));
     else assert(!d);
     time(w,'step','world','outers');time(q,'update','index');
     for(const k of ['castRay','castRayAndGetNormal','intersectionsWithRay','castShape','intersectionWithShape',
       'intersectionsWithShape','intersectionsWithPoint','collidersWithAabbIntersectingAabb','projectPoint','projectPointAndGetFeature'])
        time(q,k,'query','reads');
     time(phys.controller,'computeColliderMovement','controller');
     time(rail,'tick','rail');time(game,'tick','game');time(world,'tick','scene');time(school,'tick','school');
     m=reset();
   },
   end(sim){
     const s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),z=canvas.__p0SolverRead(),d=canvas.__p0DockSweepRead?.();
     const i=report.samples.length+1;
     assert(m.outers===1&&m.solves===1&&s.steps===i&&s.buffers.length===2&&s.buffers.every(Boolean));
     assert(g.vehicles===5&&g.lifts===2&&g.bodies===1414&&g.dynamics===18&&s.total===7784);
     assert(s.active===report.bootstrap.active+s.wokenHandles-s.retiredHandles);
     assert(!s.fallback||s.active===7784);assert.equal(game.health,100);
     if(d)assert(d.leaves===d.remaining&&d.remaining+d.revoked===1182);
     report.samples.push({tick:i,sim,...m,pre:m.world-m.inner,other:sim-m.inner,
       active:s.active,masked:z.masked,bypass:z.bypass,full:s.fullIndexes,scans:s.scans,
       position:game.p.toArray(),action:game.action,ground:phys.grounded,health:game.health,speed:game.v.length(),
       animation:game.anim,air:game.air,fly:game.fly,climb:game.climb,swim:game.swim,covered:g.covered,
       fallback:s.fallback,hot:g.selected,reused:d?.reused??0,revoked:d?.revoked??0});
     m=reset();
   }
 };
}

