// Exact baked G terrain and original local optics. No WebGL, touch, or new build.
import {createServer} from 'vite';
import * as T from 'three';
import assert from 'node:assert/strict';
import { readFileSync as read,writeFileSync as write,mkdtempSync } from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [p]=process.argv.slice(2);assert(p,'node tests/u01-g-ravine-optics-local.mjs EXACT_WEB_DIRECTORY');
const {source:pins,result}=JSON.parse(read(p+'.receipt.json'));
assert.equal(result.sha256,'1406b72ef053714a7eb1d6ea58c8b24ca4678bd45fdab80396b5470b6ec18517');
assert.equal(pins.world,'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
const original=JSON.parse(read(p+'.districts.json')), instances=JSON.parse(read(p+'.instances.json')), creek=original.find(x=>x.id==='creekwind');
const ids=new Set(instances.map(x=>x.id));assert.equal(ids.size,51);
assert.deepEqual(creek.features.filter(x=>ids.has(x.id)),instances);
creek.features=creek.features.filter(x=>!ids.has(x.id));const originalBytes=JSON.stringify(original,null,2)+"\n";
assert.equal(createHash('sha256').update(originalBytes).digest('hex'),pins.world);
const district=join(mkdtempSync(join(tmpdir(),'ws-u01-ravine-native-')),'districts.json');
write(district,originalBytes,{flag:'wx',mode:0o600});
Object.assign(process.env,{NODE_ENV:'production',WS_M02_PUBLIC:p,WS_U01_FLORA_INSTANCES:p+'.instances.json',
WS_M02_DISTRICTS:district,WS_M02_DISTRICT_SHA256:pins.world,WS_U01_FLORA_SHA256:pins.surfaceFlora,
WS_U01_JOINT:'1',WS_U01_REGIONAL:'1',WS_U01_NORTH:'1',WS_U01_SIGHT:'1',
WS_M02_DUAL:'1',WS_M02_THROUGH:'1',WS_U01_V2_COPY:'1',WS_U01_G:'1',
WS_U01_G_FIELD_SCENERY:'1',WS_U01_G_LAKE_OPTICS:'1',WS_U01_DWELLING_PIXELS:'',WS_U01_G15_COURT:''});
globalThis.location={origin:'https://appassets.androidplatform.net', pathname:'/index.html',search:'',hash:''};
const server=await createServer({configFile:'vite.m02-world.config.ts',mode:'production',appType:'custom',logLevel:'error',
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {waters,pool}=await server.ssrLoadModule('/src/cartography/water/map.ts');
 const {height}=await server.ssrLoadModule('/src/land.ts');
 const {diveOptics,flowMap}=await server.ssrLoadModule('/src/water/optics.ts');
 const query=(xyz,q=0)=>{
  const [x,y,z]=xyz,p={x,y,z},column=waters.sample(p,8,.22),wet=pool(p,8);
  const scene=new T.Scene(),sky={sun:new T.DirectionalLight(),ambient:new T.HemisphereLight()},cam=new T.PerspectiveCamera();
  scene.fog=new T.FogExp2(0x889aaa,.00276);cam.position.set(...xyz);
  const optic=diveOptics(scene,sky);optic.update(cam,q,8,1);
  const {body,particles,beams,submerged,density}=optic.stats;
  return {xyz,bed:height(x,z),body:column?.body.id??'',waterY:column?.surfaceY??null,
      depth:column?.depth??null,current:column?.current??null,pool:!!wet,optics:{body,particles,beams,submerged,density}};
 };
 const old={riverCore:[175.35,-1.66,-7.39],nearBankStart:[173.2,-.60,.78],nearBankDeparture:[172.86,-.61,1.249],
   shoreline:[172.96,.70,2.272],dryStable:[173.04,1.85,3.099],overWaterEye:[173.09,.365,-5.402],
   belowBankEye:[172.95,-.2,3.10],shallow:[173.14,-.36,1.6],closerDeep:[173.73,-1.35,-4.80],
   dryOutsideClip:[205.3,-1,-7.60],wetEye:[175.321,-.61,-13.64],playerDive:[175.35,-1.66,-7.39]};
 const measurements=Object.fromEntries(Object.entries(old).map(([k,xyz])=>[k,query(xyz)]));
 assert.equal(measurements.riverCore.body,'ravine');assert(measurements.riverCore.pool);
 assert(measurements.riverCore.optics.particles===52&&measurements.riverCore.optics.submerged===1);
 assert.equal(measurements.dryStable.body,'');assert(!measurements.dryStable.pool&&measurements.dryStable.optics.particles===0);
 assert.equal(measurements.overWaterEye.optics.particles,0);
 assert.equal(measurements.nearBankStart.body,'ravine');
 assert(Math.hypot(measurements.playerDive.current.x,measurements.playerDive.current.z)>.3);
 const flow=flowMap();assert.equal(flow.image.data.length,262144);flow.dispose();
 console.log(JSON.stringify({scope:'Native exact G source+district S4 query and Three optics object state only, no renderer/locomotion/old-slot claim',measurements}));
}finally{await server.close();}
