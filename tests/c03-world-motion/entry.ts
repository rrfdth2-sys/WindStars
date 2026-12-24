// Use the native fixed-step accumulator and render-time interpolation from main.ts.
// Read back UI properties and numeric trail geometry. No WebGL or screenshots.
import { createHash as trace } from 'node:crypto';

const cuts = {
  slash: { end: 192, inputs: [[0,'attack'],[23,'attack'],[48,'attack'],[75,'attack']], hits: ['slash1','slash2','slash3','slash4'] },
  charge: { end: 235, inputs: [[0,'hold'],[108,'release']], hits: ['heavy'] },
  cancel: { end: 206, inputs: [[0,'hold'],[74,'cancel'],[101,'attack']], hits: ['slash1'] },
  aerial: { end: 258, inputs: [[0,'E'],[16,'Q'],[33,'Q'],[50,'Q']], hits: ['riser','chase','returnCut','wheelCut','plungeLand'] },
  dive: { end: 168, inputs: [[0,'jump'],[52,'attack']], hits: ['plungeLand'] },
  drive: { end: 158, inputs: [[0,'Q'],[12,'Q']], hits: ['lunge','thrust'] },
  ground: { end: 300, inputs: [[0,'tiny'],[92,'forward'],[169,'inverse'],[230,'stop']], hits: [] },
};
const drive = (io,code)=>{
  const a=io.el('attack');
  if(code==='hold')a.dispatch('pointerdown',7);
  else if(code==='release')a.dispatch('pointerup',7);
  else if(code==='cancel'){a.dispatch('pointercancel',7);a.dispatch('pointerup',7);}
  else if(code==='tiny')io.stick(.18,0);
  else if(code==='forward')io.stick(0,1,'pointermove');
  else if(code==='inverse')io.stick(0,-1,'pointermove');
  else if(code==='stop')io.stick(0,0,'pointerup');
  else if(code)io.tap(code);
};
const hzList = [10,20,30,60,120,'mixed'];
const period = (hz,i) => hz==='mixed' ? [11,21,8,47,35,12,145,24,16][i%9] : 1000/hz;
const receipts = new Map();
function series(f,r,name,hz) {
  const {io,g,phys}=f, script=cuts[name];
  const edges = new Map(script.inputs), hash = trace('sha256'), geoHash = trace('sha256');
  const d = r.result = { name,hz,ticks:0,frames:0,paused:false,noFixedStep:0,maxFixed:0,alpha:[1,0],
    states:[],poses:[],stages:[],light:[],lightMismatch:[],ribbons:{},impacts:[],supports:0 };
  const meter=io.el('charge-meter'), attack=io.el('attack');
  let now=0,n=0;
  const after=()=>{
    if(n<script.end)hash.update(JSON.stringify([g.p.toArray(),g.v.toArray(),g.yaw,g.anim,g.chargeStage,g.hold,g.air,phys.grounded]));
    n++;
    sequence(d.states,g.anim);
  };
  while(n<script.end) {
    const before=n;
    now+=period(hz,d.frames);
    const v=io.present(now,()=>drive(io,edges.get(n)),after);
    d.frames++;
    assert(d.frames<1200 && v.dt>=0 && v.dt<=.1 && !v.paused);
    if(n===before)d.noFixedStep++;
    d.maxFixed=Math.max(d.maxFixed,n-before);
    const alpha=v.acc/step;
    assert(alpha>=0 && alpha<1.000001);
    d.alpha=[Math.min(d.alpha[0],alpha),Math.max(d.alpha[1],alpha)];
    const anchor=g.prev.clone().lerp(g.p,alpha);
    assert(hero.root.position.distanceTo(anchor)<1e-7,'interpolation mismatch');
    assert(io.camera.position.toArray().every(Number.isFinite));
    hero.root.updateMatrixWorld(true);
    for(const b of rig) assert(b.matrixWorld.elements.every(Number.isFinite));
    sequence(d.poses,hero.poseState);
    sequence(d.stages,g.chargeStage);
    if(v.contact)d.supports++;
    const stage=g.chargeStage;
    assert.equal(meter.dataset.stage,String(stage));
    assert.equal(attack.classList.contains('sword-ready'),g.chargeProgress>=1);
    if(stage>0) {
      assert(!meter.hidden && meter.textContent.length);
      assert(Math.abs(Number(meter.styles['--charge'])-g.chargeFill)<1e-6);
    }
    const light=g.fx.gathering;
    if(light.visible) {
      assert([12,24,36].includes(light.count));
      assert(light.matrix.elements.every(Number.isFinite));
      assert(light.instanceMatrix.array.slice(0,light.count*16).every(Number.isFinite));
      assert(light.material.opacity>=0 && light.material.opacity<=1);
      sequence(d.light,light.count);
      if(g.anim==='charge' && stage>0 && light.count!==stage*12)
        d.lightMismatch.push([n,stage,light.count]);
    }
    const ribbon=g.fx.swing;
    if(ribbon.visible) {
      const geom=ribbon.geometry, m=geom.drawRange.count;
      assert(m>0 && m<=geom.index.count && m%6===0);
      for(const key of ['position','stroke']){
        const attr=geom.attributes[key];
        assert(attr.array.every(Number.isFinite));
        geoHash.update(Buffer.from(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength));
      }
      d.ribbons[g.anim]=(d.ribbons[g.anim]??0)+1;
    }
  }
  d.ticks=n;
  d.alpha=d.alpha.map(pack);
  d.path=hash.digest('hex');
  d.ribbonDigest=geoHash.digest('hex');
  d.impacts=f.impacts.map(x=>x.anim);
  assert(d.maxFixed<=6);
  if(hz===120)assert(d.noFixedStep>0);
  if(!receipts.has(name))receipts.set(name,d.path);
  assert.equal(d.path,receipts.get(name),'fixed step trajectory changed');
  assert.deepEqual(d.impacts,script.hits);
  assert(g.anim==='idle' && g.chargeStage===0 && !g.queue.length && g.hold<0 && phys.grounded);
  assert(!g.fx.swing.visible && !g.fx.gathering.visible);
  if(name==='slash')for(const key of script.hits)assert(d.ribbons[key]>0,key+' trail absent');
  if(name==='charge') {
    assert.deepEqual(d.stages,[0,1,2,3,0]);
    assert.deepEqual(d.light,[12,24,36]);
    assert(d.ribbons.heavy>0);
  }
  // On sparse schedules a short active window can land on a single frame.
  // Require both ribbons at 30 Hz or faster and keep all observed samples.
  if(name==='drive' && typeof hz==='number' && hz>=30)
    for(const key of script.hits)assert(d.ribbons[key]>0,key+' trail absent');
  if(name==='cancel')assert(!d.ribbons.heavy && !d.states.includes('heavy'));
  assert(!d.lightMismatch.length,'visible gathering tier differs from the charge meter');
}
function countTrail(f,rec,name,hz) {
  const fx=f.g.fx, traceBlade=fx.traceBlade;
  const m=T.Matrix4.prototype, o=T.Object3D.prototype;
  const multiply=m.multiplyMatrices, refresh=o.updateWorldMatrix;
  const work=rec.trailWork={calls:0,matrixProducts:0,worldRefresh:0};
  let inside=false;
  fx.traceBlade=function(...args) {
    inside=true;
    work.calls++;
    try { return traceBlade.apply(this,args); }
    finally { inside=false; }
  };
  m.multiplyMatrices=function(...args) {
    if(inside)work.matrixProducts++;
    return multiply.apply(this,args);
  };
  o.updateWorldMatrix=function(...args) {
    if(inside)work.worldRefresh++;
    return refresh.apply(this,args);
  };
  try { series(f,rec,name,hz); }
  finally {
    delete fx.traceBlade;
    m.multiplyMatrices=multiply;
    o.updateWorldMatrix=refresh;
  }
}
for(const hz of hzList)for(const name of Object.keys(cuts)) {
  await run(name + ' / ' + hz + ' Hz entry', (f,r)=>countTrail(f,r,name,hz));
}
for(const [steps,expected] of [[25,0],[26,1],[59,1],[60,2],[98,2],[99,3]]) {
  await run('charge tier / physics tick ' + steps,(f,r)=>{
    const {io,g}=f;
    const a=io.el('attack');
    a.dispatch('pointerdown',7);
    let count=0;
    for(let i=1;i<=steps;i++)io.present((i+.1)*1000/60,noop,()=>count++);
    const q=g.fx.gathering, meter=io.el('charge-meter');
    const data=r.result={steps:count,expected,actual:g.chargeStage,meter:Number(meter.dataset.stage),
      ready:a.classList.contains('sword-ready'),particles:q.visible?q.count:0};
    a.dispatch('pointercancel',7);
    assert.equal(count,steps);
    assert.equal(data.actual,expected);
    assert.equal(data.meter,expected);
    assert.equal(data.ready,expected>0);
    assert.equal(data.particles,Math.max(1,expected)*12);
  });
}
await run('cancel between two fixed steps', (f,r)=>{
  const {io,g}=f, a=io.el('attack');
  a.dispatch('pointerdown',7);
  for(let i=1;i<=67;i++)io.present((i+.1)*1000/60);
  assert(g.chargeStage===2&&g.fx.gathering.visible);
  a.dispatch('pointercancel',7);
  let count=0;
  io.present(67.1*1000/60+1,noop,()=>count++);
  const data=r.result={steps:count,ready:a.classList.contains('sword-ready'),
    stage:g.chargeStage,glowing:g.fx.gathering.visible,hold:g.hold,queued:g.queue.length};
  assert(!count && !data.ready && !data.stage && data.hold<0 && !data.queued);
  assert(!data.glowing,'cancelled gathering light survived until the next fixed step');
});
for(const [ticks,tier] of [[34,1],[68,2],[106,3]]) {
  await run('valid queued release between steps / '+tier,(f,r)=>{
    const {io,g}=f,a=io.el('attack');
    a.dispatch('pointerdown',7);
    for(let i=1;i<=ticks;i++)io.present((i+.1)*1000/60);
    assert(g.chargeStage===tier && g.fx.gathering.visible);
    a.dispatch('pointerup',7);
    let count=0;
    io.present((ticks+.1)*1000/60+1,noop,()=>count++);
    assert(!count && g.hold<0 && g.queue.length===1 && g.queue[0].level===tier);
    assert(g.fx.gathering.visible && g.fx.gathering.count===tier*12);
    for(let j=1;j<=120;j++)io.present((ticks+j+.1)*1000/60);
    assert.deepEqual(f.impacts.map(h=>[h.anim,h.power]),[['heavy',tier]]);
    return { queuedTier:tier, resolvedOnce:true };
  });
}
await run('paused after control release / no stale light',(f,r)=>{
  const {io,g}=f;
  io.el('attack').dispatch('pointerdown',7);
  for(let i=1;i<=67;i++)io.present((i+.1)*1000/60);
  assert(g.fx.gathering.visible);
  io.releaseControls();
  io.dialog.open=true;
  const time=g.time;
  io.present(1170);
  assert(g.time===time && !g.queue.length && g.hold<0);
  assert(!g.fx.gathering.visible,'effect remained after control release while paused');
});
await run('pause and resume / no accumulated burst', (f,r)=>{
  const {io,g}=f;
  io.stick(0,1);
  io.present(99);
  io.releaseControls();
  io.dialog.open=true;
  const p=g.p.clone(), time=g.time;
  let count=0;
  for(let i=1;i<=7;i++) {
    const frame=io.present(99+i*100,()=>count++);
    assert(frame.paused);
  }
  assert(!count && g.p.equals(p) && g.time===time);
  io.dialog.open=false;
  io.present(816,()=>count++);
  assert(count<=2);
  return {frozen:true,stepsAfterResume:count};
});
finish();
