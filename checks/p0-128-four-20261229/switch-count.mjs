// Diagnostic in a single-use native host. Forward every raw setter unchanged.
// Count only this world's calls and only between tick boundaries.
function countWrites(w,membership){
 const raw=w.colliders.raw,proto=Object.getPrototypeOf(raw)
 const descriptor=Object.getOwnPropertyDescriptor(proto,'coSetEnabled')
 assert(descriptor?.writable&&typeof descriptor.value==='function'&&!Object.hasOwn(raw,'coSetEnabled'))
 const before=new Set(membership.filter(c=>c.isEnabled()).map(c=>c.handle))
 let cold=null,slot=null
 const fn=descriptor.value
 proto.coSetEnabled=function(handle,on){
   if(this===raw&&slot){
     assert.equal(typeof on,'boolean')
     slot[(cold.has(handle)?0:2)+Number(on)]++
   }
   return fn.call(this,handle,on)
 }
 return {
   list:[],
   ready(){
     cold=new Set(membership.filter(c=>before.has(c.handle)&&!c.isEnabled()).map(c=>c.handle))
     assert.equal(cold.size,7784-106)
   },
   begin(){assert(cold&&!slot);slot=[0,0,0,0]},
   end(){this.list.push(slot);slot=null},
   restore(){Object.defineProperty(proto,'coSetEnabled',descriptor)}
 }
}
