import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {withBrowser} from './browser.mjs';
import {pilot} from './network-controls.mjs';

const dir=process.argv[2];
const guarded=process.argv[3]==='--guarded'||process.argv[3]==='--guarded-auto-climb';
const roleNoAutoClimb=guarded&&process.argv[3]==='--guarded';
const vectorFixture=process.argv[4]==='--terrain-fit';
const terrainFixture=vectorFixture||process.argv[4]==='--terrain';
if(terrainFixture&&!roleNoAutoClimb)throw Error('terrain fixture requires the structural role variant');
if(process.argv[3]&&!guarded)throw Error('unknown fixture variant');
if(process.argv.slice(4).some(arg=>!['--floor-control','--terrain','--terrain-fit'].includes(arg))||process.argv.length>5)
 throw Error('unknown floor variant');
const originY=guarded&&process.argv[4]!=='--floor-control'?25:13;
if(!dir) throw Error('usage: node tests/e10b-bridging-stair-join.mjs RECEIPT_DIR');
mkdirSync(dir,{recursive:true});
const glbSha=createHash('sha256').update(readFileSync('public/__e10b_bridging/bridging-stairs.glb')).digest('hex');
assert.equal(glbSha,'e99f780b97992a388c79cedea7ab0371dfa47fa3cb7b71a489bf324f50940a08');
let receipt;
await withBrowser(async page=>{
 await pilot(page);
 receipt=await page.evaluate(async ({guarded,roleNoAutoClimb,originY,terrainFixture,vectorFixture})=>{
  const {inspectCandidates,fixtureThree,fixtureRay}=await import('/tests/e10b-bridging-collision.fixture.ts');
  const {game,phys,p,camera,renderer,scene}=debug;
  const {BoxGeometry,BufferGeometry,Float32BufferAttribute,Matrix4,Mesh,MeshStandardMaterial}=fixtureThree;
  const terrain=vectorFixture?(await import('/tests/e10b-bridging-stair-vector.fixture.ts')).fitSlopeVector(debug)
    :terrainFixture?(await import('/tests/e10b-bridging-stair-terrain.fixture.ts')).findGroundedStairSite(debug):null;
  if(terrainFixture&&terrain.status!=='FIT')return {terrain};
  const origin=terrainFixture?{x:terrain.x,y:terrain.datum,z:terrain.z}:{x:4,y:originY,z:120};
  const northRise=terrainFixture?terrain.northEdge-(terrain.datum+.78):.225;
  const southFall=terrainFixture?terrain.datum-terrain.southEdge:.225;
  const {x,y,z}=origin, width=2.60;
  const yaw=vectorFixture?terrain.yaw:(terrainFixture&&terrain.bearing===-1?Math.PI:0);
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  const world=(dx,dz)=>[x+cos*dx+sin*dz,z-sin*dx+cos*dz];
  const local=()=>[cos*(p.x-x)-sin*(p.z-z),sin*(p.x-x)+cos*(p.z-z)];
  const rotate=yaw!==0?new Matrix4().makeRotationY(yaw).setPosition(x-cos*x-sin*z,0,z+sin*x-cos*z):null;
  const outer=vectorFixture?terrain.outer:4.9;
  const exteriorZ=vectorFixture?outer+.5:5.4;
  const north=y+.78, south=y;
  const q=await inspectCandidates('stairs',origin,yaw);
  const half=q.result.dimensions[2]/2;
  const material=new MeshStandardMaterial({color:0x837966,roughness:.92});
  const mount=(mesh,noAutoClimb=false)=>{
   const geom=mesh.geometry;
   if(rotate)mesh.applyMatrix4(rotate);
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
   const remove=()=>{scene.remove(mesh);geom.dispose();phys.noAutoClimb.delete(mounted.handle);phys.world.removeCollider(mounted,true);};
   return Object.assign(remove,{handle:mounted.handle});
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
    addSurface(z-outer,z-2.65,north+northRise,north),
    addSurface(z-2.665,z-half-gap,north,north),
    addSurface(z+half+gap,z+2.665,south,south),
    addSurface(z+2.65,z+outer,south,south-southFall),
   ];
   phys.world.updateSceneQueries();
   return {handles:new Set([q.colliderHandle,...parts.map(p=>p.handle)]),
    remove:()=>{for(const remove of parts)remove();phys.world.updateSceneQueries();}};
  };
  const terrainHandles=()=>new Set([...phys.chunks.values()].map(colliders=>colliders[0]?.handle).filter(h=>h!==undefined));
  const ray=(at,dn,distance,handles)=>phys.world.castRay(fixtureRay(at,dn),distance,true,
   undefined,undefined,undefined,undefined,collider=>handles.has(collider.handle));
  const onNaturalGround=()=>{
   const at=p.clone().add(p.clone().set(0,.25,0)),dn=p.clone().set(0,-1,0);
   const natural=ray(at,dn,.5,terrainHandles())?.timeOfImpact;
   const actual=phys.ray(at,dn,.5);
   return {natural:natural??null,actual,
    contact:natural!==undefined&&Math.abs(actual-natural)<=.035&&Math.abs(natural-.25)<.20};
  };
  const lines=[0,-.62,.62,-.82,.82];
  const seams=(structure)=>{
   const soil=terrainFixture?terrainHandles():null;
   if(terrainFixture&&(!soil.size||structure.size!==5))throw Error('exact terrain/stair/approach collider membership unavailable');
   return lines.flatMap(offset=>[-1,1].map(side=>{
    let low=Infinity,high=-Infinity,unsupported=0,structuralUnsupported=0,soilBridgedStructuralGap=0;
    const samples=[];
    for(let i=-20;i<=20;i++){
     const [wx,wz]=world(offset,side*half+i*.01);
     const at=p.clone().set(wx,y+1.75,wz),dn=p.clone().set(0,-1,0);
     const hit=phys.ray(at,dn,2.0),surface=at.y-hit;
     const designFloor=side<0?north:south;
     const supports=t=>t!==undefined&&t<2.0-1e-5&&(!terrainFixture||at.y-t>=designFloor-.035);
     const physicalSupports=supports(hit);
     if(!physicalSupports)unsupported++;
     else{low=Math.min(low,surface-y);high=Math.max(high,surface-y);}
     if(terrainFixture){
      const seat=ray(at,dn,2.0,structure)?.timeOfImpact;
      const natural=ray(at,dn,2.0,soil)?.timeOfImpact;
      const seatSupports=supports(seat),soilSupports=supports(natural);
      if(!seatSupports)structuralUnsupported++;
      if(!seatSupports&&soilSupports&&physicalSupports)soilBridgedStructuralGap++;
      samples.push({step:i,x:wx,z:wz,worldY:hit<2.0-1e-5?surface:null,
       structuralY:seat===undefined?null:at.y-seat,soilY:natural===undefined?null:at.y-natural,
       physicalSupports,seatSupports,soilSupports});
     }
    }
    return {offset,side,unsupported,low:Number.isFinite(low)?low:null,high:Number.isFinite(high)?high:null,
     ...(terrainFixture?{structuralUnsupported,soilBridgedStructuralGap,samples}:{})};
   }));
  };
  let stage=plant(.30);
  const negative=seams(stage.handles);
  stage.remove();stage=plant(-.012);
  const joined=seams(stage.handles);
  const footings=[];
  const terrainPoint=(dx,dz)=>terrain.samples.find(row=>row.dx===dx&&row.dz===dz);
  if(terrainFixture){
   // Each retaining footing is a solid, visible mesh. Lower face follows
   // measured terrain minus 6 cm embed, upper face overlaps the actual deck.
   const stone=new MeshStandardMaterial({color:0x6b5d4e,roughness:.99});
   const knots=[[-outer,-4.15,-3.6,-2.65,-2,-1.26,-.79],[.79,1.26,2,2.65,3.6,4.15,outer]];
   const sideOffsets=[-1.2,0,1.2];
   const faces=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7];
   for(const seq of knots)for(let iz=0;iz<seq.length-1;iz++)for(let ix=0;ix<sideOffsets.length-1;ix++){
    const corners=[[ix,iz],[ix+1,iz],[ix+1,iz+1],[ix,iz+1]].map(([i,j])=>terrainPoint(sideOffsets[i],seq[j]));
    if(corners.some(row=>!row))throw Error('missing measured footing corner');
    const vertices= [0,1].flatMap(top=>corners.flatMap(r=>[
     x+r.dx,top?r.deck-.12:Math.min(r.height-.06,r.deck-.18),z+r.dz]));
    const geom=new BufferGeometry();
    geom.setAttribute('position',new Float32BufferAttribute(vertices,3));
    geom.setIndex(faces);geom.computeVertexNormals();
    mount(new Mesh(geom,stone),true);
    footings.push({corners:corners.map(r=>({dx:r.dx,dz:r.dz,ground:r.height,soffit:r.deck-.12})),
     maxVisibleFill:Math.max(...corners.map(r=>r.gap-.12))});
   }
   phys.world.updateSceneQueries();
  }
  fitGuides();
  const walk=(offset,toNorth,diagonal=false)=>{
   const direction=toNorth?-1:1;
   const localStart=-direction*(terrainFixture?exteriorZ:4.15),localTarget=direction*(terrainFixture?exteriorZ:4);
   const [startX,startZ]=world(offset,localStart);
   const startY=terrainFixture?terrainPoint(offset,localStart).height:(toNorth?south-.15:north+.15);
   game.warp(startX,startY+.03,startZ,0);tick(performance.now()+150);pilot.drive(18);
   const started=phys.grounded;
   const startTerrainContact=terrainFixture?onNaturalGround():null;
   let reached=false,lowest=Infinity,highest=-Infinity,maxLaneError=0;
   let frames=0,airFrames=0,climbFrames=0,diagonalFrames=0,maxStairOffset=0;
   const treads=new Set();
   for(;frames<230;frames++){
    const [,preZ]=local(),pressOut=diagonal&&Math.abs(preZ)<2.64&&Math.abs(preZ)>.13;
    if(pressOut)diagonalFrames++;
    const localSide=pressOut?Math.sign(offset):0;
    const dx=cos*localSide+sin*direction,dz=-sin*localSide+cos*direction;
    const keys=[];
    if(Math.abs(dx)>.1)keys.push(dx<0?'KeyA':'KeyD');
    if(Math.abs(dz)>.1)keys.push(dz<0?'KeyW':'KeyS');
    pilot.drive(1,keys);
    const [lx,lz]=local();
    if(Math.abs(lz)<half+.07)maxStairOffset=Math.max(maxStairOffset,Math.abs(lx));
    lowest=Math.min(lowest,p.y-y);highest=Math.max(highest,p.y-y);
    maxLaneError=Math.max(maxLaneError,Math.abs(lx-offset));
    if(!phys.grounded)airFrames++;
    if(game.climb)climbFrames++;
    if(phys.grounded&&Math.abs(lz)<half+.15){
     for(const step of [.26,.52,.78]){
      if(Math.abs((p.y-y)-step)<.045)treads.add(step);
     }
    }
    if((lz-localTarget)*direction>=0){reached=true;break;}
   }
   pilot.drive(10);
   const targetSigma=terrainFixture?terrainPoint(offset,direction*exteriorZ).height:null;
   const endTerrainContact=terrainFixture?onNaturalGround():null;
   const endOnGround=terrainFixture?startTerrainContact.contact&&endTerrainContact.contact&&Math.abs(p.y-debug.ground(p.x,p.z))<.20:null;
   return {offset,toNorth,yaw,diagonal,diagonalFrames,started,reached,landed:phys.grounded,lowest,highest,maxLaneError,maxStairOffset,targetSigma,endOnGround,startTerrainContact,endTerrainContact,
    frames:Math.min(230,frames+1),airFrames,climbFrames,treads:[...treads].sort(),end:p.toArray()};
  };
  const traversals=[];
  for(const lane of lines)for(const toNorth of [true,false])traversals.push(walk(lane,toNorth));
  if(guarded)for(const lane of [-.62,.62])for(const toNorth of [true,false])traversals.push(walk(lane,toNorth,true));
  if(terrainFixture)return {origin,terrain,footings,meshSurvey:q.result,negative,joined,guideSections,traversals,context:!renderer.getContext().isContextLost()};
  game.warp(x+.62,north+.045,z-1.82,0);tick(performance.now()+150);pilot.drive(18);
  camera.position.set(x+6.7,y+5.2,z+6.05);camera.lookAt(x,y+.45,z);camera.updateMatrixWorld();
  renderer.render(scene,camera);renderer.getContext().finish();
  return {origin,terrain,footings,meshSurvey:q.result,negative,joined,guideSections,traversals,context:!renderer.getContext().isContextLost(),image:renderer.domElement.toDataURL("image/png")};
 },{guarded,roleNoAutoClimb,originY,terrainFixture,vectorFixture});
 if(terrainFixture)return;
 const img=Buffer.from(receipt.image.split(',')[1],'base64');
 writeFileSync(join(dir,'bridging-stair-join.png'),img);
 receipt.imageSha256=createHash('sha256').update(img).digest('hex');
 delete receipt.image;
},{isMobile:false,hasTouch:false,viewport:{width:1100,height:630}});
if(terrainFixture&&receipt.terrain?.status!=='FIT'){
 writeFileSync(join(dir,'bridging-stair-terrain-no-fit.json'),JSON.stringify(receipt,null,2)+'\n');
 throw Error('no measured ground station passed; inspect survey receipt');
}
const checks={
 drawing:receipt.context&&receipt.meshSurvey.meshHit===165&&receipt.meshSurvey.exceeded===0,
 supportedSeams:receipt.joined.every(q=>q.unsupported===0&&(!terrainFixture||q.structuralUnsupported===0)),
 gapNegative:terrainFixture
  ? receipt.negative.length===10&&receipt.negative.every(q=>q.structuralUnsupported>=15)
  : receipt.negative.every(q=>q.unsupported>=15),
 highSideVoid:terrainFixture
  ? receipt.negative.filter(q=>q.side<0).length===5&&receipt.negative.filter(q=>q.side<0).every(q=>q.unsupported>=15)
  : undefined,
 playableLanes:receipt.traversals.every(t=>t.started&&t.reached&&t.landed&&
  (terrainFixture?t.endOnGround&&t.lowest>receipt.terrain.southEdge-receipt.origin.y-.30&&t.highest<receipt.terrain.northEdge-receipt.origin.y+.22:t.lowest>-.31&&t.highest<1.12)&&
  (guarded?t.maxStairOffset<.62&&t.airFrames===0&&t.climbFrames===0&&(!t.diagonal||t.diagonalFrames>=12):t.maxLaneError<.12)&&
  (!t.toNorth||t.treads.length===3)),
 guideShape:guarded?receipt.guideSections.length===6:undefined,
 measuredTerrain:terrainFixture?receipt.terrain.samples.length>=120&&receipt.footings.length===24:undefined,
};
const record={glbSha,guarded,roleNoAutoClimb,terrainFixture,vectorFixture,kind:terrainFixture?'isolated measured real L0 terrain, mesh stair, approaches and footings; not production approval':'isolated 10% ramp approach, real mesh stair / seam; not terrain placement or approval',
 approachSlope:terrainFixture?receipt.terrain.grade:.1,width:2.6,laneOffsets:[0,-.62,.62,-.82,.82],gapNegativeMeters:.30,joinedOverlapMeters:.012,
 negativeSupportSummary:terrainFixture?receipt.negative.map(({offset,side,unsupported,structuralUnsupported,soilBridgedStructuralGap})=>
  ({offset,side,unsupported,structuralUnsupported,soilBridgedStructuralGap})):undefined,
 checks,...receipt};
writeFileSync(join(dir,terrainFixture?'bridging-stair-terrain-receipt.json':'bridging-stair-join-receipt.json'),JSON.stringify(record,null,2)+'\n');
console.log(JSON.stringify({checks,joined:receipt.joined,traversals:receipt.traversals}));
assert(Object.values(checks).filter(v=>v!==undefined).every(Boolean),'structural fixture failed; inspect receipt');
