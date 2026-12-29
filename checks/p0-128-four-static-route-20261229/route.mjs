 {
 const {measured,objects,routeTrack,closed}=hooks.line
 const direct=new Set([...routeTrack,...closed.map(id=>objects.get(id))]),other=[...objects.values()].filter(c=>!direct.has(c))
 assert.equal(other.length,4871)
 const read=()=>regions().stationary
 const report={marks:[],legs:[],rows:[],warnings:[]}
 const saveResult=()=>write(join(process.argv[2],'path.json'),JSON.stringify(report))
 let n=0,phase='spawn',hash=createHash('sha256')
 const snapshotLabel=label=>{
  const h=guard(),reg=regions(),current=read(),off=other.filter(c=>!c.isEnabled()).length
  assert.equal(off,current?.sleeping??0)
  assert(h.buffers.every(Boolean)&&!h.fallback&&[...direct].every(c=>c.isEnabled()))
  const trace={n,label,off,reg:current??null,masked:reg.masked,grounded:phys.grounded,builds:h.fullIndexes,queries:h.queries,steps:h.steps}
  report.marks.push(trace);console.log(label,JSON.stringify(trace));saveResult()
 }
 function advance(count){
  for(let i=0;i<count;i++){
   hooks.cars.length=hooks.maps.length=hooks.berths.length=0
   const y=sample('fixed',()=>simulate(step),++n)
   if(n%6===0)sample('presentation',()=>{phys.draw(0);rail.restoreHero();rail.draw(0);rail.updateUI();zone.tick(n*step,step*6)},n)
   const t=read(),v=guard(),s=y.stages
   assert(s.solver[0]===1&&s.fixed[0]===1&&s.vehicleCheck[0]===5&&s.liftCheck[0]===2&&v.buffers.every(Boolean))
   const row={n,phase,position:p.toArray(),ground:phys.grounded,air:game.air,body:phys.capsule.isEnabled(),busy:rail.busy(),
     total:y.total,masked:y.masked,forge:y.forge,queries:v.queries,builds:v.fullIndexes,clock:v.steps}
   hash.update(JSON.stringify(row));report.rows.push({...row,sleep:t??null,temporary:s.maskWrites,us:Math.round(1000*s.fixed[1]),thread:y.thread})
  }
 }
 function near(x,z){
  let best=Infinity,m=-1
  for(let i=0;i<measured.lengthM;i+=.025){
   const [a,b,c]=measured.at(i).position,r=Math.hypot(a-x,c-z)
   if(r<best){best=r;m=i}
  }
  assert(best<2);return m
 }
 advance(24);snapshotLabel('spawn')
 const home=world.locate(p,0)
 for(const [name,x,z,walk,run]of [['bridge',145.1,151.3,110,true],['fern',303,72.7,80,true],['trestle',326,96,48,false],['home',0,115,0,false]]){
  let loc,pos
  if(name==='home'){loc=home;pos=world.restore(loc)}
  else{
   const m=near(x,z),a=measured.at(m).position,b=measured.at(m+Math.max(2,walk*(run?.118:.072))).position
   const facing=Math.atan2(b[0]-a[0],a[2]-b[2])
   const spot=new T.Vector3(...a)
   loc=world.locate(spot,facing)
   pos=world.restore(loc)
   if(!pos||pos.distanceTo(spot)>.42){
    report.warnings.push([name,'not a usable save placement']);console.log('restore declined',name);continue
   }
   if(name==='bridge')write(join(process.argv[2],'bridge.json'),JSON.stringify(loc),{flag:'wx'})
  }
  if(!pos){report.warnings.push([name,'restore failed']);continue}
  snapshotLabel(name+'-restore-query')
  yaw=loc.yaw;game.warp(...pos.toArray(),-yaw);w.updateSceneQueries()
  snapshotLabel(name+'-first')
  phase=name+'-settle';advance(18);snapshotLabel(phase)
  const first=p.clone()
  if(!phys.grounded||!phys.canStand(p)){report.warnings.push([name,'not grounded']);continue}
  if(walk){
   keys.add('KeyW');if(run)keys.add('ShiftLeft')
   phase=name+'-move'
   const at=n
   advance(walk);keys.clear()
   const during=report.rows.slice(at),off=during.filter(v=>!v.ground).length
   phase=name+'-stop';advance(12)
   const dist=Math.hypot(first.x-p.x,first.z-p.z)
   const leg={name,walk,run,off,dist,bins:new Set(during.map(r=>[0,2].map(i=>Math.floor(r.position[i]/16)).join(','))).size,
     stopped:phys.grounded&&phys.canStand(p),enabled:phys.capsule.isEnabled(),xyz:p.toArray()}
   report.legs.push(leg);console.log('leg',JSON.stringify(leg));snapshotLabel(phase)
  }
 }
 phase='away';advance(108);snapshotLabel('away')
 report.finish={n,solves,worldSteps:guard().steps,hash:hash.digest('hex'),callbacks}
 assert(n===solves);saveResult()
 }
