// Passive CDP logpoints on the exact, unmodified, hash-locked production files.
// No writes to game state, solver, callbacks, clocks, queries or control events.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,appendFileSync as append} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function monitor(ctx,page,pkg,out,pairs,report){
 const dev=await ctx.newCDPSession(page);
 const names=['sealed-cells-D7unyCtD.js','p0-owner53-CzctSEM4.js','m02-unified-yard.local-D8pwS6Ft.js'];
 const digests=['c2248015646a12021e1a070e3b36cfde5b7e608d8797263931403501d29c5176','45b516c0954a92bf29a5f6306e3079038b0406af440e2bf3d928da219feb486c','73baf1bcd3da30a22adc9660934d96900cbe5ab7c626297f1282738905ebc9ab'];
 const files=names.map((name,i)=>{const b=read(join(pkg,'web/assets',name));assert.equal(hash(b),digests[i]);return b.toString()});
 const root=new URL('/assets/',page.url()).href;
 await page.evaluate(pairs=>{
  const canvas=document.getElementById('world'),panel=()=>document.getElementById('m02-unified-yard-controls');
  const xyz=x=>[x.x,x.y,x.z],quat=x=>[x.x,x.y,x.z,x.w],norm=x=>Math.hypot(x.x,x.y,x.z);
  const frame=()=>canvas.__p0SealedRead().steps;
  const legacy=()=>pairs.filter(([k,v])=>localStorage.getItem(k)===v).length;
  const Y=window.__r96={errors:[],label:'entry',steps:[],frames:[],events:[],plans:[],kits:[],snapshots:[],keys:[],walk:[],raw:[],solids:[],enabled:true};
  const key=(e)=>{if(['KeyS','KeyA','KeyD','KeyW','ControlLeft'].includes(e.code))Y.keys.push([frame(),e.code,e.type,Y.label])};
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);
  const safe=(name,fn)=>(...args)=>{if(!Y.enabled)return false;try{fn(...args)}catch(e){if(Y.errors.length<10)Y.errors.push([name,String(e),String(e.stack).slice(0,360)])}return false};
  let prev=-1,prevPlan=-1,ix,ids,held,kit=[],seenKit=false,refs;
  Y.yard=safe('yard',(rig)=>{
   if(seenKit)return;
   kit=[...rig.physical].filter(([h,x])=>['deck','walk','receiver-closed'].includes(x.group)).map(([h,x])=>[h,x.id,x.group]);
   seenKit=!!kit.length;
  });
  Y.plan=safe('plan',(actors,bounded,plan)=>{
    Y.plans.push({n:frame(),bounded,actors:actors.map(a=>[a.id,a.role,a.at,a.next,a.radiusM]),halos:plan.halos.slice(),selected:plan.handles.map(h=>ix?ix.get(h):h),ordinals:!!ix,reason:plan.reason});
  });
  Y.wake=safe('wake',(cell,reason,tick,elapsed)=>Y.events.push([tick,'wake',ids?.get(cell)??cell.handles[0],reason,elapsed,!!ids]));
  Y.retire=safe('retire',(cell,tick,elapsed)=>Y.events.push([tick,'retire',ids?.get(cell)??cell.handles[0],'far-exit',elapsed,!!ids]));
  Y.step=safe('solve',(ph,cells,pins,owners,reg,shared,get,elapsed,nextRetire,protectedCells,s,guard,bands)=>{
   const tick=s.steps,changes=s.changes,queries=s.queries,g=canvas.__p0Guard53(),solver=canvas.__p0SolverRead(),p=xyz(ph.body.translation()),q=xyz(ph.body.nextTranslation()),v=xyz(ph.body.linvel()),k=ph.controller;
   if(!ix){
    ix=new Map([...owners.keys()].map((h,i)=>[h,i]));ids=new Map(cells.map((c,i)=>[c,i]));
    const rows=[];refs=[];
    for(const [handle,cell] of owners){
     const c=get(handle),b=reg.byHandle.get(handle),mesh=shared?.has(handle)??false;
     refs.push(c);
     rows.push([handle,ids.get(cell),b.min,b.max,mesh?shared.get(handle).key:null,c.shapeType(),xyz(c.translation()),mesh?null:xyz(c.halfExtents()),quat(c.rotation()),c.isValid()&&!c.isSensor()&&!c.parent()&&c.handle===handle&&b.handle===handle]);
    }
    Y.registry={grid:reg.cellM,rows,cells:cells.map(c=>[c.min,c.max,c.handles.map(h=>ix.get(h))]),pins:pins.map(h=>ix.get(h)),halos:reg.pinHalos,coverage:guard.coverage(),bins:[...reg.cells].map(([a,hs])=>[a,hs.map(h=>ix.get(h))])};
   }
   if(kit.length&&!Y.kits.length){
    Y.kits=kit.map(([h,name,kind])=>{const c=get(h);return [h,name,kind,xyz(c.translation()),xyz(c.halfExtents()),quat(c.rotation()),c.isValid()&&!c.isSensor()&&c.isEnabled()&&!c.parent(),owners.has(h)]});
   }
   if(prev!==changes||prevPlan!==g.plans){
    prev=changes;prevPlan=g.plans;
    const live=[],held=[],leases=[];
    for(const [i,c] of cells.entries()){
     if(c.live){live.push(i);leases.push([i,c.releaseAt??null])}
     if(protectedCells.has(c))held.push(i);
    }
    Y.snapshots.push({n:tick,changes,live,held,leases,plan:g.plans,boxes:guard.coverage(),elapsed});
   }
   const latest=Y.snapshots.at(-1);
   let real=0,mismatch=0,invalid=0;
   for(let i=0;i<refs.length;i++){
    const c=refs[i],enabled=c.isEnabled();
    real+=+enabled;mismatch+=+(enabled!==cells[Y.registry.rows[i][1]].live);
    if(enabled&&(!c.isValid()||c.isSensor()||c.parent()))invalid++;
   }
   const contacts=[],hits=[],terrain=[];
   const down={origin:{x:p[0],y:p[1],z:p[2]},dir:{x:0,y:-1,z:0}};
   const measure=(c,id)=>{
    const touch=c.contactCollider(ph.capsule,.065);
    if(touch)contacts.push([id,touch.distance,touch.normal1.y,xyz(touch.point1),c.isEnabled()&&!c.isSensor(),owners.has(c.handle)]);
   };
   for(const [h,name,group] of kit){
    if(group==='receiver-closed')continue;
    const c=get(h),pos=c.translation();
    if(Math.hypot(p[0]-pos.x,p[2]-pos.z)<14)measure(c,name);
   }
   for(const [id,list] of ph.chunks){
    const [x,z]=id.split(',').map(Number);
    if(list.length&&Math.abs(p[0]-32*x-16)<17&&Math.abs(p[2]-32*z-16)<17){
      const c=list[0];measure(c,'terrain/'+id);
      const hit=c.castRayAndGetNormal(down,2.0,true);
      if(hit)terrain.push([id,hit.timeOfImpact-.86,hit.normal.y,c.shapeType(),c.isValid()&&c.isEnabled()&&!c.isSensor()&&!c.parent(),owners.has(c.handle)]);
    }
   }
   for(let j=0;j<k.numComputedCollisions();j++){
    const r=k.computedCollision(j),c=r?.collider;
    if(c)hits.push([kit.find(([h])=>h===c.handle)?.[1]??'other',r.normal1.y,c.isEnabled()&&!c.isSensor(),owners.has(c.handle),c.shapeType(),[...ph.chunks].find(([id,list])=>list[0]===c)?.[0]??null]);
   }
   const ui=panel(),coach=JSON.parse(canvas.dataset.m02Coach??'null'),yard=JSON.parse(canvas.dataset.m02UnifiedYard??'null');
   const m=canvas.__p0Motion83(),cabin=canvas.__p0Cabin85();
   Y.steps.push({n:tick,label:Y.label,elapsed,nextRetire,p,q,v,dt:ph.world.timestep,radius:bands.get(ph.body.handle).radius,ground:ph.grounded,computed:k.computedGrounded(),wall:ph.wall,capsule:ph.capsule.isEnabled()&&!ph.capsule.isSensor(),step:k.autostepMaxHeight(),snap:k.snapToGroundDistance(),contacts,hits,terrain,
     changed:changes,active:s.active,real,mismatch,invalid,live:s.live,last:s.last,retired:s.retiredHandles,woken:s.wokenHandles,full:s.fullIndexes,guardPlans:g.plans,covered:g.covered,chosen:g.selected,halos:g.halos,epoch:g.epoch,guardFailure:g.fallbacks||g.reason,fallback:s.fallback,guardBodies:g.bodies,vehicles:g.vehicles,lifts:g.lifts,buffers:canvas.__p0SealedRead().buffers,old:legacy(),quality:document.querySelector('#quality').selectedIndex,phase:coach?.phase??'yard',hidden:ui?.hidden,receiver:coach?coach.receiver&&!coach.donor&&coach.shaft==null:yard?.receiver?.closed&&yard?.receiver?.bufferSolid&&yard?.receiver?.bufferEnabled&&!yard?.receiver?.authority&&!yard?.receiver?.donorMounted,coach:coach?[coach.seat.phase,coach.door,coach.fixed,coach.same,coach.hold,coach.lock,coach.v,coach.legs,coach.blocked,coach.seat.capsule]:null,
     solver:[solver.steps,solver.bypass,solver.restored,solver.masked,solver.remaining],revokes:m.revokes,refused:m.refused,cabin:cabin.failure,untouched:s.changes===changes&&s.queries===queries&&s.steps===tick});
  });
  const sample=()=>{
   if(!Y.enabled)return;
   const p=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),f=canvas.__p0Frames55().at(-1),ui=panel();
   const yard=JSON.parse(canvas.dataset.m02UnifiedYard??'null'),coach=JSON.parse(canvas.dataset.m02Coach??'null'),anchor=coach?.foot??yard?.originalStation;
   if(f&&p&&anchor)Y.frames.push({label:Y.label,tick:s.steps,serial:f.serial,steps:f.steps,solves:f.solverCalls,active:s.active,changed:s.changes,why:s.last,plans:g.plans,selected:g.selected,old:legacy(),ground:p.grounded,anim:p.anim,p:p.p.slice(),anchor,phase:coach?.phase??'yard',hidden:ui.hidden,visible:ui.getClientRects().length>0,display:getComputedStyle(ui).display,distance:Math.hypot(...p.p.map((x,i)=>x-anchor[i])),controls:[...ui.querySelectorAll('button')].filter(b=>b.getClientRects().length).length});
   requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
 },pairs);
 await dev.send('Debugger.enable');
 const points=[
  [2,'c.canvas.dataset.m02UnifiedYard=JSON.stringify','yard(B)'],
  [2,'W.dataset.m02Coach=JSON.stringify','yard(f)'],
  [1,'f.halos=l.halos','plan(I,E,l)'],
  [0,'h.last=i','wake(e,i,h.steps,p)'],
  [0,'i.live=!1,h.live--','retire(i,h.steps,p)'],
  [0,'d.apply(this,e);return C','step(n,u,E,M,z,a,g,p,B,j,h,L,U)']
 ];
 report.probes=[];
 for(const [which,token,call] of points){
  const src=files[which],pos=src.indexOf(token);assert(pos>0&&pos===src.lastIndexOf(token));
  const lineNumber=src.slice(0,pos).split('\n').length-1,columnNumber=pos-src.lastIndexOf('\n',pos)-1;
  const condition='(globalThis.__r96?.'+call+', false)';
  const d=await dev.send('Debugger.setBreakpointByUrl',{url:root+names[which],lineNumber,columnNumber,condition});
  report.probes.push({name:names[which],token,lineNumber,columnNumber,actual:d.locations.map(({lineNumber,columnNumber})=>[lineNumber,columnNumber])});
  console.log('Probe',token,columnNumber,JSON.stringify(d.locations));
  assert(d.locations.length===1&&d.locations[0].lineNumber===lineNumber);
 }
 const snapshot=async(label,final=false)=>{
  const part=await page.evaluate(([label,final])=>{
    const o=window.__r96;if(final)o.enabled=false;
    const first=o.registry&&!o.written;if(first)o.written=true;
    return {label,errors:o.errors,enabled:o.enabled,keys:o.keys.splice(0),events:o.events.splice(0),steps:o.steps.splice(0),frames:o.frames.splice(0),plans:o.plans.splice(0),snapshots:o.snapshots.slice(o.lastSnapshot??0,(o.lastSnapshot=o.snapshots.length)),kits:o.kits,registry:first?o.registry:null};
  },[label,final]);
  if(part.registry)write(join(out,'registry.json'),JSON.stringify(part.registry),{flag:'wx'});
  delete part.registry;
  append(join(out,'segments.jsonl'),JSON.stringify(part)+'\n',{flush:true});
  console.log('Snapshot',label,'steps',part.steps.length,'frames',part.frames.length,'plans',part.plans.length,'kit',part.kits.length,'latest',JSON.stringify(part.steps.at(-1)?.active),JSON.stringify(part.errors));
  if(part.errors.length)throw Error('CDP observation error '+JSON.stringify(part.errors[0]));
  return part;
 };
 await page.evaluate(async()=>{for(let n=0;n<4;n++)await new Promise(done=>requestAnimationFrame(done))});
 const part=await snapshot('armed');
 assert(part.steps.length&&part.kits.length,'Production observer could not read the sealed roster and platform');
 return {snapshot,close:async()=>{await dev.send('Debugger.disable');await dev.detach()}};
}
