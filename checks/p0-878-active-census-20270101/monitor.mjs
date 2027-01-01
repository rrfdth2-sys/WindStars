// Census only. The release files are read-only. Observe returned identities,
// the solver before/after solve, its restore, and the existing QBVH update.
// No public enumeration or probes that activate a cold cell.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createRequire} from 'node:module'
const sha=x=>createHash('sha256').update(x).digest('hex')
const J=JSON.stringify,g=globalThis,all=new Map(),snapshots=[],indexReads=[],mods={},sequence=new Map()
const note={
 'm02-return-shared-mesh':['t'],
 'm02-unified-yard.local':['[d,n,!!_]','"earth"'],
 'm02-s43-carrier':['[e.id,e.prefix,d]'],
 'm02-forge-p054.local':['S','V','A'],
 'm02-loaded-field-preview':['o','J','[v,R?.role]','r','u','[u.role,u.id]','u'],
 'm02-jade-mirror-entry':['m.id','C.name','t.id'],
 'm02-shaft-entry':['f.name','k.name','r']
}
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)}
let world,forge,stops,R,ts,site,dir,n=0,take,inFlight,counts,inv=0
function live(w) {
 assert(w===world)
 const c=[]
 for(const [x,v] of all)if(w.colliders.get(x.handle)===x)c.push([x,v])
 assert.equal(w.colliders.len(),c.length,'every live instance observed once')
 return c
}
const p3=v=>[v.x,v.y,v.z]
const fine=x=>+x.toFixed(6)
function shape(c,d){
 const t=R.ShapeType[c.shapeType()],p=p3(c.translation()),q=c.rotation(),Q=[q.x,q.y,q.z,q.w]
 const tags=[c.collisionGroups(),c.solverGroups(),c.activeCollisionTypes(),c.activeEvents(),c.activeHooks(),+c.isSensor(),c.contactSkin(),c.friction(),c.restitution(),c.frictionCombineRule(),c.restitutionCombineRule()]
 let half,mesh,triangles,pts,worldMesh,height
 if(t==='Cuboid')half=p3(c.halfExtents())
 else if(t==='TriMesh'){
   const v=c.vertices(),i=c.indices()
   triangles=i.length/3;mesh=createHash('sha256').update(v).update(i).digest('hex')
   if(v.length<=600&&i.length<=1500){
    // Orientation-insensitive *screen* for coincident faces, never a removal rule.
    const [x,y,z,w]=Q,points=[]
    for(let j=0;j<v.length;j+=3){
     const a=v[j],b=v[j+1],d=v[j+2],u=2*(y*d-z*b),r=2*(z*a-x*d),l=2*(x*b-y*a)
     points.push([p[0]+a+w*u+y*l-z*r,p[1]+b+w*r+z*u-x*l,p[2]+d+w*l+x*r-y*u])
    }
    const unique=[...new Set(points.map(a=>J(a.map(fine))))].sort()
    if(unique.length<=32)pts=unique.map(x=>JSON.parse(x))
    const faces=[]
    for(let j=0;j<i.length;j+=3)faces.push([i[j],i[j+1],i[j+2]].map(a=>J(points[a].map(fine))).sort().join('/'))
    worldMesh=sha(J(faces.sort()))
   }
 }else if(t==='HeightField'){
   height=sha(c.heightfieldHeights())
   half=p3(c.heightfieldScale())
 }else{
   assert(['Ball','Cylinder','Capsule'].includes(t),t)
   half=[c.radius(),t==='Ball'?0:c.halfHeight(),c.radius()]
 }
 const body=c.parent(),motion=!body?'fixed':body.isDynamic()?'dynamic':body.isKinematic()?'kinematic':'attached-fixed'
 return {...d,shape:t,motion,p,Q,half,triangles,mesh,height,pts,worldMesh,tags}
}
const put=(name,x)=>writeFileSync(join(dir,name),J(x)+'\n',{flag:'wx'})
export function init(out,three){
 dir=out
 const fp=join(three,'../typescript/lib/typescript.js')
 assert.equal(sha(readFileSync(fp)),'3ae902c92cc44dace175c0e69e13a4b0899f6983c6121d76b9ab8dd5795e7675')
 ts=createRequire(import.meta.url)(fp)
}
g.__new878=(loc,c,meta)=>{
 assert(!all.has(c)&&Number.isFinite(c.handle))
 all.set(c,{id:all.size+1,loc,meta})
 return c
}
g.__via878=(loc,c)=>{if(all.has(c))all.get(c).via=loc;return c}
g.__seal878=(w,m,b,k)=>{assert(!world);world=w;forge=m;stops=b;R=k;assert.equal(R.version(),'0.17.3')}
g.__tree878=(w)=>{
 inv++
 if(indexReads.some(x=>x.site===site))return
 const c=live(w),on=c.filter(([x])=>x.isEnabled()),active=on.filter(([x])=>forge.has(x.handle))
 assert.equal(active.length,forge.size)
 indexReads.push({site,registered:c.length,on:on.length,forge:active.length,off:c.length-on.length})
}
export function next(label,inspect=false){site=label;n=0;take=inspect}
g.__masked878=(w,a,step)=>{
 n++
 if(!take||n!==6)return
 assert(!inFlight&&w===world)
 const c=live(w),mask=new Set(a),on=new Set(),by=new Map(),rows=[],guard=[]
 assert.equal(a.length,mask.size)
 counts={on:0,forgeOff:0,masked:0,elseOff:0,forgeActive:0,forge:0}
 for(const [x,d] of c){
   const h=x.handle,v=x.isEnabled(),f=forge.get(h),park=mask.has(h)
   if(f){assert.equal(f.live,v);counts.forge++;if(v)counts.forgeActive++}
   if(park)assert(!v&&!f)
   if(stops.includes(h)){assert(v&&!x.isSensor());guard.push(d.id)}
   const state=v?'on':f?'forgeOff':park?'masked':'elseOff'
   if(v)on.add(d.id)
   counts[state]++;by.set(h,d.id)
   rows.push({...shape(x,d),state,forge:!!f})
 }
 assert.equal(guard.length,2);assert.equal(counts.masked,a.length)
 assert.equal(counts.forge,7784);assert.equal(rows.length,counts.on+counts.masked+counts.elseOff+counts.forgeOff)
 inFlight={site,rows,by,c,guard,step,on,registered:c.length}
}
g.__pairs878=w=>{
 if(!inFlight)return
 const {on,c,by}=inFlight,phase=w.narrowPhase,edges=[]
 for(const [x,d]of c)if(on.has(d.id))phase.contactPairsWith(x.handle,h=>{
   const z=by.get(h);assert(on.has(z))
   if(z>d.id)edges.push([x.handle,h,d.id,z])
 })
 inFlight.pairs=edges.map(([a,b,i,j])=>{
  let points=0,solver=0,impulse=0
  phase.contactPair(a,b,m=>{
    points+=m.numContacts();solver+=m.numSolverContacts()
    for(let k=0;k<m.numContacts();k++)impulse+=Math.abs(m.contactImpulse(k))
  })
  return [i,j,points,solver,impulse]
 })
}
g.__back878=w=>{
 if(!inFlight)return
 const {rows,c,site,guard,step,pairs,registered}=inFlight
 let restored=0
 for(const [x,d]of c){
   const state=rows[restored].state
   assert.equal(x.isEnabled(),state==='masked'||state==='on')
   restored++
 }
 assert.equal(restored,registered)
 const snap={site,step,registered,...counts,between:counts.on+counts.masked,guard:guard.length,
   potential:pairs.length,contacts:pairs.filter(a=>a[2]>0).length,solverPairs:pairs.filter(a=>a[3]>0).length,
   solverRows:pairs.reduce((s,a)=>s+a[3],0),impulsePairs:pairs.filter(a=>a[4]>0).length}
 const ledger=J({snap,rows,pairs})
 put(site+'.json',{snap,rows,pairs})
 snapshots.push({...snap,ledger:sha(ledger+'\n')})
 inFlight=null
}
export function report(){assert(!inFlight);return {mods,created:all.size,inv,indexReads,snapshots}}
export function observe(file,s){
 const mod=file.replace(/-[\w-]{8}\.js$/,'')
 if(mod==='rapier-wasm'||mod==='three')return s
 const old=s
 if(mod==='sealed-cells'){
  s=one(s,'de.delete(t);const{cells:u,pins:E,byHandle:M,registry:z,shared:a}=s,','de.delete(t);globalThis.__seal878(t,s.byHandle,s.pins,K);const{cells:u,pins:E,byHandle:M,registry:z,shared:a}=s,')
  s=one(s,'try{R(!0);const i=v.apply(this,e);','try{R(!0);globalThis.__tree878(t);const i=v.apply(this,e);')
 }
 if(mod==='p0-owner53'){
  s=one(s,'s(m[q],!1);E()}finally{for(;q>0;)s(m[--q],!0);c.restored++','s(m[q],!1);globalThis.__masked878(e,m,c.steps);E();globalThis.__pairs878(e)}finally{for(;q>0;)s(m[--q],!0);c.restored++;globalThis.__back878(e)')
 }
 const tags={},edits=[]
 if(/\.(?:createCollider|shell|box|disc)\(/.test(s)){
  const fileNode=ts.createSourceFile(file,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
  assert(!fileNode.parseDiagnostics.length)
  function visit(o){
   if(ts.isCallExpression(o)&&ts.isPropertyAccessExpression(o.expression)){
    const name=o.expression.name.text
    if(['createCollider','shell','box','disc'].includes(name)){
     const id=tags[name]??0;tags[name]=id+1
     const key=mod+':'+name+':'+id,raw=name==='createCollider'
     // All optional names are local immutable type/role inputs to the generator.
     const extra=raw?note[mod]?.[id]:null
     edits.push([o.getStart(fileNode),'globalThis.'+(raw?'__new878':'__via878')+'('+J(key)+','])
     edits.push([o.getEnd(),(extra?',('+extra+')':'')+')'])
    }
   }
   ts.forEachChild(o,visit)
  }
  visit(fileNode)
  for(const [p,a]of edits.sort((a,b)=>b[0]-a[0]))s=s.slice(0,p)+a+s.slice(p)
 }
 if(old!==s)mods[file]={before:sha(old),after:sha(s),tags}
 return s
}
