// Independent neutral-slope branch. Only in-memory reads while the game runs.
// Direct geometry work is postponed until the final frame, with no further gameplay.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
assert.equal(process.argv[5],'C')
let source=readFileSync(new URL('./native.mjs',import.meta.url),'utf8')
assert.equal(createHash('sha256').update(source).digest('hex'),'1be1812aa3567ac3cd41c4de44e1f3c82f6e19a19270c6599e55706e5e25514c')
function change(a,b){assert.equal(source.split(a).length,2);source=source.replace(a,()=>b)}
change("new URL('./observers.json',import.meta.url)",JSON.stringify(new URL('./observers.json',import.meta.url).pathname))
change(' function footSample(){',' const poses=[];let rock;function footSample(){')
change('const boot=soles.map(indices=>{',[
 'const wanted=[108,132,162,192,228,264,300].includes(step()),cloud=[],contacts=[]',
 'if(wanted){',
 ' const k=phys.controller',
 ' for(let j=0;j<k.numComputedCollisions();j++){',
 '  const h=k.computedCollision(j),c=h.collider;if(!c)continue',
 '  const p=c.translation(),flag=c.shapeType()===6&&Math.hypot(p.x+3,p.y-17.761,p.z-114)<1e-4',
 '  if(flag)rock=c',
 '  contacts.push([flag,c.shapeType(),[p.x,p.y,p.z].map(round),[h.normal1.x,h.normal1.y,h.normal1.z].map(round)])',
 ' }',
 '}',
 'const boot=soles.map(indices=>{const group=[]'
].join('\n'))
change('if(result.y<minY)','if(wanted)group.push(result.clone());if(result.y<minY)')
change('return [indices.length,best]','if(wanted)cloud.push(group);return [indices.length,best]')
change("put(['feet',step(),boot])","put(['feet',step(),boot]);if(wanted)poses.push([step(),contacts,cloud])")
const i=source.indexOf(" mark('settled')"),j=source.indexOf("`+s.slice(right)",i)
assert(i>0&&j>i)
source=source.slice(0,i)+`
 await advance(136)
 mark('neutral-end')
 guardClear()
 const pre=seal()
 const terrain=phys.chunks.get('-1,3')[0]
 const ref=game.p.clone()
 const metrics=[]
 // Every vertex with at least half its weight on each foot bone. Store only scalar extrema.
 for(const [tick,contacts,cloud] of poses){
  const boots=cloud.map(group=>{
   const distinct=new Map(group.map(p=>[p.toArray().join(','),p]))
   let rockDist=Infinity,terrainGap=Infinity,underBoot=Infinity,overlap=0
   const down=v().set(0,-1,0)
   for(const p of distinct.values()){
    assert(p.x>-32&&p.x<0&&p.z>96&&p.z<128)
    const ray={origin:v().set(p.x,23,p.z),dir:down}
    const t=terrain.castRay(ray,12,true);assert(t>0&&t<12)
    terrainGap=Math.min(terrainGap,p.y-(23-t))
    if(rock){
     const proj=rock.projectPoint(p,false)
     assert(proj&&Number.isFinite(proj.point.x))
     rockDist=Math.min(rockDist,p.distanceTo(proj.point))
     const s=rock.castRay(ray,12,true)
     if(s>0){overlap++;underBoot=Math.min(underBoot,p.y-(23-s))}
    }
   }
   return {count:group.length,distinct:distinct.size,rockDist:round(rockDist),terrainGap:round(terrainGap),overlap,underBoot:round(underBoot)}
  })
  metrics.push({tick,contacts,boots})
 }
 const post=seal()
 assert(ref.equals(game.p)&&pre.steps===post.steps&&pre.queries===post.queries&&pre.active===post.active&&!post.fallback)
 put(['probe',{terrainType:terrain.shapeType(),rockVerified:!!rock,steps:post.steps,active:post.active,queries:post.queries,metrics}])
`+source.slice(j)
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
