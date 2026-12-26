// Reuse the pinned 55 controller harness, seed, world, receipt and assertions.
// The adapter observes actual single-hit reads and tick state. No test method
// enters the game build and no result is substituted for a native call.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
const mode=process.argv[2];
assert(process.argv.length===9&&/^(55|56)-(round|short|raw|audit|block)$/.test(mode),
  'node native.mjs 55|56-{round,short,raw,audit,block} C03 SOURCE CLEAN_WEB RECOVERY SEED NEW_WORK');
const [version,route]=mode.split('-');
const [c03,root,web,recovery,seed,work]=process.argv.slice(3).map(s=>resolve(s));
let runner=readFileSync(new URL('../55-r8/native.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const digest=createHash('sha256').update(runner).digest('hex');
assert.equal(digest,'b31467a14ca140b94597e7740038e9ed8067385345b05a73000861537e82e972');
const sub=(a,b)=>{assert.equal(runner.split(a).length,2,a);runner=runner.replace(a,()=>b)};
if(version==='56')sub("flags.push('FORGE_55');","flags.push('FORGE_55','FORGE_56');");
const anchor="for(const [k,s] of [['yard.mjs',runner],['host.ts',host]])";
sub(anchor,[
  'const diagnose='+JSON.stringify(route==='audit')+';',
  'const brief='+JSON.stringify(route==='short')+';',
  'const variant='+JSON.stringify(version)+';',
  'const stopTest='+JSON.stringify(route==='block')+';',
  obstruction.toString(),
  trace.toString(), adapt.toString(),'runner=adapt(runner,diagnose,brief,variant,stopTest);',anchor
].join('\n'));
mkdirSync(work,{mode:0o700});
const path=join(work,'native55.mjs');
writeFileSync(path,runner,{mode:0o600,flag:'wx'});
const p=spawnSync(process.execPath,[path,['raw','short','block'].includes(route)?'55':'55-round-c03',c03,root,web,recovery,seed,join(work,'run')],
  {encoding:'utf8',stdio:['ignore','pipe','inherit'],maxBuffer:4*1024*1024});
assert(p.stdout,'no host report '+p.signal);
const result=JSON.parse(p.stdout);
console.log(JSON.stringify({...result,version,route,parentHarness:digest},null,2));
if(route==='raw'){
  assert.equal(p.status,1);assert.equal(result.firstFallback?.fallback,'out-of-domain-or-motion');
}else{
  assert.equal(p.status,0);assert.equal(result.state,'PASS_NATIVE_YARD');
}
function adapt(s,audit,brief,variant,stopTest){
  const cut=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)};
  const begin='  snapshot=label=>{';
  cut(begin,[
    '  assert.equal(!!canvas.__p0Query56,'+(variant==='56')+');',
    trace.toString(),'  const audit=trace(phys,canvas,report,'+audit+');',begin
  ].join('\n'));
  cut('deferred:l.deferred,','deferred:l.deferred,local:l,query56:canvas.__p0Query56?.(),trace:audit.take(),');
  cut('      const a = status();\n      if (a) {','      const a = status();\n      audit.tick(game,a);\n      if (a) {');
  if(stopTest){
    const first="        if(!id.endsWith('/cartography/m02-forge-p054.local.ts'))return null;";
    cut(first,[
      '        if(id.endsWith("/cartography/m02-unified-yard.local.ts")){',
      '          const token="  if(useForge52){";assert.equal(code.split(token).length,2);',
      '          return code.replace(token,"  Object.defineProperty(host.canvas,\\"__testYard56\\",{value:{rig,site,drives}});"+token);',
      '        }',first
    ].join('\n'));
    const a='  await exercise({R,railFrame,canvas,phys,tick,report,status,snapshot,version});',b="  report.state='PASS_NATIVE_YARD';";
    assert(s.split(a).length===2&&s.split(b).length===2&&s.indexOf(a)<s.indexOf(b));
    cut(s.slice(s.indexOf(a),s.indexOf(b)),[
      obstruction.toString(),
      '  obstruction({phys,canvas,report,R,click,button,status,tick,until,old,localStorage});',
      "  note('obstacle-held');assert(!report.firstFallback);"
    ].join('\n')+'\n');
  }
  if(brief){
    // Same call and deployment sequence. Stop before any passenger commands.
    const a='  const edge = new V(...dock.edge),',b="  report.state='PASS_NATIVE_YARD';";
    assert(s.split(a).length===2&&s.split(b).length===2&&s.indexOf(a)<s.indexOf(b));
    cut(s.slice(s.indexOf(a),s.indexOf(b)),[
      "  tick(115,6);note('opened');assert(status().dock.open);",
      "  click('retract');tick(115,6);note('closed');assert(!status().dock.open);",
      "  assert(status().grounded&&phys.grounded&&phys.capsule.isEnabled());",
      "  for(const [k,v] of old)assert.equal(localStorage.getItem(k),v);",
      "  assert.equal(canvas.__p0Dock55().epoch,2);"
    ].join('\n')+'\n');
  }
  return s;
}
function trace(phys,canvas,report,audit){
  const qp=phys.world.queryPipeline;
  let outcomes={},count={},frames=0,states=createHash('sha256'),steps=0,worst=0,previous,mine;
  const xyz=p=>p?[p.x,p.y,p.z]:null;
  const h=v=>v==null?null:typeof v==='number'?v:v.collider?.handle??v.colliderHandle??null;
  const add=(key,row)=>(outcomes[key]??=createHash('sha256')).update(JSON.stringify(row)+'\n');
  for(const k of ['intersectionWithShape','castRay','castRayAndGetNormal','castShape',
    'intersectionsWithShape','intersectionsWithRay','intersectionsWithPoint','collidersWithAabbIntersectingAabb',
    'projectPoint','projectPointAndGetFeature']){
    const fn=qp[k];
    qp[k]=function(...a){
      const r=fn.apply(this,a);
      const item=count[k]??={calls:0,positive:0,negative:0,player:0,mine:0};
      item.calls++;
      const single=k==='intersectionWithShape'||k==='castRay'||k==='castRayAndGetNormal'||k==='castShape';
      if(single){
        if(r==null)item.negative++;
        else{item.positive++;if(h(r)===phys.capsule.handle)item.player++;if(mine!==undefined&&h(r)===mine)item.mine++}
        if(audit){
          if(r!=null)assert.notEqual(h(r),null,k);
          const ray=k==='castRay'||k==='castRayAndGetNormal';
          const shape=ray?null:k==='castShape'?a[5]:a[4];
          const head=ray?[xyz(a[2].origin),xyz(a[2].dir),a[3],a[4]]:
            [xyz(a[2]),xyz(a[3]),a[3].w,shape.type,xyz(shape.halfExtents),shape.halfHeight,shape.radius,
             ...(k==='castShape'?[xyz(a[4]),a[6],a[7],a[8]]:[])];
          add(k,[report.ticks,head,h(r),r?.timeOfImpact??r?.time_of_impact,xyz(r?.normal),xyz(r?.normal1),xyz(r?.normal2)]);
        }
      }
      return r;
    };
  }
  return {
    tick(game,a){
      if(!a)return;
      if(mine===undefined&&a.dock?.serial!==undefined)mine=phys.world.bodies.get(a.dock.serial)?.collider(0)?.handle;
      const p=game.p.toArray();
      if(previous)worst=Math.max(worst,Math.hypot(...p.map((v,i)=>v-previous[i])));
      previous=p;steps++;
      if(!phys.grounded)frames++;
      states.update(JSON.stringify([report.ticks,p,phys.grounded,phys.capsule.isEnabled(),game.health,!!game.air,
        !!game.swim,game.action,a.status,a.v,a.s,a.mine,a.passenger,a.occupiedAvatar,a.routeGrant,a.dock?.open,
        a.dock?.physicalPlate,a.dock?.blockedRetraction,a.dock?.cabinFooting])+'\n');
    },
    take(){
      const result={steps,notGrounded:frames,maxDelta:worst,states:states.digest('hex'),count,
        ...(audit&&{outcomes:Object.fromEntries(Object.entries(outcomes).map(([k,v])=>[k,v.digest('hex')]))})};
      states=createHash('sha256');count={};outcomes={};frames=steps=worst=0;
      return result;
    }
  };
}

