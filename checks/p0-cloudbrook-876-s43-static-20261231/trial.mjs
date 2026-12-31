// Build-only patch. Explicit opt-in required. Applies to the two pinned modules only.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const expected={'m02-s43-install.ts':'c29b6ecab45c1ef4c06d098fd62975441d8aee936dead12cb5c5c1fb2c812a40',
 'm02-s43-carrier.ts':'23d912c4cd3abc6b563585d5fc4e4203567601c39c3bab3940a6d161693ac656'}
const fit=readFileSync(new URL('./fit.ts',import.meta.url),'utf8')
export function trial(s,id){
 const file=Object.keys(expected).find(f=>id===resolve('src/cartography',f))
 if(!file)return s
 assert.equal(createHash('sha256').update(readFileSync(id)).digest('hex'),expected[file])
 function once(k,v){assert.equal(s.split(k).length,2,k);s=s.replace(k,()=>v)}
 if(file.endsWith('carrier.ts')){
  once('return {at,put,beam,names,carriers};','return {at,put,beam,names,carriers,drawBeam};')
  return s
 }
 once('export function mountS43InG(',fit+'\nexport function mountS43InG(')
 once('const {at,put,beam,names,carriers}=','const {at,put,beam,names,carriers,drawBeam}=')
 const source='for(const [name,r,a,b] of [["stock",0,stockEdge.s0-raw.candidate.start,-.004],\n   ["main",0,windowM+.004,stockEdge.s1-raw.candidate.start],["west",1,windowM+.004,9.0]] as const){'
 once(source,`const fixedRegions876=${source.slice(source.indexOf('[["stock"'),-2)};
 const profiles876=(()=>{
  if((globalThis as any).__wsStatic876!==true||raw.stableDeviceCandidateId!=="m02.return.foothill.s43.turnout"||
     R.version()!=="0.17.3"||railSteels.length!==3||railSteels[2].y!==.19)return
  const list:Row876[]=[]
  for(const [name,r,a,b] of fixedRegions876){
   const n=Math.ceil((b-a)/.10)
   for(const side of [-1,1])for(const p of railSteels){
    if(p.y!==.121&&p.y!==.154)continue
    for(let j=0;j<n;j++){
     const z=beam(at(r,a+(b-a)*j/n,p.y,side),at(r,a+(b-a)*(j+1)/n,p.y,side))
     list.push({...z,name,side,j,n,h:p.height,w:p.width,id:name+"."+side+"."+p.y+"."+j})
    }
   }
  }
  return fitFixed876(list)
 })()
 for(const [name,r,a,b] of fixedRegions876){`)
 const put='const own=put(q,p.height,p.width,p.color,undefined,q.span,name+"."+side+"."+p.y+"."+j).c;'
 once(put,`const label876=name+"."+side+"."+p.y+"."+j
     const block876=profiles876?.get(label876)
     if(block876&&p.y<.16){
      drawBeam(q,p.height,p.width,p.color,q.span)
      if(label876===block876.members[0].id){
       const {half,p:center,q:turn,id}=block876
       const desc=R.ColliderDesc.cuboid(half.x,half.y,half.z).setTranslation(center.x,center.y,center.z).setRotation(turn)
       const c=world.createCollider(desc)
       names.set(c.handle,"m02.s43."+id)
      }
      continue
     }
     `+put)
 return s
}
