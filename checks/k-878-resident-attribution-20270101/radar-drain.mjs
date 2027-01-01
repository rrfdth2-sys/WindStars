// ONLY for the matrix-only B2 test host with @napi-rs/canvas 0.1.100.
// Flush the complete opaque radar surface periodically. Leave the backing
// canvas, context, dimensions, draw calls and every game callback untouched.
export function drainRadar(env){
 const raf=env.raf
 let frames=0,drained=0
 env.raf=function(...args){
  const result=raf.apply(this,args)
  if(++frames%12===0){
   const native=env.id('radar')?.paint
   if(native){
    if(native.width!==280||native.height!==280||native.data().byteLength!==313600)throw Error('B2 radar surface mismatch')
    drained++
   }
  }
  return result
 }
 return ()=>drained
}
