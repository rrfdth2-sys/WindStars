// Compile original M02, then attach one reviewed visual option in memory.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {T,V,read,job,home,sha,file,hash,pins,save,digest,modules} from './pine-context.mjs';
import {station} from './pine-native.mjs';
import {generate,validateRecipe} from './pine-kit.mjs';
import {corridors,inspectPlacement} from './pine-safety.mjs';
import {openPineStudy,makeReviewBackdrop} from './pine-attach.mjs';
const config=validateRecipe(read(process.argv[2]?resolve(process.argv[2]):join(home,'pine-recipe.json')));
const reject=[
 r=>r.station='another.station',r=>r.collision=true,r=>r.pointLights=1,r=>r.approved=true,r=>r.variants[0].scale=.93,
 r=>r.variants[0].lanterns=3,r=>r.variants[0].eaveM=.8,r=>r.variants[0].sillM=2.5,r=>r.variants[0].offsetM=.1,
 r=>r.scope='production',r=>r.variants.push(r.variants[0])];
for(const change of reject){const r=structuredClone(config);change(r);assert.throws(()=>validateRecipe(r));}
const compact=v=>v.map(n=>+n.toFixed(8));
function encoder(){
 const geometry={},materials={};
 const keyed=new Map();
 function geom(g){
   if(keyed.has(g))return keyed.get(g);
   const {position:p,uv,normal:n}=g.attributes;
   const data={positions:[...p.array],indices:g.index?[...g.index.array]:Array.from({length:p.count},(_,i)=>i),
     uv:uv?[...uv.array]:null,normals:n?[...n.array]:null};
   assert(data.indices.length%3===0&&data.indices.every(i=>Number.isInteger(i)&&i>=0&&i<p.count));
   assert(data.positions.every(Number.isFinite));
   const id='g-'+digest(data).slice(0,20);
   geometry[id]=data;keyed.set(g,id);return id;
 }
 function row(name,g,material,matrix){
   const rgb=material.color.getHex(),basic=!!material.isMeshBasicMaterial;
   const texture=material.map?'station-label.png':null;
   const paint=(texture?'label':basic?'lens':'solid')+'-'+rgb.toString(16).padStart(6,'0');
   materials[paint]={rgb,basic,texture};
   return {name,geo:geom(g),paint,matrix:compact(matrix.elements)};
 }
 return {geometry,materials,row};
}
const bbox=(root)=>{const b=new T.Box3();root.updateMatrixWorld(true);
 root.traverse(m=>{if(!m.isMesh)return;
   assert(!m.isLight);
   const a=m.geometry.attributes.position;
   const xform=new T.Matrix4(),v=new V();
   for(let i=0;i<(m.isInstancedMesh?m.count:1);i++){
     if(m.isInstancedMesh){m.getMatrixAt(i,xform);xform.premultiply(m.matrixWorld);}else xform.copy(m.matrixWorld);
     for(let j=0;j<a.count;j++)b.expandByPoint(v.fromBufferAttribute(a,j).applyMatrix4(xform));
   }
 });return [...b.min.toArray(),...b.max.toArray()];
};
async function build(ctx){
 const {plate,sign,scene,evidence,deck,skirt,parts,world}=ctx;
 const paths=corridors(ctx),enc=encoder(),refs=encoder(),samples=[],report=[];
 const original=sign.children.slice(),beforeLights=scene.getObjectsByProperty('isLight',true).length;
 const privatePlate=sign.children.map((m,i)=>refs.row(['original.post','original.board','original.text'][i],m.geometry,m.material,m.matrix));
 const local=new T.Matrix4().copy(sign.matrixWorld).invert();
 const deckRefs=[deck,skirt].map(m=>refs.row(m.name,m.geometry,m.material,local.clone().multiply(m.matrixWorld)));
 const box=new T.BoxGeometry();
 const track=parts.map((p,i)=>{
   const trans=new T.Matrix4().compose(p.position,p.rotation,new V(...p.size));
   return refs.row('existing.'+p.kind+'.'+i,box,new T.MeshLambertMaterial({color:p.color}),local.clone().multiply(trans));
 });
 const footprint={id:sign.name,station:config.station,matrix:sign.matrixWorld.elements.slice(),units:'m',gameUp:'+Y',north:'-Z'};
 const {copy,release}=makeReviewBackdrop(T,sign);
 const post=copy.children[0],joinery=[refs.row('review.post',post.geometry,post.material,post.matrix)];
 const shot=(obj,x,y)=>{
   const origin=new V(x,y,-1).applyMatrix4(obj.matrixWorld);
   const dir=new V(0,0,1).transformDirection(obj.matrixWorld);
   const hit=new T.Raycaster(origin,dir,0,2).intersectObjects(obj.children,false)[0];
   return obj.children.indexOf(hit?.object);
 };
 let covered=0,readable=0;
 for(const x of [-.055,0,.055])for(const y of [1.04,1.1,1.15,1.19]){
   if(shot(sign,x,y)===0)covered++;
   if(shot(copy,x,y)===2)readable++;
 }
 assert.equal(covered,12);assert.equal(readable,12);
 assert.equal(shot(copy,0,.5),0);release();
 const reference={anchor:footprint,parts:{sign:privatePlate,deck:deckRefs,track,joinery},
    geometry:refs.geometry,materials:refs.materials,textureSHA256:hash(plate.png)};
 const prepared=[];
 for(const v of config.variants){
   for(const lod of ['near','far']){
     const {root,audit}=generate(ctx,v,lod);
     const safety=inspectPlacement(ctx,paths,root);
     const items=root.children.map(m=>enc.row(m.name,m.geometry,m.material,m.matrix));
     assert.equal(items.filter(r=>r.name.startsWith('lamp.lens')).length,v.lanterns);
     assert.equal(items.filter(r=>r.name.startsWith('lamp.pedestal')).length,v.lanterns*2);
     const entry={key:v.key,lod,items};
     const master=new T.Group();master.matrixAutoUpdate=false;master.matrix.copy(sign.matrixWorld);master.add(root);
     const aabb=bbox(master);master.remove(root);root.updateMatrixWorld(true);
     entry.worldAABB=compact(aabb);entry.triangles=audit.triangles;
     prepared.push({audit,safety,aabb,entry,root});samples.push(entry);
     // Fail closed if a non-mast part descends into the pedestrian band.
     const shelf=root.getObjectByName('sill.bearing'),old=shelf.position.y;
     shelf.position.y=1.90;assert.throws(()=>inspectPlacement(ctx,paths,root),/Low projection/);
     shelf.position.y=old;
   }
   const [a,b]=prepared.slice(-2);
   assert(b.audit.triangles<a.audit.triangles*.4);
   assert(a.aabb.every((x,i)=>Math.abs(x-b.aabb[i])<.065),'LOD hull drift');
 }
 const model={schema:'windstars.pine.geometry.1',base:pins.four,scope:config.scope,approved:false,collision:false,pointLights:0,
   anchor:footprint,originalRecipeSHA256:digest(ctx.recipe),transferSHA256:digest(ctx.transfer),recipeSHA256:digest(config),
   geometry:enc.geometry,materials:enc.materials,studies:samples};
 const bytes=Buffer.from(JSON.stringify(model)),code=hash(bytes);
 const fixture=new T.Group();
 const task=async(obj,cfg)=>openPineStudy(T,obj,bytes,{sha256:code,reviewOnly:true,key:samples[0].key,lod:'near',...cfg});
 await assert.rejects(task(sign,{reviewOnly:false}),/Explicit/);
 await assert.rejects(task(sign,{sha256:'0'.repeat(64)}),/hash/);
 await assert.rejects(task(sign,{lod:'extreme'}),/Unknown/);
 const wrong=sign.clone();wrong.position.x+=.2;
 await assert.rejects(task(wrong,{}),/Station moved/);
 for(const {audit,safety,aabb,entry} of prepared){
    const {key,lod}=entry;
    const opened=await task(sign,{key,lod});fixture.add(opened.group);
    const measured=bbox(fixture);
    assert(measured.every((x,i)=>Math.abs(x-aabb[i])<.000035),'Instance reconstruction changed world extents');
    let tris=0;const readIDs=new Set();
    for(const batch of opened.group.children){
      assert(batch.isInstancedMesh&&batch.userData.parts.length===batch.count);
      tris+=batch.count*batch.geometry.index.count/3;
      for(let i=0;i<batch.count;i++){
        const m=new T.Matrix4();batch.getMatrixAt(i,m);
        const id=batch.userData.parts[i];assert(!readIDs.has(id));readIDs.add(id);
        const r=entry.items.find(row=>row.name===id);
        assert(r&&r.matrix.every((v,k)=>Math.abs(v-m.elements[k])<.000005));
      }
    }
    assert.equal(tris,audit.triangles);assert.equal(readIDs.size,audit.parts);
    report.push({key,lod,...audit,...safety,groupedDraws:opened.draws,meshTypes:opened.meshes,materialCount:opened.paints,
       originalWorldBoundsSHA256:digest(entry.worldAABB),recipeItemsSHA256:digest(entry.items),actualGroupedReadback:true});
    opened.release();assert(!fixture.children.length);opened.release();
    assert.equal(sign.children.length,original.length);assert(original.every((m,i)=>sign.children[i]===m));
    assert.equal(world.colliders.len(),evidence.unchangedColliders);
    assert.equal(scene.getObjectsByProperty('isLight',true).length,beforeLights);
    console.log(key,lod,'parts',audit.parts,'triangles',tris,'draw groups',opened.draws,'headroom',safety.overheadM);
 }
 save('station-label.png',plate.png);
 save('pine-native-reference.json',Buffer.from(JSON.stringify(reference)));
 save('pine-geometry.json',bytes);save('pine-parameters.json',config);
 const native=[];
 for(const name of config.originalRecipes){
   const raw=readFileSync(file('studio/examples/m02/'+name+'.json'));
   native.push(save(name+'.json',raw));
 }
 return {schema:'windstars.pine.report.1',scope:config.scope,base:pins.four,artR4:pins.r4,
     source:evidence,geometrySHA256:code,referenceSHA256:sha(join(job,'pine-native-reference.json')),configSHA256:digest(config),
     exportedNativeRecipes:native,studies:report,geometryCount:Object.keys(model.geometry).length,
     failClosed:{badParameters:reject.length,invalidAttach:4,obstructedTimber:report.length},
     extraColliders:0,newRailsM:0,addedPointLights:0,originalSignPreserved:true,displayPostOnly:{oldPostFirstHits:covered,correctedLabelFirstHits:readable,frontObstructionMM:14},productionWrite:false,approved:false,
     artReview:'HOLD',playtest:'NOT RUN',device:'NOT RUN',webGL:'NOT RUN'};
}
const proof=await modules(load=>station(load,build));
proof.nativeRegistryRolledBack=true;
save('pine-build.json',proof);
console.log('OFFLINE FORGE PASS',proof.geometrySHA256);
