 // Enter the same live query, just before the shaft envelope. Never replace its result.
 const hidden=coldRoster.filter(c=>c.isValid()&&!c.isEnabled()&&!c.parent()&&!c.isSensor()&&c.shapeType()===R.ShapeType.Cuboid)
 assert(hidden.length>100)
 const target=hidden[0]
 const originalPick=membership.find(c=>c.isValid()&&!c.isEnabled()&&!c.parent()&&!c.isSensor()&&c.shapeType()===R.ShapeType.Cuboid)
 console.log("cold-selection",hidden.length,coldRoster.includes(originalPick),target===originalPick)
 const owner=()=>canvas.__p0Preflight128?.()??{limited:false,limitedBuilds:0,forced:0}
 const status=()=>({partial:owner().limited,full:h().fullIndexes,enabled:h().active})
 const series=[]
 const pairRay=new R.Ray(new T.Vector3(721,129,700),new T.Vector3(-Math.SQRT1_2,-Math.SQRT1_2,0))
 const probes=ties.map(c=>c.castRayAndGetNormal(pairRay,3,true))
 assert(probes.every(x=>x&&x.timeOfImpact>0)&&probes[0].timeOfImpact===probes[1].timeOfImpact)
 assert.notDeepEqual([...Object.values(probes[0].normal)],[...Object.values(probes[1].normal)])
 const select=()=>{
   const hit=w.castRayAndGetNormal(pairRay,3,true,undefined,undefined,undefined,undefined,c=>ties.includes(c))
   const which=ties.indexOf(hit?.collider)
   assert(which!==-1&&hit.timeOfImpact===probes[which].timeOfImpact)
   return {which,normal:[hit.normal.x,hit.normal.y,hit.normal.z],toi:hit.timeOfImpact}
 }
 w.intersectionWithShape=function(...a){
   const [p,q,box]=a
   if(box instanceof R.Cuboid&&box.halfExtents.y===1.195&&point.distanceTo(p)<.001&&series.length<4){
     const was=status()
     if(canvas.__p0Preflight128)assert(was.partial,'Expected the bounded tree at the shaft')
     if(!series.length){
       const result=select(),now=status()
       assert(!now.partial)
       if(was.partial)assert(now.full>was.full)
       series.push({n,was,now,result})
     }else if(series.length===1){
       // Identical scalar distance to the turnout's real request, but an unrelated caller.
       const ray=new R.Ray(new T.Vector3(719.5,128,700),new T.Vector3(0,1,0))
       const hit=w.castRay(ray,.113,true,undefined,undefined,undefined,undefined,c=>c===ties[0])
       const now=status()
       assert(!now.partial&&hit?.collider===ties[0]&&hit.timeOfImpact===0)
       if(was.partial)assert(now.full>was.full)
       series.push({n,was,now,unknownDistance:hit.timeOfImpact})
     }else if(series.length===2){
       const matches=[]
       w.intersectionsWithShape(new T.Vector3(720,128,700),new T.Quaternion(),new R.Ball(.03),c=>{
         if(ties.includes(c))matches.push(ties.indexOf(c));return true
       })
       const now=status()
       assert(!now.partial&&matches.length===2&&new Set(matches).size===2)
       if(was.partial)assert(now.full>was.full)
       series.push({n,was,now,matches})
     }else{
       assert(!target.isEnabled())
       const ray=new R.Ray(target.translation(),new T.Vector3(0,-1,0))
       const direct=target.castRay(ray,1,true)
       const hit=w.castRay(ray,1,true,undefined,undefined,undefined,undefined,c=>c===target)
       const now=status()
       console.log('wake',JSON.stringify({was,now,valid:target.isValid(),enabled:target.isEnabled(),hit:hit?.collider===target,direct,world:hit?.timeOfImpact}))
       assert(target.isEnabled()&&hit?.collider===target&&direct===hit.timeOfImpact)
       assert(now.enabled>was.enabled&&!now.partial)
       if(was.partial)assert(now.full>was.full,'A new wake must publish before the ray')
       series.push({n,was,now,hit:direct,changed:now.enabled-was.enabled})
     }
   }
   return captured.apply(this,a)
 }
 phase='equal-time';advance(1)
 assert.equal(series.length,1)
 const outside=select();assert.deepEqual(outside,series[0].result)
 phase='same-length';advance(1);assert.equal(series.length,2)
 phase='multi-hit';advance(1);assert.equal(series.length,3)
 phase='cold';advance(1);assert.equal(series.length,4)
 w.intersectionWithShape=captured
 assert(phys.grounded&&lift().permit&&call().calling)
