// Use the pinned 54 adversarial harness. Add a deliberately small mock
// owner with real Rapier colliders so each malformed change has a fresh world.
// Real UI and private R8 mine assembly are exercised separately by native.mjs.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const [root,work]=process.argv.slice(2,4).map(x=>resolve(x));
assert(work,'node safety.mjs CANDIDATE NEW_WORK [modes...]');
let src=readFileSync(new URL('../54-retirement/retirement.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
assert.equal(createHash('sha256').update(src).digest('hex'),'085ac86584cabf887d3928cd49f9d65d43d568273ac2d2335ed2d95b2b975849');
const sub=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b)};
sub('fileURLToPath(new URL("../", import.meta.url))',JSON.stringify(root));
sub('P0-54 isolated P0-53 source.', 'P0-56 isolated R8 source with a synthetic stationary mine port.');
sub('  progress("run", mode);',[
  '  env.VITE_WS_PRIVATE_FORGE_VISUAL_TILES="1";',
  '  if(env.VITE_WS_PRIVATE_P0_FORGE_54)env.VITE_WS_PRIVATE_P0_FORGE_55="1";',
  '  if(env.VITE_WS_PRIVATE_P0_FORGE_55&&mode!=="dock/off56")env.VITE_WS_PRIVATE_P0_FORGE_56="1";',
  '  progress("run", mode);'
].join('\n'));
sub('return req(ownerPath).useForge54;', 'return req(ownerPath).useForge55;');
sub('      "VITE_WS_PRIVATE_P0_FORGE_54",','      "VITE_WS_PRIVATE_P0_FORGE_54",\n      "VITE_WS_PRIVATE_P0_FORGE_55",');
sub('src/cartography/m02-forge-co-install-recovery.local.ts','src/cartography/m02-forge-p054.local.ts');
sub('["host", "site", "roles", "drives", "rig"]','["host", "site", "roles", "drives", "rig","useForge55","dockTrial","R"]');
sub('[{ phys }, site, roles, drives, { travel }]','[{ phys }, site, roles, drives, { travel },o.useForge55,false,R]');
sub('  mountRecoveredSealedForge({ scene, phys, canvas });',
    '  mountRecoveredSealedForge({ scene, phys, canvas });\n  const mock=makeMock(w,req("src/world/p0-dock55.ts"),mode,B);');
