import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {withBrowser} from './browser.mjs';
import {pilot} from './network-controls.mjs';
const dir=process.argv[2],variant=process.argv[3]??'source';
if(!dir||!['source','visible-deck'].includes(variant)||process.argv.length>4) throw Error('Usage: node tests/e10b-bridging-wood-deck.mjs <dir> [source|visible-deck]');
mkdirSync(dir,{recursive:true});
const bytes=readFileSync('public/__e10b_bridging/bridging-woodbridge.glb');
const hash=createHash('sha256').update(bytes).digest('hex');
assert.equal(hash,'321827b850b65401397b98594eaf196c8495df224cb471e93c8c5335aa246203','exact adapted source');
let result;
await withBrowser(async page=>{
 await pilot(page);
 result=await page.evaluate(async variant=>{
  const {inspectCandidates,fixtureThree,fixtureRay}=await import('/tests/e10b-bridging-collision.fixture.ts');
  const {BoxGeometry,Matrix4,Mesh,MeshStandardMaterial}=fixtureThree;
  const {phys,p,game,ground,scene,renderer}=debug;
  // Bounded separate east-west sample beside the previously measured meadow
  // slope. No game-map edit; work here only in an isolated browser session.
  const x=-8,z=120.25,yaw=Math.PI/2;
  const loc=(u,v)=>[x+v,z-u];
  const down=p.clone().set(0,-1,0);
  phys.stream(p.clone().set(x,ground(x,z),z));phys.world.updateSceneQueries();
  const soilHandles=()=>new Set([...phys.chunks.values()].map(c=>c[0]?.handle).filter(h=>h!==undefined));
  const cast=(u,v,above,maxDistance,handles)=>{
   const a=loc(u,v), origin=p.clone().set(a[0],above,a[1]);
   const hit=handles?phys.world.castRay(fixtureRay(origin,down),maxDistance,true,undefined,undefined,undefined,undefined,c=>handles.has(c.handle))?.timeOfImpact:phys.ray(origin,down,maxDistance);
   return hit===undefined||hit>=maxDistance-1e-5?null:above-hit;
  };
  const natural=(u,v)=>{
   const wxz=loc(u,v),h=ground(...wxz),g=cast(u,v,h+1.2,2.5,soilHandles());
   if(g===null||g<3.5||Math.abs(g-h)>.095)throw Error('terrain not dry or not concordant');
   return g;
  };
  const lanes=[0,-.40,.40,-.62,.62];
  let soil=[];
  try{soil=[-3.1,-1.55,0,1.55,3.1].flatMap(v=>lanes.map(u=>({u,v,y:natural(u,v)})));}
  catch(e){return {status:'NO_FIT',reason:String(e),anchor:{x,z,yaw},terrain:soil};}
  const basis=Math.max(...soil.map(row=>row.y))+.045;
  const origin={x,y:basis,z};
  const q=await inspectCandidates('woodbridge',origin,yaw),raw=new Set([q.colliderHandle]);
  const qHit=(u,v,allowed=raw)=>cast(u,v,basis+3.2,4.1,allowed);
  const longitudinal=lanes.map(u=>{
   const rows=Array.from({length:125},(_,i)=>({v:(i-62)*.05,y:qHit(u,(i-62)*.05)}));
   return {u,rows,holes:rows.filter(row=>row.y===null).length};
  });
  const seats=[];
  for(const side of [-1,1]){
   let seat=null;
   for(let i=0;i<=20;i++){
    const v=side*(3.12-i*.05),values=lanes.map(u=>qHit(u,v));
    if(values.every(y=>y!==null)&&Math.max(...values)-Math.min(...values)<=.12){
     seat={side,v,y:values[0],samples:values};break;
    }
   }
   seats.push(seat);
  }
  const evidence={anchor:{x,z,yaw,basis},terrain:soil,rawMesh:q.result,stockSeats:seats,longitudinal};
  const rawSupported=longitudinal.every(l=>l.rows.filter(row=>Math.abs(row.v)<2.1).every(row=>row.y!==null));
  if(variant==='source'&&(!rawSupported||seats.some(s=>s===null)))
   return {...evidence,status:'HOLD_SOURCE_DECK',reason:'one or more bridge-only central lanes lack a true deck surface or named abutment seat'};
  const rotation=new Matrix4().makeRotationY(yaw).setPosition(x-z,0,z+x);
  const wood=new MeshStandardMaterial({color:0x7a502d,roughness:.92});
  const stone=new MeshStandardMaterial({color:0x746b63,roughness:.97});
  const colliders=[];
  const add=(w,h,d,u,y,v,material,extra=0,fit='frame')=>{
   const mesh=new Mesh(new BoxGeometry(w,h,d),material);
   mesh.position.set(x+u,y,z+v);mesh.rotation.x=extra;mesh.applyMatrix4(rotation);
   scene.add(mesh);mesh.updateMatrixWorld(true);
   const attr=mesh.geometry.attributes.position,verts=[],idx=[];
   for(let i=0;i<attr.count;i++)verts.push(...p.clone().fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld).toArray());
   for(let i=0;i<mesh.geometry.index.count;i++)idx.push(mesh.geometry.index.getX(i));
   const prior=new Set();phys.world.forEachCollider(c=>prior.add(c.handle));phys.shell(verts,idx,0);
   let actual;phys.world.forEachCollider(c=>{if(!prior.has(c.handle))actual=c;});
   if(!actual)throw Error('visible structure missing physical collider');
   if(fit==='rail')phys.noAutoClimb.add(actual.handle);
   colliders.push({handle:actual.handle,role:fit});
   return {handle:actual.handle,remove:()=>{scene.remove(mesh);mesh.geometry.dispose();phys.noAutoClimb.delete(actual.handle);phys.world.removeCollider(actual,true);}};
  };
  let deck=raw,pierStations=[];
  let ledges=seats;
  if(variant==='visible-deck'){
   // Do not lift invisible collision into the old source holes. A continuous
   // added runner-and-plank system visibly bears on three measured stone seats.
   const crown=Math.max(...longitudinal.flatMap(l=>l.rows.map(r=>r.y??-Infinity)));
   if(!Number.isFinite(crown)||crown-basis>1.10)return {...evidence,status:'HOLD_INCOMPATIBLE_CROWN'};
   const y=crown+.16,length=6.10;
   try{
    pierStations=[-2.75,0,2.75].map(v=>{
     const floors=[-.53,.53].flatMap(u=>[-.2,.2].map(dv=>natural(u,v+dv)));
     const footing=Math.min(...floors)-.06,soffit=y-.34;
     if(soffit<=footing||soffit-footing>1.40)throw Error('grounded stone pier envelope exceeded');
     return {v,footing,soffit};
    });
   }catch(e){return {...evidence,status:'HOLD_PIERS',reason:String(e)};}
   const pieces=new Set();
   for(const u of [-.58,.58])add(.20,.20,length,u,y-.23,0,wood,0,'runner');
   for(const {v,footing,soffit} of pierStations)add(1.40,soffit-footing+.025,.47,0,(footing+soffit+.025)/2,v,stone,0,'grounded-pier');
   const n=31;
   for(let i=0;i<n;i++){const step=length/n;
    pieces.add(add(2.6,.13,step+.008,0,y-.065,-length/2+step*(i+.5),wood,0,'visible-deck').handle);}
   for(const u of [-1.09,1.09])add(.12,1.06,length,u,y+.43,0,wood,0,'rail');
   ledges=[{side:-1,v:-length/2,y},{side:1,v:length/2,y}];deck=pieces;
  }
  // Fit the visible abutment shelves/approaches to measured natural shoulders.
  let endSpecs=[];
  try{
   endSpecs=ledges.map(s=>{
    const v=s.v+s.side*4.4,floors=lanes.map(u=>natural(u,v));
    const endY=Math.max(...floors)+.024,grade=(s.y-endY)/4.4;
    if(Math.max(...floors)-Math.min(...floors)>.125||Math.abs(grade)>.21)throw Error('abutment grade/crossfall gate');
    const bases=[0,-.8,.8].flatMap(u=>[s.v+s.side*.15,s.v+s.side*4.25].map(v=>natural(u,v)));
    if(Math.min(s.y,endY)<Math.min(...bases)-.015)throw Error('approach would cross terrain');
    return {...s,outer:v,endY,grade,floor:Math.min(...bases)-.06};
   });
  }catch(e){return {...evidence,status:'HOLD_ABUTMENTS',reason:String(e),pierStations};}
  const fit=(gap)=>{
   const generated=endSpecs.map(s=>{
    const seat=s.v+s.side*gap,za=Math.min(seat,s.outer),zb=Math.max(seat,s.outer);
    const run=zb-za,diff=s.side<0?s.y-s.endY:s.endY-s.y,angle=-Math.atan2(diff,run);
    const mid=(za+zb)/2,top=(s.y+s.endY)/2,thick=.31;
    return add(2.60,thick,Math.hypot(run,diff),0,top-Math.cos(angle)*thick/2,mid-Math.sin(angle)*thick/2,wood,angle,'abutment-deck');
   });
   phys.world.updateSceneQueries();
   return generated;
  };
  const seam=(ends)=>endSpecs.flatMap(s=>lanes.map(u=>{
   const set=new Set([...deck,...ends.map(c=>c.handle)]);
   let missing=0,physicalMissing=0,soilBridged=0;
   const rows=[];
   for(let i=-20;i<=20;i++){
    const v=s.v+i*.01,seat=qHit(u,v,set),full=cast(u,v,basis+3.2,4.1,null),earth=qHit(u,v,soilHandles());
    const seatGood=seat!==null&&seat>=s.y-.035,worldGood=full!==null&&full>=s.y-.035;
    if(!seatGood)missing++;if(!worldGood)physicalMissing++;
    if(!seatGood&&worldGood&&earth!==null&&earth>=s.y-.035)soilBridged++;
    rows.push({v,seat,full,earth,seatGood,worldGood});
   }
   return {side:s.side,u,missing,physicalMissing,soilBridged,rows};
  }));
  const opened=fit(.30),negative=seam(opened);opened.forEach(c=>c.remove());phys.world.updateSceneQueries();
  const connected=fit(-.012),joined=seam(connected);
  if(joined.some(s=>s.missing||s.physicalMissing)||negative.some(s=>s.missing<15))
   return {...evidence,pierStations,endSpecs,joined,negative,status:'HOLD_SEAM_CONTINUITY'};
  // Visible retaining sills are added only after measuring the deck seats.
  // Their upper face intersects the underside of the approach; it cannot
  // replace any of the positive/negative seat probes.
  const sills=[];
  for(const end of endSpecs)for(const t of [.17,.72]){
   const v=end.v+(end.outer-end.v)*t,top=end.y+(end.endY-end.y)*t-.285;
   let bottom;
   try{bottom=Math.min(...[-.92,.92].flatMap(u=>[-.18,.18].map(dv=>natural(u,v+dv))))-.06;}
   catch(e){return {...evidence,pierStations,endSpecs,joined,negative,status:'HOLD_SILL_BEARING',reason:String(e)};}
   if(top>bottom+.025){add(2.27,top-bottom,.41,0,(top+bottom)/2,v,stone,0,'grounded-sill');sills.push({v,top,bottom});}
  }
  if(variant==='visible-deck'&&sills.length<2)return {...evidence,pierStations,endSpecs,joined,negative,status:'HOLD_SILL_BEARING'};
  phys.world.updateSceneQueries();
  const tested=lanes.flatMap(u=>[true,false].map(towardPositive=>({u,towardPositive,diag:false})));
  if(variant==='visible-deck')for(const u of [-.62,.62])for(const towardPositive of [true,false])tested.push({u,towardPositive,diag:true});
  const railHandles=new Set(colliders.filter(c=>c.role==='rail').map(c=>c.handle)),traversals=[];
  for(const {u,towardPositive,diag} of tested){
   const start=endSpecs[towardPositive?0:1],end=endSpecs[towardPositive?1:0],sign=towardPositive?1:-1;
   const at=loc(u,start.outer),v0=start.outer-start.side*.05;
   game.warp(at[0]-start.side*.05,start.endY+.029,at[1],0);tick(performance.now()+150);pilot.drive(18);
   const started=phys.grounded;
   let air=0,climb=0,reached=false,frames=0,maxLane=0,diagonalFrames=0,railContacts=0,maxOffset=0;
   for(;frames<330;frames++){
    const keys=[towardPositive?'KeyD':'KeyA'];
    if(diag&&Math.abs(p.x-x)<2.4){
     keys.push(u>0?'KeyW':'KeyS');diagonalFrames++;
    }
    pilot.drive(1,keys);
    if(phys.controller&&Array.from({length:phys.controller.numComputedCollisions()},(_,i)=>phys.controller.computedCollision(i))
     .some(hit=>hit.collider&&railHandles.has(hit.collider.handle)))railContacts++;
    maxOffset=Math.max(maxOffset,Math.abs(z-p.z));
    air+=Number(!phys.grounded);climb+=Number(game.climb);
    maxLane=Math.max(maxLane,Math.abs(p.z-(z-u)));
    if(((p.x-x)-(end.outer-end.side*.23))*sign>=0){reached=true;break;}
   }
   pilot.drive(12);
   traversals.push({u,towardPositive,diag,started,reached,frames:Math.min(frames+1,330),air,climb,maxLane,maxOffset,diagonalFrames,railContacts,v0,landed:phys.grounded});
  }
  return {...evidence,pierStations,sills,endSpecs,joined,negative,traversals,visibleSupport:colliders.map(x=>x.role),
   status:traversals.every(t=>t.started&&t.reached&&t.landed&&t.air===0&&t.climb===0&&
    (t.diag?t.maxOffset<=.8&&t.diagonalFrames>=12&&t.railContacts>=1:t.maxLane<.18))
     ?(variant==='visible-deck'?'LAB_WALK_PASS':'SOURCE_WALK_ONLY_NO_RAIL_GATE'):'HOLD_PHYSICAL_WALK',
   scope:'isolated useful evidence only, no approval'};
 },variant);
},{isMobile:false,hasTouch:false,viewport:{width:980,height:620}});
const report={variant,hash,...result};
writeFileSync(join(dir,'wood-bridge-dev-evidence.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({variant,status:result.status,holes:result.longitudinal?.map(x=>x.holes),traversals:result.traversals?.length}));
if(result.status!=='LAB_WALK_PASS')process.exitCode=2;
