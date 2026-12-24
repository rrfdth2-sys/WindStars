import { createHash as digest } from 'node:crypto';
const stepLength = (p,q) => Math.hypot(p.x-q.x,p.z-q.z);
const sides = [-1,1];
const feet = () => sides.map(s=>hero.bone('foot'+s).getWorldPosition(new V()));
const lane = ({phys,g,tick}) => {
  phys.box(0,159.5,0,100,1,100);
  g.warp(0,160,24,0);
  tick(48);
};
for (const direction of [0, Math.PI/2, Math.PI, -Math.PI/2]) {
  await run('idle after warp / ' + Math.round(direction*180/Math.PI), (f,rec)=>{
    lane(f);
    const {g, tick} = f;
    g.warp(5,160,5,direction);
    tick(60);
    const loc = feet().map(p=>p.sub(g.p).applyAxisAngle(new V(0,1,0),-direction));
    const result = rec.result = { lateral:loc.map(p=>pack(p.x)), fore:loc.map(p=>pack(-p.z)) };
    assert(result.fore.every(x=>Math.abs(x)<.02),'idle stance retained a pre-warp contact');
    assert(result.lateral[0] < 0 && result.lateral[1] > 0);
  });
}
for (const [r,sprint] of [[.18,false],[.36,false],[.45,false],[.56,false],[.7,false],[1,false],[1,true]]) {
  for (const end of [151,160,174,186]) {
    await run('transfer / ' + (sprint?'boost ':'walk ') + r + ' release ' + end, (f,rec)=>{
      lane(f);
      const {g,phys,io,tick}=f;
      if(sprint)io.el('run').dispatch('pointerdown',5);
      io.stick(0,r);
      const path=digest('sha256');
      const data=rec.result={startM:0,stopM:0,contactM:0,afterStopM:0,
        startTick:0,stopTick:0,contactTick:0,loss:[],poses:[],knees:[10,-10]};
      let prev=feet(), planted=[false,false];
      for(let j=0;j<end+60;j++) {
        if(j===end) {
          io.stick(0,0,'pointerup');
          if(sprint)io.el('run').dispatch('pointerup',5);
        }
        tick();
        const m=g.motion;
        path.update(JSON.stringify([g.p.toArray(),g.v.toArray(),g.yaw,m.phase,phys.grounded,g.air,g.anim]));
        const boot=feet();
        if (!phys.grounded||g.air) data.loss.push(j);
        sequence(data.poses,g.anim);
        for(const [k,s] of sides.entries()){
          const q=stepLength(prev[k],boot[k]);
          const phase = (m.phase + (s<0?.5:0))%1;
          const contact=phys.grounded&&!g.air&&(g.anim==='idle'||phase<m.contact);
          if (j < 24 && m.speed < 1.3 && q > data.startM) {
            data.startM=q; data.startTick=j+1;
          }
          if (j>=end && m.speed<1.3 && q>data.stopM) {
            data.stopM=q; data.stopTick=j-end+1;
          }
          if (j>=end && contact && planted[k] && q>data.contactM) {
            data.contactM=q; data.contactTick=j-end+1;
          }
          if(j>=end+35) data.afterStopM=Math.max(data.afterStopM,q);
          const knee=hero.bone('calf'+s).rotation.x;
          data.knees[0]=Math.min(data.knees[0],knee);
          data.knees[1]=Math.max(data.knees[1],knee);
          planted[k]=contact;
        }
        prev=boot;
      }
      data.path=path.digest('hex');
      data.knees=data.knees.map(pack);
      for(const k of ['startM','stopM','contactM','afterStopM'])data[k]=pack(data[k]);
      assert(data.knees[0]>=-2.35 && data.knees[1] <= .16);
      assert(g.anim==='idle' && g.v.x===0 && g.v.z===0 && data.afterStopM<.002);
      assert(data.startM<.12 && data.stopM<.12,'large ankle change below 1.3 m/s');
      assert(data.contactM<.10,'support foot changed by at least 10 cm in one braking step');
    });
  }
}
finish();
