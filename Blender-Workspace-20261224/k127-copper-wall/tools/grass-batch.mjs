// Native G04 forest_trail and native object tools, with a separate E10-B
// developer-only tray. Never send candidate placements to a game exporter.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {lookup} from './grass-register.mjs';

const env=process.env,job=resolve(env.WS_GRASS),root=resolve(env.WS_FOUR);
const lib=createRequire(join(root,'package.json'));
const {createServer}=await import(pathToFileURL(lib.resolve('vite')));
const entry=process.argv[2],mode=process.argv[3];
assert(['brook','glade'].includes(entry) && ['build','audit'].includes(mode));
const out=join(job,entry);
const read=f=>JSON.parse(readFileSync(f));
const hash=b=>createHash('sha256').update(b).digest('hex');
const digest=d=>hash(JSON.stringify(d));
const save=(path,data)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const recipe=read(join(job,'review-inputs.json'));
assert.equal(recipe.schema,'windstars.grass-review.1');
assert.equal(recipe.template,'forest_trail');
const binding=read(join(job,'registered.json'));
const reg=entry==='brook'?'registry':'independent-registry';
const indexHash=entry==='brook'?binding.indexSHA256:binding.independentIndexSHA256;
const base=join(job,reg);
assert.equal(hash(readFileSync(join(base,'index.json'))),indexHash);
const candidate=lookup(base,recipe.id);
assert.deepEqual(candidate,binding.candidate);
assert.equal(recipe.fingerprint,candidate.fingerprint);
assert.equal(recipe.geometrySHA256,candidate.geometry);
assert.equal(recipe.runtimeApproved,false);
const parameter=recipe.variants.find(v=>v.name===entry);
assert(parameter);
const {seed,count,scale}=parameter;
assert(Number.isInteger(seed)&&seed>=1&&seed<0x7fffffff&&Number.isInteger(count)&&count>=2&&count<=7);
assert(Number.isFinite(scale)&&scale>=.45&&scale<=.77);
const glb=join(out,'from-e10b.glb');
const receipt=join(out,'native-export.json');
if(mode==='build'&&!existsSync(out)){
  mkdirSync(out,{mode:0o700});
  const raw=execFileSync(env.PYTHON||'python3',['-B',join(env.WS_E10,'tools/e10b-glb.py'),base,candidate.id,glb],
   {cwd:out,timeout:45000,encoding:'utf8'});
  save(receipt,JSON.parse(raw));
}
const exported=read(receipt);
assert.equal(exported.id,candidate.id);
assert.equal(exported.geometrySha256,candidate.geometry);
assert.equal(exported.sha256,hash(readFileSync(glb)));
assert.equal(exported.runtimeApproved,false);
assert.equal(exported.usage,'development only');
// Split this particular exported tuft into actual connected blade islands.
// Evaluate roots on the game's triangulated surface, never on an AABB.
function bladeIslands(bytes){
  assert.equal(bytes.readUInt32LE(0),0x46546c67);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const end=20+bytes.readUInt32LE(12),data=JSON.parse(bytes.subarray(20,end));
  assert.equal(data.nodes.length,1);assert.equal(data.nodes[0].mesh,0);
  assert(['matrix','translation','rotation','scale'].every(k=>!(k in data.nodes[0])));
  const p=data.meshes[0].primitives[0],v=data.accessors[p.attributes.POSITION],i=data.accessors[p.indices];
  assert(v.componentType===5126&&i.componentType===5123&&v.count===153&&i.count===465);
  const start=a=>{
    const view=data.bufferViews[a.bufferView];
    assert(!view.byteStride&&view.buffer===0);
    return end+8+(view.byteOffset||0)+(a.byteOffset||0);
  };
  const a=start(v),b=start(i);
  const points=Array.from({length:v.count},(_,k)=>[0,1,2].map(j=>bytes.readFloatLE(a+12*k+4*j)));
  const parent=points.map((_,j)=>j);
  const head=j=>parent[j]===j?j:(parent[j]=head(parent[j]));
  for(let k=0;k<i.count;k+=3){
    const q=[0,1,2].map(j=>bytes.readUInt16LE(b+2*(k+j)));
    for(const j of q){assert(j<points.length);parent[head(j)]=head(q[0]);}
  }
  const islands=new Map();
  for(let j=0;j<parent.length;j++){
    const id=head(j);
    if(!islands.has(id))islands.set(id,[]);
    islands.get(id).push(points[j]);
  }
  assert.equal(islands.size,9);
  return [...islands.values()].map(list=>list.filter(p=>p[1]<.05));
}
const roots=bladeIslands(readFileSync(glb));
assert(roots.every(g=>g.length>=2));
function seating(t,x,z,s,angle){
   const th=angle*Math.PI/180,c=Math.cos(th),a=Math.sin(th);
   const delta=roots.map(g=>Math.min(...g.map(([u,v,w])=>{
      return t.y(x,z)+s*v-t.y(x+s*(u*c+w*a),z+s*(w*c-u*a));
   })));
   const inset=Math.ceil(1000*Math.max(0,Math.max(...delta)+.002))/1000;
   if(inset>.046||Math.min(...delta)-inset<-.075)return;
   return {inset,below:inset-Math.min(...delta),nearest:inset-Math.max(...delta)};
}