// Test-only intruder in a disposable world. Preserve the actual UI, rail,
// interlocks, cart input, time step and controller. No real saves.
function obstruction({phys,canvas,report,R,click,button,status,tick,until,old,localStorage}){
  const {rig,site,drives}=canvas.__testYard56,m=drives.mine,w=phys.world;
  const hull=rig.travel.mine.c[0],actor=phys.capsule,q={x:0,y:0,z:0,w:1};
  const v=status(),park=v.passenger;
  const track=m.point(),air={...track,position:track.position.map((x,i)=>i===1?x+8:x)};
  const proof=[-1,1].map(side=>{
    const hit=rig.head(track,side),empty=rig.head(air,side);
    assert(hit&&hit.normalY>.92&&hit.errorM<.024&&!empty,'physical support');
    return {normalY:hit.normalY,errorM:hit.errorM,raisedMiss:!empty};
  });
  const target=(c,pred)=>w.intersectionWithShape(c.translation(),q,new R.Cuboid(.13,.11,.13),
    undefined,undefined,undefined,undefined,pred);
  assert.equal(target(actor,c=>c===actor),actor);assert(!target(actor,c=>c===hull));
  assert.equal(target(hull,c=>c===hull),hull);assert(!target(hull,c=>c===actor));
  const [x,y,z]=site.deck.rail.position;
  const obstacle=w.createCollider(R.ColliderDesc.cuboid(.27,.52,.27).setTranslation(x,y+1.04,z));
  assert(!rig.physical.has(obstacle.handle)&&!obstacle.isSensor()&&!obstacle.parent());
  obstacle.setEnabled(false);w.updateSceneQueries();
  assert(!target(obstacle,c=>c===obstacle));
  const prior=w.intersectionWithShape;let hits=0,firstHit=null;
  w.intersectionWithShape=function(...a){
    const hit=prior.apply(this,a);
    if(hit===obstacle){hits++;firstHit??=report.ticks}
    return hit;
  };
  click('call');until('native movement',a=>a.mine.moving&&Math.abs(a.v)>1&&Math.abs(a.s-v.s)>1.5,1200,6);
  const moving=status(),when=report.ticks,before=canvas.__p0LocalRead();
  assert(!hits&&!moving.routeGrant&&moving.grounded&&button('deploy').disabled);
  obstacle.setEnabled(true);tick(1);
  const decision=status(),after=canvas.__p0LocalRead();
  assert.equal(firstHit,when,'intruder not seen on first fixed step');
  assert.equal(decision.status,'brake-both');
  assert((after.why.mutation??0)>(before.why.mutation??0)||after.stepBuilds>before.stepBuilds);
  const frames=until('actual stop',a=>a.v===0&&a.status==='brake-both',320,6);
  const stop=status(),stopView=m.cart.view(),countAtStop=hits;
  assert(['brake','emergency'].includes(stopView.arm)&&!stop.routeGrant&&stop.grounded);
  const h=hull.translation(),distance=Math.hypot(h.x-x,h.z-z);
  assert(distance>3&&!hull.intersectsShape(obstacle.shape,obstacle.translation(),obstacle.rotation()));
  assert(button('deploy').disabled&&!stop.dock.open&&!stop.occupiedAvatar);
  tick(60,6);assert(status().v===0&&stop.s===status().s&&hits>countAtStop);
  assert.deepEqual(status().passenger,park);
  assert(!canvas.__p0SealedRead().fallback&&canvas.__p0SealedRead().buffers.every(Boolean));
  assert.equal(canvas.__p0Dock55().epoch,0);
  w.intersectionWithShape=prior;
  w.removeCollider(obstacle,false);
  for(const [k,v] of old)assert.equal(localStorage.getItem(k),v);
  report.obstruction={proof,realAvatar:true,realCart:true,crossMisses:2,disabledMiss:true,
    firstHit,when,hits,decision:decision.status,initialSpeed:moving.v,stopSpeed:stop.v,arm:stopView.arm,
    travelToBlock:Math.abs(moving.s-v.s),brakingDistance:Math.abs(stop.s-moving.s),frames:frames+1,
    clearDistance:distance,held:60,oldKeys:old.size??old.length,otherTrainUnchanged:true};
}
