  const log105=[],scope=globalThis.__yard105_host;
  assert(scope&&scope.world===w);
  let label105='warmup',pointer105=null;
  function capture(){
    const s=canvas.__p0SealedRead(),g=canvas.__p0Guard53();
    assert.equal(s.steps-begin.steps,worldSteps);assert.equal(s.total,7784);
    assert(s.buffers.length===2&&s.buffers.every(Boolean)&&g.vehicles===5&&g.lifts===2);
    assert(old.length===8&&old.every(([key,x])=>localStorage.getItem(key)===x));
    assert(localStorage.writes.every(k=>[copyPrefix+SLOT,copyPrefix+OLD].includes(k)));
    const a=status();
    assert(a&&a.receiver.closed&&!a.receiver.authority&&a.receiver.bufferEnabled&&a.receiver.bufferSolid&&!a.routeGrant);
    const sample={n:report.ticks,label:label105,dt:step,solves:worldSteps,input:[lastInput,pointer105],
      out:[game.p.toArray(),game.v.toArray(),game.anim,game.yaw,game.time,phys.grounded,game.health,game.energy,game.wing,phys.wall],
      status:[a.status,a.v,a.s,a.mine.moving,a.mine.berth,panel.hidden],h:perf.snapshot,cmd:perf.cmd,active:s.active,fallback:s.fallback,g:g.fallbacks,pins:s.buffers,
      keys:old.length,counts:counts(),full:s.fullIndexes,reads:s.queries,queries:perf.count,
      ms:{step:dtWall,cpu:dtCPU,interlock:perf.interlock,obstacle:perf.obstacle,safety:perf.safety,native:perf.native}};
    log105.push(sample);pointer105=null;
  }
  function finish105(){
    flush('readings.json',log105);report.state='MEASURED';
    report.n=scope.positions.length;report.solves=worldSteps;report.labels=Array.from(new Set(log105.map(x=>x.label)));
    console.error('trace',globalThis.__trace105);console.error('observed',scope.positions.length,report.labels,log105.at(-1).cmd);
  }
  function intrude105(zone='platform'){
    const c=scope.sections83.filter(x=>x.zone===zone).flatMap(x=>x.list);
    const p=c[Math.floor(c.length/2)].p;
    return w.createCollider(scope.R.ColliderDesc.cuboid(.14,.17,.14).setTranslation(p.x,p.y,p.z));
  }

