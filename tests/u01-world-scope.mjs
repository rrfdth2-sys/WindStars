// Verify the actual offline files and their existing manifests rather than
// infer deployed model counts from ZIP/GLB counts. No builds or state changes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {compileFixedRailLane} from '../src/cartography/rail-line.ts';
import {railRecipe} from '../tools/u01-rail-mount.mjs';
const [control,web,world]=process.argv.slice(2);
assert(world,'node tests/u01-world-scope.mjs OLD_DUAL_WEB U01_WEB FIELD_JSON');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const parse=file=>JSON.parse(read(file));
function inventory(root){
 const files=readdirSync(root,{recursive:true}).sort().flatMap(key=>{
   const p=join(root,key),s=lstatSync(p);assert(!s.isSymbolicLink());
   const name=key.replaceAll('\\','/');
   return s.isFile()?[{name,bytes:s.size,sha256:sha(read(p))}]:[];
 });
 return {files,stats:{files:files.length,bytes:files.reduce((n,x)=>n+x.bytes,0),sha256:sha(JSON.stringify(files))}};
}
const old=inventory(control),current=inventory(web),release=parse(web+'.receipt.json');
assert.equal(old.stats.sha256,'723648a28903c94410a15db8407e0b274967083a78010213d8d3575bcf7283ca');
assert.deepEqual(current.stats,release.result);
assert.equal(release.source.world,sha(read(world)));
assert.equal(release.source.world,'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert(release.source.dual&&release.source.isolatedThrough&&release.signing==='NOT RUN');
const stock=inv=>inv.files.filter(f=>!f.name.startsWith('assets/')&&f.name!=='index.html');
const jointG=process.env.WS_U01_G==='1';
const expected=stock(old);
if(jointG){
  assert.equal(release.source.saveScope,'read-only-v2-to-u01-g-v1');
  const model=expected.find(f=>f.name==='scenery.glb');
  assert.equal(model.sha256,'1ae7b576bf0bad72e76cbbf9d21495ce4d9c44ecb9ace35147c08908e61c63ed');
  assert.equal(release.source.sceneryDerivative,'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7');
  model.sha256=release.source.sceneryDerivative;
}
assert.deepEqual(stock(current),expected);
const files=new Map(stock(current).map(f=>[f.name,f])),checked=new Set();
function verify(key,digest,size){
  const f=files.get(key);assert(f,'not in tested inventory: '+key);
  assert.equal(f.sha256,digest,key);
  if(size!==undefined)assert.equal(f.bytes,size,key);
  checked.add(key);
}
function unique(a){assert.equal(new Set(a).size,a.length);}
const worldRows=parse(world),district=id=>worldRows.find(q=>q.id===id);
const cw=district('creekwind'),caves=district('windstars-underground-review').caveStudy;
const glb=read(join(web,'scenery.glb'));
assert.equal(glb.toString('ascii',0,4),'glTF');
const scenery=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
const modelNames=new Set(scenery.nodes.map(n=>n.name));
const vegetation=Object.create(null),trunks=[];
for(const f of cw.features){
  assert(f.kind==='model'&&modelNames.has(f.model),f.id);
  (vegetation[f.model]??=[]).push(f.id);
  if(f.solid)trunks.push(f.id);
}
unique(Object.values(vegetation).flat());assert.equal(cw.features.length,28);
assert.equal(Object.keys(vegetation).length,5);assert.equal(trunks.length,8);
// U01-C adds only independently hashed E09 instances. Inventory ownership,
// every existing instance ID and native terrain hash must survive together.
const extras=Object.create(null),margin=Object.create(null);
if(release.source.surfaceFlora){
  const overlay=web+'.instances.json',batch=parse(web+'.scenery.json');
  const east='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c',field=release.source.fieldMargin;
  assert.equal(release.source.surfaceFlora,field?'05ed1640f07ff2b53d984402b32820d9be3aca64f696ddf76f58f08931abfd53':east);
  assert.equal(sha(read(overlay)),release.source.surfaceFlora);
  assert.equal(batch.sourceWorld,release.source.world);
  assert.equal(batch.recipeSha256,sha(read('studio/examples/creekwind-'+(field?'field-margin':'dry-verges')+'.json')));
  assert.equal(batch.instancePayloadSha256,release.source.surfaceFlora);
  assert(batch.sameInputRepeat);
  const rows=parse(overlay),first=rows.slice(0,33);
  if(field){
    assert(jointG);
    assert.deepEqual(field,{recipe:batch.recipeSha256,prior:east,additional:18});
    assert.deepEqual(batch.preservedPayload,{sha256:east,count:33});
    assert.equal(batch.combinedInstances,51);
    assert.equal(sha(JSON.stringify(first)+'\n'),east);
    assert.equal(batch.sourceDeltaFiles,0);assert.equal(batch.sourceDeltaBytes,0);
    assert.equal(batch.scenes.textureObjectsAdded,0);
    assert.equal(batch.changes.length,18);assert.deepEqual(rows.slice(33),batch.changes);
    assert.equal(Object.keys(batch.activeRailGeometry).length,9);
    assert.equal(batch.activeRailGeometry['jade-west-return'],release.source.regional.at(-1).geometry);
    assert.equal(batch.activeRailGeometry['silver-foothills'],release.source.regional.at(-2).works);
  }else assert.deepEqual(rows,batch.changes);
  // The Forge comparison district is a counterfactual, never a game input.
  const applied=parse(web+'.districts.json');
  const projected=applied.find(d=>d.id===cw.id);
  assert.deepEqual(projected.features.splice(cw.features.length),rows);
  assert.deepEqual(applied,worldRows);
  const keys=worldRows.flatMap(d=>d.features.map(f=>f.id));
  for(const [i,f] of rows.entries()){
    assert(f.kind==='model'&&vegetation[f.model]&&modelNames.has(f.model)&&!f.solid);
    assert(!keys.includes(f.id));keys.push(f.id);
    const group=i<33?extras:margin;
    (group[f.model]??=[]).push(f.id);
    vegetation[f.model].push(f.id);
  }
  unique(Object.values(vegetation).flat());assert.equal(rows.length,field?51:33);
  assert.deepEqual(Object.fromEntries(Object.entries(extras).map(([k,v])=>[k,v.length])),
      {Fern_1:21,Flower_3_Group:8,Bush_Common_Flowers:4});
}
const layout=parse('studio/examples/creekwind-layout.json');
const houses=parse('studio/forge/rustic-probe.json'),fronts=parse('studio/forge/rustic-fronts.json');
const court=parse('studio/forge/rural-court.json');
assert.equal(houses.zipSha256,fronts.archive.sha256);
assert(fronts.admission==='HOLD'&&fronts.rows.length===3&&houses.rows.length===2);
const occupied=layout.plots.map(({id,model})=>{
 const live=houses.rows.find(q=>q.template===model),exterior=fronts.rows.find(q=>q.plot===id);
 assert(!!live!==!!exterior);
 if(live){
   assert(live.approved===false);
   for(const part of ['lod0','col'])verify('v01f/b/'+live.id+'_'+part+'.glb',live[part+'Sha']);
   return [id,live.id,'playable'];
 }
 assert.equal(exterior.model,model);
 verify('v01f/facades/'+exterior.visual.file,exterior.visual.sha256,exterior.visual.bytes);
 return [id,exterior.asset,'exterior'];
});
unique(occupied.map(a=>a[0]));assert.equal(occupied.length,5);
const farmFiles=[...files.keys()].filter(name=>name.startsWith('v01f/g/'));
const packets=farmFiles.filter(name=>name.endsWith('.json'));assert.equal(packets.length,1);
for(const key of farmFiles){
 const name=key.split('/').at(-1);assert(/^[a-f0-9]{64}\.(glb|png|json)$/.test(name));
 verify(key,name.slice(0,64));
}
const g=parse(join(web,packets[0]));assert.equal(g.district,cw.id);
const referenced=new Set([packets[0]]);
const farm=Object.values(g.models).map(model=>{
  assert(model.approved===false);
  // Mirror fieldInputs() exactly: the runtime uses an LOD pair on crops
  // only. Optional accessory LOD1 previews are not deployed assets.
  for(const key of ['lod0','col','lod1']){
    if(key==='lod1'&&!model.local.asset_type.startsWith('crop_'))continue;
    const lod=model.lods[key];
    if(!lod.bytes){assert(key==='col'&&model.local.asset_type.startsWith('crop_'));assert.equal(lod.mode,'none');continue;}
    const path='v01f/g/'+lod.sha256+'.glb';
    verify(path,lod.sha256,lod.bytes);referenced.add(path);
    for(const image of lod.textures??[])referenced.add('v01f/g/'+image+'.png');
  }
  const ids=g.instances.filter(i=>i.modelId===model.id).map(i=>i.instanceId);assert(ids.length>0);
  return [model.local.asset_id,ids];
});
assert.equal(g.instances.length,14);assert.equal(farm.length,12);
unique(farm.flatMap(a=>a[1]));assert.equal(farm.flatMap(a=>a[1]).length,g.instances.length);
assert.deepEqual([...referenced].sort(),farmFiles.sort());
const privateRows=checked.size;assert.equal(privateRows,41);
const quarry=parse('src/resources/e10b-approved.json').rows;
const mounted=[
 ['westDress',caves.westDress.asset],
 ...caves.extraWestLamps.map((lamp,i)=>['extraWestLamps/'+i,lamp.asset]),
 ...caves.dryNooks.map(n=>[n.id,n.asset])
];
unique(mounted.map(a=>a[0]));
assert.equal(mounted.length,6);assert.equal(new Set(mounted.map(a=>a[1])).size,5);
for(const [,key] of mounted){
 const row=quarry.find(x=>x.id===key);assert.equal(row.source.license,'CC0-1.0');
 for(const f of row.dependencies)verify('e10b-assets/objects/'+f.path,f.path.slice(0,64),f.bytes);
}
assert.equal(checked.size-privateRows,12);
const src=release.source,regional=src.regional;
if(regional)assert.deepEqual(regional,railRecipe(src.world));
const branches=['creekwind-south','village-south-extension','jade-south',...(regional??[]).map(q=>q.name)];
const north=regional?.some(r=>r.name==='north-ring');
const westId='jade-west-return',southId='silver-foothills',table='studio/examples/m02/';
const raw=n=>parse(table+n+(n===westId?'.geometry':'.route')+'.json');
const links=branches.flatMap(n=>raw(n).map.links);
const linked=links.flatMap(l=>[l.from.portId,l.to.portId]);
if(jointG){
  const seam=raw(westId).seam;
  linked.push(seam.newPortId,seam.oldPortId);
}
assert.equal(linked.length,jointG?8:north?4:2);unique(linked);
const protectedSpaces=[],tracks=[],seenPorts=[],decks=[];
let totalM=0;
const layers=Object.create(null);
const rail=branches.map((id,i)=>{
 const base='studio/examples/m02/'+id;
 const west=id===westId,foot=id===southId;
 if(west)assert.equal(sha(read(base+'.geometry.json')),regional[i-3].geometry);
 else{
   const route=sha(read(base+'.route.json')),works=sha(read(base+'.earthwork.json'));
   assert.equal(route,i<3?[src.originalRoute,src.route,src.jadeRoute][i]:regional[i-3].route);
   assert.equal(works,i<3?[src.originalWorks,src.surveyedWorks,src.jadeWorks][i]:regional[i-3].works);
 }
 const entry=raw(id),map=entry.map,earth=west?entry.construction:parse(base+'.earthwork.json');
 assert(map.runs.length===1&&map.runs[0].gaugeM===1.06&&map.links.length===(i===1||id==='north-ring'||foot?1:0)&&!map.devices?.length);
 const run=map.runs[0],lane=compileFixedRailLane('main',run.edges,run.maxGrade,run.minRadiusM,0);
 for(const q of map.ports)seenPorts.push(q.id);
 tracks.push(run.id);totalM+=lane.lengthM;
 const stat=layers[run.layer]??={stops:0,spans:0,vehicles:0,lengthM:0};
 stat.stops+=map.stops.length;stat.spans+=run.edges.length;stat.vehicles+=Number(i!==1&&id!=='north-ring'&&!west&&!foot);stat.lengthM+=lane.lengthM;
 const stations=map.stops.map(q=>{
   assert(q.sM>0&&q.sM<lane.lengthM&&q.runId===run.id);
   const xyz=lane.at(q.sM).position;
   // Shared host must not offer another service's vehicle at the same bay.
   for(const point of protectedSpaces)assert(Math.hypot(...point.map((x,j)=>xyz[j]-x))>5,'overlapping berth');
   protectedSpaces.push(xyz);return [q.id,q.title,xyz];
 });
 const strips=earth.strips.flatMap(s=>s.rows.flatMap(r=>[r.left,r.right]));
 if(west){
   strips.push(...earth.stops[0].approach.rows.flatMap(r=>[r.left,r.right]));
   for(const p of earth.parts){
     const margin=Math.hypot(p.widthM,p.depthM)/2;
     for(const at of [p.from,p.to])strips.push(at.map(x=>x-margin),at.map(x=>x+margin));
   }
 }
 if(i>=3){
   // Full authored deck + approach footprints, not centre lines. Tide runs
   // below Silver Ridge; in stacked areas compare real floor elevations,
   // not 2D marker overlap. This is not a clearance or motion sweep.
   const bounds=[0,2,1].map(k=>[Math.min(...strips.map(r=>r[k])),Math.max(...strips.map(r=>r[k]))]);
   for(const [prior,d] of decks.entries()){
     const previous=branches[prior];
     if(id==='north-ring'&&previous==='mirror-lake'||foot&&previous==='north-ring'||west&&previous==='jade-south'){
       // These two neighboring envelopes must overlap at the proven seam.
       // Only the explicitly registered physical pair is exempt from simple
       // disjoint boxes. All other districts keep the original separation.
       const oldMap=raw(previous).map,old=oldMap.runs[0];
       const earlier=compileFixedRailLane('main',old.edges,old.maxGrade,old.minRadiusM,0);
       if(west){
         assert.equal(entry.seam.oldRegionId,oldMap.id);
         assert.equal(map.ports.find(p=>p.id===entry.seam.newPortId)?.end,'start');
         assert.equal(oldMap.ports.find(p=>p.id===entry.seam.oldPortId)?.end,'start');
       }else{
         const j=map.links[0];
         assert(j.from.regionId===map.id&&j.to.regionId===oldMap.id&&j.id===map.id+'.join');
       }
       // Only the new west run, authored outwards, is reversed by the host.
       const a=lane.at(west?0:lane.lengthM),b=earlier.at(0);
       assert(Math.hypot(...a.position.map((q,k)=>q-b.position[k]))<.001);
       assert((west?-1:1)*a.tangent.reduce((sum,q,k)=>sum+q*b.tangent[k],0)>.99985);
       continue;
     }
     assert(d.some(([min,max],k)=>{
     const clearance=k===2?8:2.4;
     return bounds[k][1]+clearance<min||max+clearance<bounds[k][0];
   }),'overlapping deck envelopes');
   }
   if(src.surfaceFlora)for(const f of parse(web+'.instances.json')){
     const [x,,z]=f.points[0];
     assert(bounds.slice(0,2).some(([min,max],k)=>[x,z][k]+2.4<min||[x,z][k]>max+2.4),'outside protected decoration clearance');
   }
 }
 decks.push([0,2,1].map(k=>[Math.min(...strips.map(r=>r[k])),Math.max(...strips.map(r=>r[k]))]));
 return {region:map.id,runId:run.id,stops:stations,spans:run.edges.length,layer:run.layer,lengthM:lane.lengthM,
   closedEndpoints:map.ports.map(q=>q.id).filter(id=>id&&!linked.includes(id))};
});
unique(tracks);unique(seenPorts);
assert.equal(rail.flatMap(r=>r.stops).length,jointG?14:north?12:regional?11:5);unique(rail.flatMap(r=>r.stops.map(s=>s[0])));
assert.equal(rail.reduce((n,r)=>n+r.spans,0),jointG?33:north?22:regional?18:11);
if(jointG){
 assert(linked.every(p=>seenPorts.includes(p)));
 assert.equal(rail.flatMap(q=>q.closedEndpoints).length,10);
 assert.deepEqual([layers.L0.stops,layers.L0.spans,layers.L0.vehicles],[12,32,4]);
 assert.deepEqual([layers['L-2'].stops,layers['L-2'].spans,layers['L-2'].vehicles],[2,1,1]);
}
if(regional)assert(Math.abs(totalM-(jointG?323.766319423751:north?251.57393736751547:209.89340542567538))<1e-6);
const village={
 E09:{models:Object.keys(vegetation).length,placements:Object.values(vegetation).flat().length,byModel:vegetation,trunks,
   ...(release.source.surfaceFlora?{newPlacementIDs:extras,overlay:release.source.surfaceFlora}:{}),
   ...(release.source.fieldMargin?{fieldMargin:margin,physicalCollidersAdded:0}:{})},
 V01B:{archive:houses.zipSha256,plots:occupied},
 courtyard:{id:court.id,beds:court.beds.length},
 V01G:{manifest:packets[0],assets: farm,instanceCount:g.instances.length,irrigation:'Trough object only, no working water supply'},
 privateFiles:{houses:4,facades:3,farm:farmFiles.length,total:privateRows,formalAdmission:'HOLD'},
 paths:cw.ways.map(w=>w.id),water:[cw.exterior.tributary.id,cw.exterior.tributary.flowTo]
};
console.log(JSON.stringify({
 schema:'windstars.u01.scope/1',
 scope:'Fixture and inventory bindings. No claim of simultaneous visibility or device performance. IDs are existing unless specified.',
 control:old.stats,web:current.stats,deltaBytes:current.stats.bytes-old.stats.bytes,unmodifiedPublicFiles:stock(old).length-Number(jointG),
 railHarnessOrderedSHA:sha(JSON.stringify(current.files.map(({name,sha256,bytes})=>({name,sha256,bytes})))),
 district:release.source.world,sceneryGLB:sha(glb),village,
 S6B:{root:'windstars-underground-review/caveStudy',mounted,uniqueIDs:5,files:checked.size-privateRows,scope:'Isolated dry wall/floor placements, no new authorizations'},
 railway:{regions:rail,layers,totalM,services:regional?5:2,operator:'one rider',interlineConnection:false,...(jointG?{sameVehicleSeams:[...links.map(q=>q.id),'m02.jade-west-return.jade-pin'],
   replacesServices:['m02.jade-south','m02.north-ring'],closedLoops:0,lift:false}:north?{sameVehicleSeams:['m02.north-ring.join'],replacesService:'m02.mirror-lake'}:{})},
 newLogicalAssets:0,formalAdmission:'HOLD',android:'NOT RUN',signing:'NOT RUN',
},null,2));
