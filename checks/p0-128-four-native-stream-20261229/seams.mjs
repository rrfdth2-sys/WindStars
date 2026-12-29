// The unchanged gameplay methods decide if a descending player has sword support.
// The synthetic seam is hundreds of metres from the physical group being evicted.
import assert from 'node:assert/strict'
import {mount,R,T,ids,Floor,Check} from './entry.mjs'
import {pilot} from './owner.mjs'
import {roster} from './audit.mjs'
const empty={known:true,occupied:[],requests:[],reserved:[]}
export function seams(enabled,atPlayer,symmetric){
 const a=mount(),{w}=a
 const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,4,0))
 const capsule=w.createCollider(R.ColliderDesc.capsule(.56,.3),body)
 const o=pilot(a,[{body,radius:.86}],{enabled})
 const sites=Array.from({length:64},(_,i)=>({i,x:8+16*(i%8),z:8+16*Math.floor(i/8),faces:[]}))
 for(const slope of [0,1])for(const s of sites){
  const l=symmetric?-1:(slope?-1:-2),r=symmetric?1:(slope?2:1)
  const v=Float32Array.of(l,l*slope,-1,0,0,2,r,r*slope,-1)
  s.faces.push(w.createCollider(R.ColliderDesc.trimesh(v,Uint32Array.of(0,1,2),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(s.x,2,s.z)))
 }
 w.updateSceneQueries()
 let last
 const phys=Object.assign(new Floor(),{capsule,world:{castRayAndGetNormal:(...args)=>last=o.call('castRayAndGetNormal',...args)}})
 const assist=new Check()
 const series=[]
 function sample(stage){
  const rows=[]
  for(const {x,z,i,faces}of sites)for(const dx of [0,-.03125,.03125]){
   const p=new T.Vector3(x+dx,2.22,z)
   if(atPlayer){
    const center=p.clone();center.y+=.86
    body.setTranslation(center,true)
    body.setNextKinematicTranslation(center)
    w.updateSceneQueries()
    assert(Math.hypot(capsule.translation().x-p.x,capsule.translation().y-p.y-.86,capsule.translation().z-p.z)<1e-5)
   }
   const ok=assist.supported(phys,p)
   const ray=new R.Ray(assist.eye,new T.Vector3(0,-1,0))
   const hits=faces.map(c=>c.castRayAndGetNormal(ray,.34,true))
   assert(hits.every(Boolean))
   assert(hits[0].normal.y>.77&&hits[1].normal.y<.77)
   if(dx===0)assert.equal(hits[0].timeOfImpact,hits[1].timeOfImpact)
   const winner=faces.indexOf(last.collider)
   assert(winner===0||winner===1)
   assert.equal(ok,winner===0)
   assert.equal(last.timeOfImpact,Math.min(...hits.map(h=>h.timeOfImpact)))
   rows.push({i,dx,ok,toi:last.timeOfImpact,ny:last.normal.y,flatNy:hits[0].normal.y,steepNy:hits[1].normal.y,flat:hits[0].timeOfImpact,steep:hits[1].timeOfImpact})
  }
  const changed=series.length?rows.filter((r,i)=>r.ok!==series[0].rows[i].ok):[]
  const {set,...meta}=roster(w)
  for(const s of sites)for(const c of s.faces)assert(set.has(c.handle)&&w.getCollider(c.handle)===c)
  series.push({stage,...meta,ties:rows.filter(r=>r.dx===0&&r.ok).length,changed:changed.filter(r=>!r.dx).length,
    nonTiesChanged:changed.filter(r=>r.dx).length,rows})
 }
 sample('all')
 for(let i=0;i<90;i++)o.advance(empty)
 sample('all-90')
 o.advance(empty)
 assert.equal(o.snapshot().hot,!enabled)
 sample('cold')
 w.updateSceneQueries()
 sample('cold-rebuilt')
 const lease=o.borrow(o.token(ids[0]));lease.release()
 sample('restored')
 assert.equal(o.snapshot().hot,true)
 const events=o.events.slice()
 w.free()
 return {enabled,atPlayer,symmetric,events,series,snapshot:o.snapshot()}
}
