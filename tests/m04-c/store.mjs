// Only exercise the newly selected lot. The native station-to-shutter
// baseline was obtained with the exact same fixed-step helper before trim.
import assert from 'node:assert/strict';
import {host,fixture,save,sha,json,repo} from './host.mjs';
import {metrics,fingerprint} from './survey.mjs';
import {checkFront,walkFront} from './front-walk.mjs';
import {observer,settings,levels} from './accept.mjs';
const mode=process.argv[2],id='cw-store';
assert(['stock','on'].includes(mode));
const m=await host({full:true,extra:'export {mountCottageFinish} from "./studio/forge/m04-c-cottages";'});
const f=await fixture(m,{full:true}),root=f.scene.getObjectByName('facade:'+id);
const original=metrics(root).stats;
assert.deepEqual(original,json(repo+'/checks/m04-c/baseline.json').rows.find(x=>x.id===id).metrics);
const stock=checkFront(f,id),snap=()=>sha(f.phys.world.takeSnapshot());
const initial=snap();
let remove=()=>{},slot,watch;
if(mode==='on'){
  remove=m.mountCottageFinish(f.scene);
  // Match the scene transform update performed before the first render.
  root.updateWorldMatrix(true,true);
  assert.equal(snap(),initial);
  slot=levels(f,settings.lots.find(l=>l.plot===id));
  assert.equal(slot.material,f.scene.getObjectByName('m04-c/creekwind/cw-home').levels[0].object.children[0].material);
  watch=observer(f,{root,plot:{id}},slot.near);
}
const {waypoints,...route}=walkFront(f,id,watch?.sample);
const reference='4ecfae1d5923ed29c74c4c7d999f7a08b48d6e9d1ce5ccd5b775eafe506542f1';
assert.equal(route.trajectorySHA256,reference,'changed original frontage route');
const mesh=watch?.end(),final=snap();
remove();remove();
assert.equal(final,snap());
assert.deepEqual(metrics(root).stats,original);
const record={status:'PASS_NATIVE_STORE',mode,world:'windstars',layer:'L0',lane:'M04-C',admission:'HOLD',
  build:'private unified / Git',source:fingerprint(['studio/forge/m04-c-cottages.json',
    'studio/forge/m04-c-cottages.ts','studio/forge/m04-c-facade.ts','studio/forge/rustic-fronts.ts','src/physics.ts']),
  original,stock,recipe:slot?.report,mesh,route,reference,rapierSnapshotSameOnAttach:initial,
  rapierSnapshotSameOnRelease:final,scope:'Visual attachment and release compared without a simulation step. No train or renderer.',
  browser:'NOT RUN',android:'NOT RUN'};
if(process.argv[3])save(process.argv[3],record);
console.log(record.status,mode,route.ticks,route.distanceM,mesh,record.recipe?.trace.filter(t=>t.stats).map(t=>[t.stats.draws,t.stats.triangles]));
f.release();f.phys.world.free();
