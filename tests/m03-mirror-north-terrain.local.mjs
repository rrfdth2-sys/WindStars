// Actual 52 m base mesh, restricted in memory to one tile. No WebGL.
// Clip every overlapping render triangle to each emitted stone underside.
// The extrema of each affine patch occur at vertices of its clipped polygon.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {pin} from './m03-creekwind-host.local.mjs';
import {T,V,setup,fixture,ground,sha,root,x,z} from './m03-mirror-north-world.local.mjs';

const here='tests/m03-mirror-north-terrain.local.mjs';
const data=await setup('export {createMirrorNorth} from "./src/cartography/m03-mirror-north.local";');
const env={PROD:true,DEV:false,...Object.fromEntries([
  'M02_UNIFIED','M02_WORLD','M02_DUAL','M02_THROUGH','U01_JOINT','U01_G','U01_REGIONAL',
  'U01_NORTH','U01_SIGHT','U01_V2_COPY','U01_G_MANUAL_LIFT','U01_G_S43','M02_JADE_RETURN',
  'M02_UPLAND','RECOVERY_SEALED_FORGE','M02_UNIFIED_YARD','M02_UNIFIED_YARD_DOCK','M02_UNIFIED_YARD_BENCH',
  'M02_UNIFIED_YARD_SEAT','M02_YARD_SHAFT_CLOSED_RECEIVER','M02_YARD_SAFE_RELOAD',
].map(k=>['VITE_WS_'+k,'1'])),VITE_WS_U01_RETURN_MOUTH_PILOT:'lap',VITE_WS_U01_RETURN_COLD:pin['return.json'],
VITE_WS_M02_SHAFT_PIN:pin['shaft.json']};
const original=read('src/land.ts','utf8');
const isolated=original.replace('for (let i = -5; i < 5; i++)','for (let i = 0; i < 1; i++)')
  .replace('for (let j = -5; j < 5; j++)','for (let j = -2; j < -1; j++)')
  .replace('if(exteriorDistricts.length)exteriorTerrain(scene,withRock);','');
const main=read('src/main.ts','utf8'),art=read('src/cartography/m03-mirror-north.local.ts','utf8');
assert(main.includes('terrainQuality = terrain(scene)')&&!/camera\.zoom\s*=/.test(main));
assert(art.includes('far=(quality===0?22:27)+(level>=0?2:0)'));
assert(isolated.includes('for (let j = -2; j < -1; j++)')&&isolated.includes('for (let i = 0; i < 1; i++)'));
const out=await build({stdin:{contents:'export {terrain} from "./src/land"; export {mountM02Landscape} from "./src/cartography/m02-dual-entry";',
  resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'cjs',platform:'node',target:'node24',
  packages:'external',logLevel:'silent',define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true',
    'import.meta.env':JSON.stringify(env)},plugins:[{name:'mirror-one-tile',setup(b){
    b.onResolve({filter:/^@dimforge\/rapier3d-compat$/},()=>({path:'@dimforge/rapier3d-compat/rapier.es.js',external:true}));
    b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>a.importer.endsWith('active.ts')?
      {path:resolve(root,a.path.includes('flora')?'flora.json':'field-habitat-v1/districts.json')}:null);
    b.onLoad({filter:/[\\/]land\.ts$/},a=>a.path===resolve('src/land.ts')?{contents:isolated,loader:'ts'}:null);
  }}]});
