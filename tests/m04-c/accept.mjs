// Real M02/Forge startup, fixed-step regression and visual-only mesh checks.
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync as read,existsSync} from 'node:fs';
import {T,R,host,fixture,save,repo,source,json,round,sha,nativeURL} from './host.mjs';
import {metrics,clearance,bearing,fingerprint,fmt} from './survey.mjs';
import {walk} from './walk.mjs';

const base=json(process.env.M04C_STOCK||join(repo,'checks/m04-c/baseline.json'));
assert.equal(base.status,'PASS_NATIVE_BASELINE');
for(const name of ['src/main.ts','src/physics.ts','src/game.ts','studio/forge/rustic-probe.ts',
  'studio/forge/rustic-lots.ts','checks/v01-f/e/layout.json','src/resources/e10b-approved.json'])
  assert.equal(base.source[name],sha(read(join(source,name))),'Use the matching stock run for '+name);
const recipeFile=join(source,'studio/forge/m04-c-cottages.json');
export const settings=existsSync(recipeFile)?json(recipeFile):null;
const V=T.Vector3;
const addon='m04-c/creekwind/';
const frames=(f,cb)=>{f.scene.updateMatrixWorld(true);for(const h of f.homes)cb(h)};
export function normalCamera(root,local){
  const camera=new T.PerspectiveCamera(48,16/9,.1,500);
  camera.position.copy(root.localToWorld(local));
  camera.lookAt(root.localToWorld(new V(0,2,0)));
  camera.updateMatrixWorld(true);
  root.traverse(o=>{if(o.isLOD)o.update(camera)});
  return camera;
}
function memory(m,p){
  const v1={open:[0,1],found:[5,20]},data=m.migrate(v1);
  data.position={region:'windstars.base.network.creekwind',layer:'L0',xyz:p.toArray(),yaw:0};
  data.visits=['windstars.test.untouched'];
  const seed={[m.SLOT]:data,[m.OLD]:v1,[m.ORIGINAL]:{open:[0]},[m.RESTORE]:data,
    ['windstars.u01-g-copy-v2.'+m.SLOT]:{...data,visits:[]},
    ['windstars.u01-g-ridge-link-copy-v2.'+m.SLOT]:{...data,visits:['windstars.trial']}};
  const values=Object.entries(seed).map(([k,v])=>[k,JSON.stringify(v)]),map=new Map(values);
  const store={get length(){return map.size},key:i=>[...map.keys()][i]??null,
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),
    clear:()=>assert.fail('old slots cleared')};
  const copy=m.prepareV2Copy(store,nativeURL);copy.confirm(true,[],copy.book.data.position);
  assert.equal(map.get(m.copyPrefix+m.SLOT),JSON.stringify(data));
  return ()=>{for(const [k,v] of values)assert.equal(map.get(k),v);return values.length};
}
function inspectGeometry(items,frame){
  const inverse=frame.matrixWorld.clone().invert(),groups=[];
  let triangles=0,minArea=Infinity,duplicate=0,containment=0;
  for(const item of items){
    assert(item.frustumCulled&&!item.castShadow&&!item.material.transparent&&item.material.vertexColors);
    const g=item.geometry,pos=g.attributes.position,idx=g.index,clr=g.attributes.color;
    assert(idx&&idx.count%3===0&&clr.count===pos.count&&g.boundingSphere&&g.boundingBox);
    assert.equal(g.userData.parts.reduce((n,s)=>n+s.count,0),idx.count);
    const counted=new Set();
    for(let j=0;j<idx.count;j+=3){
      const ps=[0,1,2].map(k=>new V().fromBufferAttribute(pos,idx.getX(j+k)));
      const area=new T.Triangle(...ps).getArea();assert(area>1e-9&&Number.isFinite(area));
      minArea=Math.min(minArea,area);
      const key=ps.map(p=>fmt(p).join('/')).sort().join('|');
      if(counted.has(key))duplicate++;counted.add(key);
    }
    const block=new T.Box3(),boxes=[];
    for(let n=0;n<(item.isInstancedMesh?item.count:1);n++){
      const mx=new T.Matrix4();
      if(item.isInstancedMesh){
        item.getMatrixAt(n,mx);
        assert(item.boundingSphere&&item.boundingBox);
        const q=new V();
        for(let i=0;i<pos.count;i++){
          q.fromBufferAttribute(pos,i).applyMatrix4(mx);
          assert(item.boundingBox.distanceToPoint(q)<.00001&&item.boundingSphere.distanceToPoint(q)<.00001);
          containment++;
        }
      }
      mx.premultiply(item.matrixWorld).premultiply(inverse);
      for(let j=0;j<idx.count;j+=3){
        const b=new T.Box3();
        for(let k=0;k<3;k++)b.expandByPoint(new V().fromBufferAttribute(pos,idx.getX(j+k)).applyMatrix4(mx));
        block.union(b);boxes.push(b);triangles++;
      }
    }
    groups.push({block,boxes});
  }
  assert.equal(duplicate,0);
  return {mesh:{triangles,smallestFaceM2:minArea,repeatedTriangles:duplicate,instanceVerticesChecked:containment},groups};
}

