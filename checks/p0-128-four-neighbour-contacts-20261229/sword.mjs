import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lab,hash,Check,DryPlant,R,T,v} from './host.mjs'
const archive=readFileSync(new URL('../p0-128-four-native-stream-20261229/seams.csv',import.meta.url),'utf8')
const old=archive.trim().split('\n').slice(1).filter(x=>x.startsWith('present-symmetric,')).map(x=>x.split(','))
assert.equal(old.length,192)
assert.equal(old.filter(r=>r[9]!==r[14]).length,17)
export const mesh=(slope,symmetric=true)=>{
 const l=symmetric?-1:(slope?-1:-2),r=symmetric?1:(slope?2:1)
 return R.ColliderDesc.trimesh(Float32Array.of(l,l*slope,-1,0,0,2,r,r*slope,-1),Uint32Array.of(0,1,2),R.TriMeshFlags.FIX_INTERNAL_EDGES)
}
const down=v(0,-1,0)
export function record(book){
 const floor=book.floor.bind(book)
 let result
 book.floor=(...args)=>(result=floor(...args))
 return ()=>result
}
export function seams(){
 const runs=[],table=['order,stage,i,dx32,ok,owner,gen,toi,ny']
 for(const order of ['forward','reverse','interleaved']){
  const a=lab(),{w,phys,book}=a,assist=new Check(),last=record(book)
  const sites=Array.from({length:64},(_,i)=>({i,x:8+16*(i%8),z:8+16*Math.floor(i/8),faces:[]}))
  const schedule=order==='interleaved'?sites.flatMap(s=>[1,0].map(k=>[s,k])):[0,1].flatMap(k=>sites.map(s=>[s,k]))
  if(order==='reverse')schedule.reverse()
  for(const [s,k]of schedule)s.faces[k]=a.create('seam.'+s.i+'.'+k,mesh(k).setTranslation(s.x,2,s.z))
  const stages=[];w.updateSceneQueries();a.seal()
  function take(stage){
   let n=0,supported=0,offSeam=0,legacyLost=0,legacyGain=0
   const summary=[]
   for(const {i,x,z,faces}of sites)for(const j of [0,-1,1]){
    const p=v(x+j/32,2.22,z)
    a.place(p)
    const ok=assist.supported(phys,p),picked=last()
    const ray=new R.Ray(assist.eye,down)
    const pair=faces.map(c=>c.castRayAndGetNormal(ray,.34,true))
    assert(pair[0].normal.y>.77&&pair[1].normal.y<.77)
    assert.equal(pair[0].timeOfImpact,.25)
    assert.equal(pair[1].timeOfImpact,.25-j/32)
    const expected=j===1?1:0
    assert.equal(ok,expected===0)
    assert.equal(book.resolve(picked.ticket),faces[expected])
    assert.equal(picked.ticket.generation,1)
    assert.equal(picked.distance,pair[expected].timeOfImpact)
    assert.equal(assist.normal.y,pair[expected].normal.y)
    assert.equal(picked.ticket.id,'seam.'+i+'.'+expected)
    const r=old[n++]
    assert.equal(+r[1],i);assert.equal(+r[2],j)
    if(j){assert.equal(+r[9],+ok);offSeam++}
    else{supported+=+ok;legacyLost+=+(+r[9]===1&&!ok);legacyGain+=+(+r[9]===0&&ok)}
    const row=[i,j,+ok,expected,picked.ticket.generation,picked.distance,assist.normal.y]
    summary.push(row)
    table.push([order[0],stage,...row].join(','))
   }
   assert(!a.stats.guard);assert.equal(a.stats.local.rays,(stages.length+1)*192);assert.equal(a.stats.native.castRayAndGetNormal,a.stats.local.rays)
   stages.push({stage,supported,offSeam,legacyLost,legacyGain,digest:hash(JSON.stringify(summary)),mark:a.mark(stage,stage!=='cold')})
  }
  take('hot');a.cold();take('cold');a.restore();take('back')
  assert.equal(a.stats.aborts.length,0)
  runs.push({order,stages,stats:a.stats})
  a.close()
 }
 assert.equal(new Set(runs.flatMap(r=>r.stages.map(s=>s.digest))).size,1)
 return {runs,archive:hash(archive),csv:table.join('\n')+'\n'}
}
