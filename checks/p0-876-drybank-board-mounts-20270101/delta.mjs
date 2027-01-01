// Offline, in-memory delta for a private, byte-pinned DryBank module. No writing, no run-time switch.
import {digest,self} from './bind.mjs'
import {closure,original} from './release.mjs'
import {delivered} from './reference.mjs'
import assert from 'node:assert/strict'
const J=JSON.stringify
const insertion=843550,query=843611
const branch='__ws876Mounts?__ws876Mounts.get(c):'
function code(body){
 const js=k=>self(k).toString().replace(/^export /gm,'').replace(/^import .*$/gm,'')
 // The IIFE is emitted in a separate lexical scope to protect all minified bindings.
 return '((rock,signs,ray,Mesh,Raycaster,front,back,bronze)=>{try{\n'+js('sha256.mjs')+'\n'+js('reader.mjs')+
  '\nreturn lookup({rock,signs,ray,Mesh,Raycaster,front,back,bronze,revision:"180",contract:'+J(delivered.contract)+
  '},'+J(body)+','+J(delivered.seal)+')}catch{return null}})(o,Xr,s,Cl,W2,d,r,h)'
}
export function assemble(source,tree,app,body,enable=false){
 const off=reason=>({source,reason,enabled:false})
 if(enable!==true)return off('default')
 if(digest(source)!==original)return off('module')
 if(typeof body!=='string'||body.length!==delivered.bytes||digest(body)!==delivered.seal)return off('table')
 try{
  const pinned=closure(tree,app)
  if(pinned.contract!==delivered.contract)return off('build')
  assert(!source.includes('__ws876Mounts'))
  assert(source.startsWith('for(const c of Xr)',insertion)&&source.startsWith('[q2(0,0,1),',query))
  const expression=code(body)
  const init='const __ws876Mounts='+expression+';'
  const changed=source.slice(0,insertion)+init+source.slice(insertion,query)+branch+source.slice(query)
  const p={reason:'private QA only',enabled:true,source:changed,sha:digest(changed),expression,branch,init,insertion,query}
  assert.equal(undo(changed,p),source)
  return p
 }catch{return off('build')}
}
export function undo(modified,p){
 assert(p.enabled&&digest(modified)===p.sha)
 const pos=query+p.init.length
 assert(modified.startsWith(p.init,insertion)&&modified.startsWith(branch,pos))
 const stock=modified.slice(0,insertion)+modified.slice(insertion+p.init.length,pos)+modified.slice(pos+branch.length)
 assert.equal(digest(stock),original)
 return stock
}
