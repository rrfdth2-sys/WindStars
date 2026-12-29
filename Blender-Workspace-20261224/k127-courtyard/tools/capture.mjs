// Capture only this native district, before touching any game directory.
// The Three meshes come from live Forge builders and the actual Four GLBs.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {T,web,work,json,sha,hash,digest,decode,loadAsset,inspectObject,withForge,keep} from './bridge.mjs';

const name=process.argv[2],manifest=json(join(work,'batch.json')),job=manifest.results.find(b=>b.name===name);
assert(job&&/^[a-z][a-z0-9-]{1,23}$/.test(name));
const dir=join(work,name),stamps=json(join(work,'sources.json'));
const districts=json(join(dir,'native-generated/districts.json')),d=districts[0];
assert.equal(digest(districts),job.districtSHA256);
assert.equal(sha(join(dir,'scene.project.json')),job.projectSHA256);
const resources={};
for(const [key,h] of Object.entries(stamps.webAssets)){
 const path=join(web,key);assert.equal(sha(path),h,key);
 const decoded=await decode(readFileSync(path));
 const code={'pavilion.glb':'e0b277fa1a891cc196f4dcbda545e93d0dccf7ce7116402bed3fbdab583e434c',
   'pavilion-far.glb':'c8267894a49c7360b9afe7e6f5da3d42e61a008931c63a959ba7e7741b507d75'}[key];
 if(code){assert.equal(hash(decoded),code);keep(join(work,key),decoded);}
 resources[key]=await loadAsset(code?join(work,key):path);
}
const deck=resources['scenery.glb'].scene;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const delta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
function position(g,i){return new T.Vector3().fromBufferAttribute(g.attributes.position,i);}
function packet(mesh,window){
 assert(!mesh.material.map,'a procedural canvas needs real pixels');
 const g=mesh.geometry,vmap=new Map(),vertices=[],normals=[],colors=[],index=[];
 const pick=i=>{if(!vmap.has(i)){
    const p=position(g,i).applyMatrix4(mesh.matrixWorld);
    vmap.set(i,vertices.length);vertices.push(p.toArray());
    if(g.attributes.normal)normals.push(vec().fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(
        new T.Matrix3().getNormalMatrix(mesh.matrixWorld)).toArray());
    if(g.attributes.color)colors.push(vec().fromBufferAttribute(g.attributes.color,i).toArray());
  }return vmap.get(i);};
 const count=g.index?.count??g.attributes.position.count;
 for(let j=0;j<count;j+=3){
    const tri=[j,j+1,j+2].map(i=>g.index?g.index.getX(i):i);
    if(window&&!tri.every(i=>{
       const p=position(g,i).applyMatrix4(mesh.matrixWorld);
       return p.x>=window[0]&&p.z>=window[1]&&p.x<=window[2]&&p.z<=window[3];}))continue;
    index.push(tri.map(pick));
 }
 if(!index.length)return null;
 const a=new T.Box3().setFromPoints(vertices.map(v=>vec(...v)));
 return {vertices,index,normals,colors,name:mesh.name,material:{name:mesh.material.name,
    rgb:mesh.material.color.toArray(),roughness:mesh.material.roughness??1,metalness:mesh.material.metalness??0,
    side:mesh.material.side},bounds:[a.min.toArray(),a.max.toArray()]};
}
// Collect the real CanvasTexture commands without opening a browser.
// No pixel buffers or fake canvas images. Sign text and colors remain traceable.
export function recordCanvas(){
  if(globalThis.document)return;
  globalThis.document={createElement(type){
    if(type!=='canvas')throw Error('Only the offline canvas recorder is active: '+type);
    const canvas={width:300,height:150,wsCommands:[]};
    const ctx={canvas,createRadialGradient(...args){
      const stops=[];return {radial:args,stops,addColorStop:(t,c)=>stops.push([t,c])};
    }};
    for(const method of ['fillRect','strokeRect','fillText','strokeText','beginPath','moveTo','lineTo','arc','fill','stroke','closePath','clearRect']){
      ctx[method]=(...args)=>canvas.wsCommands.push({method,args,fill:ctx.fillStyle,stroke:ctx.strokeStyle,
        width:ctx.lineWidth,font:ctx.font,align:ctx.textAlign,baseline:ctx.textBaseline});
    }
    canvas.getContext=kind=>{if(kind!=='2d')throw Error('No GPU in authoring process');return ctx;};
    return canvas;
  }};
}