const current=read(join(root,'studio/examples/g04-host-recipes.json')).find(q=>q.template===recipe.template);
assert(current&&current.layer==='L0');
const spec={...current,seed};
const blank=()=>({schema:2,world:'windstars',areas:[],prefabs:[]});
const server=await createServer({root,configFile:false,envFile:false,publicDir:false,
  cacheDir:join(job,'cache','vite-'+entry),appType:'custom',logLevel:'error',
  server:{middlewareMode:true,ws:false,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true,include:[]},
  resolve:{alias:{'@dimforge/rapier3d-compat':join(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')}},
  define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const load=entry=>server.ssrLoadModule(entry);
 const {applySceneBatch}=await load('/studio/forge/scenes.ts');
 const {compiler,layout,assertReady}=await load('/studio/forge/compile.ts');
 const {assetById,requireApproved}=await load('/src/resources/registry.ts');
 const {makePrefab,placePrefab}=await load('/studio/forge/objects.ts');
 const {clearance}=await load('/studio/forge/scatter.ts');
 const {waters}=await load('/src/cartography/water/map.ts');
 const {paints}=await load('/src/cartography/region.ts');
 const {mm}=await load('/studio/forge/terrain.ts');
 const parent=assetById(binding.baseline.id);
 assert(parent&&!parent.approved&&parent.triangles===155);
 assert.equal(assetById(candidate.id),undefined);
 assert.throws(()=>requireApproved(candidate.id),/素材未审核/);
 assert.throws(()=>applySceneBatch(blank(),{...spec,assetMix:{...spec.assetMix,ground:[candidate.id]}}),/未登记模型/);
 const draft=applySceneBatch(blank(),spec);
 assert.equal(draft.held.length,0);
 const host=draft.project;
 const before=digest(host);
 const built=compiler()(host);
 assertReady(built);
 assert(!built.districts.some(d=>d.features.some(f=>f.model===candidate.id)));
 const {terrain:t,district:d}=built.results[0];
 assert.equal(d.id,spec.prefix);
 const geometryBase=digest(built.districts);
 const [x0,,z0]=spec.center;
 const slots=d.features.filter(f=>f.kind==='model'&&f.id.startsWith(spec.prefix+'-ground-'));
 assert(slots.length>=2);
 // A separate in-memory review tray uses the editor's actual makePrefab and
 // placePrefab APIs. Production scene selection is proved closed above and below.
 const display=structuredClone(host);
 const area=display.areas[0];
 const token={id:'review-source',title:'风梢草 · 技术候选',model:candidate.id,scale:1,yaw:0,solid:false,at:[0,0,0,'L0']};
 const prefab=makePrefab(display,[token],'风梢 · 仅送审');
 const order=slots.slice().sort((a,b)=>digest([seed,a.id]).localeCompare(digest([seed,b.id])));
 // If a neighboring ground feature lies on steep banks, also search actual
 // metre cells in the G04 survey. Keep every distance and root-depth limit.
 const [left,top,right,bottom]=t.field.bounds;
 const cells=[];
 for(let z=top+2;z<=bottom-2;z++)for(let x=left+2;x<=right-2;x++){
   if(t.material(x,z)==='grass'&&t.grade(x,z)<=.24){
     const tag=digest([seed,x,z]).slice(0,12);
     cells.push({id:'survey-'+tag,points:[[x,t.y(x,z),z,'L0']],bed:true});
   }
 }
 order.push(...cells.sort((a,b)=>a.id.localeCompare(b.id)));
 const bank=read(join(base,'index.json')).rows.find(r=>r.id===candidate.id);
 assert.equal(bank.runtimeApproved,false);
 const bound=Math.hypot(...[0,2].map(k=>Math.max(Math.abs(bank.bounds.min[k]),Math.abs(bank.bounds.max[k]))));
 const roll=(n,j)=>Number.parseInt(digest([candidate.id,seed,n,j]).slice(0,8),16)/0x100000000;
 let plan=null,maxPlaced=0;
 const reasons={};const reject=v=>{reasons[v]=(reasons[v]||0)+1;};let gradeMin=Infinity;
 // Evaluate original survey heights and keep-outs, including other registered
 // features. Do not substitute or delete any of the original G04 objects.
 for(const anchor of order){
   const [ax,,az]=anchor.points[0];
   for(let j=0;j<(anchor.bed?2:30)&&!plan;j++){
     const angle=Math.PI*2*roll(anchor.id,j);
     const X=ax+(anchor.bed?0:Math.cos(angle)*3.3),Z=az+(anchor.bed?0:Math.sin(angle)*3.3);
     const trial=[];
     for(let k=0;k<(anchor.bed?350:96)&&trial.length<count;k++){
       const a=roll(anchor.id+'-'+j,k)*Math.PI*2,dist=Math.sqrt(roll(j+'-r',k))*(anchor.bed?2.75:1.85);
       const x=mm(X+Math.sin(a)*dist),z=mm(Z+Math.cos(a)*dist);
       const y=t.y(x,z);
       const s=mm(scale*(.86+.22*roll('s',k))),r=bound*s;
       const at=[x,mm(y),z,'L0'];
       if(!t.inside(x,z,2)){reject('boundary');continue;}
       const grade=t.grade(x,z);
       gradeMin=Math.min(gradeMin,grade);
       if(t.material(x,z)!=='grass'){reject(t.material(x,z));continue;}
       if(grade>Math.min(.24,spec.terrainRelief.maxSlope)){reject('grade');continue;}
       if(clearance(at,r+spec.roadClearance.margin,d.features,d.ways)){reject('local');continue;}
       if(clearance(at,r+.12,layout.features,[])){reject('world');continue;}
       if(waters.sample({x,y,z},0,.02)||Math.hypot(x-x0,z-z0)<3){reject('wetStart');continue;}
       if(trial.some(p=>Math.hypot(x-p.at[0],z-p.at[2])<r+p.radius+.095)){reject('self');continue;}
       const yaw=mm(360*roll('facing',k)-180),contact=seating(t,x,z,s,yaw);
       if(!contact){reject('blade');continue;}
       trial.push({at,scale:s,radius:r,angle:yaw,contact});
     }
     maxPlaced=Math.max(maxPlaced,trial.length);
     if(trial.length===count)plan={anchor:anchor.id,trial};
   }
   if(plan)break;
 }
 if(!plan)console.log('PLACEMENT',JSON.stringify({reasons,maxPlaced,gradeMin,slots:slots.length,eligibleCells:cells.length}));
 assert(plan,'No reference bed within the measured constraints');
 const placed=plan.trial.map(v=>{
    const [o]=placePrefab(area,prefab,v.at,{scale:v.scale,angle:v.angle,ground:true,dy:-v.contact.inset},t.y);
    assert(o.model===candidate.id&&o.solid===false&&o.scale===v.scale);
    assert(Math.abs(t.y(o.at[0],o.at[2])-o.at[1]-v.contact.inset)<=.000501);
    return o;
 });
 assert.equal(new Set(placed.map(o=>o.id)).size,count);
 assert.deepEqual(area.objects.slice(-count),placed);
 assert.throws(()=>compiler()(display),/素材未审核/);
 assert.equal(digest(host),before);
 assert.equal(digest(built.districts),geometryBase);
 const xs=placed.map(p=>p.at[0]),zs=placed.map(p=>p.at[2]);
 const x1=Math.floor(Math.min(...xs))-1,z1=Math.floor(Math.min(...zs))-1;
 const x2=Math.ceil(Math.max(...xs))+1,z2=Math.ceil(Math.max(...zs))+1;
 const rows=[];
 for(let z=z1;z<=z2;z++)for(let x=x1;x<=x2;x++){
   assert(t.inside(x,z));
   rows.push([x,t.y(x,z),z,paints[t.material(x,z)]]);
 }
 const record={schema:'windstars.grass-display.1',technicalOnly:true,gameExport:false,
   source:binding.candidate.id,fingerprint:candidate.fingerprint,modelSHA256:exported.sha256,
   geometrySHA256:exported.geometrySha256,hostSeed:seed,hostHash:before,districtHash:geometryBase,
   guide:plan.anchor,entry,prefab:prefab.id,placements:placed,rootContact:plan.trial.map(q=>q.contact),reference:{nx:x2-x1+1,nz:z2-z1+1,rows},
   studioApproval:'HOLD',productionRegistryBlocked:true,unmodifiedNativeProject:true};
 const check=join(out,'review-only.json');
 if(mode==='build'&&!existsSync(check))save(check,record);else assert.deepEqual(record,read(check));
 assert.equal(hash(readFileSync(join(base,'index.json'))),indexHash);
 console.log('FORGE',entry,mode,count,'PASS',digest(record),mode==='audit'?'independent rebuild':'new');
}finally{
 await server.close();
}