export function observer(f,h,near){
  const {probe}=h,root=probe?.root??h.root;
  const leaf=root.getObjectByName(addon+h.plot.id+'/panel')?.parent;
  const moving=leaf?near.filter(o=>o.parent.parent===leaf):[];
  assert.equal(moving.length,probe?1:0);
  const fixed=inspectGeometry(near.filter(o=>!moving.includes(o)),root);
  const door=leaf?inspectGeometry(moving,leaf):null;
  const r=f.phys.capsule.radius(),hh=f.phys.capsule.halfHeight();
  // Conservative lower bound: distance from the vertical capsule axis to
  // each triangle's enclosing local box, less radius. Both frames are yaw only.
  const gap=(b,v)=>Math.hypot(Math.max(0,b.min.x-v.x,v.x-b.max.x),Math.max(0,b.min.z-v.z,v.z-b.max.z),
    Math.max(0,b.min.y-v.y-r-2*hh,v.y+r-b.max.y))-r;
  let closest=Infinity,live=0;
  function check(group,v){
    if(Math.abs(v.x)>7||Math.abs(v.z)>7)return;
    live++;
    for(const {block,boxes} of group.groups){
      if(gap(block,v)>closest)continue;
      for(const b of boxes)closest=Math.min(closest,gap(b,v));
    }
  }
  return {
    sample(p){
      check(fixed,probe?probe.toLocal(p):root.worldToLocal(p.clone()));
      if(door)check(door,leaf.worldToLocal(p.clone()));
    },
    end(){
      assert(live>200&&closest>.018,'decor vs body '+closest);
      return {fixed:fixed.mesh,leaf:door?.mesh,nearFrameChecks:live,minimumVisualCapsuleGapM:round(closest)};
    },
  };
}
export function levels(f,lot){
  const id=lot.plot,root=f.scene.getObjectByName((lot.source==='rustic-probe'?'dev.lot.':'facade:')+id);
  const lod=root.getObjectByName(addon+id),prior=base.rows.find(r=>r.id===id);
  assert(lod?.isLOD&&lod.autoUpdate&&prior.screen.status==='PASS_STATIC');
  assert.deepEqual(root.matrixWorld.elements,prior.sourceMatrix);
  const trace=[],mats=new Set();
  let near,screen;
  for(const [distance,expected] of [[2,0],[14.98,0],[15.05,1],[14,1],[13,0],[18,1],[34.05,2],[31,2],[29,1],[40,2],[3,0]]){
    normalCamera(root,new V(0,0,distance));const targets=metrics(root),level=lod.getCurrentLevel();
    assert.equal(level,expected);
    const stats=targets.stats;
    assert.equal(stats.pointLights,0);
    assert.equal(stats.textureBindings,prior.metrics.textureBindings);
    const additive=targets.objects.filter(o=>o.material.name==='M04C_CedarSlate');
    for(const x of additive)mats.add(x.material);
    assert.equal(stats.draws-prior.metrics.draws,additive.length);
    if(level===2){
      for(const key of ['draws','triangles','bufferBytes','materials','localAABB','worldAABB'])
        assert.deepEqual(stats[key],prior.metrics[key]);
    } else {
      assert.equal(stats.instancedDraws,1);
      assert.equal(stats.instances,level===0?lot.tileRows:Math.ceil(lot.tileRows/2));
      assert(stats.draws<=prior.metrics.draws+(level===1?2:3));
      assert(stats.triangles-prior.metrics.triangles<=(level===1?1600:6600));
      assert(stats.bufferBytes-prior.metrics.bufferBytes<=(level===1?95000:345000));
    }
    if(!near){near=additive;screen=clearance(f,root,targets.local);assert.equal(screen.status,'PASS_STATIC')}
    const p=trace.find(t=>t.level===level&&t.draws===stats.draws);
    trace.push({distance,level,draws:stats.draws,...(!p?{stats}:{} )});
  }
  assert.equal(mats.size,1);
  return {root,near,material:[...mats][0],report:{id,tile:lod.userData.tile,lane:'M04-C',layer:'L0',
    metricScope:'Single visible lot before frustum, shadow and post passes. Far level retains original texture with optional roof tint.',
    role:lot.source==='rustic-probe'?'existing moving leaf and shell, visual trim only':'closed facade, visual trim only',
    sourceAsset:lot.asset,matrix:root.matrixWorld.elements,scale:root.scale.toArray(),pivot:prior.pivot,screen,trace}};
}

