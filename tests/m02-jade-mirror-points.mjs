// L1 switch geometry and lock observation only; no vehicle traffic grant.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import * as T from 'three';
const [field,closed]=process.argv.slice(2),file=n=>'studio/examples/m02/'+n+'.json';
const hex=data=>createHash('sha256').update(data).digest('hex');
const sha=p=>hex(read(p)),J=p=>JSON.parse(read(p));
const config=file('jade-mirror-intertie.candidate'),plan=J(config);
const files={field,ring:closed,lake:file('mirror-lake.route'),earth:file('mirror-lake.earthwork'),lowLakeExtension:file('mirror-east-world-trunk-02-shore-span.candidate')};
assert.deepEqual(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)])),plan.sources);
assert.equal(sha('src/world/plots.json'),'668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe');
assert.equal(plan.scope,'ISOLATED_CONSTRUCTION');assert.equal(plan.autoAdmit,false);
const D=J(field),src=J(closed),m=J(files.lake),earth=J(files.earth),plots=J("src/world/plots.json");
const payload=JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start});
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>payload};
const engine=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const app=await createServer({configFile:false,resolve:{alias:{'@dimforge/rapier3d-compat':engine}},
 logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const load=p=>app.ssrLoadModule('/src/cartography/'+p+'.ts');
 const {height,path,reserved}=await app.ssrLoadModule('/src/land.ts'),{withinWorld}=await load('active');
 const {waters}=await load("water/map"),{compileFixedRailLane}=await load("rail-line");
 const {compileIntertie,buildIntertie}=await app.ssrLoadModule('/studio/forge/m02-intertie.ts');
 const {railFrame}=await load("rail-volume");
 const run=m.map.runs.find(r=>r.id===plan.start.runId),stage=src.sections.find(s=>s.id===plan.end.sectionId);
 const fixed=edges=>compileFixedRailLane("main",edges,.16,6,0);
 const lake=fixed(run.edges),west=fixed(stage.edges);
 assert.equal(run.gaugeM,1.06);assert.equal(src.geoLengthM,482.18048337040034);
 const voxel=new Map(),ground=(x,z)=>{
   const k=x+100000*z;
   if(!voxel.has(k))voxel.set(k,height(x,z));
   return voxel.get(k);
 };
 function face(x,z){
  const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;
  return i+j<1?(1-i-j)*ground(a,b)+i*ground(a+1,b)+j*ground(a,b+1):
   (i+j-1)*ground(a+1,b+1)+(1-i)*ground(a,b+1)+(1-j)*ground(a+1,b);
 }
 const trees=plots.plants.filter(([x,z])=>x>30&&x<120&&z>-75&&z<200);
 const stones=plots.stones.filter(([x,z])=>x>30&&x<120&&z>-75&&z<200);
 const objects=[...trees.map(([x,z,r])=>[x,z,.34*r,0,5*r]),...stones.filter(v=>v[2]>.9).map(([x,z,r])=>[x,z,r*.8,-1,r*.78])];
 const site=(x,z)=>{
  const groundM=face(x,z),wet=waters.surface(x,z,groundM);
  return {groundM,waterM:wet?.surfaceY??null,roadM:path(x,z),protected:!withinWorld(x,z)||reserved(x,z,.18),
   occupied:objects.some(([a,b,r])=>(a-x)**2+(b-z)**2<(r+.33)**2)};
 };
 const works=buildIntertie(plan,lake,west,site),{lane,geometry}=works;
 const summary={config:sha(config),generatedSHA:hex(JSON.stringify(geometry)),m:lane.lengthM,
  grade:Math.max(...lane.edges.map(e=>e.grade)),minRadiusM:Math.min(...lane.edges.map(e=>e.radius??Infinity)),
  fit:works.fits,piers:works.seats.length,bridges:works.spans.filter(s=>s.type!=="short"),survey:works.stats,
  parts:geometry.length,triangles:geometry.reduce((n,p)=>n+p.indices.length/3,0)};
const {compileIntertieAlignment}=await app.ssrLoadModule('/studio/forge/m02-intertie-alignment.ts');
const c=J(file('jade-west-return.geometry')),extension=c.map; extension.runs[0].edges=extension.runs[0].edges.reverse().map(e=>({...e,points:e.points.reverse()})); extension.stops=extension.stops.map(s=>({...s,sM:c.measurements.lengthM-s.sM}));
const o=compileIntertieAlignment(plan,m.map,extension,src.sections.map(q=>({owner:q.id,run:q})),plan.end.sectionId);
 const {surveyRailRegion}=await load("rail-region"),survey=await surveyRailRegion(o.spec,"world");
 assert.equal(survey.fingerprint,"350006c2ccf52e8cda2016ddd7a9a9149b205560fdeed1d25d53aebade3212c2");
 const R=(await app.ssrLoadModule(engine)).default;await R.init();
 const {mountIntertiePoints}=await load("m02-intertie-switch");
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene();
 const inter=mountIntertiePoints(scene,world,lane,geometry,plan.id);
 const witness=world.createCollider(R.ColliderDesc.cuboid(1.70,1.10,1.145).setTranslation(...o.measuredRoute.at(3.6).position));
 const at=i=>railFrame(lane.at(i));
 const add=(s)=>world.createCollider(R.ColliderDesc.cuboid(1.70,1.1,1.145).setTranslation(...at(s).p.toArray()));
 const actors=[witness],conflicts=[add(1.2),add(lane.lengthM-1.2)];
 world.updateSceneQueries();
 assert(!inter.request(true,actors,false));assert(!inter.request(true,[],true));
 for(const q of conflicts)assert(!inter.request(true,actors.concat(q),true));
 for(const q of conflicts)world.removeCollider(q,false);
 const cycles=[];
 for(const open of [true,false,true,false,true]){
  assert(inter.request(open,actors,true));
  assert(!inter.request(!open,actors,true));
  const steps={};
  for(let n=0;n<260;n++){
   const before=inter.view();steps[before.phase]=(steps[before.phase]??0)+1;
   if(before.phase===(open?"open":"closed"))break;
   assert(!before.ready&&before.phase!=="fault",JSON.stringify({n,before}));
   inter.tick(1/60,actors,true);world.step();
  }
  const after=inter.view();
  assert.equal(after.ready,open);
  assert(after.readings.every(q=>q.ready&&q.steel===open));
  cycles.push(steps);
 }
 const negatives=[];
 for(const d of inter.points){
   for(const x of [d.pin,...d.heads]){
     x.setEnabled(false);world.updateSceneQueries();assert(!inter.view().ready);negatives.push(d.id+(x===d.pin?"/pin":"/head"));
     x.setEnabled(true);world.updateSceneQueries();assert(inter.view().ready);
   }
 }
 const sealed=inter.view();assert(inter.request(false,actors,true));inter.tick(1/60,actors,false);assert.equal(inter.view().phase,"fault");
 negatives.push("drive during throw");
 console.log(JSON.stringify({scope:"L1 native, two movable turnouts; not combined traffic",route:survey.fingerprint,source:sha(config),
   sM:[o.northM,o.hollowM,o.jadeM],stations:o.spec.stops,chainM:o.spec.stops[1].sM-o.spec.stops[0].sM,
   bladeLengthM:inter.heelM,cycles,sealed,occupied:2,negatives,android:"NOT RUN"},null,2));
 world.free();
}finally{await app.close()}
