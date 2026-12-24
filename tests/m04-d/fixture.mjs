import * as T from 'three'
import assert from 'node:assert/strict'

// Exactly one load of a synthetic position through WorldCore's own restore.
// Never call this from the game. Guard against even rescue warps during replay.
export async function fixture(h,location,quick=false){
 const {phys,world,game,canvas}=h
 const initial=world.restore(location)
 assert(initial,'invalid initial location')
 const {armColdForge}=await h.mod('cartography/m02-forge-cold-cohort.local')
 if(quick)armColdForge(phys,canvas) // faster screening only, before the first physics tick
 game.warp(...initial.toArray(),0)
 game.warp=()=>{throw Error('discontinuous replay')}
 if(!quick)armColdForge(phys,canvas)
 if(h.rail){
   const status=JSON.parse(canvas.dataset.m02ForgeCold)
   assert(status.armed&&status.cold&&status.activeForge===2&&status.retained===52211)
 }
 return initial.toArray()
}

export function engine(h,onStep=()=>{}){
 const {game,rail,world,phys,canvas}=h
 const zero=new T.Vector3()
 let ticks=0
 const step=(dir=zero)=>{
   const transported=rail?.tick(1/60)
   if(!transported)game.tick(dir,false,false,Math.atan2(dir.x,-dir.z))
   world.tick(game.p)
   if(rail?.busy()){rail.draw(1);rail.restoreHero()}
   ticks++
   onStep({ticks,transported,game,rail,world,phys,canvas})
   return transported
 }
 return {step,get ticks(){return ticks}}
}