function validationFailures(f,rows){
  const refusal=[];
  const trial=new T.Scene();
  for(const {root} of rows){
    const copy=root.clone();
    const cut=[];copy.traverse(o=>{if(o.isLOD&&o.name.startsWith(addon))cut.push(o)});
    for(const obj of cut)obj.removeFromParent();
    trial.add(copy);
  }
  const mount=f.m.mountCottageFinish;
  assert.throws(()=>mount(f.scene));refusal.push('duplicate scene');
  for(const [name,change] of [['archived lot',s=>s.lots[0].plot='cw-loft'],['too many tile rows',s=>s.lots[0].tileRows=256],
    ['wrong source',s=>s.lots[0].asset='unknown'],['wrong district',s=>s.district='elsewhere'],
    ['wrong pitch',s=>s.lots[0].pitchDeg=44],['moving LOD',s=>s.render.farM=200],
    ['duplicate lot',s=>s.lots.push(s.lots[0])]]){
    const s=structuredClone(settings);change(s);
    assert.throws(()=>mount(trial,s),name);refusal.push(name);
    assert(!trial.getObjectByName(addon+'cw-home'));
  }
  const check=trial.getObjectByName('dev.lot.cw-home');
  check.position.x+=.05;assert.throws(()=>mount(trial));check.position.x-=.05;refusal.push('moved origin');
  const door=check.children[1];
  door.position.z+=.03;assert.throws(()=>mount(trial));door.position.z-=.03;refusal.push('shifted hinge');
  const prior=metrics(check).stats;
  const before=sha(f.phys.world.takeSnapshot()),release=mount(trial);
  assert(trial.getObjectByName(addon+'cw-home'));release();release();
  assert(!trial.getObjectByName(addon+'cw-home'));
  assert.deepEqual(prior,metrics(check).stats);
  const after=sha(f.phys.world.takeSnapshot());assert.equal(before,after);
  return {refusal,doubleRelease:true,rapierSnapshotUnchanged:before};
}
export async function accept(mode='1'){
  const on=mode==='1',stock=mode==='stock';
  assert.equal(stock,settings===null);
  const m=await host({mode:stock?'':mode,full:true,extra:on?'export {mountCottageFinish} from "./studio/forge/m04-c-cottages";':''});
  const f=await fixture(m,{full:true});
  const verify=memory(m,f.game.p);
  const hashes=fingerprint(['src/physics.ts','src/game.ts','src/main.ts','studio/forge/rustic-probe.ts','studio/forge/rustic-lots.ts',
    'studio/forge/settlement-trial.ts',...(stock?[]:['studio/forge/m04-c-cottages.ts','studio/forge/m04-c-cottages.json',
    'studio/forge/m04-c-joinery.ts','studio/forge/m04-c-facade.ts','studio/forge/m04-c-roof.ts'])]);
  for(const h of f.homes){
    const row=base.rows.find(r=>r.id===h.plot.id);
    assert.deepEqual(bearing(f,h),row.foundation);
    assert.equal(h.probe.colliders.length,row.collision.count);
    assert.deepEqual(h.probe.root.matrixWorld.elements,row.sourceMatrix);
  }
  const sizes=()=>[f.phys.world.bodies.len(),f.phys.world.colliders.len()];
  const counts=sizes(),original=sha(f.phys.world.takeSnapshot());
  const rows=on?settings.lots.map(row=>levels(f,row)):[];
  const checks=on?validationFailures(f,rows):null;
  if(on)assert.equal(new Set(rows.map(r=>r.material)).size,1);
  for(const row of base.rows){
    if(rows.some(r=>r.report.id===row.id))continue;
    const root=f.scene.getObjectByName(row.root);
    assert(!root.getObjectByName(addon+row.id));
    assert.deepEqual(metrics(root).stats,row.metrics);
  }
  const stable=sha(f.phys.world.takeSnapshot());assert.equal(stable,original);
  const routes=[];
  for(const ref of base.routes){
    const h=f.homes.find(x=>x.plot.id===ref.id),row=rows.find(x=>x.report.id===ref.id);
    const tracking=row?observer(f,h,row.near):null;
    const {waypoints,...route}=walk(f,ref.id,tracking?.sample);
    assert.deepEqual(route,ref);
    if(row)row.report.mesh=tracking.end();
    routes.push({...route,waypoints});
  }
  assert.deepEqual(sizes(),counts);
  const saved=verify();
  const collisionAfter=sha(f.phys.world.takeSnapshot());
  f.release();assert.equal(m.liveFoundations(f.world,f.cw).length,0);
  for(const r of rows)assert(!r.root.getObjectByName(addon+r.report.id));
  const afterRelease=sizes();
  f.phys.world.free();
  return {status:'PASS_NATIVE',world:'windstars',lane:'M04-C',build:'M02 private unified + sealed Forge',
    mode,source:hashes,foundationOrder:f.homes.map(h=>h.plot.id),versions:{node:process.version,three:T.REVISION,rapier:R.version()},
    recipes:rows.map(r=>r.report),originalCollisionOwner:'Native Forge / mountDwelling, mountDecorativeFronts, Physics and WorldCore',
    bodiesAndColliders:counts,afterRelease,rapierBeforeWalk:original,rapierAfterWalk:collisionAfter,
    checks,routes,identicalFixedSteps:routes.reduce((n,r)=>n+r.ticks,0),syntheticSaveKeysPreserved:saved,
    measurements:'Native, not a running train or a renderer. No new actors, routes, save slots or lights.',
    frames:'NOT RUN',gpu:'NOT RUN',android:'NOT RUN'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const report=await accept(process.argv[2]);
  if(process.argv[3])save(process.argv[3],report);
  console.log(JSON.stringify({status:report.status,mode:report.mode,ticks:report.identicalFixedSteps,
    before:report.rapierBeforeWalk,after:report.rapierAfterWalk,colliders:report.bodiesAndColliders,
    metrics:report.recipes.map(r=>[r.id,r.trace.filter(t=>t.stats).map(t=>[t.level,t.draws,t.stats.triangles]),r.mesh?.minimumVisualCapsuleGapM])}));
}
