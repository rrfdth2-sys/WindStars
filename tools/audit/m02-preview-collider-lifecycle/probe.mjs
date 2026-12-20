import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {createServer} from "vite";
const req=createRequire(import.meta.url),esm=join(dirname(req.resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,mode:"production",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
const R=(await vite.ssrLoadModule(esm)).default;
const [mode,filename]=process.argv.slice(2); assert(['eager','disabled','cold'].includes(mode));
(async()=>{await R.init();
const raw=JSON.parse(readFileSync(filename)).forge, w=new R.World({x:0,y:-9.81,z:0});
assert.equal(raw.length,52211);
const d=(a)=>{const [,x,y,z,i,j,k,l,m,n,o]=a;return R.ColliderDesc.cuboid(m,n,o).setTranslation(x,y,z).setRotation({x:i,y:j,z:k,w:l})};
const mount=(r,enabled=true)=>w.createCollider(d(r).setEnabled(enabled));
const c=raw.map(r=>mode==='cold'&&!r.at(-1)?null:mount(r,mode==='eager'||r.at(-1)));
const handlesAtBoot=c.map(x=>x?.handle??null);
const caps=raw.map((r,i)=>r.at(-1)?i:-1).filter(i=>i>=0); assert.equal(caps.length,2);
const pick=42000, row=raw[pick]; assert(!row.at(-1));
const fixedPos={x:row[1],y:row[2],z:row[3]};
const ray=new R.Ray(fixedPos,{x:0,y:1,z:0});
const groups=(k)=>w.castRay(ray,1,true,undefined,undefined,undefined,undefined,x=>x.handle===k?.handle);
w.updateSceneQueries();
const before=!!groups(c[pick]);
if(mode==='eager')assert(before);
else {assert(!before);if(mode==='cold')c[pick]=mount(row);else c[pick].setEnabled(true);}
w.updateSceneQueries();
assert.equal(groups(c[pick]).collider.handle,c[pick].handle);
const after={handle:c[pick].handle, samePersistentHandle: handlesAtBoot[pick]!==null&&handlesAtBoot[pick]===c[pick].handle, bootHandle:handlesAtBoot[pick]};
const oldObject=c[pick],removed=oldObject.handle;
w.removeCollider(oldObject,false);
const absentAfterRemove=!w.getCollider(removed)||!w.getCollider(removed).isValid();
assert(absentAfterRemove);
const recreated=mount(row);
w.updateSceneQueries();
assert.notEqual(recreated,oldObject);
const originalNumericHandleRecycled=recreated.handle===removed;
assert.equal(groups(recreated).collider.handle,recreated.handle);
if(mode!=='eager')recreated.setEnabled(false);
c[pick]=recreated;
const props=[];
for(let i=0;i<18;i++){const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(-100+i*1.5,32,-195).setCcdEnabled(true));w.createCollider(R.ColliderDesc.ball(.42),b);props.push(b);}
for(let i=0;i<6;i++)w.step();
const step=[];
for(let i=0;i<24;i++){const a=performance.now();w.step();step.push(performance.now()-a);}
step.sort((a,b)=>a-b);
const p=q=>step[Math.ceil(q*step.length)-1];
assert(caps.every(i=>c[i].isValid()&&c[i].isEnabled()&&!c[i].isSensor()&&c[i].handle===handlesAtBoot[i]));
const fallbackStart=performance.now();
let touched=0;
for(let i=0;i<raw.length;i++){
 if(!c[i]){c[i]=mount(raw[i]);touched++;}
 else if(!c[i].isEnabled()){c[i].setEnabled(true);touched++;}
}
w.updateSceneQueries();
const fullGateMs=performance.now()-fallbackStart;
let checked=0; w.forEachCollider(x=>{if(x.isEnabled()&&!x.isSensor())checked++});
assert.equal(checked,52211+18);
assert.equal(groups(c[pick]).collider.handle,c[pick].handle);
assert(caps.every(i=>c[i].handle===handlesAtBoot[i]&&c[i].isEnabled()));
console.log(JSON.stringify({mode,version:R.version(),fullGateMs,enabledByGlobalFallback:touched,participatingDynamic:props.length,originalBoxes:raw.length,caps:caps.length,before,after,absentAfterRemove,originalNumericHandleRecycled,oldObjectValidAfterRecreate:oldObject.isValid(),originalObjectPreserved:recreated===oldObject,physicsSteps:24,p50Ms:p(.5),p95Ms:p(.95),scope:'reconstructed sealed Forge only; controlled harness; no live game/Android'},null,2));
w.free();
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>vite.close());
