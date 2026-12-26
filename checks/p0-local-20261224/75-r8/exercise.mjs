// This file executes inside the pinned private driver. It never drives world.step itself.
function check75({arm,detail,R,T,w,canvas,tick,game,phys,report,mark,verifyInitial,key,tapKey,horizontal,keysOK,assert,sha}){
 const A=arm==="A",N=A?1182:394,rig=canvas.__yard75,all=globalThis.__groups75;
 const guard=()=>canvas.__p0SealedRead(),dock=()=>canvas.__p0DockSweepRead();
 assert(all.length===4&&rig&&rig.points.east&&!rig.points.donor);
 const ref=all.find(g=>g.n===32),shaft=all.find(g=>g.n===55),east=all.find(g=>g.id.endsWith(".east"));
 const C=report.case75={sizes:all.map(g=>g.rows.length),visible:all.map(g=>g.visualBatches.reduce((n,b)=>n+b.batch.count,0)),
   counts:{},groups:[],motion:[],throws:[],support:[],display:{frames:0,rows:0,maxError:0},sampled:detail};
 assert.deepEqual(C.sizes,A?[192,330,426,426]:[192,110,142,142]);assert.deepEqual(C.visible,[0,330,426,426]);
 assert(ref&&shaft&&east&&rig.points.east.rows===east.rows);
 const running=g=>g.rows.filter(x=>Math.abs(x.mesh.scale.y-.032)<1e-8);
 const primary=g=>g.rows.map(r=>r.c).concat(g.pin);
 const v3=v=>[v.x,v.y,v.z],four=q=>[...v3(q),q.w],vec=p=>new T.Vector3().copy(p);
 const tagged=new Set(all.flatMap(primary));
 const inventory=()=>{
   const count=C.counts,other=[];
   globalThis.__built75.forEach(c=>{
     const b=c.parent(),k=(b?R.RigidBodyType[b.bodyType()]:"static")+"."+R.ShapeType[c.shapeType()];
     count[k]=(count[k]||0)+1;
     if(!tagged.has(c))other.push(JSON.stringify([k,v3(c.translation()),four(c.rotation()),c.isSensor(),c.isEnabled(),
       c.shapeType()===R.ShapeType.Cuboid?v3(c.halfExtents()):null]));
   });
   C.nonS43=sha(JSON.stringify(other.sort()));C.unrelated=other.length;
   assert(Object.values(count).reduce((a,b)=>a+b)===report.initialCount);
   for(const g of all){
     const cells=primary(g);assert.equal(new Set(cells.map(c=>c.parent())).size,cells.length);
     for(const x of cells)assert(x.isEnabled()&&!x.isSensor()&&x.shapeType()===R.ShapeType.Cuboid&&
        x.parent().bodyType()===R.RigidBodyType.KinematicPositionBased&&x.parent().numColliders()===1);
     const h=running(g);assert.equal(h.length,g.n*2);
     const heights={};for(const r of g.rows){const hh=Math.round(2000*r.c.halfExtents().y);heights[hh]=(heights[hh]||0)+1;}
     const steel=g.visualBatches.map(({batch})=>[batch.count,batch.material.color.getHex(),sha(Buffer.from(batch.instanceMatrix.array.buffer))]);
     const point=g.pin.translation();
     C.groups.push({id:g.id,n:g.n,pinM:v3(point).map(x=>+x.toFixed(3)),pinHalfMM:v3(g.pin.halfExtents()).map(x=>Math.round(x*1000)),
      firstHeadM:v3(h[0].c.translation()).map(x=>+x.toFixed(4)),heights,heads:h.length,
      pinDigest:sha(JSON.stringify([point,g.pin.rotation()])),visual:sha(JSON.stringify(steel)),visible:steel.reduce((n,r)=>n+r[0],0),
      fixedCuts:sha(JSON.stringify(h.map(r=>[r.c.halfExtents().x,r.c.halfExtents().z,four(r.c.rotation())])))});
   }
 };
 if(detail)inventory();
 const live=()=>{
   assert(!guard().fallback&&guard().buffers.every(Boolean)&&guard().total===7784&&rig.receiverBuffer.isEnabled()&&
    !rig.receiverBuffer.isSensor()&&all.every(g=>g.pin.isEnabled()&&g.pin.isValid()&&!g.pin.isSensor()));
 };
 const visual=(g,displayed)=>{
   const D=C.display;D.frames++;
   for(const {batch} of g.visualBatches){
     const y=[.121,.154,.19][[0x516b74,0x718992,0xc1d4d3].indexOf(batch.material.color.getHex())];
     assert(y&&batch.count===g.n*2&&batch.visible&&batch.parent===g.sleeve);
     for(let i=0;i<batch.count;i++){
       const side=i<g.n?-1:1,j=i%g.n,a=.004+j*4.992/g.n,b=.004+(j+1)*4.992/g.n;
       const pose=t=>g.beam(g.at(0,a,y,side).lerp(g.at(1,a,y,side),t),g.at(0,b,y,side).lerp(g.at(1,b,y,side),t));
       const z=pose(displayed),idx=[.121,.154,.19].indexOf(y),size=new T.Vector3(Math.min(pose(0).span,pose(1).span),[.024,.062,.032][idx],[.105,.038,.077][idx]);
       const wanted=new T.Matrix4().compose(z.p,z.q,size),seen=new T.Matrix4();
       batch.getMatrixAt(i,seen);D.rows++;
       for(let j=0;j<16;j++)D.maxError=Math.max(D.maxError,Math.abs(wanted.elements[j]-seen.elements[j]));
     }
   }
   assert(D.maxError<.00005,"visual disagreement "+D.maxError);
 };
 const support=(g,index)=>{
   const heads=new Set(running(g).map(x=>x.c));
   const row={id:g.id,index,centres:0,seams:0,rayMaxMM:0,treadMaxMM:0,minNormal:1,wheelMaxMM:0,wheels:0};
   const filter=x=>heads.has(x)&&x.isEnabled()&&!x.isSensor();
   const shape=new R.Cuboid(.021,.004,.022);
   const cylinder=new R.Cylinder(.0655,.16),axle=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
   const record=[];
   for(const hand of [-1,1])for(let j=0;j<2*g.n-1;j++){
     const s=.004+(j+1)*4.992/(2*g.n),frame=g.frame(index,s),d=frame.u.clone().negate(),p=g.at(index,s,.38,hand);
     const hit=w.castShape(p,frame.q,d,shape,0,.27,true,undefined,undefined,undefined,undefined,filter);
     assert(hit,"missing tread "+g.id+" "+hand+" "+s);const err=Math.abs(hit.time_of_impact-.17),normal=Math.abs(frame.u.dot(hit.normal1));
     row.treadMaxMM=Math.max(row.treadMaxMM,err*1000);row.minNormal=Math.min(row.minNormal,normal);
     assert(err<.012&&normal>=.92,"bad tread "+JSON.stringify([g.id,index,hand,j,err,normal]));
     if(g===shaft){
       const wh=w.castShape(g.at(index,s,.383,hand),frame.q.clone().multiply(axle),d,cylinder,0,.041,true,undefined,undefined,undefined,undefined,filter);
       assert(wh&&Math.abs(wh.time_of_impact-.017)<.009,"wheel lost");row.wheels++;row.wheelMaxMM=Math.max(row.wheelMaxMM,Math.abs(wh.time_of_impact-.017)*1000);
     }
     let rt=null;
     if(j%2)row.seams++;
     else{
       const r=w.castRayAndGetNormal(new R.Ray(p,d),.27,true,undefined,undefined,undefined,undefined,filter);
       assert(r&&frame.u.dot(r.normal)>.92&&Math.abs(r.timeOfImpact-.174)<.009);
       rt=r.timeOfImpact;row.rayMaxMM=Math.max(row.rayMaxMM,Math.abs(rt-.174)*1000);row.centres++;
     }
     record.push([hand,j,Math.round(hit.time_of_impact*1e7),Math.round(normal*1e7),rt===null?null:Math.round(rt*1e7)]);
   }
   C.support.push({...row,record});live();
 };
 tick(30,6);mark("restored",verifyInitial());const spawn=game.p.clone();live();
 if(detail)for(const g of all)if(g!==ref){visual(g,0);support(g,0);}
 assert.equal(dock().initial,N);assert.equal(dock().revoked,0);
 const from=game.p.clone();tapKey("KeyQ");assert.equal(game.queue[0]?.code,"drive");tick(48,6);
 const dash=horizontal(game.p,from);assert(dash>2&&report.samples.some(x=>x.action==="lunge"));
 tick(66,6);assert(phys.grounded&&!game.air&&!game.fly&&dock().revoked===0);
 const startWalk=game.p.clone();key("KeyW",true);tick(30,6);key("KeyW",false);
 const walked=horizontal(game.p,startWalk);assert(walked>.4&&phys.grounded);
 tick(12,6);assert(phys.grounded&&dock().revoked===0);
 report.motion={walk:walked,dash,legacy:keysOK()};live();
 const ready=(x,side)=>x.valid&&!x.moving&&x.set===side&&x.pin===side&&x.runningHeadProved&&!x.occupied.length;
 for(const id of detail?["east","west"]:["east"]){
   const g=all.find(g=>g.id.endsWith("."+id)),arm=rig.points[id],read=()=>rig.feedback(id);
   assert.equal(g.rows,arm.rows);
   const before=dock().revoked;
   const first=g.rows[0].body,send=first.setNextKinematicTranslation;
   let initial;
   if(detail)first.setNextKinematicTranslation=function(...args){
     const r=send.apply(this,args);initial??=dock().revoked;return r;
   };
   for(const target of ["store","through"]){
     const prior=target==="store"?"through":"store";
     assert(ready(read(),prior)&&rig.request(id,target),"request refused "+JSON.stringify(read()));
     assert(!rig.request(id,prior),"accepted reversal");
     const start=report.ticks,trace=[],positions=[],origin=g.pin.translation();
     let peakTravel=0,peakLift=0;
     for(let i=0;i<80;i++){
       const displayed=g.t();tick(1,6);live();const x=read(),p=g.pin.translation();
       if(detail)visual(g,displayed);
       assert(!x.occupied.length&&x.valid&&dock().revoked===before+g.rows.length);
       assert(dock().remaining===N-dock().revoked&&dock().remaining===dock().leaves);
       trace.push([x.stage,x.moving,x.set,x.pin,x.runningHeadProved,g.t()]);
       positions.push([v3(p),four(g.pin.rotation())]);
       peakTravel=Math.max(peakTravel,vec(p).distanceTo(origin));peakLift=Math.max(peakLift,p.y-origin.y);
       if(ready(x,target))break;
     }
     assert(ready(read(),target)&&trace.some(x=>!x[3])&&trace.some(x=>x[1]&&!x[2]));
     assert(peakTravel>.05&&peakLift>.08);
     C.throws.push({id,target,start,steps:report.ticks-start,reverseRefused:true,peakTravel,peakLift,pin:sha(JSON.stringify(positions)),trace});
     if(detail)support(g,target==="store"?1:0);
   }
   if(detail){first.setNextKinematicTranslation=send;assert.equal(initial,before+1);C.motion.push({id,first:initial,revoked:dock().revoked});}
 }
 live();assert.equal(keysOK(),0);assert.equal(game.health,100);C.cleanSteps=report.ticks;
 if(detail){
   const set=new Set(running(shaft).map(r=>r.c));
   const hit=w.castRay(new R.Ray(shaft.at(0,.2,.28,-1),new T.Vector3(0,-1,0)),.113,true,undefined,undefined,undefined,undefined,c=>set.has(c));
   assert(hit&&shaft.obs().railProved);
   const bad=hit.collider;bad.setEnabled(false);
   const why=guard().fallback;assert.equal(why,"s43-leaf-edit:coSetEnabled");assert.equal(guard().active,7784);
   w.updateSceneQueries();assert(!shaft.obs().railProved,"missing rail still proved");bad.setEnabled(true);
   w.updateSceneQueries();assert(shaft.obs().railProved);tick(2,1);
   assert(guard().fallback===why&&guard().active===7784&&guard().buffers.every(Boolean));
   C.fault={why,missingDenied:true,restoredProved:true,active:guard().active,ticks:2,revoked:dock().revoked};
 }
}
