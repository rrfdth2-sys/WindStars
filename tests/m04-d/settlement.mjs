import assert from 'node:assert/strict'
export async function settlement(h){
 const {scene,phys,scenery,game,lod,world,v}=h
 const fronts=await v.ssrLoadModule('/studio/forge/rustic-fronts.ts')
 const village=await v.ssrLoadModule('/studio/forge/settlement-trial.ts')
 fronts.registerCottageYardKit(scene,scenery.scene)
 await village.mountSettlement(scene,phys,world,true,{lod,player:game.p})
 assert(village.settlementOf(world))
 console.log('Original cottage facades and Creekwind settlement mounted')
}
