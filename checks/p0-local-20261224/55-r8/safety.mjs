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
sub('P0-54 isolated P0-53 source.', 'P0-55 isolated R8 source with a synthetic stationary mine port.');
sub('  progress("run", mode);',[
  '  env.VITE_WS_PRIVATE_FORGE_VISUAL_TILES="1";',
  '  if(env.VITE_WS_PRIVATE_P0_FORGE_54)env.VITE_WS_PRIVATE_P0_FORGE_55="1";',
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
  '    mock.test({read,initial,sample,step,solids,stops,canvas,fleet,prop});w.free();return;',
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
const defaults=['gates','queries','motion','retire','lift','coarse','visits','faults','dock'];
const modes=(selected.length?selected:defaults).flatMap(k=>k==='dock'?['dock/cycle','dock/stale','dock/warm',...Object.keys(expected).map(x=>'dock/'+x)]:
  k==='faults'?[...src.slice(src.indexOf('const faults = {'),src.indexOf('try {\n  const modes')).matchAll(/^  (\w+): "/gm)].map(m=>m[1]):
  k==='visits'?['visit53','visit54']:[k]);
src='const expectedDock='+JSON.stringify(expected)+';\n'+src+'\n'+makeMock.toString();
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
  return {test({read,initial,sample,step,solids,stops,canvas,fleet,prop}){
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
