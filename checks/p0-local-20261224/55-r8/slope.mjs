// Short foot-only check in unmodified R8 terrain. Synthetic restore at the
// public M04 approach sample, followed by original stick input. No M04
// overlays, adventure-state imports, route grants or long-trip replay.
import assert from 'node:assert/strict';
export function climb({game,phys,canvas,world,rail,tick,io,old,localStorage,copyPrefix,report,note,sha,mode}){
  const baseline=mode==='clean',p=game.p;
  const refs=[[-106.00518,-23.54629,-150.67496],[-106.0062,-20.13007,-143.12981],
    [-106.0017,-9.71837,-120.13479]];
  const read=()=>{
    if(baseline){
      const b=JSON.parse(canvas.dataset.m02ForgeCold);
      assert.equal(b.retained,52211);assert(b.armed);
      return {enabled:b.activeForge,fallback:b.cold?'':b.hotReason};
    }
    const q=canvas.__p0SealedRead(),d=canvas.__p0Dock55(),g=canvas.__p0Guard53();
    assert(q.dockMode&&q.retirement&&q.buffers.every(Boolean)&&q.total===7784);
    assert(d.epoch===0&&!d.open&&g.vehicles===5&&g.lifts===2&&!g.reason);
    return {enabled:q.active,fallback:q.fallback,indexes:q.fullIndexes,wakes:q.wokenHandles,retired:q.retiredHandles};
  };
  const xyz=()=>p.toArray().map(v=>+v.toFixed(5)),first=read(),keys=[];
  const row=()=>({tick:report.ticks,xyz:xyz(),layer:world.layer(p),...read()});
  const q=report.slope={reference:'0b7123adf7fb54cbd0ef9dca9902ecaaae5c0ac5 / 623c5917cec5bb4198b9bd4c76a42d80ef806a7d',
    spawn:row(),anchors:refs.map(at=>({at,errorM:1e9})),checked:0,air:0,offGround:[],wet:0,minHP:game.health,
    maxStep:0,maxDrop:0,metres:0,low:first.enabled,high:first.enabled,firstWake:null,firstFallback:null,checkpoints:[]};
  report.scope='R8 synthetic approach restore, original stick and controller, uphill L-2 to L-1. No M04 overlay or original trip state.';
  assert.equal(q.spawn.layer,'L-2');
  let before=p.clone(),last=first.enabled;
  const next=()=>{
    tick(1,6);
    const d=before.distanceTo(p),v=read();
    q.checked++;q.metres+=d;q.maxStep=Math.max(q.maxStep,d);q.maxDrop=Math.max(q.maxDrop,before.y-p.y);
    q.low=Math.min(q.low,v.enabled);q.high=Math.max(q.high,v.enabled);
    q.minHP=Math.min(q.minHP,game.health);if(game.swim)q.wet++;
    if(!phys.grounded){
      q.air++;
      q.offGround.push({tick:report.ticks,xyz:xyz(),action:game.action,air:!!game.air,
        drop:before.y-p.y,recovered:null});
    }else for(let i=q.offGround.length-1;i>=0&&q.offGround[i].recovered===null;i--){
      q.offGround[i].recovered=report.ticks;
    }
    assert(phys.capsule.isEnabled()&&!rail.busy()&&!rail.mounted());
    assert(d<.18&&Math.abs(p.x+106)<.25&&q.minHP===100&&!q.wet);
    if(!baseline)assert(!v.fallback&&v.enabled<7784);
    if(v.enabled!==last){
      if(!q.firstWake)q.firstWake=row();
      last=v.enabled;
    }
    if(!q.firstFallback&&v.fallback)q.firstFallback=row();
    keys.push([xyz(),phys.grounded,game.health]);
    for(const a of q.anchors){
      const errorM=Math.hypot(p.x-a.at[0],p.y-a.at[1],p.z-a.at[2]);
      if(errorM<a.errorM)Object.assign(a,{errorM,...row()});
    }
    if(q.checked===60||!(q.checked%120)){
      q.checkpoints.push(row());note('slope-'+q.checked,{enabled:v.enabled});
      console.error('slope',q.checked,xyz(),v.enabled,v.fallback);
    }
    before.copy(p);
  };
  io.stick(0,-1);
  for(let j=0;j<950&&p.z< -115;j++)next();
  io.stick(0,0,'pointerup');for(let j=0;j<24;j++)next();
  q.finish=row();q.path=sha(JSON.stringify(keys));q.rise=+(p.y-q.spawn.xyz[1]).toFixed(4);
  assert(p.z>=-115&&p.z< -113&&q.rise>16&&q.finish.layer==='L-1');
  // Keep a separate HOLD for a failed every-tick ground predicate. Complete
  // the original-map and fresh-restore checks in both cases, then compare
  // every movement sample, ground bit and HP against the clean R8.
  q.strictGround=q.air===0?'PASS':'HOLD';
  assert(q.maxDrop<.05&&q.anchors.every(a=>a.errorM<.18));
  assert(phys.grounded&&!game.air&&q.offGround.every(a=>Number.isInteger(a.recovered)));
  assert(phys.canStand(p));const r=world.restore(world.locate(p,0));assert(r&&r.distanceTo(p)<.1);
  q.exitRestorable=true;
  for(const [k,v] of old)assert.equal(localStorage.getItem(k),v);
  assert(localStorage.writes.every(k=>k.startsWith(copyPrefix)));
  if(!baseline){
    const actual=canvas.__testForge.solids.filter(c=>c.isEnabled()).length;
    assert.equal(actual,read().enabled);assert(!read().fallback);
    assert(canvas.__testForge.pins.every(c=>c.isEnabled()&&!c.isSensor()));
  }
  q.afterRestoreCheck=read();
  note('slope-exit',{protectedKeys:old.length,unchanged:true,publicRoute:false});
}
