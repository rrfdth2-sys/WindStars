import {boot,hash,json} from './world.mjs'
import {atlas} from './survey.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import * as T from 'three'

const src='studio/examples/m04-d/ridge-dye.json'
const out='src/preview/m04-d/ridge-dye.generated.json'
const recipe=json(src),lines=atlas()
const route=json('studio/examples/m02/silver-ridge.route.json').construction
const works=json('studio/examples/m02/silver-ridge.earthwork.json')
const stop=route.stops.find(s=>s.id===recipe.station)
const slope=works.approaches.find(s=>s.stopId===stop.id)
const dry=works.dryGroundLinks.find(s=>s.stopId===stop.id)
const marks=[stop.platform.center,slope.platformNose,slope.landAt,dry.endXYZ]
for(const [n,i] of [0,1,3,4].entries()){
 const [x,,z]=marks[n]
 assert(Math.hypot(x-recipe.route[i][0],z-recipe.route[i][1])<.00001)
 assert.deepEqual(recipe.route[i],recipe.route.at(-i-1))
}
const h=await boot({probeOnly:true})
try{
 const {plantPass}=await h.v.ssrLoadModule('/studio/forge/m04-d.ts')
 const pack=plantPass(recipe,h.land.height,h.floor)
 const [px,pz]=json('src/world/plots.json').plants[recipe.tree]
 assert(h.land.height(px,pz)>23&&Math.abs(px+120.95123)<.001)
 let gap=Infinity,maxGrade=0
 const ground=(x,z)=>{
   const p=new T.Vector3(x,h.floor(x,z),z)
   assert(!h.waters.sample(p,0,.02))
   gap=Math.min(gap,lines.gap(p).distance)
   const g=Math.hypot(h.floor(x+.5,z)-h.floor(x-.5,z),h.floor(x,z+.5)-h.floor(x,z-.5))
   maxGrade=Math.max(maxGrade,g)
   assert(g<.7)
   return p.toArray()
 }
 for(const [x,z] of recipe.chips)ground(x,z)
 for(const {xyz:[x,,z]} of pack.plants)ground(x,z)
 const stops=recipe.sites.map(s=>({...s,at:ground(...s.at)}))
 const scroll={...recipe.scroll,at:ground(...recipe.scroll.at)}
 for(const u of [-1,0,1])for(const v of [-1,0,1])
   ground(scroll.at[0]+u*scroll.height*.5,scroll.at[2]+v*scroll.width*.5)
 assert(gap>recipe.minRailM)
 const result={id:recipe.id,title:recipe.title,layer:recipe.layer,tile:recipe.tile,seed:recipe.seed,
   station:recipe.station,train:recipe.train,vehicle:recipe.vehicle,platform:stop.platform.center,
   nose:slope.platformNose,landing:dry.endXYZ,pine:[px,h.land.height(px,pz),pz],
   stops,scroll,plants:pack.plants,chips:recipe.chips}
 const data=JSON.stringify(result,(_,v)=>typeof v==='number'?+v.toFixed(7):v,2)+'\n'
 if(process.argv.includes('--write'))write(out,data)
 else assert.equal(read(out,'utf8'),data)
 const receipt={world:h.receipt.source.world,source:hash(read(src)),derived:hash(data),
   platform:{id:stop.id,title:stop.title,center:stop.platform.center,nose:slope.platformNose,
      grade:slope.grade,slopeM:slope.lengthM,end:slope.landAt,dry:dry.endXYZ},
   e09:pack.records.map(({id,model,license,triangles,instances,collision})=>({id,model,license,triangles,instances,collision})),
   rejected:pack.findings.map(({item,msg})=>({item,msg})),minGap:gap,maxGrade,triangles:pack.triangles,sourceBytesAdded:pack.delta}
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(receipt,null,2)+'\n')
 console.log(receipt)
}finally{await h.v.close()}
