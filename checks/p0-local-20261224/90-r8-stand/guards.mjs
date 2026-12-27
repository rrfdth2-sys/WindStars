// Small, isolated Rapier controls. No live vehicle, real profile or player save.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join,dirname} from 'node:path';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [base,out]=process.argv.slice(2),code=resolve(base,'90/coach'),here=dirname(fileURLToPath(import.meta.url));
const pin=JSON.parse(read(join(here,'build.json')));
assert.deepEqual(pin,JSON.parse(read(join(base,'identity.json'))));
const require=createRequire(join(code,'package.json')), {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')));
const rapier=join(dirname(require.resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const flags=['VITE_WS_PRIVATE_P0_MOTION_83','VITE_WS_PRIVATE_P0_COACH_67','VITE_WS_M02_UNIFIED','VITE_WS_PRIVATE_M02_R8_COACH','VITE_WS_PRIVATE_P0_CABIN_85','VITE_WS_PRIVATE_P0_STAND_90'];
const vite=await createServer({root:code,cacheDir:resolve(base,'unit-cache'),configFile:false,mode:'production',logLevel:'error',
 resolve:{alias:{'@dimforge/rapier3d-compat':rapier}},server:{middlewareMode:true,ws:false,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:Object.fromEntries(flags.map(k=>['import.meta.env.'+k,'"1"']))});
try{
 const {installLocalIndex,returnedSeat90}=await vite.ssrLoadModule('/src/world/local-index.ts');
 const R=(await vite.ssrLoadModule(rapier)).default;await R.init();
 const v=(x=0,y=0,z=0)=>({x,y,z}),down=v(0,-1),ray=x=>new R.Ray(v(x,1.3),down);
 const report={rapier:R.version(),source:pin.source,module:createHash('sha256').update(read(join(code,'src/world/local-index.ts'))).digest('hex'),control:[],cases:[]};
 assert.equal(R.version(),'0.17.3');
 function create(){
   const w=new R.World(v()),b=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()),c=w.createCollider(R.ColliderDesc.capsule(.56,.3),b);
   const floor=w.createCollider(R.ColliderDesc.cuboid(6,.1,6).setTranslation(0,-1.1,0));
   const prop=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(4,0,0));
   const sphere=w.createCollider(R.ColliderDesc.ball(.15),prop);
   w.updateSceneQueries();return {w,b,c,floor,prop,sphere};
 }
 {
   const {w,b,c}=create();
   const state=()=>{
     const x=c.translation().x,p=c.translation(),ids=[];
     w.collidersWithAabbIntersectingAabb(p,v(.32,.87,.32),x=>{ids.push(x);return true});
     const q=w.castRayAndGetNormal(ray(x),3,true),l=w.intersectionWithShape(p,c.rotation(),new R.Ball(.1));
     const r=[c.isEnabled(),ids.includes(c),q?.collider===c,l===c,c.intersectsRay(ray(x),3)];report.control.push(r);
   };
   state();c.setEnabled(false);state();w.updateSceneQueries();state();b.setNextKinematicTranslation(v(.13));w.step();state();c.setEnabled(true);state();w.updateSceneQueries();state();
   assert.deepEqual(report.control,[[true,true,true,true,true],[false,true,true,true,true],[false,false,false,false,true],[false,false,false,false,true],[true,false,false,false,true],[true,true,true,true,true]]);
   w.free();
 }
 const check=(name,test)=>{
   const {w,b,c,floor,prop,sphere}=create(),canvas={},controller=w.createCharacterController(.012);
   let owner=c,ok=true,builds=0;
   const update=w.queryPipeline.raw.update;
   w.queryPipeline.raw.update=function(...a){const r=update.apply(this,a);builds++;return r};
   const phys={world:w,body:b,capsule:c,controller};
   const envelope=(k,a)=>k==='castRayAndGetNormal'?{min:[a[0].origin.x,-1.7,0],max:[a[0].origin.x,1.3,0]}:null;
   installLocalIndex(phys,canvas,[{c,radius:.86},{c:sphere,radius:.15}],()=>ok,envelope);
   if(name!=='unbound')returnedSeat90(w,()=>owner);
   const scan=()=>w.castRayAndGetNormal(ray(.13),3,true).collider;
   const step=(x=.13)=>{b.setNextKinematicTranslation(v(x));w.step()};
   const reset=()=>{c.setEnabled(false);w.updateSceneQueries();builds=0};
   const count=n=>assert.equal(builds,n,name);
   test({w,b,c,phys,floor,prop,sphere,scan,step,reset,count,owner:x=>{owner=x},off:()=>{ok=false}});
   const s=canvas.__p0LocalRead();report.cases.push({name,builds,steps:s.steps,why:s.why,demand:s.demand});
   w.free();
 };
 check('unbound',({reset,scan,step,count,floor})=>{reset();step();assert.equal(scan(),floor);count(1)});
 check('disabled at both ends',({reset,scan,step,count,floor})=>{reset();step();assert.equal(scan(),floor);count(0)});
 check('wrong witness',({reset,scan,step,count,floor,owner})=>{reset();owner(floor);step();assert.equal(scan(),floor);count(1)});
 check('witness ended',({reset,scan,step,count,floor,owner})=>{reset();step(.06);count(0);owner(undefined);step();assert.equal(scan(),floor);count(1)});
 check('enabled before solve',({c,step,count,scan})=>{step();assert.equal(scan(),c);count(1)});
 check('disable before refresh',({c,scan,floor,count})=>{c.setEnabled(false);assert.equal(scan(),floor);count(1)});
 check('reenable before next solve',({reset,step,scan,count,c})=>{reset();step();count(0);c.setEnabled(true);assert.equal(scan(),c);count(1)});
 check('another moving collider',({reset,step,scan,count,prop,sphere})=>{reset();prop.setNextKinematicTranslation(v(.13));step();assert.equal(scan(),sphere);count(1)});
 check('new static obstacle',({reset,step,scan,count,w})=>{reset();step();const blocker=w.createCollider(R.ColliderDesc.ball(.15).setTranslation(.13,0,0));assert.equal(scan(),blocker);count(1)});
 check('foreign identity',({reset,step,scan,count,phys,sphere,floor})=>{reset();phys.capsule=sphere;step();assert.equal(scan(),floor);count(1)});
 check('full fallback',({reset,step,scan,count,off,floor})=>{reset();off();step();assert.equal(scan(),floor);count(1)});
 check('periodic update',({reset,step,scan,count,floor})=>{reset();for(let j=0;j<60;j++){step(.002*(j+1));assert.equal(scan(),floor);count(j===59?1:0)}});
 write(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('PASS original Rapier control and',report.cases.length,'index checks');
}finally{await vite.close()}
