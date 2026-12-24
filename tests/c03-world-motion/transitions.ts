// Independent off-grid directions, reversals and lower presentation rates.
// Game physics always advances at its native fixed step. No interpolation of source images.
import { createHash as digest } from 'node:crypto';
const trials = [
  ['nudge', .16, -120, false, 122],
  ['walk inverse', .28, 15, false, 101, .34, 195],
  ['quarter turn', .38, 20, false, 86, .38, -70],
  ['mid step', .51, 52, false, 82],
  ['near threshold', .55, -84, false, 116],
  ['cross threshold', .53, 3, false, 125, .58, 8],
  ['diagonal step', .63, 148, false, 83],
  ['into run', .48, -72, false, 115, .98, -61],
  ['out of run', 1, 30, false, 136, .42, 7],
  ['run inverse', 1, 90, false, 103, 1, -90],
  ['short boost', .82, -22, true, 66],
  ['boost inverse', .98, -110, true, 121, .98, 70],
];
for (const hz of [60,30,20,10]) for (const [key,r,angle,sprint,end,r2,a2] of trials) {
  await run(key + ' at ' + hz + ' Hz', (f,rec)=>{
    const {io,g,phys,tick} = f, ratio=60/hz;
    const path=digest('sha256');
    const apply=(radius,degrees,type)=>{
      const rad=degrees*Math.PI/180;
      io.stick(Math.sin(rad)*radius,Math.cos(rad)*radius,type);
    };
    const ankle=s=>hero.bone('foot'+s).getWorldPosition(new V());
    phys.box(0,159.5,0,110,1,110);
    g.warp(0,160,8,0);
    tick(40);
    if (sprint) io.el('run').dispatch('pointerdown',5);
    apply(r,angle,'pointerdown');
    const data=rec.result={hz,startM:0,stopM:0,stopYM:0,stop3dM:0,settledM:0,
      minKnee:10,maxKnee:-10,unsupported:0,frames:0,steps:end+90};
    const prev=[ankle(-1),ankle(1)];
    for(let j=0;j<data.steps;j++){
      if(r2 && j===Math.floor(end*.48))apply(r2,a2,'pointermove');
      if(j===end){
        io.stick(0,0,'pointerup');
        if (sprint) io.el('run').dispatch('pointerup',5);
      }
      io.simulate(step);
      if (!phys.grounded || g.air) data.unsupported++;
      path.update(JSON.stringify([g.p.toArray(),g.v.toArray(),g.yaw,g.motion.phase,g.air,phys.grounded,g.anim]));
      if((j+1)%ratio)continue;
      const p=g.p.clone();
      hero.root.position.copy(g.p);
      hero.root.rotation.y=g.yaw;
      hero.update(step*ratio,g.time,g.anim,Math.hypot(g.v.x,g.v.z),phys,!g.air,g.traversalAnim,g.motion,1);
      hero.root.updateMatrixWorld(true);
      data.frames++;
      assert(g.p.equals(p));
      for(const b of rig)assert(b.matrixWorld.elements.every(Number.isFinite));
      for(const [k,s] of [-1,1].entries()){
        const boot=ankle(s);
        const q=Math.hypot(boot.x-prev[k].x,boot.z-prev[k].z);
        const knee=hero.bone('calf'+s).rotation.x;
        data.minKnee=Math.min(data.minKnee,knee);
        data.maxKnee=Math.max(data.maxKnee,knee);
        if(j<24 && g.motion.speed<1.3)data.startM=Math.max(q,data.startM);
        if(j>=end && g.motion.speed<1.3) {
          data.stopM=Math.max(q,data.stopM);
          data.stopYM=Math.max(Math.abs(boot.y-prev[k].y),data.stopYM);
          data.stop3dM=Math.max(boot.distanceTo(prev[k]),data.stop3dM);
        }
        if(j>=end+54)data.settledM=Math.max(data.settledM,boot.distanceTo(prev[k]));
        prev[k].copy(boot);
      }
    }
    data.path=path.digest('hex');
    for(const k of ['startM','stopM','stopYM','stop3dM','settledM','minKnee','maxKnee'])data[k]=pack(data[k]);
    assert.equal(data.frames,Math.floor(data.steps/ratio));
    assert(g.anim==='idle' && g.v.x===0 && g.v.z===0 && !f.impacts.length);
    assert(data.minKnee>=-2.35 && data.maxKnee<=.16);
    assert(data.settledM<.002,'settled motion');
  });
}
finish();
