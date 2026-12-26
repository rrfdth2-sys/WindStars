// Original 0.54 touch and 26 + 12 fixed steps. Measure before and after
// Rapier separately. This reference is only for grounded, non-sprinting
// straight walks at this radius, outside the walk/run transition.
const radius = .54;
const stride = radius * gain(0, radius, .12);
assert(stride < .56 && stride * 2.8 < 1.2);
const rate = stride * 2.8;
const slow = rate * .22;
const firstSlow = Math.ceil(.28 * charges[0].at / step);
const slowCount = 26 - firstSlow + 1;
report.reference = {
  radius, shaped:pack(stride), hz:1 / step, walkMps:pack(rate), chargeMps:pack(slow),
  firstSlow, slowCount, ordinaryCount:38-slowCount,
  targetIntegralM:pack((rate*(38-slowCount)+slow*slowCount)*step),
  columns:['step','holdSeconds','stage','stickY','targetMps','requestMps','supportDzM','movedXZ_M','ground','wall','anim'],
};
for (const worldStart of [true, false]) {
  for (const kind of ['pointercancel', 'lostpointercapture', 'no hold', 'still held', 'simultaneous cancel']) {
    await run((worldStart?'streamed spawn':'flat floor')+' / '+kind, (f,r) => {
      const {io,g,tick,phys} = f, a = io.el('attack');
      const origin = g.p.clone();
      const samples = r.samples = [];
      let expectedV=0, expectedDist=0, totalRequest=0, support=0, worstVelocity=0;
      let grounded=0, walls=0;
      io.stick(0,radius);
      assert(Math.abs(io.read().stickY-stride)<1e-12);
      if (kind!=='no hold') a.dispatch('pointerdown',7);
      for(let i=1;i<=70;++i) {
        if(i===27 && !['no hold','still held'].includes(kind)) {
          assert(g.chargeStage===1 && io.read().attackOwner===7);
          a.dispatch(kind==='lostpointercapture'?kind:'pointercancel',7);
          if(kind==='simultaneous cancel') io.stick(0,0,'pointercancel');
          r.cancelled={stage:g.chargeStage,hold:g.hold,stick:pack(io.read().stickY),queued:g.queue.length};
          assert(g.hold===-1 && io.read().attackOwner===undefined && !g.queue.length);
        }
        if (i===39) {
          if (kind==='still held') a.dispatch('pointercancel',7);
          if (kind!=='simultaneous cancel') io.stick(0,0,'pointerup');
        }
        const moving=i<=38 && !(i>26 && kind==='simultaneous cancel');
        const charging=kind!=='no hold' && i>=firstSlow && (i<=26 || kind==='still held' && i<=38);
        const target=moving?(charging?slow:rate):0;
        expectedV += (target-expectedV)*(1-Math.exp(-step*(moving?16:32)));
        if(!moving && Math.abs(expectedV)<.04)expectedV=0;
        expectedDist+=expectedV*step;
        tick();
        const request=-g.v.z;
        worstVelocity=Math.max(worstVelocity,Math.abs(request-expectedV));
        totalRequest+=request*step;
        support-=phys.relative.z;
        grounded+=+phys.grounded;
        walls+=+phys.wall;
        if (i===26) r.at26M=pack(horizontal(g.p,origin));
        if (i===38) r.at38M=pack(horizontal(g.p,origin));
        if (!worldStart || kind!=='pointercancel') {
          if (![1,7,8,25,26,27,28,38,39,46,70].includes(i)) continue;
        }
        samples.push([i,pack(g.hold),g.chargeStage,pack(io.read().stickY),pack(target),pack(request),
          pack(-phys.relative.z),pack(horizontal(g.p,origin)),+phys.grounded,+phys.wall,g.anim]);
      }
      const q=g.p.clone();
      r.measured={predictedM:pack(expectedDist),requestM:pack(totalRequest),supportM:pack(support),movedM:pack(horizontal(q,origin)),
        maxVelocityError:pack(worstVelocity),grounded,walls};
      tick(60);
      r.restM=pack(horizontal(q,g.p));
      const start=g.p.clone();
      io.stick(0,1); tick(22); io.stick(0,0,'pointerup'); tick(28);
      r.resumedM=pack(horizontal(start,g.p));
      idle(f);
      assert(!f.impacts.length && r.restM<.01 && r.resumedM>.5);
      assert.equal(grounded,70);assert.equal(walls,0);
      // A support-relative displacement is a solver result. Compare the
      // integrated input prediction to the requested velocity, then compare
      // the actual capsule displacement to the support result separately.
      r.solverDeltaM=pack(support-totalRequest);
      r.requestWithin1cmOfSupport=Math.abs(support-totalRequest)<.01;
      if(!worldStart)r.flatWithin1mmOfRequest=Math.abs(horizontal(q,origin)-expectedDist)<.001;
      assert(worstVelocity<1e-8);
      assert(Math.abs((origin.z-q.z)-support)<.001);
      if(worldStart && kind==='pointercancel') {
        // Keep this separate from the velocity prediction. In particular no
        // tolerance or reference model substitutes for the original 0.5 m.
        assert(r.measured.movedM>.5,'initial 38-step walk below 0.5 m');
      }
    }, {worldStart});
  }
}
finish();
