// Test-only Vite transform. Save references while constructing the original
// world so the checks do not trigger World.getCollider's direct-handle wake.
function expose(code,id){
 const add=(key,statement)=>{assert.equal(code.split(key).length,2);return code.replace(key,()=>statement+'\n'+key)};
 if(id.endsWith('/cartography/m02-unified-yard.local.ts'))return add('  if(useForge52){','host.canvas.__yard62=rig;');
 if(id.endsWith('/cartography/m02-s43-carrier.ts'))return add(' function observe():S43Observation{',
   'if(staticEndpointTargets)(globalThis.__groups62??=[]).push({id:o.id,rows,pin:pinMesh.c});');
}
function exercise({lane,mode,w,game,phys,canvas,tick,report,R,tapKey,V,horizontal,keysOK}){
 const rig=canvas.__yard62,groups=globalThis.__groups62;
 assert(rig&&groups.length===3&&!rig.points.donor);
 const physics=()=>canvas.__p0SealedRead(),dock=()=>canvas.__p0DockSweepRead?.();
 const c=report.stress={sizes:groups.map(x=>x.rows.length).sort((a,b)=>a-b)};
 assert.deepEqual(c.sizes,[330,426,426]);
 const steel=groups.flatMap(g=>g.rows),pins=groups.map(g=>g.pin);
 const baseline=steel.map(({body:b,c})=>({b,c,p:b.translation(),q:b.rotation(),n:b.nextTranslation(),s:c.translation(),r:c.rotation()}));
 const stable=()=>{
   let peakSpeed=0;
   for(const {b,c,p,q,n,s,r} of baseline){
     assert(c.isValid()&&b.isValid()&&c.isEnabled()&&!c.isSensor()&&b.isKinematic()&&c.parent()===b);
     assert.deepEqual(b.translation(),p);assert.deepEqual(b.nextTranslation(),n);assert.deepEqual(b.rotation(),q);
     assert.deepEqual(c.translation(),s);assert.deepEqual(c.rotation(),r);
     const v=b.linvel();peakSpeed=Math.max(peakSpeed,Math.hypot(v.x,v.y,v.z));
   }
   return peakSpeed;
 };
 c.peakStillSpeed=stable();
 const live=()=>{
   assert(pins.every(x=>x.isEnabled()&&!x.isSensor()&&x.isValid()));
   assert(physics().buffers.every(Boolean)&&rig.receiverBuffer.isEnabled()&&!rig.receiverBuffer.isSensor());
   assert(!rig.points.donor&&rig.receiverBuffer.isValid());
 };
 live();
 if(lane==='wall'){
   const p=game.p.clone(),pos=p.clone().add(new V(0,.35,-2.48));
   const wall=w.createCollider(R.ColliderDesc.cuboid(1.4,1.75,.10).setTranslation(pos.x,pos.y,pos.z));
   const eye=p.clone().add(new V(0,.85,0)),forward=new V(0,0,-1);
   wall.setEnabled(false);w.updateSceneQueries();assert(phys.ray(eye,forward,2.5)>=2.5);
   wall.setEnabled(true);w.updateSceneQueries();
   c.gap=phys.ray(eye,forward,2.5);assert(Math.abs(c.gap-2.38)<.005);
   const cast=w.castRay;c.hits=0;c.clearance=Infinity;c.peak=0;
   w.castRay=function(...a){
     const hit=cast.apply(this,a);
     if(hit?.collider===wall&&a[0].dir.z<-.99)c.hits++;
     return hit;
   };
   tapKey('KeyQ');assert.equal(game.queue[0]?.code,'drive');
   for(let i=0;i<75;i++){
     tick(1);const dist=game.p.z-pos.z-.1;c.clearance=Math.min(dist,c.clearance);
     assert(dist>.29&&!phys.capsule.intersectsShape(wall.shape,wall.translation(),wall.rotation()));
     c.peak=Math.max(c.peak,Math.hypot(game.v.x,game.v.z));
   }
   w.castRay=cast;
   c.distance=horizontal(game.p,p);const at=game.p.clone();
   assert(c.hits>0&&c.peak>14&&c.distance>.5&&c.distance<c.gap-.29&&game.action==='lunge');
   tick(38,6);c.drift=horizontal(at,game.p);
   assert(phys.grounded&&c.drift<.04&&!game.queue.length);stable();live();assert.equal(keysOK(),0);return;
 }
 const read=id=>rig.feedback(id);
 const ready=(x,side)=>x.valid&&!x.moving&&x.set===side&&x.pin===side&&x.runningHeadProved&&!x.occupied.length;
 const sides=['east','west'].filter(id=>ready(read(id),'through'));
 assert(sides.length,'no free mechanism');
 const id=c.selected=sides[0],arm=rig.points[id],n=arm.rows.length;
 const far=arm.rows[Math.floor(n/2)].c;
 const long=()=>{
   const p=far.translation(),o={x:p.x,y:p.y+100,z:p.z},d={x:0,y:-1,z:0};
   const hit=w.castRayAndGetNormal(new R.Ray(o,d),101,true,undefined,undefined,undefined,undefined,x=>x===far&&x.isEnabled());
   assert(hit&&hit.collider===far&&hit.timeOfImpact>99&&hit.timeOfImpact<100.1);
   return [hit.timeOfImpact,hit.normal.x,hit.normal.y,hit.normal.z];
 };
 c.long=[long()];tick(3,3);stable();
 const first=arm.rows[0].body,send=first.setNextKinematicTranslation;
 let instant;
 first.setNextKinematicTranslation=function(...a){
   const result=send.apply(this,a);
   if(!instant)instant={tick:report.ticks+1,revoked:dock()?.revoked,leaves:dock()?.leaves};
   return result;
 };
 const digest=createHash('sha256');
 c.moves=[];
 for(const target of ['store','through']){
   assert(rig.request(id,target),'interlock declined an unoccupied request');
   assert(!rig.request(id,target==='store'?'through':'store'),'moving mechanism accepted reverse');
   let released=false,motion=false,relocked=false;
   const start=report.ticks;
   for(let i=0;i<80;i++){
     tick(1,6);live();const state=read(id);
     if(mode==='B')assert(dock().revoked===n&&dock().remaining===1182-n&&dock().leaves===1182-n);
     assert(!state.occupied.length&&state.valid&&!physics().fallback);
     if(!state.pin)released=true;
     if(state.moving&&state.set===null)motion=true;
     const points=arm.rows.map(e=>[...Object.values(e.c.translation()),...Object.values(e.c.rotation())]);
     digest.update(JSON.stringify([report.ticks,state,arm.pin.translation(),points])+'\n');
     if(ready(state,target)){relocked=true;break}
   }
   assert(released&&motion&&relocked);
   c.moves.push({target,steps:report.ticks-start,released,motion,relocked});
   c.long.push(long());
 }
 first.setNextKinematicTranslation=send;
 c.trace=digest.digest('hex');assert(instant&&instant.tick===28);
 if(mode==='B')assert(instant.revoked===1&&instant.leaves===1181);
 c.first=instant;assert.equal(keysOK(),0);assert(!physics().fallback);
 if(mode==='B'){
   // A cached reference, not a public world lookup. Idempotent native write
   // exercises revocation without making the steel or the receiver traversable.
   const other=groups.find(g=>g.rows.length===330).rows[0].c;
   assert(other.isEnabled());other.setEnabled(true);
   const now=physics();assert.equal(now.fallback,'s43-leaf-edit:coSetEnabled');
   assert(now.active===7784&&dock().revoked===n+1);
   tick(2);live();assert(physics().active===7784&&canvas.__p0SolverRead().masked===0);
   c.unsupported={reason:now.fallback,active:now.active,retained:2};
 }
}

