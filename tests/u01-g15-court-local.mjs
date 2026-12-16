/** Same private production input pins; native Rapier/GLTF host (no browser).
 * The single bitmap's PNG is checked separately. The GLTF loader receives
 * a byte-checked Node-side bitmap adapter, never a WebGL/render claim.
 * node tests/u01-g15-court-local.mjs ORIGINAL_ZIP DONOR_TOUCH_JSON ON_WEB
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read,realpathSync as real} from 'node:fs';
import {join,resolve} from 'node:path';
import * as T from 'three';
import {createServer} from 'vite';

const [zip,donor,web]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex'),json=p=>JSON.parse(read(p));
const proof=json('studio/forge/g15-court-prop.json');
const receipt=json(web+'.receipt.json'),course=receipt.source.courtG15;
assert.equal(sha(read(donor)),'e27d2c63f62b5878182d4f8e8a0814cb8deee77c8d9e3fd4dcc48ec773d4bcf6');
assert.equal(json(donor).status,'PASS scoped WebGL only');
assert.equal(sha(read(zip)),proof.sourceArchiveSha256);
assert.equal(course.resource,'v01f/facades/'+proof.file);
assert.equal(course.sha256,proof.sha256);
const root='WindStars_G15_Batch3_VillageProps/';
const asset=path=>execFileSync('unzip',['-p',zip,root+path],{maxBuffer:512000});
const list=asset('assets/asset_manifest.json');
assert.equal(sha(list),'b735882bd67b96d3e580d3cea9ba0aa93244b9385d62f3abb260e2a6a6697fc2');
const row=JSON.parse(list).assets.find(a=>a.asset_id===course.catalog);
assert.equal(row.lod0_triangles,108);
const tex=asset(row.shared_texture),raw=asset(row.lod0_glb),bytes=read(join(web,course.resource));
assert.equal(sha(tex),proof.atlasSha256);assert.equal(sha(raw),proof.sourceGlbSha256);
assert(bytes.length===proof.bytes&&sha(bytes)===proof.sha256);
function glb(b){
 assert(b.subarray(0,4).equals(Buffer.from('glTF'))&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length);
 const n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n));
 assert.equal(g.asset.copyright,proof.licenseDeclaration);assert.equal(g.nodes[0].name,course.catalog);
 const bin=b.subarray(28+n);assert(b.readUInt32LE(20+n)===bin.length);
 const view=i=>{const v=g.bufferViews[i],o=v.byteOffset??0;return bin.subarray(o,o+v.byteLength);};
 return {g,view};
}
const source=glb(raw),reviewed=glb(bytes);
assert(reviewed.g.images.length===1&&reviewed.g.images[0].uri===undefined&&reviewed.g.images[0].mimeType==='image/png');
assert(reviewed.view(reviewed.g.images[0].bufferView).equals(tex));
assert.deepEqual(source.g.meshes,reviewed.g.meshes);
assert.deepEqual(source.g.accessors,reviewed.g.accessors);
for(const i of [0,1,2,3])assert(source.view(i).equals(reviewed.view(i)),"authored geometry changed");
assert.equal(sha(read(process.env.WS_M02_DISTRICTS)),receipt.source.world);
assert.equal(sha(read(process.env.WS_U01_FLORA_INSTANCES)),receipt.source.surfaceFlora);
const originalFetch=globalThis.fetch;
globalThis.self=globalThis;globalThis.location={origin:'https://appassets.androidplatform.net',pathname:'/index.html',search:'',hash:''};
// The imported old art module constructs an unused 2D glow at import time.
globalThis.document={createElement(name){
 assert.equal(name,'canvas');
 return {getContext(kind){assert.equal(kind,'2d');return {createRadialGradient:()=>({addColorStop(){}}),fillRect(){}};}};
}};
const bitmap=[];
globalThis.ImageBitmap=class {
 constructor(width,height){this.width=width;this.height=height;this.closed=0;}
 close(){this.closed++;this.width=0;this.height=0;}
};
globalThis.createImageBitmap=async(blob)=>{
 const png=Buffer.from(await blob.arrayBuffer());
 assert.equal(sha(png),proof.atlasSha256);
 const image=new ImageBitmap(png.readUInt32BE(16),png.readUInt32BE(20));bitmap.push(image);return image;
};
let injected=bytes,reads=0;
globalThis.fetch=async(input,o)=>{
 const url=typeof input==='string'?input:input.url??String(input);
 if(url==='./'+course.resource){reads++;return new Response(injected, {status:200});}
 assert(url.startsWith('blob:'),"outside local asset request");
 return originalFetch(input,o);
};
process.env.NODE_ENV='production';
const server=await createServer({configFile:resolve('vite.m02-world.config.ts'),mode:'production',
 // Same Rapier ES binary that Vite uses in the game, not Node's broken CJS entry.
 resolve:{alias:[{find:/^@dimforge\/rapier3d-compat$/,replacement:real('node_modules/@dimforge/rapier3d-compat/rapier.es.js')}]},
 server:{middlewareMode:true,hmr:false,watch:null},logLevel:'error'});
try{
 const {Physics,initPhysics}=await server.ssrLoadModule('/src/physics.ts');
 const {height}=await server.ssrLoadModule('/src/land.ts');
 const {exteriorDistricts}=await server.ssrLoadModule('/src/cartography/active.ts');
 const {roadNear}=await server.ssrLoadModule('/studio/forge/exterior-siting.ts');
 const {mountG15CourtProp}=await server.ssrLoadModule('/studio/forge/g15-court-prop.ts');
 await initPhysics();
 const area=exteriorDistricts[0];assert(area.id==='creekwind'&&area.exterior?.tributary);
 const scene=new T.Scene(),phys=new Physics(),p=new T.Vector3(343.59064,17.53505,107.40395);
 phys.body.setTranslation(p,true);phys.stream(p);phys.world.updateSceneQueries();
 const snapshot=()=>{
  const a=[];phys.world.forEachCollider(c=>a.push([c.handle,c.translation(),c.rotation(),c.isEnabled(),c.isSensor()]));
  return {key:phys.center,patches:[...phys.chunks.keys()],body:phys.body.translation(),colliders:a};
 };
 const original=snapshot();
 const remove=await mountG15CourtProp(scene,phys,area);
 assert.deepEqual(snapshot(),original);
 assert.equal(scene.children.length,1);
 const item=scene.getObjectByName(course.instance);
 assert(item);
 let faces=0,draws=0;item.traverse(o=>{if(o.isMesh){faces+=o.geometry.index.count/3;draws++;}});
 assert.equal(faces,108);assert.equal(draws,1);
 const worldBox=new T.Box3().setFromObject(item),points=[];
 for(const x of [worldBox.min.x,item.position.x,worldBox.max.x])
  for(const z of [worldBox.min.z,item.position.z,worldBox.max.z])points.push({
   x,z,surface:height(x,z),groundDeltaM:Math.abs(phys.surface(x,height(x,z),z)-height(x,z)),roadEdgeM:roadNear(area.ways,x,z).edge
  });
 const ymin=Math.min(...points.map(q=>q.surface)),ymax=Math.max(...points.map(q=>q.surface));
 assert(points.every(p=>p.groundDeltaM<.002&&p.roadEdgeM>2)&&ymax-ymin<.12);
 assert(Math.abs(worldBox.min.y-ymin+.018)<.00001,"plinth contact no longer matches donor");
 // Verify that hard failures do not introduce an extra root or collider.
 await assert.rejects(()=>mountG15CourtProp(scene,phys,area),/duplicate G15 court instance/);
 assert.equal(scene.children.length,1);assert.deepEqual(snapshot(),original);
 remove();
 assert.equal(scene.children.length,0);assert.deepEqual(snapshot(),original);assert(bitmap.every(x=>x.closed===1));
 injected=Buffer.from(bytes);injected[19]^=1;
 await assert.rejects(()=>mountG15CourtProp(scene,phys,area),/different G15 candidate/);
 assert.equal(scene.children.length,0);assert.deepEqual(snapshot(),original);
 injected=bytes;await assert.rejects(()=>mountG15CourtProp(scene,phys,{...area}),/be wet or block the ring/);
 assert.equal(scene.children.length,0);assert.deepEqual(snapshot(),original);assert(bitmap.every(x=>x.closed===1));
 phys.world.free();
 console.log(JSON.stringify({schema:'windstars.u01.g15-one-court-prop/1', status:'PASS isolated native host and byte contract',
  resolvedArchive:proof.sourceArchiveSha256,rawGeometry:proof.sourceGlbSha256,stagedAsset:proof.sha256,embeddedOriginalAtlas:proof.atlasSha256,
  licenseDeclaration:proof.licenseDeclaration,sourceMember:row.lod0_glb,unusedLOD1:row.lod1_glb,privateOnly:true,
  donorRealWeb:sha(read(donor)),realWebOnCurrentG:'NOT RUN',renderer:'NOT RUN: only Node bitmap adapter; actual GLTF mesh parse and Rapier',
  stableInstance:course.instance,field:receipt.source.world,authoredSurfaceSamples:points,
  position:item.position.toArray(),size:worldBox.getSize(new T.Vector3()).toArray(),tris:faces,dedicatedDraws:draws,
  newColliders:0,runtimeNoMutation:true,oldBodyAndChunkIdentity:true,body:'same checked original KCC body and sampled triangle field',
  sourceReads:reads,bitmapsAdapterClosed:bitmap.length,
  negativeCases:['duplicate ID','changed GLB digest','foreign district identity'],
  transitChanged:false,android:'NOT RUN',signing:'NOT RUN',admission:'HOLD'
 },null,2));
}finally{globalThis.fetch=originalFetch;await server.close();}
