// Native M02 station construction and M03 walking evidence, all in a
// fresh Node process. Keep the visual terrain and physical surface separate.
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {T,V,lib,read,digest,checkedText,segment,original,web,m3,k,pins,cart,forge,modules} from './east-context.mjs';

function walkWitness(){
 const lines=p=>gunzipSync(readFileSync(p),{maxOutputLength:10000000}).toString().trim().split('\n');
 const frames=Object.keys(pins.transfer).flatMap(n=>lines(join(k,n)).map(x=>JSON.parse(x)));
 const leg=(a,b)=>frames.filter(f=>f.doc===2&&f.n>=a&&f.n<=b).map(f=>{
   assert(f.ground&&!f.busy&&f.cap);return {n:f.n,p:f.p,guide:f.guide};
 });
 const transfer=leg(5327,6803),second=leg(36055,37405);
 assert.equal(transfer[0].n,5327);assert.equal(transfer.at(-1).n,6803);
 const hud=lines(join(m3,'hud.csv.gz')).slice(1).map(row=>row.split(',')).filter(row=>+row[0]>=1000&&+row[0]<=1740).map(row=>{
   assert(row.slice(5,10).join('')==='10001','M03 route out of walking mode');
   return {n:+row[0],p:row.slice(1,4).map(Number)};
 });
 const marks=readFileSync(join(m3,'waypoints.csv'),'utf8').trim().split('\n').slice(1).map(row=>{
   const [run,n,name,x,y,z]=row.split(',');return {run,n:+n,name,p:[+x,+y,+z]};
 });
 const source=checkedText('src/preview/m04-tour/guide.ts');
 assert(source.includes('松岭南站 · 东坡绕行'));
 const home=[...segment(source,'const home:readonly','const apron=').matchAll(/\[\[(-?[\d.]+),(-?[\d.]+)\],([\d.]+),"([^"]+)"\]/g)].map(row=>({p:[+row[1],+row[3],+row[2]],cue:row[4]}));
 assert.equal(home.length,22);
 const nodes=['clear-rise','outer-bend','north-turn'].map((id,i)=>{
   const stock=marks.find(x=>x.run==='stock'&&x.name===id),goal=home[10+i];
   const guided=marks.find(x=>x.run==='hud'&&x.name===goal.cue);
   assert(stock&&guided&&new V(...stock.p).distanceTo(new V(...goal.p))<.01);
   const turn=hud.find(f=>f.n===guided.n);
   assert(turn&&new V(...turn.p).distanceTo(new V(...guided.p))<.00001);
   const closest=transfer.reduce((a,b)=>new V(...a.p).distanceTo(new V(...goal.p))<new V(...b.p).distanceTo(new V(...goal.p))?a:b);
   assert(new V(...closest.p).distanceTo(new V(...goal.p))<.16);
   return {id,...goal,stock,turn,closest};
 });
 const guides=transfer.map(q=>q.guide);
 assert(guides.some(g=>g.includes(nodes[1].cue))&&guides.some(g=>g.includes(nodes[2].cue)));
 for(const leg of [transfer,second,hud]){
   assert(leg.length>200);
   for(let i=1;i<leg.length;i++){
      const a=leg[i-1],b=leg[i];
      assert(b.n>=a.n&&b.n-a.n<=6&&new V(...a.p).distanceTo(new V(...b.p))<1);
   }
 }
 return {nodes,transfer,second,hud,home:home.slice(8,16),fingerprint:digest([nodes,transfer,second,hud,home])};
}
export async function native(callback){
 const witness=walkWitness();
 return modules(async(load,R)=>{
   const {Physics,initPhysics}=await load('src/physics');
   const land=await load('src/land'),{waters}=await cart(load,'water/map'),{withinWorld}=await cart(load,'active');
   const {buildTransferSite}=await forge(load,'m02-transfer-site'),{forgeTransferCivils}=await forge(load,'m02-transfer-civils');
   const {privateTransferGround}=await cart(load,'m02-transfer-ground');
   const {buildShaftLeads}=await forge(load,'m02-shaft-leads');
   const recipe=original('ridge-transfer.candidate'),link=original('ridge-tide-link.recipe'),silver=original('silver-ridge.route'),tide=original('tide-ledge.route');
   const pair=buildShaftLeads(tide.map.runs[0],silver.map.runs[0],link);
   assert.deepEqual(pair.map,original('ridge-tide-link.candidate').map);
   const donor=pair.map.runs.find(q=>q.id===recipe.source.mineLead);
   const host=checkedText('src/cartography/m02-unified-yard.local.ts');
   const topology=host.match(/const topology="([0-9a-f]{64})"/)[1];
   assert(host.includes('银岭换乘站')&&host.includes('if(delta!==165)'));
   const site=buildTransferSite(recipe,donor,topology);
   const ret=read(join(web,'v01f/return-closed.json')),shaft=read(join(web,'v01f/ridge-tide-site.json')).site;
   const cuts=ret.cuts.flatMap(g=>g.cuts.map(({cell,triangleIndex})=>[...cell,triangleIndex]));
   const all=[...cuts,...shaft.halves];
   assert.equal(all.length,529);assert.equal(shaft.ground.length,137);
   const protectedVertices=new Set(all.flatMap(([x,z])=>[x+','+z,(x+1)+','+z,x+','+(z+1),(x+1)+','+(z+1)]));
   for(const [x,z] of shaft.ground)protectedVertices.add(x+','+z);
   const guard=(x,z)=>protectedVertices.has(x+','+z)||!withinWorld(x,z)||land.reserved(x,z,.15)||land.path(x,z)<3.2||!!waters.surface(x,z,10.35);
   const {mountM02Landscape}=await cart(load,'m02-dual-entry');
   let works,changed=0;
   await mountM02Landscape(retained=>{
     works=forgeTransferCivils(site,recipe,retained,guard);
     const patched=privateTransferGround(works,guard)(retained);
     const {a,b,c,d}=works.bounds;
     for(let x=a;x<=b;x++)for(let z=c;z<=d;z++)if(Math.abs(retained(x,z)-patched(x,z))>1e-7){assert(!guard(x,z));changed++;}
     assert.equal(changed,165);
     return patched;
   });
   assert(all.every(([x,z,t])=>land.localOpenTriangle(x,z,t)));
   assert(shaft.ground.every(([x,z,,y])=>Math.abs(y-land.height(x,z))<1e-8));
   await initPhysics();
   const phys=new Physics(),scene=new T.Scene(),world=phys.world,scenery=new T.Scene();
   try{
     land.terrain(scene)(2);land.beginLandmarks();
     const tiles=scene.children.filter(x=>x.isLOD).map(x=>x.levels[0].object);
     assert.equal(tiles.length,100);
     const {GLTFLoader}=await import(pathToFileURL(lib.resolve('three/addons/loaders/GLTFLoader.js')));
     const buf=readFileSync(join(web,'scenery.glb'));
     const gltf=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
     assert.equal(gltf.scene.children.length,15);
     const nature=await load('src/nature');
     const populate=await load('src/world/scenery');
     populate.scenery(scenery,phys,gltf.scene);
     const {mountIsolatedTransfer}=await cart(load,'m02-transfer-native-fixture');
     const rig=mountIsolatedTransfer(scene,world,site,recipe,works,undefined,true,true,true,false,true);
     assert(!rig.soil&&!rig.points.donor&&rig.receiverBuffer?.isEnabled()&&!rig.receiverBuffer?.isSensor());
     const terrainRef=witness.nodes[0].p;
     phys.stream(new V(...terrainRef),new V(...witness.nodes[1].p));
     world.updateSceneQueries();scene.updateMatrixWorld(true);scenery.updateMatrixWorld(true);
     const before=world.colliders.len();
     console.log('native field',changed,works.solids.length,nature.blockers.length,before,tiles.length,scenery.children.length);
     const result=await callback({witness,phys,site,world,recipe,link,works,rig,R,scene,tiles,land,waters,scenery,guard,blockers:nature.blockers,
       pair,silver,load,source:{four:pins.four,measuredWalkSHA256:witness.fingerprint,siteSHA256:digest(site.map),shaftSHA256:digest(pair.map),
         originalGroundChanges:changed,originalOpenCells:all.length,existingCivilSolids:works.solids.length,originalSceneryBlockers:nature.blockers.length,
         surveyedDeckSHA256:digest(site.deck),approachSHA256:digest(works.approach),originalColliders:before}});
     assert.equal(before,world.colliders.len());assert(rig.receiverBuffer.isEnabled()&&!rig.receiverBuffer.isSensor());
     return result;
   }finally{world.free();}
 });
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 await native(ctx=>{
    console.log('approach',JSON.stringify(ctx.works.approach));
    for(const t of ctx.witness.nodes)console.log(t.id,t.closest.n,t.closest.p,ctx.land.height(t.p[0],t.p[2]));
    console.log('evidence',ctx.witness.fingerprint);
 });
}
