// Input and render use the stock entry accumulator, controls and skeleton.
// Schedule events at the same fixed-step boundaries across display rates.
import { createHash } from 'node:crypto';
const hash=()=>createHash('sha256');
for(const hz of [60,30,120,10]) {
  for(const kind of ['neutral','together','late start','reverse','brake','strike lock']){
    await run(kind+' / '+hz+' Hz',(f,r)=>{
      const {io,g,phys}=f, a=io.el('attack'), meter=io.el('charge-meter');
      const path=hash(),phase=hash();
      let n=0, frames=0;
      const warm=kind==='reverse'||kind==='brake';
      if(warm){io.stick(0,.54);f.tick(30);}
      if(kind==='strike lock'){io.tap('attack',5);f.tick();}
      const edges=r.edges=[];
      const framesAtTier=r.framesAtTier=[];
      const before=()=>{
        if(n===0){
          if(kind==='together')io.stick(0,.54);
          a.dispatch('pointerdown',7);
        }
        if(n===6){
          if(kind==='late start')io.stick(0,.54);
          if(kind==='reverse')io.stick(0,-.54,'pointermove');
          if(kind==='brake')io.stick(0,0,'pointerup');
        }
        if(n===30)a.dispatch('pointercancel',7);
        if(n===42 && !['neutral','brake','strike lock'].includes(kind))io.stick(0,0,'pointerup');
      };
      const after=()=>{
        ++n;
        if(n<=90){
          path.update(JSON.stringify([g.p.toArray(),g.v.toArray(),g.yaw,phys.grounded,phys.relative.toArray(),
            g.action,g.left,g.hold,g.chargeStage,g.queue,g.strike]));
          phase.update(JSON.stringify([g.motion.phase,g.motion.span,g.motion.shortStep]));
        }
        if(edges.at(-1)?.[1]!==g.anim)edges.push([n,g.anim]);
        if(g.anim==='charge')r.firstCharge??=n;
        if(n>=8 && n<=30 && g.anim!=='charge')r.masked=(r.masked??0)+1;
        if(kind==='strike lock' && g.action==='slash1' && g.left>0)assert.equal(g.anim,'slash1');
      };
      while(n<90) {
        const frame=io.present(++frames*1000/hz+.1,before,after);
        assert(!frame.paused && frames<200);
        assert.equal(g.chargeStage,Number(meter.dataset.stage));
        if(n>=26 && n<=30) {
          framesAtTier.push([n,g.anim,hero.poseState,pack(g.motion.age),pack(g.motion.draw),
            g.chargeStage,+g.fx.gathering.visible,g.fx.gathering.count]);
          assert.equal(g.chargeStage,1);
        }
        if(n>=31)assert(!g.fx.gathering.visible);
      }
      r.path=path.digest('hex'); r.gait=phase.digest('hex');
      r.hits=f.impacts.map(h=>h.anim);
      r.missingLight=framesAtTier.filter(row=>!row[6] || row[7]!==12).length;
      assert(phys.grounded && g.hold<0 && !g.queue.length && g.anim==='idle' && !g.chargeStage);
      if(kind==='strike lock') {
        assert.deepEqual(r.hits,['slash1']);
        assert(r.firstCharge>20);
      } else {
        assert.deepEqual(r.hits,[]);
        assert(framesAtTier.length && framesAtTier.every(row=>row[1]==='charge' && row[2]==='charge'));
        assert(r.firstCharge===8 && !r.masked && !r.missingLight,'gait masked an active charge or its first tier');
      }
    });
  }
}
finish();
