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
 .replace("const game=new m.Adventure(scene,phys,{},()=>{}),toasts=[];","")
 .replace("m.atmosphere(scene);m.meadow(scene);","m.atmosphere(scene);m.beginLandmarks();m.meadow(scene);m.monuments(scene);")
 .replace("const bones=new Map()",`
  // Use the original glTF geometry, scene transforms and streamed blockers.
  // No image decoding in this Node host. WebGL uses the complete asset.
  const bytes=read(resolve(root,'field-habitat-v1/web/scenery.glb'));
  assert.equal(sha(bytes),'1ae7b576bf0bad72e76cbbf9d21495ce4d9c44ecb9ace35147c08908e61c63ed');
  const loader=new m.GLTFLoader().register(()=>({name:'NO_IMAGES',loadTexture:()=>Promise.resolve(new T.Texture())}));
  const model=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const lod=m.scenery(scene,phys,model.scene);
  assert(m.blockers.length>1000);
  // R20 constructs Adventure only after scenery has registered its blockers.
  const game=new m.Adventure(scene,phys,{},()=>{}),toasts=[];
  const bones=new Map()`)
 .replace("const rail=await m.openM02WorldRail({scene,phys,game,hero,canvas,",`
  const owner=process.env.M03_OWNER;
  assert(['joint','silver','tide'].includes(owner));
  const mount=owner==='joint'?m.openM02WorldRail:owner==='silver'?m.openSilver:m.openTideShaft;
  const rail=await mount({scene,phys,game,hero,canvas,
    ...(owner==='tide'?{combined:true}:{}),`)
 .replace("return {rail,game,world,d,phys,scene,click,sync","return {rail,game,world,d,phys,scene,canvas,lod,click,sync");
assert(['createMoonWalk','NO_IMAGES','scene,canvas,lod','/^three$/'].every(x=>test.includes(x))&&!test.includes("packages:'external'"));
const file=t+'m03-moon-r20.mjs';
if(existsSync(file))assert.equal(read(file,'utf8'),test);else write(file,test,{flag:'wx'});
console.log('M03 native harness',hash(test));
