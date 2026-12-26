// Independent native extensions. Use stock cases in native.mjs for complete 57.1 comparisons.
// Only the test script selects a starting fixture, a short prefix or a disposable obstruction.
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {load,sub,pinned,sha} from './host.mjs';
import {useOverlay,view,files} from './overlay.mjs';
import {measure} from './meter.mjs';
const [variant,id,...paths]=process.argv.slice(2);
const audit=paths.at(-1)==='--audit';
if(audit)paths.pop();
const cases={slope:'mine',lake:'mine',gallery:'mine',blocked:'mine',wall:'dash',cool:'dash',wings:'spawn'};
assert(paths.length===7&&Object.hasOwn(cases,id),'node field.mjs original|on CASE CHECKS57 WORK57 RECOVERY SEED CHECKS_P0_56 OVERLAY NEW_DIR [--audit]');
const [checks,work,rec,seed,p0,overlay,out]=paths.map(x=>resolve(x));
const env=await load(checks,work,rec,seed);
const host=env.stage(cases[id],out);
let s=useOverlay(host.code,env,variant,overlay);
const edit=(a,b)=>{s=sub(s,a,b)};
const snippet=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)};
const field=['lake','gallery','slope'].includes(id);
const originalStart='  tick(24,4);';
const before='  report.guards={proof:';
const core=snippet(originalStart,before);
const dash=snippet("    assert(!game.air&&phys.grounded&&!rail.busy()&&game.courtSkills", "  }else if(lane==='fault'){");
const wings=snippet("      const {waters,pool}=await mod('cartography/water/map');","    }else{\n      assert(horizontal(game.p,access)<.05");
const approach=snippet("      assert(horizontal(game.p,access)<.05", "    const mineStart=status().mine;");
const stages=[
  '  report.extension='+JSON.stringify(id)+';',
  '  const R=(await v.ssrLoadModule(es)).default;assert.equal(R.World,phys.world.constructor);',
  '  const {waters,pool}=await mod("cartography/water/map");'
];
if(field){
  // Derive an in-memory point using this host after construction. Never change a control
  // or set an in-flight pose. World.restore must accept the location and the capsule.
  const at={slope:[-106,-25.9879,-156.14079],lake:[0,-.69,50],gallery:[-84,-27.69,-176]}[id];
  edit('initialYaw:initial?.yaw??0,','initialYaw:0,');
  edit('    const start=world.restore(initial);assert(start&&phys.canStand(start));',[
    '    const at=new V(...'+JSON.stringify(at)+');',
    '    const wet='+JSON.stringify(id!=='slope')+';',
    '    const {pool}=await mod("cartography/water/map");',
    '    assert.equal(!!pool(at,0),wet);Object.assign(initial,world.locate(at,0));',
    '    const start=world.restore(initial);',
    '    assert(start&&start.distanceTo(at)<.08&&phys.canStand(start,wet),"invalid restore point");',
    '    report.fixtureKind="initial host restore only";'
  ].join('\n'));
  stages.push('  tick(22,4);assert(phys.capsule.isEnabled()&&!rail.busy()&&!rail.mounted()&&!status().routeGrant&&!status().grounded);',
    '  mark("field-start",{layer:world.layer(game.p),swim:game.swim,protectedKeys:keysOK()});');
}else stages.push(originalStart,"  mark('restored',verifyInitial());");

