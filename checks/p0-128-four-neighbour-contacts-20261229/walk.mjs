import assert from 'node:assert/strict'
import {lab,R,T,v,parts,roles,Check,hash} from './host.mjs'
const down=v(0,-1,0)
const deck=parts.filter(p=>p.role==='carriage-deck')
const center=p=>new T.Vector3(...[0,1,2].map(k=>p.positions.filter((_,i)=>i%3===k).reduce((a,b)=>a+b,0)/(p.positions.length/3)))
const mid=center(deck[30]),dir=center(deck[31]).sub(mid)
dir.y=0;dir.normalize()
export function walk(){
 const cases=[]
 for(const off of [true,false]){
  const a=lab({off}),{phys,w}=a
  for(let i=0;i<4;i++)a.create('walk.'+i,R.ColliderDesc.cuboid(1,.5,1.5).setTranslation(2*i,1.5,0))
  a.place(v(0,2.015,0))
  a.seal();a.advance(91)
  const initial=a.mark('start',off)
  const trace=[],segments=[],assist=new Check()
  function stepAlong(start,along,count,label){
   const p=start.clone(),first=p.clone()
   a.place(p)
   let grounded=0,supported=0,maxGap=0,wall=0
   for(let i=0;i<count;i++){
    const velocity=along.clone().multiplyScalar(3)
    velocity.y=-2
    phys.move(p,velocity,i/60)
    const h=phys.world.castRayAndGetNormal(new R.Ray(p.clone().add(v(0,.42,0)),down),.62,true,undefined,undefined,a.capsule)
    assert(h&&h.normal.y>.77,label)
    const gap=h.timeOfImpact-.42
    assert(Math.abs(gap)<.06,label+' foot gap '+gap)
    maxGap=Math.max(maxGap,Math.abs(gap))
    grounded+=+phys.grounded
    supported+=+assist.supported(phys,p)
    wall+=+phys.wall
    trace.push([label,i,...p.toArray(),phys.grounded,phys.wall,h.timeOfImpact,h.normal.y])
   }
   const distance=p.distanceTo(first)
   const report={label,count,grounded,supported,maxGap,wall,distance}
   assert(grounded===count&&supported===count&&wall===0&&distance>count*.044,JSON.stringify(report))
   segments.push(report)
  }
  stepAlong(v(0,2.015,0),v(1,0,0),52,'near-seams')
  const away=a.mark('away',off)
  const origin=mid.clone();origin.y=29
  const hit=phys.world.castRayAndGetNormal(new R.Ray(origin,down),24,true,undefined,undefined,a.capsule)
  assert(hit&&roles.get(a.a.reverse.get(hit.collider.handle))==='carriage-deck')
  const p=origin.clone().addScaledVector(down,hit.timeOfImpact-.015)
  const arrival=a.mark('first-deck-read')
  stepAlong(p,dir,34,'bridge')
  const end=a.mark('end')
  assert.equal(a.stats.aborts.length,0);assert(!a.stats.guard)
  cases.push({off,segments,digest:hash(JSON.stringify(trace)),marks:[initial,away,arrival,end],stats:a.stats})
  a.close()
 }
 assert.equal(cases[0].digest,cases[1].digest)
 return cases
}
