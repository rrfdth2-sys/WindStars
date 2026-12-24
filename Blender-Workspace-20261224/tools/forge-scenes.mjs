// Native Forge schema 2 projects. Change only the explicitly listed template fields.
// The game continues to own terrain, geology, supports and collision.
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {freemem} from 'node:os';
import assert from 'node:assert/strict';
import {base,source,work,verify,save,json,hash,sha,glb,encode} from './prepare.mjs';
import {example,withForge,dist} from './forge-host.mjs';
import {trial} from './forge-physics.mjs';
import {T,loadAsset,inspectObject} from './three-loader.mjs';
import {installTap} from './runtime-tap.mjs';

const stamp=x=>hash(Buffer.from(JSON.stringify(x))),readRows=p=>readFileSync(p,'utf8').trim().split('\n').map(s=>JSON.parse(s));
const id=/^[a-z][a-z0-9-]{1,34}$/;
const raw=json(example),area=raw.areas[0],pivot=json(dist)[0];
const config=process.argv[2]||'scene-recipes';
assert(id.test(config));
const jobs=json(join(work,'tools',config+'.json'));
const pack=join(work,'exports','E09.game-candidate.glb');
assert.equal(sha(pack),json(join(work,'checks','forge-physics.json')).pack.candidate);
const inventory=verify();
const maxOf=k=>area.templates.find(t=>t.id==='jade-'+k).count;
function validate(o){
  assert(o.area===area.id&&o.schema===1&&id.test(o.id)&&o.jobs.length>=1&&o.jobs.length<=4);
  assert(new Set(o.jobs.map(b=>b.id)).size===o.jobs.length);
  for(const b of o.jobs){
    assert(Object.keys(b).every(k=>['id','house','pines','flowers','seed','lamp'].includes(k)));
    assert(id.test(b.id)&&['indigo','jade'].includes(b.house));
    for(const [n,limit] of [[b.pines,maxOf('pines')],[b.flowers,maxOf('bloom')],[b.seed,2147483640]])
      assert(Number.isInteger(n)&&n>0&&n<=limit);
    assert(typeof b.lamp.warm==='boolean'&&Number.isFinite(b.lamp.scale)&&b.lamp.scale>=.85&&b.lamp.scale<=1);
  }
}
validate(jobs);
const out=join(work,'forge',jobs.id);
assert(!existsSync(join(out,'studio-index.json')),'choose a new batch id, retain completed job');
const meta=join(work,'private','runtime');
const jade=readRows(join(work,'private','parts','13_Jade.jsonl'));
const materials=readRows(join(meta,'mats.jsonl'));
const nativeStats=json(join(meta,'receipt.json'));
const catalog=json(join(work,'private','catalog.json'));
const districtKeys=['field','ways','start','atmosphere'];
const models=await loadAsset(pack);
const fcolors=new Map();const reports=[];
const editObjects=['pines','bloom'];
function inside(b,p){return p[0]>=b[0]&&p[0]<=b[2]&&p[2]>=b[1]&&p[2]<=b[3];}
const coordError=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
async function compile(job){
  return withForge(async load=>{
    const forge=await load(),registry=await load('/src/resources/registry.ts');
    const {footprint,clearance}=await load('/studio/forge/scatter.ts');
    const {makePrefab}=await load('/studio/forge/objects.ts');
    const doc=structuredClone(raw);
    const select=k=>doc.areas[0].templates.find(t=>t.id==='jade-'+k);
    select('home').style=job.house;
    Object.assign(select('pines'),{count:job.pines,seed:job.seed});
    Object.assign(select('bloom'),{count:job.flowers,seed:job.seed+1});
    const built=forge.compiler()(doc);forge.assertReady(built);
    const {district,terrain,selected}=built.results[0];
    for(const k of districtKeys)assert.deepEqual(district[k],pivot[k],k);
    const fixed=d=>d.features.filter(q=>q.kind!=='model');
    assert.deepEqual(fixed(district),fixed(pivot));
    assert.deepEqual(district.structures.map(({color,...s})=>s),pivot.structures.map(({color,...s})=>s));
    const repeated=selected.filter(o=>editObjects.some(k=>o.source==='jade-'+k));
    assert.equal(repeated.length,job.pines+job.flowers);
    const prefab=makePrefab(doc,repeated,job.id);
    const parsed=forge.parseProject(JSON.parse(JSON.stringify(doc)));
    const second=forge.compiler()(parsed);forge.assertReady(second);
    assert.equal(stamp(second.districts),stamp(built.districts));
    const features=district.features.filter(f=>f.kind==='model');
    let roadTests=0;
    for(const f of features){
      const a=registry.requireApproved(f.model),r=footprint(a,f.scale??1);
      assert.equal(catalog.assets.find(x=>x.name===a.name).sourceSha256,a.sha256);
      const [x,y,z,l]=f.points[0];assert(inside(district.field.bounds,[x,y,z]));
      if(editObjects.some(k=>f.id.startsWith('jade-'+k+'-'))){
        assert.equal(l,'L0');assert(terrain.inside(x,z,r));
        const blocked=clearance(f.points[0],r,fixed(district),district.ways);
        assert(!blocked,'blocked by '+blocked+' / '+f.id);roadTests++;
      }
    }
    assert.equal(roadTests,job.pines+job.flowers);
    return {doc,district,prefab:prefab.id,roadTests,warnings:built.findings.map(t=>t.code)};
  });
}