if(audit||!['wings','cool'].includes(id)){
  // Capture immutable references before arm. Reading through w.getCollider later would itself wake cells.
  edit("      name: 'pinned-r8-world',",[
    "      name: 'pinned-r8-world',",
    '      transform(code,id){',
    '        const add=(a,b)=>{assert.equal(code.split(a).length,2);return code.replace(a,()=>b+a)};',
    '        if(id.endsWith("/cartography/m02-forge-p054.local.ts"))return add("canvas.dataset.m02RecoveredForge=",',
    '          "Object.defineProperty(canvas,\\"__testForge\\",{value:{solids:s.owned.map(h=>phys.world.getCollider(h)),pins:s.buffers.map(h=>phys.world.getCollider(h))}});");',
    '        if(id.endsWith("/cartography/m02-unified-yard.local.ts"))return add("  if(useForge52){",',
    '          "  Object.defineProperty(host.canvas,\\"__testYard56\\",{value:{rig,site,drives}});");',
    '        return null;',
    '      },'
  ].join('\n'));
  const obs='    const a=q();if(a)watch(a);';
  edit(obs,obs+'\n'+[
    '    if(report.ticks===1||report.ticks%30===0||s.active!==report.actual?.at(-1)?.active||(["cool","wings"].includes(report.extension)&&[25,36,40,45,99,279,831,866,1736,2224,2255,2335].includes(report.ticks))){',
    '      const {solids,pins}=canvas.__testForge;',
    '      const active=solids.filter(c=>c.isEnabled()).length;',
    '      assert.equal(active,s.active);assert.equal(solids.length,7784);',
    '      assert(pins.length===2&&pins.every(c=>c.isValid()&&c.isEnabled()&&!c.isSensor()));',
    '      (report.actual??=[]).push({tick:report.ticks,active});',
    '    }'
  ].join('\n'));
}
if(id==='slope'){
  const slope=pinned(join(p0,'55-r8','slope.mjs'),'0e0a9ac978937c8101810621eb3ba9db7417d4899403c0d1237df023ff4895ed');
  stages.push('  assert(phys.grounded&&!game.air&&!game.swim&&world.layer(game.p)==="L-2");',
    slope.slice(slope.indexOf('export function climb')).replace('export function','function'),
    '  climb({game,phys,canvas,world,rail,tick,io,old,localStorage,copyPrefix,report,note,sha,mode:"58"});',
    '  assert(report.slope.checked===668&&report.slope.exitRestorable);');
}
if(['lake','gallery'].includes(id)){
  stages.push('  ('+swim.toString()+')({io,game,phys,world,report,pool,tick,key,mark,released,round,id:report.extension});');
}
if(id==='blocked'){
  const original=pinned(join(p0,'56-r8','native.mjs'),'6c57d6647163447a860f55486c29a7f4076a4519f4e2e8ec342770f0842d822a');
  const probe=original.slice(original.indexOf('function obstruction('));
  assert(probe.startsWith('function obstruction('));
  stages.push('  {',approach,probe,'  obstruction({phys,canvas,report,R,click,button,status,tick,until,old,localStorage});',
    '  mark("track-blocked",{held:report.obstruction.held});');
}
if(id==='wall'){
  stages.push('  ('+wall.toString()+')({R,phys,game,report,tick,tapKey,horizontal,mark,round,V});');
}
if(id==='cool'){
  stages.push('  {',dash,'  }','  const resting=game.p.clone();tick(180,6);',
    '  assert(phys.grounded&&!game.air&&horizontal(game.p,resting)<.04);',
    '  mark("after-grace",{drift:round(horizontal(game.p,resting))});');
}
if(id==='wings')stages.push('  {',wings,'  }');
stages.push('  assert.equal(keysOK(),old.length);assert(!rail.busy()&&!rail.mounted()&&!status().routeGrant);',
  '  mark("extension-finish",{protectedKeys:old.length,health:game.health,layer:world.layer(game.p)});');
edit(core,stages.join('\n')+'\n');
const checksStart="  if(lane==='mine')assert(!p0().fallback";
edit(snippet(checksStart,'  report.path={walkM:'),'  assert(report.extension);\n');
edit("  report.state='PASS_'+lane.toUpperCase();","  report.state='PASS_EXTENSION_'+report.extension.toUpperCase();");
const report=host.run(measure(s));
assert.equal(report.state,'PASS_EXTENSION_'+id.toUpperCase());
if(variant==='on'){
  assert.equal(report.source,view(env,overlay));
  assert.deepEqual(report.overlay,Object.fromEntries(Object.entries(files).map(([k,v])=>[k,v[1]])));
  assert(!report.firstFallback&&report.samples.every(r=>r.active<7784));
  if(id==='cool')assert.equal(report.samples.at(-1).active,106);
}
if(audit)assert(report.actual?.length);
if(id==='wings')assert.equal(report.ticks,2335);
if(id==='cool')assert.equal(report.ticks,279);
if(id==='blocked')assert.equal(report.obstruction.decision,'brake-both');
assert(report.samples.every(s=>s.health===100));
console.log(JSON.stringify({id,variant,steps:report.ticks,path:report.path.trace,actual:report.actual?.length,
  fallback:report.firstFallback??null,active:report.samples.at(-1).active,position:report.events.at(-1).position}));
