const prev11=trio11.map(o=>new V().copy(o.body.translation()))
const sample11=()=>{
 const arr=trio11.map(({body,mesh,kind},i)=>{
   const p=body.translation(),v=body.linvel(),c=body.collider(0)
   const d=prev11[i].distanceTo(p),speed=Math.hypot(v.x,v.y,v.z)
   prev11[i].copy(p)
   assert(body.isEnabled()&&body.isDynamic()&&body.isCcdEnabled()&&c.isEnabled()&&!c.isSensor()&&body.mass()===[5,8,21][i])
   const floor=height(p.x,p.z)
   // Use the actual support function after the F torque tips the cylinder.
   // Non-push route records the upright reference clearance for consistency.
   const support=()=>{
     const up=new V(0,1,0).applyQuaternion(new T.Quaternion().copy(c.rotation()).invert())
     return i===1?.59*Math.abs(up.y)+.41*Math.hypot(up.x,up.z):
       i===0?.46*(Math.abs(up.x)+Math.abs(up.y)+Math.abs(up.z)):.42
   }
   const pushing=initial.region==='windstars.base.site.quay'
   const extent=pushing?support():[.46,.59,.42][i]
   const gap=p.y-floor-extent
   if(pushing&&i===1)append(local('tilt.local.jsonl'),JSON.stringify([report.ticks,extent,p.y-floor-.59,gap])+'\n')
   assert(Number.isFinite(speed+d+gap)&&gap>-.035&&gap<1.4&&d<.16,JSON.stringify({n:report.ticks,i,speed,d,gap,p}))
   return [...vec11(p),speed,gap,+body.isSleeping(),d]
 })
 const n=report.ticks
 if(n===1089||n===1090||n===1091||n===1150){
  const s=canvas.__p0SolverRead(),g=canvas.__p0Guard53()
  append(local('guard.local.jsonl'),JSON.stringify({n,rock:arr[2],restored:s.restored,masked:s.masked,bypass:s.bypass,active:canvas.__p0SealedRead().active,guard:g.fallbacks,reason:g.reason})+'\n')
 }
 append(local('prop.local.jsonl'),JSON.stringify([n,...arr])+'\n')
}
