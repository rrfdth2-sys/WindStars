// Run from the verification root, beside the user's isolated R20 source and inputs.
import {readFileSync as read, writeFileSync as write,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const hash=b=>createHash('sha256').update(b).digest('hex');
function input(file,expected){
  const text=read(file,'utf8'); assert.equal(hash(text),expected,file); return text;
}
const t='source/tests/';
input(t+'m03-creekwind-host.local.mjs','349fbb1cc463f90ddf57d790214ed9bb9dd4199662922e86349418ae1d1e6c95');
const src=input(t+'m03-jade-link-host.local.mjs','d3513f6c01785f1fe9e509c7614151c78afd8794c629b9e5afb1dade2de7702b');
const test=src.replace('const entry=[',`const entry=[
 'export {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";',
 'export {starCourt} from "./src/world/starCourt";',
 'export {falls} from "./src/water/falls";',
 'export {expedition} from "./src/water/expedition";',
 'export {reef} from "./src/water/reef";',
 'export {valley} from "./src/valley";',
 'export {scenery} from "./src/world/scenery";',
 'export {blockers} from "./src/nature";',
 'export {dist, path, beginLandmarks} from "./src/land";',
 'export {monuments} from "./src/art";',
 'export {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";',
 'export {createMoonWalk} from "./src/cartography/m03-moon-walk.local";',
 'export {openM02WorldRail as openSilver} from "./src/cartography/m02-silver-foothills-entry";',
 'export {openTideShaft} from "./src/cartography/m02-shaft-entry";',
 'export {gain} from "./src/controls";',
`).replace('packages:\'external\',','')
 .replace("b.onResolve({filter:/^@dimforge",`b.onResolve({filter:/^three$/},()=>({path:"three",external:true}));
    b.onResolve({filter:/^@dimforge`)
 .replace("const rail=await m.openM02WorldRail({scene,phys,game,hero,canvas,",`
  const owner=process.env.M03_OWNER;
  assert(['joint','silver','tide'].includes(owner));
  const mount=owner==='joint'?m.openM02WorldRail:owner==='silver'?m.openSilver:m.openTideShaft;
  const rail=await mount({scene,phys,game,hero,canvas,
    ...(owner==='tide'?{combined:true}:{}),`)
 .replace("return {rail,game,world,d,phys,scene,click,sync","return {rail,game,world,d,phys,scene,canvas,lod,corners,fixed,click,sync");

// R20 also instantiates valley and WorldCore. The original path crosses the
// corner pavilion. Keep its literal model, three colliders, other houses,
// district assemblies, moving props and world identities in the test.
const loadWorld=`
  let saves=0;
  m.atmosphere(scene);m.beginLandmarks();m.meadow(scene);m.monuments(scene);
  if(m.waters.ports.length)m.shieldBanks(scene,m.waters);
  const loader=new m.GLTFLoader().setMeshoptDecoder(m.MeshoptDecoder).register(()=>({name:'NO_IMAGES',loadTexture:()=>Promise.resolve(new T.Texture())}));
  const load=async(name,pin)=>{
    const bytes=read(resolve(root,'field-habitat-v1/web/'+name+'.glb'));
    assert.equal(sha(bytes),pin);
    return (await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
  };
  const house=await load('pavilion','e0b00a21b62f9e806d8bcc8e1f578975e45d451cbbfc3a37c27c86122a28c15c');
  const far=await load('pavilion-far','8c96697b11121e0f7316ceb34cb9e5d54644a890ec645f1fb9fda80253f58e1a');
  const decor=await load('scenery','1ae7b576bf0bad72e76cbbf9d21495ce4d9c44ecb9ace35147c08908e61c63ed');
  assert.equal(sha(read('src/valley.ts')),'f994fdfdeee572dcc607b33678167fe5424b6b66c936bff65510c1427de27939');
  const zone=m.valley(scene,phys,house,far,decor);
  const home=scene.children.find(o=>o.isLOD&&o.position.x===-34&&o.position.z===-81);
  assert(home&&home.levels.length===2);
  const corners=[];
  phys.world.forEachCollider(c=>{
    const a=c.translation(),q=c.rotation();
    if(Math.hypot(a.x+34,a.z+81)>.001)return;
    const b=c.halfExtents();corners.push({center:[a.x,a.y,a.z],rotation:[q.x,q.y,q.z,q.w],half:[b.x,b.y,b.z]});
  });
  corners.sort((a,b)=>a.center[1]-b.center[1]);
  assert.equal(corners.length,3);
  const world=new m.WorldCore(scene,phys,house,decor,[],m.migrate({open:[0,1],found:[5,20]}),()=>{},()=>saves++);
  m.starCourt(scene,phys);
  const lod=m.scenery(scene,phys,decor);assert(m.blockers.length>1000);
  m.falls(scene,phys,decor);m.expedition(scene,phys,decor);m.reef(scene,phys,decor);
  await world.cavern.artsReady;
  const game=new m.Adventure(scene,phys,zone,()=>{}),toasts=[];
  const fixed=phys.world.colliders.len();
`;
const start=test.indexOf('  const world=Object.assign(Object.create(m.WorldCore.prototype)');
const end=test.indexOf('  const bones=new Map()',start);
assert(start>0&&end>start);
const actual=(test.slice(0,start)+loadWorld+test.slice(end))
  .replace('globalThis.fetch=async n=>{',`
globalThis.self=globalThis;
globalThis.ProgressEvent??=class extends Event{constructor(t,fields){super(t);Object.assign(this,fields)}};
globalThis.createImageBitmap??=async b=>{assert(b instanceof Blob&&b.size>0);return {width:1,height:1,close(){}}};
const localBlob=globalThis.fetch;
globalThis.fetch=async n=>{
  const u=n instanceof Request?n.url:String(n);
  if(u.startsWith('blob:nodedata:'))return localBlob(n);
  const base='https://appassets.androidplatform.net/e10b-assets/objects/';
  if(u.startsWith(base)){
    const key=u.slice(base.length);
    assert(/^[a-f0-9]{64}[.](bin|gltf|png|jpg)$/.test(key));
    return new Response(read(resolve(root,'field-habitat-v1/web/e10b-assets/objects',key)));
  }
  `)
  .replace('export async function open({surveyOnly=false}={})','export async function open()');
assert.equal(hash(actual),'558aae0327fa9d52e9b8961572da2545ff416cfe437f8a79e866ee759357fdea');
const worldFile=t+'m03-moon-world.mjs';
if(existsSync(worldFile))assert.equal(read(worldFile,'utf8'),actual);else write(worldFile,actual,{flag:'wx'});
console.log('M03 world host',hash(actual));
