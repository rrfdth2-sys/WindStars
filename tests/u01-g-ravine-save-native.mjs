// Native Rapier streamed ground from the exact G constituent input; no browser.
// Uses original WorldCore identity, locate, restore and private save admission.
// The injected structures list contains no mock collisions: this isolated
// dry-bank probe uses the real ground collider, not the entire rendered world.
import {createServer} from "vite";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {dirname,join,resolve} from "node:path";
import {readFileSync as read,writeFileSync as write,readdirSync,statSync} from "node:fs";
import assert from "node:assert/strict";
import * as T from "three";
const [field,original,failed,derivative,out]=process.argv.slice(2).map(x=>resolve(x));
assert(field&&original&&failed&&derivative&&out);
const hash=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const frozenWeb="1406b72ef053714a7eb1d6ea58c8b24ca4678bd45fdab80396b5470b6ec18517";
assert.equal(hash(read(field)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
assert.equal(json(original).result.sha256,frozenWeb);
const evidence=json(failed),stage=evidence.runs[0],refused=stage.saveAudit.position;
assert.equal(evidence.web,frozenWeb);assert.equal(evidence.status,"HOLD");assert.equal(stage.status,"PASS");
assert.equal(evidence.runs[1].privateWrites,0);
const source=json(derivative+".receipt.json");
assert.equal(source.source.ravineSave,"private-copy-only-restorable-anchor-v1");
assert.notEqual(source.result.sha256,frozenWeb);
const inventory=root=>readdirSync(root,{recursive:true}).sort().flatMap(name=>{
 const path=join(root,name),stat=statSync(path);
 return stat.isFile()?[{name,bytes:stat.size,sha256:hash(read(path))}]:[];
});
const before=inventory(original.replace(/\.receipt\.json$/,"")),after=inventory(derivative);
const staticOnly=items=>items.filter(x=>!x.name.startsWith("assets/")&&x.name!=="index.html"&&x.name!=="sw.js");
assert.equal(hash(JSON.stringify(before)),frozenWeb);
assert.equal(hash(JSON.stringify(after)),source.result.sha256);
assert.deepEqual(staticOnly(before),staticOnly(after));
const origin="https://appassets.androidplatform.net/index.html";
process.env.NODE_ENV="production";globalThis.location=new URL(origin);
 const {createCanvas}=createRequire(import.meta.url)("@napi-rs/canvas");
 globalThis.document={createElement(tag){assert.equal(tag,"canvas");return createCanvas(128,128);}};
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,mode:"production",logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 plugins:[{name:"exact-field",enforce:"pre",resolveId(id,from){return id==="./districts.json"&&from?.endsWith("/cartography/active.ts")?field:null;}}],
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",
  "import.meta.env.VITE_WS_M02_WORLD":'"1"',"import.meta.env.VITE_WS_U01_G":'"1"',"import.meta.env.VITE_WS_U01_RAVINE_SAVE":'"1"'}});