const module={exports:{}};
new Function('module','exports','require',out.outputFiles[0].text)(module,module.exports,createRequire(import.meta.url));
await module.exports.mountM02Landscape();
const scene=new T.Scene(),quality=module.exports.terrain(scene);
assert.equal(scene.children.length,1);
const tile=scene.children[0];assert(tile.isLOD);
scene.updateMatrixWorld(true);
const mesh=tile.levels[0].object,g=mesh.geometry,pos=g.attributes.position;
assert.equal(mesh.material.name,'valley-floor');
assert.equal(pos.count,2809);
const vertices=[];
for(let i=0;i<pos.count;i++){
  const p=new V().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
  assert.equal(p.y,Math.fround(data.m.height(p.x,p.z)));
  vertices.push(p);
}
function clip(polygon,axis,edge,side){
  const out=[];
  for(const [k,a] of polygon.entries()){
    const b=polygon[(k+1)%polygon.length];
    const s=side*(a[axis]-edge),t=side*(b[axis]-edge);
    if(s>=0)out.push(a);
    if((s<0)!==(t<0))out.push(a.clone().lerp(b,s/(s-t)));
  }
  return out;
}
function area(v){
  let sum=0;
  for(let k=0;k<v.length;k++){
    const a=v[k],b=v[(k+1)%v.length];
    sum+=a.x*b.z-a.z*b.x;
  }
  return Math.abs(sum)*.5;
}
function check(f,object,level,instance){
  const piers=level.getObjectByName('piers'),v=piers.geometry.attributes.position,m=new T.Matrix4();
  piers.getMatrixAt(instance,m);
  m.premultiply(piers.matrixWorld);
  const inverse=object.matrixWorld.clone().invert();
  const foot=[],patches=[];
  for(let k=0;k<v.count;k+=3){
    const face=[0,1,2].map(j=>new V().fromBufferAttribute(v,k+j).applyMatrix4(m).applyMatrix4(inverse));
    if(face.every(p=>Math.abs(p.y)<1e-6))foot.push(face);
  }
  const box=new T.Box3().setFromPoints(foot.flat()),size=box.getSize(new V());
  const total=foot.reduce((s,t)=>s+area(t),0);
  assert(Math.abs(total-.36*.38)<1e-7&&Math.abs(total-size.x*size.z)<1e-8);
  let coverage=0,min=Infinity,max=-Infinity,maxHeightDiffM=0;
  for(let k=0;k<g.index.count;k+=3){
    let poly=[0,1,2].map(j=>vertices[g.index.getX(k+j)].clone().applyMatrix4(inverse));
    for(const axis of ['x','z']){
      poly=clip(poly,axis,box.min[axis],1);
      poly=clip(poly,axis,box.max[axis],-1);
    }
    const a=area(poly);
    if(a<1e-12)continue;
    coverage+=a;
    for(const local of poly){
      const p=local.clone().applyMatrix4(object.matrixWorld);
      const b=ground(f,p.x,p.z);assert(b.original);
      maxHeightDiffM=Math.max(maxHeightDiffM,Math.abs(p.y-b.xyz[1]));
      min=Math.min(min,local.y);max=Math.max(max,local.y);
    }
    patches.push({triangle:k/3,areaM2:a,vertices:poly.map(p=>p.toArray())});
  }
  assert(Math.abs(coverage-total)<1e-9);
  assert(min>.015&&max<.11&&maxHeightDiffM<.00002);
  return {lod:level.name,instance,footAreaM2:total,coveredAreaM2:coverage,minEmbedM:min,maxEmbedM:max,maxHeightDiffM,patches};
}
const f=fixture(data);
try{
  const camera=new T.PerspectiveCamera(56,850/460,.07,950),canvas={dataset:{}};
  camera.position.copy(f.game.p);
  f.a.createMirrorNorth(f.scene,f.phys,canvas,f.m.waters)(f.game.p,camera,0,false);
  const object=f.scene.getObjectByName('m03.mirror-north.moon-arc');assert(object);
  object.updateMatrixWorld(true);
  const lod=[];
  const center=new V(x,3.373629,z);
  for(const q of [0,1,2,3]){
    quality(q);
    const visibleM=q===0?24:29;
    const worstTileM=visibleM+center.distanceTo(tile.position);
    assert(worstTileM<tile.levels[1].distance&&camera.zoom===1);
    lod.push({q,visibleM,worstTileM,simplifyAtM:tile.levels[1].distance});
  }
  const feet=object.children.flatMap(level=>[0,1].map(i=>check(f,object,level,i)));
  assert.equal(feet.length,4);
  const report={status:'PASS_FULL_FOOTPRINT_RENDER_MESH',entrySHA256:sha(main),landSHA256:sha(original),
    isolatedSHA256:sha(isolated),artSHA256:sha(art),testSHA256:sha(read(here)),pin,
    scope:'One original 52 m terrain tile. In-memory restriction skips other tiles and exterior drawing only. Full-resolution height and index buffers, no shaders, rasterization, browser or frame-rate claims.',
    tile:{center:tile.position.toArray(),vertices:pos.count,indices:g.index.count,
      positionsSHA256:sha(pos.array),indexSHA256:sha(g.index.array),lod},feet,browser:'NOT RUN',device:'NOT RUN'};
  if(process.argv[2])write(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(report.status,report.tile,feet.map(({patches,...f})=>({...f,triangles:patches.length})));
}finally{f.phys.world.free()}
