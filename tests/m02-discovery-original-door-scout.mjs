import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {createRequire} from 'node:module';import {dirname,join} from 'node:path';
globalThis.document={createElement(){return {getContext(){return {createRadialGradient(){return {addColorStop(){}}}, fillRect(){}}}}}};
globalThis.location={origin:'https://appassets.androidplatform.net',pathname:'/index.html',href:'https://appassets.androidplatform.net/index.html',search:'',hash:''};
const rp=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const s=await createServer({configFile:'vite.m02-world.config.ts',mode:'production',resolve:{alias:{'@dimforge/rapier3d-compat':rp}},appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await s.ssrLoadModule(rp)).default;
 await R.init();const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),canvas={dataset:{}};
 const {Physics}=await s.ssrLoadModule('/src/physics.ts'),{excavation}=await s.ssrLoadModule('/src/cartography/excavation.ts');
 const {cellAt}=await s.ssrLoadModule('/src/cartography/cells.ts'),{waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
 const {atmosphere}=await s.ssrLoadModule('/src/sky.ts');atmosphere(scene);
 const phys=new Physics();excavation(scene,phys);phys.world.updateSceneQueries();
 const V=T.Vector3,Q=T.Quaternion,shape=phys.capsule.shape,eye=.94;
 const down=new V(0,-1,0);
 const rows=[];
 for(let x=-89.7;x<=-85.6;x+=.3)for(let z=-159;z<=-154.4;z+=.23){
  const cell=cellAt(x,z),o=new V(x,-25,z),r=new R.Ray(o,down);
  const hit=phys.world.castRay(r,6,true,undefined,undefined,phys.capsule);
  rows.push({x,z,old:cell?.id??null,y:hit?o.y-hit.timeOfImpact:null,wet:!!waters.sample({x,y:-25.49,z},0)});
 }
 const point={x:-66,y:-24.089634229872658,z:-160};
 const hit=phys.world.castShape(new V(-88,-26+eye,-158),new Q(),new V(0,.18,4),shape,.022,1,true,undefined,undefined,phys.capsule);
 const {mountSealedDiscovery}=await s.ssrLoadModule('/src/cartography/m02-discovery-sealed.ts');
 const oldCount=phys.world.colliders.len(),host={scene,phys,canvas:{dataset:{}}};mountSealedDiscovery(host);
 const pocketProbe=[];
 for(const x of [-67,-66.5,-66,-65.5,-65])for(const z of [-161,-160.5,-160,-159.5,-159]){
  const p=new V(x,point.y+.7,z),r=phys.world.castRay(new R.Ray(p,down),2.2,true,undefined,undefined,phys.capsule);
  pocketProbe.push({x,z,support:r?p.y-r.timeOfImpact:null});
 }
 const rock=scene.getObjectByName('network/rock'),g=rock.geometry,p=g.attributes.position,idx=g.index;
 const candidates=[];
 for(let i=0;i<idx.count;i+=3){const t=[0,1,2].map(j=>new V().fromBufferAttribute(p,idx.getX(i+j)).toArray());
  if(t.every(v=>Math.abs(v[2]+156)<.001)&&t.some(v=>v[0]>=-89&&v[0]<=-84)&&t.some(v=>v[1]<-24))
   candidates.push({triangle:i/3,vertices:t});}
 console.log(JSON.stringify({scope:"Read-only sealed original host excavation, actual capsule, no edits",ground:rows.filter(p=>p.old&&p.y!==null).length,unsupported:rows.filter(p=>!p.old&&p.y===null).length,wet:rows.filter(p=>p.wet).length,
 blocking:{found:!!hit,toi:hit?.time_of_impact},
 doorway:{axis:"z",datum:-156,tangentX:-87,wallTopFromDatumM:2.73,caveSide:"z<-156 (in-game north)",measuredExitSide:"z>-156 (in-game south)"},
 candidateTriangles:candidates.slice(0,24),sidePocket:(()=>{
   const {x,y,z}=point;
   const before=phys.world.castRay(new R.Ray(new V(x,y+.6,z),down),3,true,undefined,undefined,phys.capsule);
   return {xyz:[x,y,z],currentFloorHit:!!before,certifiedEscape:false,addedColliderCount:phys.world.colliders.len()-oldCount,pocketProbe};
 })(),probe:rows.filter(p=>Math.abs(p.x+87.9)<.05)},null,2));
 phys.world.free();world.free();
}finally{await s.close();}