sub('  const fault = Object.hasOwn(faults, mode);','  const fault = Object.hasOwn(faults, mode)||mode.startsWith("dock/");');
sub('  if (fault) {\n    faultRun();',[
  '  if(mode.startsWith("dock/")){',
  '    mock.test({read,initial,sample,step,solids,stops,canvas,fleet,prop,phys});w.free();return;',
  '  }',
  '  if (fault) {\n    faultRun();'
].join('\n'));
sub('panels + 2 && guard.dynamics','panels + 3 && guard.dynamics');
sub('bodyType: "incomplete-roster"', 'bodyType: "dock55-unexpected-rbSetBodyType"');
// Pure immutable wake now deliberately reuses the last full query tree.
// Require both the skipped build AND correct membership on an explicit refresh.
sub('    assert.equal(read().fullIndexes, builds + 1);',[
 '    assert.equal(read().fullIndexes, builds);',
 '    assert(read().reusedWakeIndexes>0);',
 '    w.updateSceneQueries();',
 '    assert.equal(read().fullIndexes,builds+1);',
 '    assert(!first.isEnabled()&&last.isEnabled());'
].join('\n'));
sub('      Object.hasOwn(faults, mode) ||','      mode.startsWith("dock/") || Object.hasOwn(faults, mode) ||');
const expected={
  'no-owner':'dock55-missing-owner','wrong-owner':'dock55-live-roster','duplicate':'dock55-live-roster',
  'wrong-stop':'dock55-owner','wrong-body':'dock55-live-roster','wrong-shape':'shape-change:setShape',
  'wrong-floor':'shape-change:setShape','outside':'shape-change:setShape','raw':'dock55-unexpected-coSetShape',
  'accessory':'dock55-invalid-open','omitted':'dock55-incomplete-edit','index':'dock55-incomplete-edit',
  'nested':'dock55-reentrant-query','extra':'new-attachment','throw':'dock55-aborted',
  'plate':'dock55-unexpected-coSetTranslation','rail':'dock55-unexpected-coSetHalfExtents',
  'lost-rail':'removed-attachment','partial':'dock55-partial-refusal','wrong-closed':'shape-change:setShape',
  'lost-id':'dock55-live-roster','roster':'incomplete-roster','epoch':'geometry-epoch',
  'dynamic':'dock55-unexpected-rbSetBodyType','oversweep':'out-of-domain-or-motion'
};
const selected=process.argv.slice(4);
const defaults=['gates','queries','motion','retire','lift','coarse','visits','faults','dock','proof'];
const modes=(selected.length?selected:defaults).flatMap(k=>k==='dock'?['dock/cycle','dock/stale','dock/warm',...Object.keys(expected).map(x=>'dock/'+x)]:
  k==='proof'?['dock/off56',...['edges','player-edge','multiple','owner','player','geometry','player-offset','player-dimension','rotation'].map(x=>'dock/check56-'+x)]:
  k==='faults'?[...src.slice(src.indexOf('const faults = {'),src.indexOf('try {\n  const modes')).matchAll(/^  (\w+): "/gm)].map(m=>m[1]):
  k==='visits'?['visit53','visit54']:[k]);
src='const expectedDock='+JSON.stringify(expected)+';\n'+src+'\n'+makeMock.toString()+'\n'+check56.toString();
mkdirSync(work,{mode:0o700});
writeFileSync(join(work,'run.mjs'),src,{flag:'wx',mode:0o600});
const run=spawnSync(process.execPath,[join(work,'run.mjs'),...modes],{encoding:'utf8',stdio:['ignore','pipe','inherit'],
  env:{...process.env,WS_P0_53_DEPS:root,WS_P0_PROGRESS:'1'},maxBuffer:16*1024*1024});
assert(run.stdout,run.signal);
const result=JSON.parse(run.stdout);
for(const r of result.runs){
  if(!r.samples)continue;
  // Keep the counts and query/drive audits. Detailed per-step trails can
  // be regenerated locally and are not needed in the shared evidence.
  r.sampleCount=r.samples.length;delete r.samples;
}
if(run.status===0){
  assert.equal(result.status,'PASS');
  assert.equal(result.runs.length+result.faults.length+Number(!!result.gates),modes.length);
}
console.log(JSON.stringify(result,null,2));
if(run.status!==0)process.exitCode=run.status??1;

function makeMock(w,lib,mode,B){
  const issue=mode.slice(5),id='m02.ridge-tide.exchange',mine=id+'.car.mine';
  const berth=['warm','oversweep'].includes(issue)?[...B.line.routes.main.at(454.186).position]:[10,90,110];
  if(['warm','oversweep'].includes(issue))berth[1]+=15;
  let open=false,plate,rails=[],allowed=true,blocked=false;
  const pos=new V(...berth);pos.y+=1.456;
  const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...pos.toArray()));
  const hull=w.createCollider(R.ColliderDesc.cuboid(1.2,1.104,.62),body),closed=hull.shape;
  const physical=new Map([[hull.handle,{id:mine+'.body.0',group:'vehicle'}]]);
  const mineRow={role:'mine',c:[hull],group:[body],stationary:true};
  const rig={travel:{mine:mineRow},physical,get openBoardingRole(){return open?'mine':null},
    openBoarding(){
      const length=.78,at=pos.clone().add(new V(0,-.95,1.01)),rot=new T.Quaternion();
      const c=w.createCollider(R.ColliderDesc.cuboid((length+.046)/2,.028,.375).setTranslation(...at.toArray()));
      physical.set(c.handle,{id:id+'.boarding-plate',group:'board-plate'});
      plate={c,length,at,rot,edge:at.clone().add(new V(0,0,.39))};
      body.setBodyType(R.RigidBodyType.Fixed,true);
      if(issue==='throw')throw Error('fixture interrupted');
      const v=[];
      for(const x of [-1.2,1.2])for(const y of [-1.104,-.99])for(const z of [-.62,.62])v.push(x,y,z);
      if(issue==='wrong-floor')v[0]=-.85;
      hull.setShape(issue==='wrong-shape'?new R.Ball(.2):new R.ConvexPolyhedron(new Float32Array(v)));
      if(issue==='nested')w.castRay(new R.Ray(at,down),2,true);
      const parts=[
        ['rail.0',0,-.76,-.585,2.4,.46,.07],['rail.1',-.825,-.76,.585,.75,.46,.07],
        ['rail.2',.825,-.76,.585,.75,.46,.07],['rail.3',-1.155,-.76,0,.09,.46,1.24],
        ['rail.4',1.155,-.76,0,.09,.46,1.24],['bench',-.81,-.596,0,.43,.092,.90],
        ['bench.left',-.83,-.816,-.36,.14,.348,.11],['bench.right',-.83,-.816,.36,.14,.348,.11]
      ];
      if(issue==='omitted')parts.pop();
      if(issue==='extra')parts.push([...parts[0]]);
      if(issue==='accessory')parts[2][4]=.66;
      rails=parts.map(([name,x,y,z,a,b,c],i)=>{
        const col=w.createCollider(R.ColliderDesc.cuboid(a/2,b/2,c/2).setTranslation(x,y,z),body);
        physical.set(col.handle,{id:id+'.mine-open-cabin.'+name,group:i<5?'mine-cabin-railing':'mine-cabin-bench'});
        return col;
      });
      open=true;if(issue!=='index')w.updateSceneQueries();return plate;
    },
    closeBoarding(){
      if(blocked)return false;
      hull.setShape(issue==='wrong-closed'?new R.Cuboid(.9,1.104,.62):closed);
      if(issue==='partial')return false;
      body.setBodyType(R.RigidBodyType.KinematicPositionBased,true);
      body.setNextKinematicTranslation(pos);body.setNextKinematicRotation(new T.Quaternion());
      for(const c of [...rails,plate.c]){physical.delete(c.handle);w.removeCollider(c,true)}
      open=false;w.updateSceneQueries();return true;
    }};
  const register=()=>lib.registerMine55(w,rig,issue==='wrong-owner'?'foreign':mine,berth,()=>allowed);
  if(issue!=='no-owner')register();
  if(issue==='duplicate')register();
  const foreign=issue==='check56-edges'?w.createCollider(R.ColliderDesc.cuboid(.06,.06,.06).setTranslation(...pos.toArray())):null;
  return {test({read,initial,sample,step,solids,stops,canvas,fleet,prop,phys}){
    if(issue==='off56'){
      assert(!canvas.__p0Query56);body.setNextKinematicTranslation(pos.clone().add(new V(.032,0,0)));step();
      const n=read().fullIndexes;
      assert.equal(w.intersectionWithShape(pos,new T.Quaternion(),new R.Cuboid(.05,.05,.05),undefined,undefined,undefined,undefined,x=>x===hull),hull);
      assert.equal(read().fullIndexes,n+1);output.runs.push({mode,builds:1,hit:true});return;
    }
    if(issue.startsWith('check56-'))return check56({issue,mode,body,hull,pos,mineRow,rig,physical,w,read,step,sample,canvas,phys,prop,foreign});
    const dock=()=>canvas.__p0Dock55(),fail=expectedDock[issue];
    if(issue==='stale'){
      assert.equal(initial.active,2);
      const p=new V(...B.line.routes.main.at(360).position).add(new V(0,2,0));
      prop.setTranslation(p,true);w.propagateModifiedBodyPositionsToColliders();
      const before=read();
      const c=prop.collider(0),ray=new R.Ray(p.clone().add(new V(0,1,0)),down);
      const hit=w.castRay(ray,3,true,undefined,undefined,undefined,undefined,x=>x===c);
      assert(hit&&hit.collider===c&&Math.abs(hit.timeOfImpact-.65)<.001);
      const after=sample('dirty moving leaf on a cold wake');
      assert(after.fullIndexes>before.fullIndexes&&after.active>before.active&&!after.fallback);
      output.runs.push({mode,from:before.active,to:after.active,builds:after.fullIndexes-before.fullIndexes,
        hit:hit.timeOfImpact});return;
    }
    if(!initial.fallback){
      if(issue==='wrong-body')mineRow.group[0]=prop;
      if(issue==='wrong-stop')allowed=false;
      if(issue==='outside')hull.setShape(new R.Cuboid(1.2,1.104,.62));
      else if(issue==='raw')R.Collider.prototype.setShape.call(hull,new R.Cuboid(1.2,1.104,.62));
      else if(issue==='throw')assert.throws(()=>rig.openBoarding(),/fixture interrupted/);
      else rig.openBoarding();
      if(!read().fallback){
        assert.equal(dock().epoch,1);assert.equal(dock().parts,8);
        const corrupt={
          'plate':()=>plate.c.setTranslation(new V(),false),
          'rail':()=>rails[0].setHalfExtents(new V(.5,.5,.5)),
          'lost-rail':()=>w.removeCollider(rails[0],true),
          'partial':()=>rig.closeBoarding(),
          'wrong-closed':()=>rig.closeBoarding(),
          'lost-id':()=>physical.delete(rails[4].handle),
          'roster':()=>fleet.services.pop(),
          'epoch':()=>solids[1].setEnabled(true),
          'dynamic':()=>body.setBodyType(R.RigidBodyType.Dynamic,true),
          'oversweep':()=>{
            assert(rig.closeBoarding());
            for(let j=1;j<=3&&!read().fallback;j++){
              body.setNextKinematicTranslation(pos.clone().add(new V(0,j*.5,0)));w.step();
            }
          }
        };
        if(fail){assert(corrupt[issue]);corrupt[issue]();if(!read().fallback)w.step()}
        else{
          assert(['cycle','warm'].includes(issue));
          const warm=sample('open');
          if(issue==='warm')assert(dock().woken>0,'no cold prewarm');
          step(115);blocked=true;assert(!rig.closeBoarding());step(2);blocked=false;
          assert(dock().open&&dock().refusals===1&&dock().epoch===1&&plate.c.isEnabled());
          const traces=[];
          for(let i=0;i<4;i++){
            if(i>0){rig.openBoarding();step(4)}
            const refs=[...rails,plate.c];
            assert(rig.closeBoarding());step(115);
            const t=sample('exit '+i),d=dock();
            assert(!d.fixed&&d.count===1&&!d.open&&d.epoch===2*(i+1));
            assert(refs.every(c=>!c.isValid())&&hull.isValid()&&body.collider(0)===hull);
            assert(t.active<7784&&!t.fallback);traces.push([d.epoch,t.active]);
          }
          let departed;
          if(issue==='warm'){
            // This injected owner alone is driven vertically away from the
            // survey. A deliberately large swept margin keeps the warm set
            // live through the last motion. No route, avatar or map edit.
            const protectedSet=solids.filter(c=>c.isEnabled());
            for(let j=1;j<=150;j++){body.setNextKinematicTranslation(pos.clone().add(new V(0,j*8/60,0)));step()}
            step(72);assert(protectedSet.every(c=>c.isEnabled()));
            const grace=sample('grace').active;
            step(64);const after=sample('departed').active;
            assert(after<grace&&after>=2);
            assert(stops.every(c=>c.isEnabled()));
            departed={protected:protectedSet.length,grace,after};
          }
          output.runs.push({mode,initial:initial.active,awake:warm.active,traces,dock:dock(),pins:stops.length,departed});return;
        }
      }
    }
    assert(fail,issue+" unexpected "+read().fallback);
    const t=sample('fallback');assert.equal(t.fallback,fail,issue);assert.equal(t.active,7784);
    for(let i=0;i<110;i++)w.step();
    const end=sample('latched');assert.equal(end.fallback,t.fallback);assert.equal(end.active,7784);
    output.faults.push({mode,reason:t.fallback,initial:t.active,after110:end.active});
  }};
}

