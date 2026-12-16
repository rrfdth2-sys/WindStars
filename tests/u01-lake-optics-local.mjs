// L0/L1 only: exact private production receipts, real S4 queries and
// Three objects. Does not create a renderer, movement, frames or Android claims.
// node tests/u01-lake-optics-local.mjs TERRAIN OFF ON DONOR_RECEIPT
import assert from 'node:assert/strict';
import {readFileSync as read,readdirSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {createServer} from 'vite';
import * as T from 'three';

const [terrain,off,on,donorPath]=process.argv.slice(2);assert(donorPath);
const sha=b=>createHash('sha256').update(b).digest('hex'),json=n=>JSON.parse(read(n));
const exactWorld='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4';
const previous=json('checks/u01/g-field-scenery-touch.json'),donor=json(donorPath);
assert.equal(sha(read(terrain)),exactWorld);
assert.equal(donor.sourceSHA256['src/water/presentation-profile.ts'],'65582208f751a57bfb6372930cb041e64ef29555c3a49fa8b8423ba06ae39c89');
const oldBudgets=donor.L1.component.checks.map(x=>x.particles);
assert.deepEqual(oldBudgets,[36,76,132,192]);
const measure=root=>{
 const metadata=json(root+'.receipt.json'),files=readdirSync(root,{recursive:true}).sort().flatMap(name=>{
  const p=join(root,name),s=lstatSync(p);assert(!s.isSymbolicLink());
  return s.isFile()?[{name,bytes:s.size,sha256:sha(read(p))}]:[];
 });
 assert.deepEqual(metadata.result,{files:files.length,bytes:files.reduce((n,x)=>n+x.bytes,0),sha256:sha(JSON.stringify(files))});
 return {...metadata,files};
};
const a=measure(off),b=measure(on);
assert.deepEqual(a.result,previous.production);
const {lakeOptics,...pins}=b.source;
assert.equal(lakeOptics,'moon-lake-L0-existing-S4-render-budget-v1');assert.deepEqual(pins,a.source);
const media=r=>r.files.filter(x=>x.name!=='index.html'&&!x.name.startsWith('assets/'));
assert.deepEqual(media(b),media(a));
assert.equal(media(a).length,69);assert.equal(b.files.length,a.files.length);
assert(read(off+'.instances.json').equals(read(on+'.instances.json')));
assert.equal(sha(read(on+'.instances.json')),pins.surfaceFlora);
const initial={...process.env};
const variables={NODE_ENV:'production',WS_U01_JOINT:'1',WS_U01_REGIONAL:'1',WS_U01_NORTH:'1',WS_U01_SIGHT:'1',
 WS_M02_DUAL:'1',WS_M02_THROUGH:'1',WS_U01_V2_COPY:'1',WS_U01_G:'1',WS_U01_G_FIELD_SCENERY:'1',
 WS_M02_DISTRICTS:resolve(terrain),WS_M02_DISTRICT_SHA256:exactWorld,WS_U01_FLORA_SHA256:pins.surfaceFlora};
const positions={lake:[12,-2,52],ravine:[176,-.45,-7.682],aboveLake:[12,.7,53],outside:[-999,-2,-999]};
async function run(root,trial){
 Object.assign(process.env,variables,{WS_M02_PUBLIC:resolve(root),WS_U01_FLORA_INSTANCES:resolve(root+'.instances.json'),
  WS_U01_G_LAKE_OPTICS:trial?'1':'',WS_U01_DWELLING_PIXELS:'',WS_U01_G15_COURT:''});
 globalThis.location={origin:'https://appassets.androidplatform.net',pathname:'/index.html',search:'',hash:''};
 const server=await createServer({configFile:resolve('vite.m02-world.config.ts'),mode:'production',appType:'custom',logLevel:'error',
   server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {waters}=await server.ssrLoadModule('/src/cartography/water/map.ts');
  const {diveOptics,flowMap}=await server.ssrLoadModule('/src/water/optics.ts');
  const rows=[];
  for(const [site,xyz] of Object.entries(positions))for(let quality=0;quality<4;quality++){
   const scene=new T.Scene(),sky={sun:new T.DirectionalLight(),ambient:new T.HemisphereLight()},cam=new T.PerspectiveCamera();
   scene.fog=new T.FogExp2(0x889aaa,.006);cam.position.set(...xyz);
   const optic=diveOptics(scene,sky),silt=scene.getObjectByName('s4/silt'),shafts=scene.getObjectByName('s4/shafts');
   const field=()=>JSON.stringify(waters.sample(cam.position,8,0.22));
   const column=field();optic.update(cam,quality,8,1);assert.equal(column,field());
   assert.equal(scene.children.length,2);assert(silt&&shafts);
   assert.equal(optic.stats.particles,silt.visible?silt.geometry.drawRange.count:0);
   assert.equal(optic.stats.beams,shafts.visible?shafts.count:0);
   rows.push({site,quality,stats:{...optic.stats},column:sha(column),haze:scene.fog.color.toArray(),sun:sky.sun.intensity});
  }
  const texture=flowMap(),hash=sha(texture.image.data);texture.dispose();return{rows,flowMap:hash};
 }finally{
  await server.close();delete globalThis.location;
  for(const k of Object.keys(process.env))if(!(k in initial))delete process.env[k];
  Object.assign(process.env,initial);
 }
}
const c=await run(off,false),p=await run(on,true);
assert.equal(c.flowMap,p.flowMap);
const match=[];
for(let i=0;i<c.rows.length;i++){
 const x=c.rows[i],y=p.rows[i];
 if(x.site!=='lake'){assert.deepEqual(y,x);continue;}
 const quality=x.quality,{particles:cp,beams:cb,...old}=x.stats,{particles:tp,beams:tb,...newer}=y.stats;
 assert.deepEqual(newer,old);assert.equal(y.column,x.column);assert.deepEqual(y.haze,x.haze);assert.equal(y.sun,x.sun);
 assert.equal(old.body,'moon-lake');assert.equal(old.depth,2);assert.equal(old.submerged,1);
 assert.equal(cp,[52,100,175,256][quality]);assert.equal(tp,oldBudgets[quality]);
 assert(cb<=[0,4,8,12][quality]&&tb<=[0,3,6,8][quality]&&tb<=cb);
 match.push({quality,oldPoints:cp,newPoints:tp,oldShafts:cb,newShafts:tb,oldCap:[0,4,8,12][quality],newCap:[0,3,6,8][quality]});
}
const site=key=>c.rows.filter(x=>x.site===key);
assert(site('ravine').every(r=>r.stats.body==='ravine'&&r.stats.particles>0));
assert([...site('aboveLake'),...site('outside')].every(r=>r.stats.submerged===0&&r.stats.particles===0));
console.log(JSON.stringify({
 schema:'windstars.u01.g-lake-optics-graded/1',stage:'PASS L0/L1 exact builds and native S4 optics kernel only',
 sourceBaseline:previous.source,previousReceipt:sha(read('checks/u01/g-field-scenery-touch.json')),
 ancestor:'49de70ae96217fb7c356bb05e28964af78568383',donor:'dab33510dabc86a428c83e8cf3f28be8ceff74a6',
 donorReceipt:sha(read(donorPath)),donorOpticsProfile:donor.sourceSHA256['src/water/presentation-profile.ts'],
 scope:'Numerical host-side W14 budget only; no donor shader, preset, R2 model, texture or licensing expansion.',
 selector:'WS_U01_G_LAKE_OPTICS=1 with exact composed G; off returns the complete preceding composed Web byte-for-byte',
 protectedInputs:{world:exactWorld,flora:pins.surfaceFlora,save:pins.saveScope,rail:pins.regional,scenery:pins.sceneryDerivative,
  expectedExistingAuthoredResources:69,authoredResourcesAdded:0,waterFlowTextureSha256:p.flowMap},
 control:a.result,trial:b.result,deltaBytes:b.result.bytes-a.result.bytes,rows:match,unchangedOtherCases:12,
 fixtures:positions,scopeNote:'Points and shaft caps are geometry/instancing limits; not a measured framerate or memory benefit.',
 realWebTouch:'NOT RUN',android:'NOT RUN',signing:'NOT RUN',package:'NOT BUILT',release:'HOLD'
},null,2));
