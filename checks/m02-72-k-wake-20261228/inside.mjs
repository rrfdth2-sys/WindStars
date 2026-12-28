// Observe the existing Rapier solve. Capture enabled bits immediately inside
// the production mask. Call the original exactly once with unchanged args.
const pp72=phys.world.physicsPipeline,inner72=pp72.step
let beforeInner72=()=>{}, afterInner72=()=>{},innerCount72=0
pp72.step=function(...args){
  assert(this===pp72&&args[6]===phys.world.colliders)
  innerCount72++;beforeInner72()
  const result=inner72.apply(this,args)
  afterInner72()
  return result
};
