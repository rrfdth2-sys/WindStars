import {sub} from './host.mjs';
export function measure(s){
  const arm='  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);';
  s=sub(s,arm,[
    '  const startMeters='+meters.toString()+';',
    '  const meter=startMeters(phys,canvas,report,game);',
    arm,
    '  meter.arm();'
  ].join('\n'));
  s=sub(s,'w.step=function(...args){worldSteps++;return stepWorld.apply(this,args)};',
    'w.step=function(...args){worldSteps++;const t=performance.now();const res=stepWorld.apply(this,args);meter.step(performance.now()-t);return res};');
  s=sub(s,'      io.simulate(step);','      const t58=performance.now();io.simulate(step);');
  s=sub(s,'      report.ticks++;','      meter.tick(performance.now()-t58);report.ticks++;');
  s=sub(s,'    if(s.fallback&&!firstFallback)report.firstFallback=', '    if(s.fallback&&!firstFallback)console.error("first-fallback",report.ticks,s.fallback);\n    if(s.fallback&&!firstFallback)report.firstFallback=');
  return s;
}
function meters(phys,canvas,report,game){
  const w=phys.world,qp=w.queryPipeline,pp=w.physicsPipeline;
  let builds=0,rebuildMs=0,solves=0,solveMs=0,stepMs=0,reads=0;
  const update=qp.update,solve=pp.step;
  const rows=report.samples=[];
  qp.update=function(...args){
    const t=performance.now(),r=update.apply(this,args);
    rebuildMs+=performance.now()-t;builds++;return r;
  };
  pp.step=function(...args){
    const t=performance.now(),r=solve.apply(this,args);
    solveMs+=performance.now()-t;solves++;return r;
  };
  return {
    arm(){
      assert.equal(builds,1);
      for(const k of ['castRay','castRayAndGetNormal','intersectionsWithRay','castShape',
        'intersectionWithShape','intersectionsWithShape','intersectionsWithPoint',
        'collidersWithAabbIntersectingAabb','projectPoint','projectPointAndGetFeature']){
        const fn=qp[k];assert.equal(typeof fn,'function');
        qp[k]=function(...args){reads++;return fn.apply(this,args)};
      }
      rebuildMs=0;
    },
    step(ms){stepMs=ms},
    tick(simMs){
      const s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),l=canvas.__p0LocalRead(),z=canvas.__p0SolverRead();
      const i=rows.length+1;
      assert.equal(solves,i);assert.equal(s.steps,i);
      assert.equal(builds,s.fullIndexes);
      // guard() increments demand then calls qp.update, which also increments explicit.
      assert(l.demand<=l.explicit);
      assert.equal(builds,1+l.explicit+l.stepBuilds);
      assert(s.buffers.length===2&&s.buffers.every(Boolean)&&s.total===7784&&g.owned===7784);
      assert(g.vehicles===5&&g.lifts===2&&g.bodies===1414&&g.dynamics===18);
      assert(s.active>=2&&s.active<=7784&&(!s.fallback||s.active===7784));
      assert(s.active===report.bootstrap.active+s.wokenHandles-s.retiredHandles);
      const v=phys.body.linvel();
      rows.push({tick:i,active:s.active,selected:g.selected,steps:s.steps,plans:g.plans,covered:g.covered,halos:g.halos,
        woken:s.wokenHandles,retired:s.retiredHandles,full:builds,reads,stepBuilds:l.stepBuilds,
        demand:l.demand,explicit:l.explicit,bypass:z.bypass,masked:z.masked,controllers:s.controllers,
        pos:game.p.toArray(),ground:phys.grounded,fly:game.fly,air:game.air,swim:game.swim,climb:game.climb,
        health:game.health,action:game.action,speed:Math.hypot(v.x,v.y,v.z),
        simMs,stepMs,solveMs,rebuildMs});
      rebuildMs=0;solveMs=0;stepMs=0;
    }
  };
}
