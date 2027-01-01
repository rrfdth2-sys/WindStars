// Follow up the initial strict p=max+1 test with the identical source distance
// expression and its actual production radius. No terrain or pose mutation.
import assert from 'node:assert/strict'
import {writeFileSync}from 'node:fs'
import {join}from 'node:path'
const near=(c,[x,y,z,X,Y,Z,rr])=>{
 const a=Math.max(c.min[0]-X,x-c.max[0],0),b=Math.max(c.min[1]-Y,y-c.max[1],0),d=Math.max(c.min[2]-Z,z-c.max[2],0)
 return a*a+b*b+d*d<=rr
}
const overlaps=(a,b)=>a.min.every((x,i)=>x<=b.max[i]&&a.max[i]>=b.min[i])

export function compare({cells,registry,tree,build},out){
   assert.equal(cells.length,527);assert.equal(registry.byHandle.size,7784)
   const result={strictOutside:[],falseNegative:0,strictInside:0,originalPadded:0,exactDistance:0}
   let points=0,faces=0,links=0,negative=0
   const all=[...registry.byHandle.values()]
   for(const c of cells){
     for(const h of c.handles){
       const rect=registry.byHandle.get(h)
       for(const point of [rect.min,rect.max]){
         const got=new Set()
         assert(tree.collect({min:point,max:point},got)&&got.has(h))
         if(point.some(x=>x<0))negative++
         points++
       }
     }
     const selected=new Set()
     assert(tree.collect(c,selected))
     const expected=all.filter(b=>overlaps(c,b))
     assert(selected.size===expected.length&&expected.every(b=>selected.has(b.handle)))
     links+=selected.size
     for(let i=0;i<3;i++){
       const p=[...c.max];p[i]+=1
       const d=p[i]-c.max[i],rr=d*d
       const raw=near(c,[...p,...p,1]),present=tree.gather(...p,...p,1).includes(c)
       if(raw&&!present)result.falseNegative++
       if(raw)result.strictInside++
       else result.strictOutside.push([cells.indexOf(c),i,c.max[i],p[i],d,rr,present])
       assert.equal(raw,present)
       assert(near(c,[...p,...p,rr])&&tree.gather(...p,...p,rr).includes(c))
       result.exactDistance++
       const r=1
       assert(near(c,[...p,...p,r*r+1e-7])&&tree.gather(...p,...p,r*r+1e-7).includes(c))
       result.originalPadded++
       faces++
     }
   }
   const bad=[[],[...cells,cells[0]],cells.slice(1),[{...cells[0],min:[NaN,0,0]},...cells.slice(1)]]
   for(const variant of bad)assert.equal(build(variant,registry),undefined)
   assert.equal(build(cells,{...registry,cellM:7}),undefined)
   assert.equal(result.falseNegative,0)
   Object.assign(result,{points,negative,faces,links,invalid:bad.length+1})
   writeFileSync(join(out,'faces.json'),JSON.stringify(result,null,1)+'\n',{flag:'wx'})
   console.log('faces',faces,'strict outside',result.strictOutside.length,result.strictOutside[0])
}
