// Memory-only hooks for this one original DryBank module set. No return value changes.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
export const sha=s=>createHash('sha256').update(s).digest('hex')
const main='index-xSwoJ4VJ.js',sealed='sealed-cells-DqABIJqB.js'
const match=/([\w$.]+)\.(castRayAndGetNormal|intersectionWithShape|intersectionsWithShape|castShape|intersectionsWithRay|castRay|computeColliderMovement|intersectionsWithPoint|collidersWithAabbIntersectingAabb)\(/g
function end(s,i){
 let d=1
 for(;i<s.length;i++){
  const ch=s[i]
  if(ch==='(')d++
  if(ch===')'&&!--d)return i+1
  if(ch==='"'||ch==="'"||ch==='`')while(++i<s.length&&s[i]!==ch)if(s[i]==='\\')i++
 }
 throw Error('no closing delimiter')
}
export function mapSources(root,read,names,detailed=true){
 const table={},sites={},patched=new Map;let id=0
 for(const file of names.filter(f=>/^(m02-|settlement-|index-|sealed-cells-).*\.js$/.test(f)).sort()){
  const orig=read(root+'/'+file,'utf8')
  if(file===main)assert.equal(sha(orig),'0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639')
  if(file===sealed)assert.equal(sha(orig),'5e23373cf818f5d1991be21024f29e9f6400853216f625ac61a469f517ca7ca3')
  let s=orig
  const edit=(a,b)=>{
   const k=s.indexOf(a)
   assert(k>=0&&k===s.lastIndexOf(a),file+' '+a)
   s=s.slice(0,k)+b+s.slice(k+a.length)
  }
  const timer=(k,call)=>edit(call,'(_q876.enter('+k+'),_q876.out('+k+','+call+'))')
  const slices=[]
  assert(!s.includes('_q876'))
  for(const m of orig.matchAll(match)){
   const i=m.index,j=end(orig,i+m[0].length),tag=++id
   assert(!slices.length||slices.at(-1)[1]<=i)
   const offset=Buffer.byteLength(orig.slice(0,i))
   sites[tag]=[file,offset,m[2],sha(orig.slice(i,j))]
   slices.push([i,j,tag])
  }
  if(detailed)for(const [i,j,tag]of slices.reverse())
   s=s.slice(0,i)+'(_q876.ask('+tag+'),_q876.back('+tag+','+s.slice(i,j)+'))'+s.slice(j)
  if(file===main){
   edit('v.fixed(),La(a1),n0-=a1','v.fixed(),_q876.begin(),La(a1),_q876.finish(),n0-=a1')
   if(detailed){
    timer(1,'E?.tick(O)')
    timer(2,'P.tick(V8,Tl,wn||J1.up||!!En("Space"),Ql?.kind==="dodge"?Ql.angle:Q2,Ql?.kind==="drive"?Ql:void 0)')
    timer(3,'A.tick(R)');timer(4,'N.tick(O,R,h)')
   }
  }
  if(detailed&&file===sealed){
   // QueryPipeline on an armed retirement world. Unknown/bypass scenarios invalidate the receipt.
   edit('e,i=>{if(V?.reading(),h.queries++','e,i=>{_q876.sealed();if(V?.reading(),h.queries++')
   edit('oe(We(e,i),"query:"+e)})','oe(We(e,i),"query:"+e);_q876.reachDone()})')
   edit('e=>{h.controllers++;','e=>{_q876.sealed(1);h.controllers++;')
   edit('f+12),"controller")});','f+12),"controller");_q876.reachDone()});')
   edit('x[o]=function(...d){const b=o==="castRay"','x[o]=function(...d){_q876.local();const b=o==="castRay"')
   edit('p.reads++,!(!j','p.reads++,_q876.read(),!(!j')
   edit('const c=S.apply(this,d);if(Q','_q876.raw();const c=_q876.ret(S.apply(this,d));if(Q')
   edit('Z.computeColliderMovement=function(...o){','Z.computeColliderMovement=function(...o){_q876.local();')
   edit('he.apply(this,o)},Object.defineProperty(r,"__p0LocalRead"','_q876.raw(),_q876.ret(he.apply(this,o))},Object.defineProperty(r,"__p0LocalRead"')
   // World.step, pre-solve protections, physical solve and its mask.
   edit('try{he();const l=d.apply(this,e);','try{_q876.enter(5);he();_q876.out(5);_q876.enter(15);const l=_q876.out(15,d.apply(this,e));')
   timer(6,'L.close()')
   edit('H.step=function(...o){W=!1,E?', 'H.step=function(...o){_q876.enter(7);W=!1,E?')
   edit('()=>C.apply(this,o)):C.apply(this,o),W=this===H','()=>(_q876.enter(8),_q876.out(8,C.apply(this,o)))):C.apply(this,o),_q876.out(7),W=this===H')
   // Charge periodic, mandatory demand and incidental explicit paths separately.
   edit('p.demand++,g.update(a.colliders)','p.demand++,_q876.need=!0,g.update(a.colliders),_q876.need=!1')
   edit('g.update=function(...o){const x=W;if(W=!1','g.update=function(...o){const x=W,_k=x?9:_q876.need?10:11;_q876.enter(_k);try{if(W=!1')
   edit('finally{h=!1}};function me(o,x,S,d,b)','finally{h=!1}}finally{_q876.out(_k)}};function me(o,x,S,d,b)')
   edit('try{R(!0);const i=v.apply(this,e);return h.fullIndexes++,Y=!0,i}finally{R(!1)}',
    'try{_q876.enter(12);R(!0);_q876.out(12);_q876.enter(13);const i=_q876.out(13,v.apply(this,e));return h.fullIndexes++,Y=!0,i}finally{_q876.enter(14);R(!1);_q876.out(14)}')
  }
  if(s!==orig){
   s='const _q876=globalThis.__q876;'+s
   table[file]=[sha(orig),sha(s)]
   patched.set(file,s)
  }
 }
 assert(id>65&&id<145)
 return {table,sites,patched}
}
