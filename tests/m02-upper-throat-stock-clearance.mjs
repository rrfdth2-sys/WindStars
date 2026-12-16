import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {createServer} from "vite";

const digest=b=>createHash("sha256").update(b).digest("hex");
const src="studio/examples/m02/jade-return-upper-throat.candidate.json";
const fixed="studio/examples/m02/meadow-jade-lift.geometry.json";
const candidate=JSON.parse(read(src)), old=JSON.parse(read(fixed));
assert.equal(digest(read(fixed)),candidate.sources.lift);
assert.equal(candidate.turn.gaugeM,1.06);
assert.deepEqual(candidate.turn.authority.routeConnections,[]);
assert.equal(candidate.turn.authority.allowNewRoute,false);

const require=createRequire(import.meta.url);
const es=join(dirname(require.resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]},resolve:{alias:{"@dimforge/rapier3d-compat":es}}});
try {
 const {default:R}=await vite.ssrLoadModule("@dimforge/rapier3d-compat"),T=await vite.ssrLoadModule("three");
 const {mountRailTrack}=await vite.ssrLoadModule("/src/cartography/rail-fixed-track.ts");
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
 await R.init();
 const world=new R.World({x:0,y:-9.81,z:0}), stock=new Map(), additions=[];
 const track=(raw,id,head)=>{
   const path=compileFixedRailLane("main",raw,.16,6,0);
   mountRailTrack({schema:"windstars.rail.gameplay.v1",id,gaugeM:1.06,maxGrade:.16,routes:{main:path,siding:path},
     homeM:0,switchM:path.lengthM},[],()=>false,true,null,p=>{
     if(p.kind==="steel"&&Math.abs(p.size[1]-.032)<1e-6)head(p);
   },new T.Group());
   return path;
 };
 const shape=p=>new R.Cuboid(...p.size.map(x=>x*.5));
 track(old.upper.edges,"stock",p=>{
   const c=world.createCollider(R.ColliderDesc.cuboid(...p.size.map(x=>x*.5))
     .setTranslation(p.position.x,p.position.y,p.position.z).setRotation(p.rotation));
   stock.set(c.handle,p);
 });
 const lane=track([{id:candidate.turn.branchId,points:candidate.turn.branchPoints}],"extra",p=>additions.push(p));
 assert(Math.abs(lane.lengthM-candidate.turn.lengthM)<1e-5);
 world.updateSceneQueries();
 const contains=(probe,p)=>{let hits=[];
   world.intersectionsWithShape(probe,p.rotation,shape(p),c=>{hits.push(stock.get(c.handle));return true;});
   return hits;
 };
 const initial=additions.filter(p=>p.position.z<171), later=additions.filter(p=>p.position.z>178.7);
 const collisions=additions.flatMap(p=>contains(p.position,p).map(q=>({
   existing:q.id, branch:p.id, candidateRailHead:p.position.toArray(),existingRailHead:q.position.toArray()})));
 const throat=initial.filter(p=>contains(p.position,p).length).length;
 const frog=collisions.filter(h=>h.existing==="m02.meadow-jade.upper.17"&&h.candidateRailHead[2]>174.7&&h.candidateRailHead[2]<175.6);
 assert(throat>0,"shared incoming rail must not be mounted twice");
 assert(frog.length>0,"fixed-rail overlap in the real frog zone must reject additive installation");
 assert(later.length>0&&later.every(p=>contains(p.position,p).length===0),"well-separated control segment");
 assert(additions.every(p=>contains(p.position.clone().add(new T.Vector3(0,.3,0)),p).length===0),"vertical-gap control");
 console.log(JSON.stringify({result:"PASS native static negative; live switch and construction HOLD",candidateSha256:digest(read(src)),
   oldRailSha256:digest(read(fixed)),stockSegments:stock.size,branchSegments:additions.length,sharedDuplicatedSegments:throat,
   wingFrogCollisions:frog,collisionPairs:collisions.length,separatedControlSegments:later.length,shiftControlM:.3,host:"NOT RUN"},null,2));
} finally {await vite.close();}
