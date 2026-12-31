// Only read the original water sampler. Recorded vectors are never installed on the actor.
const waterSamples={}
for(const key of ['walk','lake3']){
 const samples=JSON.parse(here(key+'.points.json'))
 const stream=[]
 for(const [i,x,y,z,actual]of samples){
  const v=new V(x,y,z),time=(i-(i>13?1:0))/60
  const w=waters.sample(v,time,0),col=ctx.pool(v,time)
  const f=x=>Math.round(x*1e5)/1e5
  const near=Math.min(...ctx.diveSites.map(s=>Math.hypot(x-s.at[0],y-s.at[1],z-s.at[2])))
  const dep=w?f(Math.max(0,w.surfaceY-y)):0
  stream.push([i,w?.body.id??null,w?f(w.surfaceY):null,w?f(w.bedY):null,dep,col?.body.id??null,f(near)])
  assert(Math.abs(dep-actual)<.00003)
 }
 waterSamples[key]=stream
}
flush('water.json',waterSamples)
const centre=[-32,12]
const bed=[]
for(const r of [0,1.25,3]){
 for(let i=0;i<(r?8:1);i++){
  const x=centre[0]+r*Math.cos(i*Math.PI/4),z=centre[1]+r*Math.sin(i*Math.PI/4)
  const top=waters.surface(x,z,game.time)
  bed.push([x,z,land.ground(x,z),top?.body.id,top?.surfaceY,top?.bedY])
 }
}
flush('deep.json',bed)
const here0=snapshot()
attempt('danger','L0','open-water',...centre)
const denied0=snapshot(),deniedSave=saveProof()
const walk=smallWalk(denied0.p,'out',0,-1)
const later=snapshot()
flush('post.json',{here0,denied0,deniedSave,walk,later,dialog:dialog.open,step:canvas.__p0SolverRead().steps})