function swim({io,game,phys,world,report,pool,tick,key,mark,released,round,id}){
  const level=id==='lake'?'L0':'L-2',p=game.p;
  const sample=label=>{
    const water=pool(p,game.time);
    assert(water&&game.swim&&!game.fly&&!game.climb&&phys.capsule.isEnabled()&&world.layer(p)===level);
    assert.equal(water.body.id,id==='lake'?'moon-lake':'drowned-river');
    mark(label,{body:water.body.id,depth:round(water.surfaceY-p.y),layer:world.layer(p),swim:true});
    return p.clone();
  };
  const start=sample('floating');
  key('ShiftLeft',true);tick(35,5);key('ShiftLeft',false);
  const dive=sample('dive');assert(dive.y<start.y-.5);
  tick(120,6);
  const held=sample('hold');assert(Math.abs(held.y-dive.y)<.06);
  const drift=Math.hypot(dive.x-held.x,dive.z-held.z);
  if(id==='gallery')assert(drift>.01);
  key('ShiftLeft',true);key('Space',true);tick(45,5);key('ShiftLeft',false);key('Space',false);
  const neutral=sample('both');assert(Math.abs(held.y-neutral.y)<.05);
  key('Space',true);tick(20,5);key('Space',false);
  const up=sample('ascend');assert(up.y>neutral.y+.5);
  io.stick(0,1);tick(45,5);released();
  const swim=sample('swim');
  let reverse;
  if(id==='gallery'){
    // On both hosts, this exact forward leg stops at z=-176.978 in the gallery.
    // Preserve that stop as a check, then require >1 m of travel against the current.
    assert(Math.abs(swim.z+176.978058)<.005&&Math.abs(up.z-swim.z-.605713)<.005);
    const stopped=report.samples.slice(-12);
    assert(stopped.every(r=>Math.abs(r.pos[2]-swim.z)<.001)&&stopped.at(-1).speed<.1);
    io.stick(0,-1);tick(45,5);released();
    const back=sample('reverse');assert(back.z>swim.z+1);
    reverse=round(back.z-swim.z);
  }else assert(swim.z<up.z-1);
  const again=world.restore(world.locate(p,0));assert(again&&again.distanceTo(p)<.01);
  report.water={body:pool(p,game.time).body.id,drift:round(drift),dive:round(start.y-dive.y),
    rise:round(up.y-neutral.y),swim:round(up.z-swim.z),reverse,restoreError:round(again.distanceTo(p))};
  if(id==='lake'){
    key('Space',true);tick(42,6);key('Space',false);sample('surface');
    io.stick(0,-1);
    let length=0;while((game.swim||!phys.grounded)&&length<820){tick(1,8);length++}
    released();tick(28,7);
    assert(!game.swim&&phys.grounded&&!game.air&&phys.canStand(p)&&p.z>60);
    mark('shore',{length,swim:game.swim,layer:world.layer(p)});
  }
}
function wall({R,phys,game,report,tick,tapKey,horizontal,mark,round,V}){
  const w=phys.world,p=game.p.clone(),pos=p.clone().add(new V(0,.35,-2.48));
  const obstacle=w.createCollider(R.ColliderDesc.cuboid(1.4,1.75,.10).setTranslation(pos.x,pos.y,pos.z));
  assert(!obstacle.parent()&&!obstacle.isSensor());
  const eye=p.clone().add(new V(0,.85,0)),forward=new V(0,0,-1);
  obstacle.setEnabled(false);w.updateSceneQueries();
  assert(phys.ray(eye,forward,2.5)>=2.5);
  obstacle.setEnabled(true);w.updateSceneQueries();
  const gap=phys.ray(eye,forward,2.5);assert(Math.abs(gap-2.38)<.005);
  const cast=w.castRay;let first=null,hits=0,peak=0;
  w.castRay=function(...a){
    const hit=cast.apply(this,a);
    if(hit?.collider===obstacle&&a[0].dir.z<-.99){first??=report.ticks+1;hits++}
    return hit;
  };
  tapKey('KeyQ');assert.equal(game.queue[0]?.code,'drive');
  let clearance=Infinity;
  for(let i=0;i<75;i++){
    tick(1);const dist=game.p.z-pos.z-.1;
    clearance=Math.min(dist,clearance);
    assert(dist>.29&&!phys.capsule.intersectsShape(obstacle.shape,obstacle.translation(),obstacle.rotation()));
    peak=Math.max(peak,Math.hypot(game.v.x,game.v.z));
  }
  w.castRay=cast;
  const distance=horizontal(game.p,p),at=game.p.clone();
  assert(hits>0&&peak>14&&distance>.5&&distance<gap-.29&&game.action==='lunge');
  tick(120,6);assert(phys.grounded&&horizontal(at,game.p)<.04&&!game.queue.length);
  report.wall={gap:round(gap),first,hits,peak:round(peak),distance:round(distance),clearance:round(clearance),
    drift:round(horizontal(at,game.p)),held:120,grounded:phys.grounded};
  mark('stopped',report.wall);
}
