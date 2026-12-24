import assert from 'node:assert/strict'

// Only a freshly migrated synthetic v2. The origin is the first surveyed
// vertex of prism-atrium in the unchanged base layout.
export function surveySeed(api,stops){
 const start=stops.find(p=>p.zone.endsWith('prism-atrium')&&Math.abs(p.xyz[0]+109.4)<.10)
 assert(start)
 const seed=api.migrate({open:[0,1],found:[5,20]})
 Object.assign(seed.clock,{hour:10.35,flow:false,mode:0})
 Object.assign(seed.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false})
 seed.position={region:start.zone,layer:'L-1',xyz:[start.xyz[0]+116,0,start.xyz[2]+91],yaw:0}
 const legacy={
   [api.SLOT]:JSON.stringify(seed),[api.OLD]:JSON.stringify({open:[0,1],found:[5,20]}),
   [api.ORIGINAL]:JSON.stringify({open:[0],found:[5]}),[api.RESTORE]:JSON.stringify(seed)
 }
 return {start,legacy}
}
