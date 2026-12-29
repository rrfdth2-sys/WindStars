// Passive call-site accounting on a separate untimed native replay.
let sampleNo=0
const bins=new Map(),want=new Set([47,48,71,72,311,312,407,408,491,492,549,550])
function observeCurrent(w){
 Error.stackTraceLimit=30
 const target=w.queryPipeline
 for(const name of ['castRay','castRayAndGetNormal','intersectionsWithRay','castShape','intersectionWithShape','intersectionsWithShape',
      'intersectionsWithPoint','projectPoint','projectPointAndGetFeature','collidersWithAabbIntersectingAabb','update']){
   const f=target[name]
   target[name]=function(...a){
     if(want.has(sampleNo)){
       const path=new Error().stack.split('\n').filter(l=>l.includes('/coach/src/')&& !l.includes('/world/local-index.ts')&&!l.includes('/world/sealed-cells.ts'))
         .map(l=>l.split('/src/').at(-1).split(')')[0].replace(/:\d+$/,'')).slice(0,4)
       const token=sampleNo+'|'+name+'|'+path.join('>')
       const s=bins.get(token)??{calls:0,points:new Set()}
       s.calls++
       const xyz=a[2]?.origin||a[2]
       if(xyz&&typeof xyz.x==='number')s.points.add([xyz.x,xyz.y,xyz.z].join(','))
       bins.set(token,s)
     }
     return f.apply(this,a)
   }
 }
}
process.on('exit',()=>{
 const rows=[...bins].map(([key,s])=>[...key.split('|'),s.calls,s.points.size])
 write(join(out,'origins.json'),JSON.stringify(rows,null,2)+'\n',{flag:'wx'})
})
