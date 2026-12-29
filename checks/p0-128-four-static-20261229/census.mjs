// This host only labels real native colliders. No timings are taken from it.
const countOrigins={name:'origin-count',enforce:'pre',transform(code,id){
 if(!id.endsWith('/world/solver-regions.ts'))return
 const bind=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,b)}
 bind('stats.indexed=cold.size;','stats.indexed=cold.size;globalThis.__outer.start(sealed,cold);')
 bind('stats.masked=handles.length;','stats.masked=handles.length;globalThis.__outer.mask=handles;')
 return {code,map:null}
}}
const survey=globalThis.__outer={
 begin(R){
  this.R=R
  this.all=new Map()
  const original=R.World.prototype.createCollider,created=this.all
  Error.stackTraceLimit=18
  R.World.prototype.createCollider=function(...a){
   const c=original.apply(this,a)
   const stack=new Error().stack.split('\n').filter(l=>/\/coach\/(src|studio)\//.test(l))
     .map(l=>l.trim().replace(/^at /,'').replace('async ','').replace(/(file:\/\/)?[^ (]*\/coach\//,'').replace(/:\d+\)?$/,'').replace(' (','@')).slice(0,8)
   created.set(c,{world:this,stack})
   return c
  }
 },
 start(sealed,cold){this.forge=new Set(sealed.keys());this.eligible=new Set(cold.keys())},
 end(world,original,guard,regions,marks,states){
  const R=this.R,masked=new Set(this.mask),old=new Set(original),rows=[]
  assert.equal(R.version(),'0.17.3')
  assert.equal(guard.active,106);assert.equal(guard.fallback,'');assert.equal(guard.steps,48)
  assert.equal(this.forge.size,7784);assert.equal(masked.size,6143)
  assert.equal(marks.at(-1).enabled,11935)
  for(const [c,{world:w,stack}] of this.all){
   if(w!==world||!c.isValid())continue
   const h=c.handle,body=c.parent(),role=!body?'static':body.isFixed()?'fixed':body.isKinematic()?'kinematic':'dynamic'
   const v=c.translation(),q=c.rotation(),shape=R.ShapeType[c.shapeType()],ext=shape==='Cuboid'?Object.values(c.halfExtents()):null
   rows.push({stack,role,shape,forge:this.forge.has(h),masked:masked.has(h),indexed:this.eligible.has(h),enabled:c.isEnabled(),sensor:c.isSensor(),old:old.has(c),
     xyz:[v.x,v.y,v.z],quat:[q.x,q.y,q.z,q.w],ext,groups:[c.collisionGroups(),c.solverGroups()],flags:[c.activeHooks(),c.activeEvents(),c.activeCollisionTypes()]})
  }
  console.log('census',rows.length,rows.filter(x=>!x.stack.length).length,rows.filter(x=>x.masked).length)
  assert.equal(rows.length,world.colliders.len())
  assert.equal(rows.filter(r=>r.old&&r.enabled).length,11935)
  assert.equal(rows.filter(r=>r.masked).length,6143)
  write(join(process.argv[2],'census.json'),JSON.stringify({rows,guard,regions,marks}),{flag:'wx'})
 }
}