async function runtime(load){
 recordCanvas();
 const active=await load('/src/cartography/active.ts');
 assert(active.trial&&digest(active.districts)===job.districtSHA256);
 const reg=await load('/src/resources/registry.ts');
 const {terrain,height}=await load('/src/land.ts');
 const {buildInfrastructure}=await load('/src/cartography/roads.ts');
 const {prefab}=await load('/src/cartography/props.ts');
 const {scenery}=await load('/src/world/scenery.ts');
 const {initPhysics,Physics}=await load('/src/physics.ts');
 await initPhysics();
 const phys=new Physics();
 try{
  const ground=new T.Scene(),infra=new T.Scene(),models=new T.Scene();
  const [x0,z0,x1,z1]=d.field.bounds;
  terrain(ground);ground.updateMatrixWorld(true);
  const tiles=ground.children.filter(o=>o.isLOD&&o.position.x+26>x0&&o.position.x-26<x1&&o.position.z+26>z0&&o.position.z-26<z1);
  const nearTerrain=tiles.map(o=>o.levels[0].object);
  const surface=nearTerrain.map(o=>packet(o,d.field.bounds)).filter(Boolean);
  assert.equal(surface.reduce((n,g)=>n+g.index.length,0),2*(x1-x0)*(z1-z0));
  // Compare the actual streamed Rapier ground and rendered high-detail triangle hits.
  const h=d.structures[0],v=vec(...h.at.slice(0,3)),down=vec(0,-1,0);
  phys.stream(v);phys.world.step();phys.world.updateSceneQueries();
  const raycaster=new T.Raycaster(),groundSamples=[];
  const probe=(x,z)=>{
    const top=height(x,z)+3,origin=vec(x,top,z);
    const bottom=top-phys.ray(origin,down,7);
    raycaster.set(origin,down);
    const hit=raycaster.intersectObjects(nearTerrain,false)[0];assert(hit);
    const delta=Math.abs(hit.point.y-bottom);
    assert(delta<.0001,'heightfield versus terrain triangles '+delta);
    groundSamples.push({x,z,bottom,delta});return bottom;
  };
  const baseY=[];
  const angle=T.MathUtils.degToRad(h.yaw);
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const point=vec(i*h.scale,0,j*h.scale).applyAxisAngle(vec(0,1,0),angle).add(v);
    baseY.push(probe(point.x,point.z));
  }
  const low=v.y-1.86*h.scale,high=v.y+.14*h.scale;
  const underside=Math.min(...baseY)-low,deckAbove=high-Math.max(...baseY);
  assert(underside>0&&deckAbove>0,'foundation not seated');
  for(const f of d.features){const [x,y,z]=f.points[0];probe(x,z);}
  const logicalGroundDelta=Math.max(...d.features.map(f=>{
    const [x,y,z]=f.points[0];return Math.abs(height(x,z)-y);
  }));
  const modelGroundDelta=Math.max(...d.features.map((f,i)=>Math.abs(groundSamples[81+i].bottom-f.points[0][1])));
  const visuals=resources['pavilion.glb'].scene,far=resources['pavilion-far.glb'].scene;
  buildInfrastructure(infra,phys,visuals);infra.updateMatrixWorld(true);
  const hall=infra.getObjectByName(h.id);assert(hall&&hall.children.length===1);
  const m=hall.matrixWorld.toArray();
  const farCopy=far.clone();farCopy.matrix.copy(hall.matrixWorld);farCopy.matrixAutoUpdate=false;farCopy.updateMatrixWorld(true);
  const hallView=inspectObject(hall),farView=inspectObject(farCopy);
  assert.equal(hallView.triangles,40204);assert.equal(farView.triangles,7422);
  assert(delta(hallView.aabb.flat(),farView.aabb.flat())<.00001);
  const paving=infra.children.filter(o=>o.isMesh).map(o=>packet(o));
  assert(paving.length>1&&paving[0].name==='network/way/'+d.ways[0].id);
  // Capture the game's real batching, including enough information to reapply
  // the canopy tint to leaves without tinting the trunk.
  const update=scenery(models,phys,deck);models.updateMatrixWorld(true);
  phys.world.step();phys.world.updateSceneQueries();
  const colliders=phys.world.colliders.len();
  const peak=vec(v.x,v.y+10,v.z);
  const roofColliderY=peak.y-phys.ray(peak,down,12);
  assert(Math.abs(roofColliderY-(v.y+8*h.scale))<.0001);
  const rows=[],registry={},watched=[];
  let maxDelta=0,primitives=0,maxColor=0,defaultLeaves=0;
  function approved(key){
    if(!registry[key]){
      const a=reg.requireApproved(key),donor=deck.getObjectByName(a.name);
      assert(a.approved&&donor&&a.license==='CC0-1.0');
      const stats=inspectObject(donor);
      const properties=[];
      donor.traverse(o=>{if(o.isMesh){
        const m=o.material;properties.push({name:m.name,roughness:m.roughness,metalness:m.metalness,
          normalScale:m.normalScale.toArray(),alphaTest:m.alphaTest,leaf:/^Leaves_/.test(m.name),
          map:m.map?.image?.wsSHA256||null,normal:m.normalMap?.image?.wsSHA256||null});
      }});
      registry[key]={id:a.id,name:a.name,license:a.license,category:a.category,sourcePack:a.sourcePack,
        sha256:a.sha256,archiveSha256:a.archiveSha256,origin:a.origin,size:a.size,
        declaredTriangles:a.triangles,triangles:stats.triangles,materials:properties,
        terrain:a.tags,lod:a.lod||null,collision:a.collision,sourceSHA256:stamps.webAssets['scenery.glb']};
    }
    return registry[key];
  }
  for(const f of d.features){
    assert.equal(f.kind,'model');
    const spec=approved(f.model);
    const instance=prefab(deck,f);instance.position.fromArray(f.points[0]);instance.updateMatrixWorld(true);
    const row={id:f.id,model:f.model,asset:spec.id,matrix:instance.matrixWorld.toArray(),solid:f.solid,
      point:f.points[0],yaw:f.yaw,scale:f.scale,layer:f.points[0][3],tint:f.tint??0xffffff,levels:[]};
    for(const variant of [f.model,spec.lod].filter(Boolean)){
      const a=approved(variant),obj=deck.getObjectByName(variant).clone();
      obj.matrix.copy(instance.matrixWorld);obj.matrixAutoUpdate=false;obj.updateMatrixWorld(true);
      const stats=inspectObject(obj);
      const prefix='cc0/'+variant+'/'+f.model+'/';
      const found=[],used=new Set(),tinted={};
      for(const cluster of models.children){
        if(!cluster.isInstancedMesh||!cluster.name.startsWith(prefix))continue;
        const val=new T.Matrix4();
        for(let i=0;i<cluster.count;i++){
          cluster.getMatrixAt(i,val);
          const error=delta(val.toArray(),row.matrix);
          if(error>.00005)continue;
          maxDelta=Math.max(error,maxDelta);
          const mat=cluster.material;assert(!used.has(mat.name));used.add(mat.name);
          if(cluster.instanceColor){
            const col=new T.Color();cluster.getColorAt(i,col);tinted[mat.name]=col.toArray();
            // The bush also uses Leaves_NormalTree. Native canopy fallback is
            // material-specific even when the model itself has the neutral tint.
            const canopy=/^Leaves_(NormalTree|TwistedTree|Pine)$/.test(mat.name);
            const expected=canopy&&row.tint===0xffffff?0x85bc62:row.tint;
            if(expected!==row.tint)defaultLeaves++;
            const missed=delta(col.toArray(),new T.Color(expected).toArray());
            maxColor=Math.max(maxColor,missed);assert(missed<1e-6);
          }
          found.push({prim:mat.name,slot:i,layer:variant===f.model?'base':'alternate'});
          if(spec.lod)watched.push({cluster,near:variant===f.model});
        }
      }
      assert.equal(found.length,a.materials.length,'native mesh parts');
      assert.deepEqual([...used].sort(),a.materials.map(m=>m.name).sort());
      primitives+=found.length;
      row.levels.push({model:variant,triangles:stats.triangles,bounds:stats.aabb,tinted,parts:found});
    }
    rows.push(row);
  }
  assert.equal(rows.length,job.grouped);
  const lodChecks=[];
  const camera=new T.PerspectiveCamera();
  for(const w of watched){
    const origin=vec().setFromMatrixPosition((()=>{const x=new T.Matrix4();w.cluster.getMatrixAt(0,x);return x;})());
    for(const [quality,radius] of [54,78,106,135].entries()){
      for(const offset of [-.25,.25]){
        camera.position.copy(origin).add(vec(radius+offset,0,0));
        update(camera,quality,false);
        assert.equal(w.cluster.visible,(offset<0)===w.near);
        lodChecks.push(true);
      }
    }
  }
  // Native paving triangles are the collision source. Probe their midpoints
  // away from all road edges, and compare with the highest visible surface.
  const deckMesh=infra.children.find(o=>o.name===paving[0].name);
  const pathDelta=[];
  for(const p of d.ways[0].points.slice(1,-1)){
    const start=vec(p[0],p[1]+2,p[2]);raycaster.set(start,down);
    const front=raycaster.intersectObjects([...nearTerrain,deckMesh],false)[0];assert(front);
    const actual=start.y-phys.ray(start,down,4);
    pathDelta.push(Math.abs(actual-front.point.y));
  }
  assert(Math.max(...pathDelta)<.00015);
  const trace={name,projectSHA256:job.projectSHA256,districtSHA256:job.districtSHA256,
    role:'isolated editor art',source:stamps.base,bounds:d.field.bounds,start:d.start,
    rows,registry,hall:{...h,matrix:m,near:hallView,far:farView},
    ground:surface,paving,way:d.ways[0],license:'Private game pavilion. Registered props CC0.',
    manualPavilionLOD:true,routeGrant:false,groundSamples};
  const payload=join(dir,'geometry.json');
  keep(payload,JSON.stringify(trace)+'\n');
  const proof={name,sha256:sha(payload),physicalGroundRays:groundSamples.length,foundationSamples:baseY.length,
    minimumFoundationEmbedM:underside,minimumDeckAboveGroundM:deckAbove,groundMeshDeltaM:Math.max(...groundSamples.map(g=>g.delta)),
    featurePointSurfaceDeltaM:modelGroundDelta,featureLogicalGroundDeltaM:logicalGroundDelta,
    collisionRoofDeltaM:Math.abs(roofColliderY-(v.y+8*h.scale)),pathRays:pathDelta.length,
    pathMaxDeltaM:Math.max(...pathDelta),candidateWorldColliders:colliders,
    placementMatrixMaxDelta:maxDelta,matchingPrimitives:primitives,defaultLeaves,maxColor,treeLODTransitions:lodChecks.length,
    pavementMeshCount:paving.length,gradeMeshTriangles:surface.reduce((n,g)=>n+g.index.length,0),
    modelCount:rows.length,nearHallTriangles:hallView.triangles,farHallTriangles:farView.triangles,
    hallUsesManualPreview:true,registryItems:Object.keys(registry).length,sourceUnchanged:true,production:false};
  for(const [f,code] of Object.entries(stamps.webAssets))assert.equal(sha(join(web,f)),code);
  keep(join(dir,'physics.json'),proof);
  console.log('NATIVE CAPTURE',JSON.stringify(proof));
 }finally{phys.world.free();}
}
assert(!globalThis.location&&!globalThis.sessionStorage);
const snapshot=JSON.stringify({districts,id:d.id,start:d.start});
globalThis.location=new URL('http://127.0.0.1/?studio=2');
globalThis.sessionStorage={getItem:key=>key==='windstars.studio.trial.2'?snapshot:null};
try{await withForge(runtime);}finally{delete globalThis.location;delete globalThis.sessionStorage;}
