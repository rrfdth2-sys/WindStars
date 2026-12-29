// Diagnostic-only hooks. Snapshot values where the production code already has them.
const audit=globalThis.__wsCoverage={
 frames:[],speeds:new Map(),props:new Map(),names:new Map(),ordinal:new Map(),
 init(phys){phys.props.forEach(({body,kind},i)=>this.props.set(body,[i,kind]))},
 see(z,b,speed,p,n,radius){
  if(z.role==='player'||this.props.has(b)){
    this.speeds.set(z.id,[speed,p.x,p.y,p.z,n.x,n.y,n.z,radius])
    this.names.set(z.id,this.props.get(b)??['player',-1])
  }
 },
 open(tick,fault,bounded,priorBounded,epoch,version,ok,rows,last,expected,registry,owned){
  if(!this.ordinal.size){
    owned.forEach((h,i)=>this.ordinal.set(h,i))
    this.meta={cell:registry.cellM,keys:[...registry.cells.keys()],pinHalos:registry.pinHalos,
      bounds:[...registry.byHandle.values()].map(b=>[...b.min,...b.max])}
  }
  const names=rows.map(a=>this.names.get(a.id)??[a.role,-1])
  const exact=rows.length===expected.length&&rows.every((a,i)=>a.id===expected[i].id&&a.role===expected[i].role)
  const rec={n:tick-1,epoch,version,fault,ok,exact,bounded,priorBounded,names,
    inputs:rows.map(a=>[...a.at,...a.next,a.radiusM]),speeds:rows.map(a=>this.speeds.get(a.id)??null),
    previous:last.map(b=>[...b.min,...b.max]),plan:null}
  this.frames.push(rec);this.speeds.clear()
 },
 done(plan,ms){
  this.frames.at(-1).plan={ms,handles:plan.handles.map(h=>this.ordinal.get(h)),halos:plan.halos,fallback:plan.fallback}
 },
 state(held,cells,s){
  const o=this.frames.at(-1)
  o.held=cells.flatMap((c,i)=>held.has(c)?[i]:[])
  o.live=cells.flatMap((c,i)=>c.live?[i]:[])
  o.active=s.active;o.changes=s.changes
 }
}
const coverageSource={name:"owner-trace",enforce:"pre",transform(source,id){
 if(!id.endsWith('/world/p0-owner53.ts')&&!id.endsWith('/world/sealed-cells.ts'))return
 const inject=(a,b)=>{assert.equal(source.split(a).length,2,a);source=source.replace(a,b)}
 if(id.endsWith('p0-owner53.ts')){
  inject('m.visit=tick;const z=m.zone;z.seen++;','m.visit=tick;const z=m.zone;z.seen++;globalThis.__wsCoverage.see(z,b,speed,p,n,band.radius);')
  inject('    // Reuse only while','    globalThis.__wsCoverage.open(tick,fault,bounded,priorBounded,epochByWorld.get(w),roster.version,ok,rows,last,expected,registry,owned);\n    // Reuse only while')
  inject('    const plan=planner.planFrame','    const probeTime=performance.now();const plan=planner.planFrame')
  inject('    stats.halos=plan.halos;','    globalThis.__wsCoverage.done(plan,performance.now()-probeTime);stats.halos=plan.halos;')
 }else{
  inject('    regions?.end();','    regions?.end();globalThis.__wsCoverage.state(held,cells,state);')
 }
 return {code:source,map:null}
}}
