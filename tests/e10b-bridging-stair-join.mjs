import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {withBrowser} from './browser.mjs';
import {pilot} from './network-controls.mjs';

const dir=process.argv[2];
const guarded=process.argv[3]==='--guarded'||process.argv[3]==='--guarded-auto-climb';
const roleNoAutoClimb=guarded&&process.argv[3]==='--guarded';
if(process.argv[3]&&!guarded)throw Error('unknown fixture variant');
if(process.argv.slice(4).some(arg=>arg!=='--floor-control')||process.argv.length>5)
 throw Error('unknown floor variant');
const originY=guarded&&process.argv[4]!=='--floor-control'?25:13;
if(!dir) throw Error('usage: node tests/e10b-bridging-stair-join.mjs RECEIPT_DIR');
mkdirSync(dir,{recursive:true});
const glbSha=createHash('sha256').update(readFileSync('public/__e10b_bridging/bridging-stairs.glb')).digest('hex');
assert.equal(glbSha,'e99f780b97992a388c79cedea7ab0371dfa47fa3cb7b71a489bf324f50940a08');
let receipt;
await withBrowser(async page=>{
 await pilot(page);
 receipt=await page.evaluate(async ({guarded,roleNoAutoClimb,originY})=>{
  const {inspectCandidates,fixtureThree}=await import('/tests/e10b-bridging-collision.fixture.ts');
  const {game,phys,p,camera,renderer,scene}=debug;
  const {BoxGeometry,Mesh,MeshStandardMaterial}=fixtureThree;
  const origin={x:4,y:originY,z:120};
  const {x,y,z}=origin, width=2.60;
  const north=y+.78, south=y;
  const q=await inspectCandidates('stairs',origin);
  const half=q.result.dimensions[2]/2;
  const material=new MeshStandardMaterial({color:0x837966,roughness:.92});
  const mount=(mesh,noAutoClimb=false)=>{
   const geom=mesh.geometry;
   scene.add(mesh);
   mesh.updateMatrixWorld(true);
   const points=geom.attributes.position, vertices=[], triangles=[];
   for(let i=0;i<points.count;i++){
    const v=p.clone().fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld);
    vertices.push(v.x,v.y,v.z);
   }
   for(let i=0;i<geom.index.count;i++)triangles.push(geom.index.getX(i));
   const before=new Set();
   phys.world.forEachCollider(c=>before.add(c.handle));
   phys.shell(vertices,triangles,0);
   let mounted;
   phys.world.forEachCollider(c=>{if(!before.has(c.handle))mounted=c;});
   if(!mounted)throw Error('fitted solid collider missing');
   if(noAutoClimb)phys.noAutoClimb.add(mounted.handle);
   return ()=>{scene.remove(mesh);geom.dispose();phys.noAutoClimb.delete(mounted.handle);phys.world.removeCollider(mounted,true);};
  };
  const addSurface=(za,zb,ya,yb)=>{
   const midZ=(za+zb)/2, midY=(ya+yb)/2, dz=zb-za;
   const depth=Math.hypot(dz,yb-ya);
   const geom=new BoxGeometry(width,.35,depth);
   const mesh=new Mesh(geom,material);
   const rot=-Math.atan2(yb-ya,dz);
   mesh.rotation.x=rot;
   mesh.position.set(x,midY-Math.cos(rot)*.175,midZ-Math.sin(rot)*.175);
   return mount(mesh);
  };
  const guideMaterial=guarded?new MeshStandardMaterial({color:0x835a30,roughness:.93}):null;
  const guideSections=[];
  const fitGuides=()=>{
   if(!guarded)return;
   // Timber cheek panels: the render mesh's exact triangles are the collision.
   // Segment overlaps support continuous contact while the aprons flare out.
   const row=[[-3.6,1.275],[-1.26,.927],[1.26,.927],[3.6,1.275]];
   for(const side of [-1,1])for(let k=0;k<row.length-1;k++){
    const [za,aa]=row[k], [zb,bb]=row[k+1], xa=side*aa, xb=side*bb;
    const bottom=k===0?north-.17:south-.19;
    const top=k===2?south+1.25:north+1.25;
    const panel=new Mesh(new BoxGeometry(.12,top-bottom,Math.hypot(zb-za,xb-xa)+.038),guideMaterial);
    panel.rotation.y=Math.atan2(xb-xa,zb-za);
    panel.position.set(x+(xa+xb)/2,(top+bottom)/2,z+(za+zb)/2);
    // Same structural role used by existing E10-B colliders, not a global
    // climbing change. The untagged control uses the identical physical mesh.
    mount(panel,roleNoAutoClimb);
    guideSections.push({side,za,zb,xa,xb,bottom:bottom-y,top:top-y,thickness:.12});
   }
   phys.world.updateSceneQueries();
  };
  const plant=(gap)=>{
   const parts=[
    addSurface(z-4.90,z-2.65,north+.225,north),
    addSurface(z-2.665,z-half-gap,north,north),
    addSurface(z+half+gap,z+2.665,south,south),
    addSurface(z+2.65,z+4.90,south,south-.225),
   ];
   phys.world.updateSceneQueries();
   return ()=>{for(const remove of parts)remove();phys.world.updateSceneQueries();};
  };
  const lines=[0,-.62,.62,-.82,.82];
  const seams=()=>lines.flatMap(offset=>[-1,1].map(side=>{
   let low=Infinity, high=-Infinity, unsupported=0;
   for(let i=-20;i<=20;i++){
    const at=p.clone().set(x+offset,y+1.75,z+side*half+i*.01), dn=p.clone().set(0,-1,0);
    const hit=phys.ray(at,dn,2.0);
    if(hit>=2.0-1e-5){unsupported++;continue;}
    low=Math.min(low,at.y-hit-y); high=Math.max(high,at.y-hit-y);
   }
   return {offset,side,unsupported,low:Number.isFinite(low)?low:null,high:Number.isFinite(high)?high:null};
  }));
  let recover=plant(.30);
  const negative=seams();
  recover();recover=plant(-.012);
  const joined=seams();
  fitGuides();
  const walk=(offset,toNorth,diagonal=false)=>{
   const direction=toNorth?-1:1, start=z-direction*4.15, target=z+direction*4;
   const startY=toNorth?south-.15:north+.15;
   game.warp(x+offset,startY+.03,start,0);tick(performance.now()+150);pilot.drive(18);
   const started=phys.grounded;
   let reached=false,lowest=Infinity,highest=-Infinity,maxLaneError=0;
   let frames=0,airFrames=0,climbFrames=0,diagonalFrames=0,maxStairOffset=0;
   const treads=new Set();
   for(;frames<230;frames++){
    const keys=[toNorth?'KeyW':'KeyS'];
    if(diagonal&&Math.abs(p.z-z)<2.64&&Math.abs(p.z-z)>.13){
     keys.push(offset<0?'KeyA':'KeyD');diagonalFrames++;
    }
    pilot.drive(1,keys);
    if(Math.abs(p.z-z)<half+.07)maxStairOffset=Math.max(maxStairOffset,Math.abs(p.x-x));
    lowest=Math.min(lowest,p.y-y);highest=Math.max(highest,p.y-y);
    maxLaneError=Math.max(maxLaneError,Math.abs(p.x-x-offset));
    if(!phys.grounded)airFrames++;
    if(game.climb)climbFrames++;
    if(phys.grounded&&Math.abs(p.z-z)<half+.15){
     for(const step of [.26,.52,.78]){
      if(Math.abs((p.y-y)-step)<.045)treads.add(step);
     }
    }
    if((p.z-target)*direction>=0){reached=true;break;}
   }
   pilot.drive(10);
   return {offset,toNorth,diagonal,diagonalFrames,started,reached,landed:phys.grounded,lowest,highest,maxLaneError,maxStairOffset,
    frames:Math.min(230,frames+1),airFrames,climbFrames,treads:[...treads].sort(),end:p.toArray()};
  };
  const traversals=[];
  for(const lane of lines)for(const toNorth of [true,false])traversals.push(walk(lane,toNorth));
  if(guarded)for(const lane of [-.62,.62])for(const toNorth of [true,false])traversals.push(walk(lane,toNorth,true));
  game.warp(x+.62,north+.045,z-1.82,0);tick(performance.now()+150);pilot.drive(18);
  camera.position.set(x+6.7,y+5.2,z+6.05);camera.lookAt(x,y+.45,z);camera.updateMatrixWorld();
  renderer.render(scene,camera);renderer.getContext().finish();
  return {origin,meshSurvey:q.result,negative,joined,guideSections,traversals,context:!renderer.getContext().isContextLost(),image:renderer.domElement.toDataURL("image/png")};
 },{guarded,roleNoAutoClimb,originY});
 const img=Buffer.from(receipt.image.split(',')[1],'base64');
 writeFileSync(join(dir,'bridging-stair-join.png'),img);
 receipt.imageSha256=createHash('sha256').update(img).digest('hex');
 delete receipt.image;
},{isMobile:false,hasTouch:false,viewport:{width:1100,height:630}});
const checks={
 drawing:receipt.context&&receipt.meshSurvey.meshHit===165&&receipt.meshSurvey.exceeded===0,
 supportedSeams:receipt.joined.every(q=>q.unsupported===0),
 gapNegative:receipt.negative.every(q=>q.unsupported>=15),
 playableLanes:receipt.traversals.every(t=>t.started&&t.reached&&t.landed&&
  t.lowest>-.31&&t.highest<1.12&&
  (guarded?t.maxStairOffset<.62&&t.airFrames===0&&t.climbFrames===0&&(!t.diagonal||t.diagonalFrames>=12):t.maxLaneError<.12)&&
  (!t.toNorth||t.treads.length===3)),
 guideShape:guarded?receipt.guideSections.length===6:undefined,
};
const record={glbSha,guarded,roleNoAutoClimb,kind:'isolated 10% ramp approach, real mesh stair / seam; not terrain placement or approval',
 approachSlope:.1,width:2.6,laneOffsets:[0,-.62,.62,-.82,.82],gapNegativeMeters:.30,joinedOverlapMeters:.012,
 checks,...receipt};
writeFileSync(join(dir,'bridging-stair-join-receipt.json'),JSON.stringify(record,null,2)+'\n');
console.log(JSON.stringify({checks,joined:receipt.joined,traversals:receipt.traversals}));
assert(Object.values(checks).filter(v=>v!==undefined).every(Boolean),'structural fixture failed; inspect receipt');