class Mem{
 data=new Map();get length(){return this.data.size;}key(i){return [...this.data.keys()][i]??null;}
 getItem(k){return this.data.get(k)??null;}setItem(k,v){this.data.set(k,String(v));}
 removeItem(k){this.data.delete(k);}clear(){this.data.clear();}
}
try{
 const mod=n=>v.ssrLoadModule("/src/"+n+".ts");
 const {Physics,initPhysics}=await mod("physics"),{pool}=await mod("cartography/water/map");
 const {mountLocalGroundCandidate,sites,ground}=await mod("land"),{applyBenchHeight}=await v.ssrLoadModule("/studio/forge/m02-earthwork.ts");
 const exactBench=json("studio/examples/m02/creekwind-south.earthwork.json").benches;
 mountLocalGroundCandidate(base=>applyBenchHeight(base,exactBench));
 const {WorldCore}=await mod("world/world"),{migrate,OLD,ORIGINAL,RESTORE,SLOT}=await mod("core/save");
 const {prepareV2Copy,copyPrefix}=await mod("core/u01-v2-copy");
 await initPhysics();const phys=new Physics(),R=(await v.ssrLoadModule("@dimforge/rapier3d-compat")).default;
 const world=Object.assign(Object.create(WorldCore.prototype),{phys,structures:[],origins:new Map()});
 // WorldCore registers each legacy world site at the exact original ground.
 const [,x,z]=sites[6];world.origins.set(refused.region,new T.Vector3(x,ground(x,z),z));
 const point=new T.Vector3(...stage.saveAudit.resolved),yaw=refused.yaw;
 assert.deepEqual(world.locate(point,yaw),refused);
 assert.equal(world.layer(point),"L0");assert.equal(world.identify(point),refused.region);
 assert(!pool(point));phys.stream(point);
 const sy=phys.surface(point.x,point.y,point.z),error=point.y-sy,contacts=[];
 phys.world.intersectionsWithShape(new T.Vector3(point.x,point.y+.92,point.z),{x:0,y:0,z:0,w:1},
  new R.Capsule(.545,.289),q=>{contacts.push(q.handle);return true;},undefined,undefined,phys.capsule);
 assert(error>.42&&error<.65);assert.deepEqual(contacts,[]);
 assert.equal(phys.canStand(point),false);assert.equal(world.restore(refused),null);
 assert.equal(world.saveableLanding(point,yaw),null);
 const neighboring=[];
 for(const [dx,dz] of [[-.22,0],[.22,0],[0,-.22],[0,.22]]){
  const p=point.clone();p.x+=dx;p.z+=dz;p.y=phys.surface(p.x,p.y,p.z);
  const loc=world.saveableLanding(p,yaw),rest=loc&&world.restore(loc);
  const stood=phys.canStand(p),wet=!!pool(p),id=world.identify(p),layer=world.layer(p);
  const eligible=!!loc&&!!rest;
  if(eligible)assert(stood&&!wet&&loc.region===refused.region&&loc.layer===refused.layer);
  neighboring.push({p:p.toArray(),id,layer,wet,stood,eligible,restore:rest?.toArray()??null});
 }
 const retained=neighboring.find(q=>q.eligible);
 assert(retained,"no safely restorable neighbor: "+JSON.stringify(neighboring));
 const anchor=world.saveableLanding(new T.Vector3(...retained.p),yaw);
 const seed=migrate({open:[0,6],found:[]});seed.position=anchor;
 const m=new Mem();for(const [k,value] of [[SLOT,JSON.stringify(seed)],[OLD,'{"open":[0,6],"found":[]}'],
 [ORIGINAL,"preserve-pre2"],[RESTORE,"preserve-restore"],["windstars.wayfinding.1",'{"target":null,"signs":true}'],
 ["windstars.u01-g-copy-v2."+SLOT,"preserve-old-candidate"]])m.setItem(k,value);
 const old=[...m.data],copy=prepareV2Copy(m,origin);
 copy.confirm(true,[],anchor);assert(copyPrefix==="windstars.u01-g-ravine-save-copy-v2.");
 const proposed=world.saveableLanding(point,yaw);if(proposed)copy.book.data.position=proposed;
 copy.book.data.visits.push("synthetic-retained-progress");assert(copy.book.persist());
 assert.deepEqual([...m.data].slice(0,old.length),old);
 const saved=JSON.parse(m.getItem(copyPrefix+SLOT));
 assert.deepEqual(saved.position,anchor);
 assert(saved.visits.includes("synthetic-retained-progress"));
 assert(world.restore(saved.position));
 const bad={...anchor,region:"windstars.base.site.meadow"};
 assert.equal(world.restore(bad),null);
 assert.equal(world.restore({...refused,layer:"L-2"}),null);
 const surfaceOk=world.saveableLanding(new T.Vector3(point.x,sy,point.z),yaw);
 assert(surfaceOk);
 const blocked=new T.Vector3(...retained.p);
 phys.box(blocked.x,blocked.y+.88,blocked.z,.40,1.4,.40);phys.world.updateSceneQueries();
 assert.equal(world.saveableLanding(blocked,yaw),null);
 const report={schema:"windstars.u01.ravine-save-native/1",status:"PASS_NATIVE_DRY_ANCHOR_GUARD",
  frozenWeb,derivative:source.result,field:hash(read(field)),hostHold:hash(read(failed)),
  unchangedAuthoredPayloadFiles:staticOnly(before).length,
  exact:{p:point.toArray(),layer:world.layer(point),region:world.identify(point),nativeSupportY:sy,
   supportGapM:error,maximumSupportGapM:.42,contacts,water:false,restored:false,newAnchorAdmitted:false},
  neighbors:neighboring,tests:["exact prior HOLD still refused by original restore","same-world native supported anchors accepted",
   "wrong region refused","wrong layer refused","real blocker refused","copies preserve latest proved anchor while writing progress"],
  storage:{priorKeysUnchanged:old.length,newSlot:copyPrefix+SLOT},
  webTouch:"NOT RUN",android:"NOT RUN",public:"HOLD"};
 write(out,JSON.stringify(report,null,2)+"\n",{flag:"wx"});console.log(report);
}finally{await v.close();}
