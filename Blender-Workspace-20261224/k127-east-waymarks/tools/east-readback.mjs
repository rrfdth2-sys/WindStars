// Full-payload check through Four's installed Three GLTFLoader. No network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {T,V,sha,hash,lib,save,read,job,canvas} from './east-context.mjs';
const tag=process.argv[2];
assert(/^[A-Za-z0-9]{1,24}$/.test(tag));
const dir=join(job,tag),out=read(join(dir,'export.json')),check=read(join(dir,'reopen.json'));
const m=read(join(job,'east-geometry.json')),proof=read(join(job,'east-build.json')),survey=read(join(job,'east-site.json'));
assert.equal(out.blendSHA256,check.sha256);
assert.equal(sha(join(dir,'WindStars-East-Walk.blend')),check.sha256);
assert.equal(sha(join(job,'east-geometry.json')),check.geometrySHA256);
assert.equal(sha(join(job,'east-site.json')),check.surveySHA256);
assert.equal(sha(join(job,'east-labels.png')),proof.atlasSHA256);
const {GLTFLoader}=await import(pathToFileURL(lib.resolve('three/addons/loaders/GLTFLoader.js')));
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>canvas.loadImage(Buffer.from(await blob.arrayBuffer()));
globalThis.fetch=async url=>{
 assert(String(url).startsWith('blob:nodedata:'));
 const b=lib('node:buffer').resolveObjectURL(String(url));assert(b);return new Response(b);
};
function faceList(ids,k){
 const all=[];
 for(let j=0;j<ids.length;j+=3){
   const a=k[ids[j]],b=k[ids[j+1]],c=k[ids[j+2]];
   all.push([[a,b,c],[b,c,a],[c,a,b]].map(q=>q.join('|')).sort()[0]);
 }
 return all.sort();
}
const evidence=[];
for(const lod of ['near','far']){
 const raw=readFileSync(join(dir,'waymarks-'+lod+'.glb'));
 const rec=out.outputs.find(q=>q.lod===lod);
 assert.equal(hash(raw),rec.sha256);
 assert.equal(raw.readUInt32LE(8),raw.length);
 const size=raw.readUInt32LE(12),json=JSON.parse(raw.subarray(20,20+size));
 const data=json.bufferViews[json.images[0].bufferView],start=28+size+(data.byteOffset||0);
 assert.equal(hash(raw.subarray(start,start+data.byteLength)),proof.atlasSHA256);
 assert(json.buffers.length===1&&!json.buffers[0].uri&&json.images.length===1&&!json.images[0].uri);
 assert.equal(json.textures.length,1);
 for(const k of ['cameras','animations','extensions','skins'])assert(!json[k],k);
 const rows=m.items.filter(r=>r.lod===lod),host=proof.batches.find(b=>b.lod===lod);
 assert.equal(json.nodes.length,rows.length);
 const {scene}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
 scene.updateMatrixWorld(true);
 const objects=new Map(),paints=new Set(),meshes=new Set(),atlas=new Set();
 let tri=0,err=0,maxUV=0,arm=0,letters=0;
 scene.traverse(o=>{
   if(!o.isMesh){assert(!o.isLight&&!o.isCamera);return;}
   const {site,id,mesh,paint,kind}=o.userData;
   const row=rows.find(x=>x.site===site&&x.id===id),name=site+'/'+id;
   assert(row&&row.mesh===mesh&&row.paint===paint&&kind===lod&&!objects.has(name));
   objects.set(name,o);paints.add(o.material);meshes.add(o.geometry);
   const base=new T.Matrix4().fromArray(m.anchors[site]).multiply(new T.Matrix4().fromArray(row.local));
   const geo=m.geometry[mesh],mat=m.materials[paint],attr=o.geometry.attributes;
   assert(attr.position&&attr.uv&&attr.normal&&o.geometry.index);
   assert.equal(o.geometry.index.count,geo.indices.length);
   tri+=geo.indices.length/3;
   if(mat.atlas){
     const tex=o.material.emissiveMap;
     assert(tex&&tex.image.width===1024&&tex.image.height===640&&!tex.flipY);
     atlas.add(tex);letters++;
   }else assert.equal(o.material.color.getHex(),mat.rgb);
   const originals=[],readback=[],expected=new Set(geo.indices);
   const key=(v,u,t)=>[...v.toArray(),u,t].map(x=>Math.round(x*1e6)).join('/');
   const choices=[];
   for(const j of expected){
     const p=new V().fromArray(geo.positions,3*j),u=geo.uv[2*j],v=1-geo.uv[2*j+1];
     originals[j]=key(p,u,v);choices.push({j,p,u,v});
   }
   for(let j=0;j<attr.position.count;j++){
     const p=new V().fromBufferAttribute(attr.position,j),u=attr.uv.getX(j),v=attr.uv.getY(j);
     let best,score=Infinity;
     for(const a of choices){
        const d=p.distanceToSquared(a.p)+(a.u-u)**2+(a.v-v)**2;
        if(d<score){best=a;score=d;}
     }
     assert(score<1e-9,name+' vertex or UV');
     readback[j]=originals[best.j];
     maxUV=Math.max(maxUV,Math.abs(best.u-u),Math.abs(best.v-v));
     err=Math.max(err,p.applyMatrix4(o.matrixWorld).distanceTo(best.p.clone().applyMatrix4(base)));
   }
   assert.deepEqual(faceList(o.geometry.index.array,readback),faceList(geo.indices,originals),'Triangle winding '+name);
   if(id==='arrow'){
      const p=new V().setFromMatrixPosition(o.matrixWorld);
      let high=-Infinity;
      const pts=[];
      for(let j=0;j<attr.position.count;j++){
         const a=new V().fromBufferAttribute(attr.position,j);
         high=Math.max(high,a.x);pts.push(a);
      }
      const tip=new T.Box3().setFromPoints(pts.filter(a=>a.x>=high-1e-6)).getCenter(new V()).applyMatrix4(o.matrixWorld);
      const dest=new V(...survey.links.find(q=>q.id===site).destination);
      arm=Math.max(arm,tip.sub(p).setY(0).angleTo(dest.sub(p).setY(0))*180/Math.PI);
   }
 });
 assert.equal(objects.size,rows.length);assert.equal(letters,4);assert.equal(atlas.size,1);
 assert.equal(tri,host.triangles);assert.equal(paints.size,host.materials);
 assert.equal(json.meshes.length,host.instancedDraws);
 assert(err<.00008&&maxUV<.00001&&arm<.001);
 let firstHits=0;
 for(const [name,o] of objects){
    if(!name.includes('/legend.'))continue;
    const normal=new V(0,0,1).transformDirection(o.matrixWorld);
    for(const x of [-.32,0,.32]){
       const origin=new V(x,0,0).applyMatrix4(o.matrixWorld).addScaledVector(normal,1.3);
       const hit=new T.Raycaster(origin,normal.clone().negate(),0,2).intersectObject(scene,true)[0];
       assert(hit?.object===o,name+' hidden in export');
       firstHits++;
    }
 }
 assert.equal(firstHits,12);
 evidence.push({lod,sha256:rec.sha256,bytes:raw.length,triangles:tri,objects:objects.size,
    geometryResources:meshes.size,materialResources:paints.size,oneAtlas:true,glbMeshDefinitions:json.meshes.length,
    maxWorldVertexErrorM:+err.toFixed(9),maxUVDelta:+maxUV.toFixed(8),tipDirectionErrorDeg:+arm.toFixed(7),
    correctWinding:true,readableFaces:4,firstHits,externalReferences:0,sourceEnvironmentIncluded:false});
 console.log('GLB READBACK PASS',lod,tri,err,maxUV,arm,firstHits);
 for(const t of atlas)t.dispose();for(const p of paints)p.dispose();for(const g of meshes)g.dispose();
}
save('east-readback.json',{blenderSHA256:check.sha256,geometrySHA256:check.geometrySHA256,three:T.REVISION,outputs:evidence,officialEntry:'NOT RUN'});