function check56({issue,mode,body,hull,pos,mineRow,rig,physical,w,read,step,sample,canvas,phys,prop,foreign}){
  const local=()=>canvas.__p0LocalRead(),stats=()=>canvas.__p0Query56(),trace=[];
  const point=(dx=0,dy=0,dz=0)=>new V(pos.x+dx,pos.y+dy,pos.z+dz);
  const q=new T.Quaternion(),shape=new R.Cuboid(.11,.16,.14);
  const only=c=>c===hull,box=(p,s=shape,f=only)=>w.intersectionWithShape(p,q,s,undefined,undefined,undefined,undefined,f);
  const prev=()=>read().fullIndexes;
  function demand(label,query,want,build){
    const before=prev();
    assert.equal(query(),want,label);
    const updates=prev()-before;
    assert.equal(updates,build,label+" update");
    assert(!read().fallback,read().fallback);
    trace.push({label,hit:!!want,updates});
  }
  function move(dx){
    body.setNextKinematicTranslation(point(dx));step();
    assert(Math.abs(hull.translation().x-point(dx).x)<.00001);
  }
  const pin=sample('fresh').active;
  assert.equal(pin,2);assert(!read().fallback);
  move(.032);
  if(issue==='check56-owner'){
    mineRow.c[0]=phys.capsule;
    assert.equal(box(point()),hull);
    assert.equal(read().fallback,'query56-owner');
  }else if(issue==='check56-player'){
    phys.body.setNextKinematicTranslation(new V(.032,98,115));step();
    const actual=phys.capsule;phys.capsule=hull;
    assert.equal(box(new V(.03,98,115),shape,c=>c===actual),actual);
    assert.equal(read().fallback,'query56-owner');
  }else if(issue==='check56-player-offset'){
    R.Collider.prototype.setTranslationWrtParent.call(phys.capsule,new V(.01,0,0));
    assert.equal(read().fallback,'query56-player-edit');
  }else if(issue==='check56-player-dimension'){
    R.Collider.prototype.setRadius.call(phys.capsule,.32);
    assert.equal(read().fallback,'query56-player-edit');
  }else if(issue==='check56-geometry'){
    R.Collider.prototype.setHalfExtents.call(hull,new V(1.21,1.104,.62));
    assert.equal(read().fallback,'dock55-unexpected-coSetHalfExtents');
  }else if(issue==='check56-edges'){
    demand('old and new overlap, live hull',()=>box(point()),hull,0);
    demand('same pose, rejecting predicate',()=>box(point(),shape,()=>false),null,0);
    demand('same pose, foreign solid',()=>box(point(),shape,c=>!physical.has(c.handle)&&c.isEnabled()&&!c.isSensor()),foreign,0);
    demand('changed target, same shape',()=>box(point(0,0,1.14)),null,0);
    demand('old hit left the box',()=>box(point(-1.206),new R.Cuboid(.012,.04,.04)),null,0);
    demand('close miss',()=>box(point(0,0,.686),new R.Cuboid(.06,.06,.05)),null,0);
    demand('clear downward ray',()=>w.castRay(new R.Ray(point(0,.4,1.03),down),1,true,undefined,undefined,undefined,undefined,only)?.collider??null,null,0);
    demand('ray starts inside indexed hull',()=>w.castRay(new R.Ray(point(),down),1,true,undefined,undefined,undefined,undefined,only)?.collider,hull,0);
    demand('new leading edge outside old index',()=>box(point(1.23),new R.Cuboid(.012,.04,.04)),hull,1);
    assert(!local().age);
    move(.064);
    demand('new leading edge ray from above',()=>w.castRayAndGetNormal(new R.Ray(point(1.254,1.3),down),1,true,undefined,undefined,undefined,undefined,only)?.collider,hull,1);
    move(.096);
    demand('unsupported geometry',()=>box(point(),new R.Ball(.05)),hull,1);
    move(.128);
    demand('shape cast',()=>w.castShape(point(0,1.5),q,down,shape,0,1,true,undefined,undefined,undefined,undefined,only)?.collider,hull,1);
    move(.16);
    demand('foreign collider removed',()=>{w.removeCollider(foreign,false);return box(point(),shape,c=>c!==hull)},null,1);
    move(.192);
    demand('separate explicit motion',()=>{body.setTranslation(point(.204),true);w.propagateModifiedBodyPositionsToColliders();return box(point())},hull,1);
    assert(stats().mine>=6&&stats().separate&&stats().covered&&stats().rayMiss&&stats().shapeMiss);
  }else if(issue==='check56-player-edge'){
    const player=phys.capsule,actor=x=>x===player;
    phys.body.setNextKinematicTranslation(new V(.032,98,115));step();
    demand('actual capsule hit',()=>box(new V(.032,98,115),shape,actor),player,0);
    demand('actual capsule miss',()=>box(new V(.54,98,115),shape,actor),null,0);
    demand('new capsule edge',()=>box(new V(.33,98,115),new R.Cuboid(.012,.03,.03),actor),player,1);
    phys.body.setNextKinematicTranslation(new V(.064,98,115));step();
    demand('native capsule exclusion',()=>w.intersectionWithShape(new V(.064,98,115),q,shape,undefined,undefined,player,undefined,actor),null,0);
    demand('capsule disabled',()=>{player.setEnabled(false);return box(new V(.064,98,115),shape,actor)},null,1);
    demand('capsule re-enabled',()=>{player.setEnabled(true);return box(new V(.064,98,115),shape,actor)},player,1);
    assert(stats().player>0);
  }else if(issue==='check56-rotation'){
    // Same owner, changing positions, yaw, query dimensions and predicate.
    // Check current native narrow phase independently on both hits and misses.
    const results={points:0,hits:0,misses:0,builds:0,steps:0};
    const ctrl=phys.controller,avatar=phys.capsule;
    for(let frame=1;frame<=20;frame++){
      body.setNextKinematicRotation(new T.Quaternion().setFromAxisAngle(up,frame*.016));
      move(.032+frame*.01);results.steps++;
      const h=hull.translation(),before=prev();
      for(let i=0;i<56;i++){
        const r=.45+(i%7)*.21,a=(frame*.027+i*.71),p=new V(h.x+Math.cos(a)*r,h.y+.03,h.z+Math.sin(a)*r);
        const s=i%4?new R.Cuboid(.014+.01*(i%9),.05,.03+.025*(i%5)):new R.Capsule(.03,.105);
        const q=new T.Quaternion().setFromAxisAngle(up,frame*.061+i*.317);
        const hit=hull.intersectsShape(s,p,q);
        const chosen=w.intersectionWithShape(p,q,s,undefined,undefined,undefined,undefined,only);
        assert.equal(chosen,hit?hull:null,'native shape '+frame+'/'+i);
        if(hit)results.hits++;else results.misses++;
        results.points++;
      }
      results.builds+=prev()-before;
    }
    assert(results.hits>100&&results.misses>100);
    // The controller box is unchanged. Exercise a moving mine alongside
    // the player and ensure the near case still forces a real refresh.
    const original=phys.body.translation();
    phys.body.setTranslation(point(4.7,0,0),true);w.updateSceneQueries();move(.26);
    const before=prev();ctrl.computeColliderMovement(avatar,new V(.03,-.01,0));
    assert.equal(prev(),before+1);assert(!read().fallback);
    // With a common separating plane we can keep the native controller
    // request. It is still inside 55's spherical dirty envelope here.
    phys.body.setTranslation(point(.26+5.65),true);w.updateSceneQueries();move(.28);
    const far=prev(),used=stats().controllerFar;
    ctrl.computeColliderMovement(avatar,new V(.03,-.01,0));
    assert.equal(prev(),far);assert.equal(stats().controllerFar,used+1);
    assert(Math.abs(ctrl.computedMovement().x-.03)<.0001);
    // Now approach the live side wall of the rotated vehicle. The capsule
    // must stop short and report this particular collider to the controller.
    const axis=new V(1,0,0).applyQuaternion(hull.rotation());
    phys.body.setTranslation(point(.28).addScaledVector(axis,1.57),true);
    w.updateSceneQueries();move(.31);
    const beforeWall=prev(),requested=axis.clone().multiplyScalar(-.25);
    ctrl.computeColliderMovement(avatar,requested);
    const actual=new V().copy(ctrl.computedMovement()),advance=-actual.dot(axis);
    const witness=Array.from({length:ctrl.numComputedCollisions()},(_,i)=>ctrl.computedCollision(i))
      .some(hit=>hit?.collider===hull);
    assert.equal(prev(),beforeWall+1);assert(witness&&advance>0&&advance<.09);
    assert(!read().fallback);
    phys.body.setTranslation(original,true);w.updateSceneQueries();
    trace.push(results,{label:'near controller',updates:1},
      {label:'far controller',updates:0},
      {label:'live wall',updates:1,witness,requested:.25,advance});
  }else if(issue==='check56-multiple'){
    prop.setLinvel({x:1.5,y:0,z:0},true);
    phys.body.setNextKinematicTranslation(new V(.032,98,115));step();
    const c=prop.collider(0);
    demand('unregistered for reuse, same request covers a certified player first',
      ()=>box(new V(1,99,115),new R.Cuboid(1.5,1.5,1.5),x=>x===c),c,1);
    move(.064);step(59);
    assert(local().why.periodic>=1);
  }else throw Error(issue);
  const current=sample('final');
  if(current.fallback){
    assert.equal(current.active,7784);for(let j=0;j<110;j++)w.step();
    const held=sample('latched');
    assert.equal(held.fallback,current.fallback);assert.equal(held.active,7784);
    output.faults.push({mode,reason:held.fallback,initial:current.active,after110:held.active});
  }else{
    output.runs.push({mode,trace,stats:stats(),why:local().why,active:current.active});
  }
}