function archive(target,tap,last,signs){
  tap.finish(last);
  const summary=tap.inventory();assert.equal(summary.textures,signs.length);
  const metaSHA256={},textureHashes=[];
  mkdirSync(join(target,'textures'),{recursive:true});
  const rows=tap.metadata('rows',0,summary.rows),mats=tap.metadata('mats',0,summary.materials);
  for(const sign of signs){
    const signRow=rows.find(r=>r.phase===sign.owner&&mats[r.materials[0]].map);
    const t=mats[signRow.materials[0]].map;
    assert(t.width===sign.width&&t.height===sign.height);
    const path=join(target,'textures',t.id+'.png');
    copyFileSync(sign.file,path);textureHashes.push([t.id,sha(path)]);
  }
  for(const [key,n] of Object.entries({meshes:summary.meshes,rows:summary.rows,mats:summary.materials,lights:summary.lights})){
    const dest=join(target,key+'.jsonl');
    writeFileSync(dest,tap.metadata(key,0,n).map(v=>JSON.stringify(v)+'\n').join(''));metaSHA256[key]=sha(dest);
  }
  const geom=join(target,'geometry.bin'),payload=tap.bytes(0,0,summary.bytes);
  const b=Buffer.from(payload.body,'base64');assert.equal(b.length,summary.bytes);writeFileSync(geom,b);
  const receipt={summary,dataSHA256:sha(geom),metaSHA256,textureHashes,source:inventory,entry:sha(example),missedTextures:[]};
  writeFileSync(join(target,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
  return receipt;
}

async function assemble(job){
  assert(freemem()>2100*1048576,'HOLD low memory');
  const {doc,district,prefab:prefabId,roadTests,warnings}=await compile(job);
  const dest=join(out,job.id);
  assert(!existsSync(join(dest,'receipt.json')),'retaining previous assembly');
  const features=district.features.filter(f=>f.kind==='model');
  const parts=[],signs=[],anchors=[];
  const report={id:job.id,parameters:job,roadTests,warnings,compiledTwice:true,fieldRoadsCavesUnchanged:true};
  await trial([district],async(load,phys)=>{
    const {prefab}=await load('/src/cartography/props.ts'),{scenery}=await load('/src/world/scenery.ts');
    const {height}=await load('/src/land.ts');
    const {timberHouse}=await load('/src/world/timber.ts');
    const {excavation}=await load('/src/cartography/excavation.ts');
    const {solidLanternProbe,mineLanternBatch}=await load('/src/cartography/miner-lanterns.ts');
    const originalScene=new T.Scene();
    const houses=district.structures.filter(s=>s.kind==='inn');
    const probe=new T.Vector3(...houses[0].at.slice(0,3));
    phys.stream(probe);phys.world.step();phys.world.updateSceneQueries();
    let groundDelta=0,loadBearing=0;
    const previewHouses=[];
    for(const s of houses){
      const origin=new T.Vector3(...s.at.slice(0,3)),palette=s.color===0x45476f?'indigo':'jade';
      assert.equal(palette,job.house);
      const houseScene=new T.Scene(),house=timberHouse(houseScene,phys,origin,palette,s.title);
      house.root.name=s.id;houseScene.updateMatrixWorld(true);
      const reference=jade.filter(r=>r.label.endsWith('.'+s.id));
      const blades=[];house.root.traverse(o=>{if(o.isMesh)blades.push(o);});
      assert.equal(blades.length,reference.length);
      const sign=blades.find(o=>o.material.map);
      const runtimeMap=reference.map(r=>materials[r.materials[0]].map).find(Boolean);
      assert(sign.material.map.image.wsCommands.some(c=>c.method==='fillText'&&c.args[0]===s.title));
      const file=join(meta,'textures',runtimeMap.id+'.png');
      assert.equal(sha(file),new Map(nativeStats.textureHashes).get(runtimeMap.id));
      signs.push({owner:s.id,file,width:runtimeMap.width,height:runtimeMap.height});
      const errors=blades.map((o,i)=>coordError(o.matrixWorld.elements,reference[i].matrix));
      const max=Math.max(...errors);
      assert(max<.0001,'timber pivots differ: '+max+' at '+errors.indexOf(max));
      const lower=new T.Box3().setFromObject(blades[0],true);
      const offsets=[];
      for(const x of [lower.min.x,origin.x,lower.max.x])for(const z of [lower.min.z,origin.z,lower.max.z]){
        const top=origin.y+2;
        const y=top-phys.ray(new T.Vector3(x,top,z),new T.Vector3(0,-1,0),5);
        groundDelta=Math.max(groundDelta,Math.abs(y-height(x,z)));
        offsets.push(height(x,z)-lower.min.y);loadBearing++;
      }
      assert(Math.min(...offsets)>=-.005,'floating foundation');
      previewHouses.push({id:s.id,parts:blades.length,maxMatrixDelta:max,deckEmbedMinM:Math.min(...offsets),deckEmbedMaxM:Math.max(...offsets)});
      parts.push([houseScene,s.id]);
    }
    assert(groundDelta<.01,'terrain ray '+groundDelta);
    report.foundation={samples:loadBearing,maxTerrainRayErrorM:groundDelta,houses:previewHouses};
    scenery(originalScene,phys,models.scene);
    const entries=[];
    originalScene.updateMatrixWorld(true);
    originalScene.traverse(o=>{
      if(!o.isInstancedMesh||!o.name.startsWith('cc0/'))return;
      for(let i=0;i<o.count;i++){
        const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);
        const color=new T.Color();if(o.instanceColor)o.getColorAt(i,color);
        entries.push({name:o.name,matrix:m.toArray(),rgb:color.toArray()});
      }
    });
    let worst=0;
    for(const f of features){
      const a=catalog.assets.find(a=>a.name===f.model);
      const o=prefab(models.scene,f);o.position.set(...f.points[0].slice(0,3));o.updateMatrixWorld(true);
      const b=inspectObject(o);
      assert.equal(b.triangles,a.triangles);
      const found=entries.filter(x=>x.name.startsWith('cc0/'+f.model+'/'+f.model+'/')&&coordError(x.matrix,o.matrixWorld.elements)<.00005);
      assert(found.length>=1,'native matrix missing '+f.id+' '+f.model);
      worst=Math.max(worst,...found.map(t=>coordError(t.matrix,o.matrixWorld.elements)));
      anchors.push({id:f.id,asset:a.id,model:f.model,matrix:o.matrixWorld.toArray(),rgb:found.find(t=>t.rgb.some(x=>x!==1))?.rgb??[1,1,1],
        scale:f.scale??1,yaw:f.yaw??0,layer:f.points[0][3],solid:f.solid??false,triangles:b.triangles,gameBounds:b.aabb});
    }
    report.registryPlacements=anchors.length;report.maxGameMatrixDelta=worst;
    report.sourceModels=new Set(anchors.map(a=>a.model)).size;
    const caves=new T.Scene();
    excavation(caves,phys);caves.updateMatrixWorld(true);
    const rock=caves.getObjectByName('network/rock');assert(rock);
    const nativeLampProof=caves.userData.m02LanternMounts[0];assert(nativeLampProof.total>0);
    const lamps=mineLanternBatch(),mounts=[];
    caves.traverse(o=>{
      if(o.name!=='glass-lens'||!o.isInstancedMesh)return;
      for(let i=0;i<o.count;i++){
        const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);
        const p=m.elements.slice(12,15);
        if(!inside(district.field.bounds,p))continue;
        const yaw=Math.atan2(m.elements[8],m.elements[0]);
        lamps.at(...p,{yaw,warm:job.lamp.warm,scale:job.lamp.scale});
        mounts.push({at:p,yaw});
      }
    });
    assert(mounts.length>0);
    const decor=new T.Scene(),base=phys.world.colliders.len();
    const proof=lamps.mount(decor,solidLanternProbe(phys));
    assert.equal(proof.skipped,0);assert.equal(proof.total,mounts.length);
    assert.equal(proof.total,proof.wall+proof.floor);assert.equal(phys.world.colliders.len(),base);
    const rockGroup=new T.Scene();rockGroup.add(rock);
    parts.push([rockGroup,'geology'],[decor,'mine-lamps']);
    report.lamps={...proof,collisionChanged:false,originalBearings:mounts.length};
    report.geology={triangles:(rock.geometry.index?.count??rock.geometry.attributes.position.count)/3};
    installTap();const tap=globalThis.__ws;
    for(const [scene,name] of parts){scene.updateMatrixWorld(true);tap.tag(scene,name);tap.remember(scene);}
    const packet=archive(dest,tap,decor,signs);
    report.packetDataSHA256=packet.dataSHA256;report.stats=packet.summary.stats;
    report.liveCollidersInFixture=phys.world.colliders.len();
    save('forge/'+jobs.id+'/'+job.id+'/bearings.json',mounts);
  });
  const prefix='forge/'+jobs.id+'/'+job.id+'/';
  save(prefix+'scene.project.json',doc);save(prefix+'instances.json',anchors);
  const {d,bytes}=glb(readFileSync(pack));
  const donors=new Map(d.nodes.map(n=>[n.name,n]));
  d.nodes=anchors.map(a=>{
    const donor=donors.get(a.model);assert(donor?.mesh!=null&&!donor.children);
    return {name:a.id,mesh:donor.mesh,matrix:a.matrix,extras:{ws_source:a.asset,ws_rgb:a.rgb}};
  });
  d.scenes=[{name:job.id,nodes:anchors.map((_,i)=>i)}];d.scene=0;
  const geometry=join(dest,'plants-props.glb');
  writeFileSync(geometry,encode(d,bytes));
  const test=await loadAsset(geometry);
  const stat=inspectObject(test.scene);
  assert.equal(stat.triangles,anchors.reduce((n,a)=>n+a.triangles,0));
  assert.equal(test.scene.children.length,anchors.length);
  for(const a of anchors){
    const o=test.scene.getObjectByName(a.id);assert(o);
    assert(coordError(o.matrixWorld.elements,a.matrix)<.00005);
    assert(coordError(inspectObject(o).aabb.flat(),a.gameBounds.flat())<.0001);
  }
  Object.assign(report,{projectSHA256:sha(join(dest,'scene.project.json')),assemblySHA256:sha(geometry),
    prefabMembers:doc.prefabs.find(p=>p.id===prefabId).members.length,assetTriangles:stat.triangles,decodedImages:stat.images});
  console.log('NATIVE SCENE',job.id,report.registryPlacements,'features',report.lamps.total,'lamps',report.stats);
  return report;
}
for(const job of jobs.jobs)reports.push(await assemble(job));
assert.deepEqual(verify(),inventory);
assert.equal(new Set(reports.map(r=>r.projectSHA256)).size,jobs.jobs.length);
assert.throws(()=>validate({...jobs,jobs:[{...jobs.jobs[0],pines:0}]}));
assert.throws(()=>validate({...jobs,jobs:[{...jobs.jobs[0],lamp:{scale:20,warm:false}}]}));
const proof={schema:'windstars.studio.local-scenes/1',nativeSchema:2,source:inventory,packSHA256:sha(pack),input:stamp(jobs),jobs:reports,
  scope:'isolated native Forge and Rapier only',activated:false,routeGrant:false};
save('forge/'+jobs.id+'/studio-index.json',proof);
if(config==='scene-recipes')save('checks/forge-scenes.json',proof);
