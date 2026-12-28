// Additional passive observations. Position belongs to the stock character controller.
const ore75=phys.carriers.find(c=>c.line?.id==='ore-lift')
assert(ore75&&typeof game.localUse==='function')
const point75=()=>game.p.toArray(),ground75=()=>phys.grounded&&!game.air
let last75=game.p.clone(),total75=0,stride75=0,air75=0,prevAir75=null,phase75='access',lastRow75,turn75=0,dispatch75=0
const warnings75=trip.strictEvents=[]
const sample75=()=>{
 const n=report.ticks,p=game.p,ds=p.distanceTo(last75),r=role(),t=r?tide():null,l=r?lift():null,z=r?points():null
 const sol=canvas.__p0SolverRead(),a=canvas.__p0SealedRead(),carPos=v3(shell72.translation())
 if(!ground75()){air75++;prevAir75??=n}else if(air75){warnings75.push([prevAir75,n-1,'ungrounded',air75,n]);air75=0;prevAir75=null}
 total75+=ds;stride75=Math.max(stride75,ds)
 const capsule=phys.capsule,solid=c=>c.isEnabled()&&!c.isSensor()
 const overlap=w.intersectionWithShape(capsule.translation(),capsule.rotation(),capsule.shape,undefined,undefined,capsule,undefined,solid)
 const below=w.castRayAndGetNormal(new runtime72.Ray(p.clone().add(new V(0,.31,0)),new V(0,-1,0)),1.55,true,
   undefined,undefined,capsule,undefined,solid)
 const row={n,overlap:overlap?pack(overlap.handle):null,floor:below?[pack(below.collider.handle),below.timeOfImpact-.31,below.normal.y]:null,
   water:!!waters.sample(p,game.time),wake:a.wokenHandles,retire:a.retiredHandles,tag:phase75,p:point75(),ds,total:total75,layer:world.layer(p),ground:phys.grounded,air:game.air,wall:phys.wall,cap:phys.capsule.isEnabled(),
   velocity:v3(game.v),energy:game.energy,health:game.health,near:world.interact(p)?.prompt??null,
   ore:[ore75.station,ore75.destination,ore75.moving,ore75.aboard(p),ore75.supported(p),phys.support===ore75,ore75.pos.y],
   visits:copy.book.data.visits.length,car:car().slice(0,3),body:pack(shell72.handle),parent:pack(shell72.parent().handle),carPos,
   busy:rail.busy(),mounted:rail.mounted(),calling:rail.calling(),role:r,call:available('call'),stop:available('stop-tide'),board:available('board'),
   sg:[sol.steps,sol.restored,sol.bypass,a.active,...a.buffers],gap:p.distanceTo(new V(...high.platform.center))}
 if(r)Object.assign(row,{gear:t.direction,arm:t.arm,reason:t.reason,fault:t.fault,stage:t.block,age:t.age,button:control('call')?.textContent,hidden:control('call')?.hidden,
   lock:z.real.locked,occupied:z.real.occupied,proved:z.real.proved,pending:z.pending,moving:z.real.moving,selected:z.selected,grant:l?.emptyGrant??null,owner:l?.owner??null,side:l?.side??null,ports:l?.ports,gate:l?.gate,pins:l?.pins})
 append(local('path.local.jsonl'),JSON.stringify(row)+'\n')
 if(overlap||row.water){warnings75.push([n,'overlap-or-water',row.overlap,row.water]);console.warn('CHECK',n,p.toArray(),row.overlap,row.water)}
 lastRow75=row;last75.copy(p)
 assert(shell72.isValid()&&shell72.isEnabled()&&!shell72.isSensor()&&shell72.parent()?.isEnabled()&&shell72.parent().isKinematic()&&shell72.parent().numColliders()===1)
 if(!dispatch75){
   assert(car()[1]===shaft.home&&car()[2]===0&&car()[0]==='m02.ridge-tide')
   assert.deepEqual(carPos,last73.body)
   if(r)assert(t.direction===(turn75&&n>=turn75+23?1:-1)&&t.arm==='brake'&&z.real.proved&&z.real.locked==='main'&&!z.pending&&!z.real.moving&&!z.real.occupied)
 }
 if(n%100===0)console.log('step',n,phase75,point75().map(round),round(total75))
}
trip.start75={n:report.ticks,p:point75(),layer:world.layer(game.p),high:high.platform.center,ore:ore75.stops.map(s=>[s.name,v3(s.deck),v3(s.safe)])}
