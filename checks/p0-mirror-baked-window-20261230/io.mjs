// Local adapter for the new URLs only. One asynchronous system read per pull, including EOF.
const clock13=require('./clock.node'),os13=require('node:fs/promises')
const elapsed13=()=>performance.now()
const load13={requests:0,opened:0,finished:0,fsBytes:0,reads:0,peakOpen:0,open:0,
  peakRead:0,readsLive:0,firstRequest:0,firstBytes:0,lastRead:0,lastClose:0,aborted:0}
function attachReader13(notice=()=>{}){
 const fallback=globalThis.fetch
 globalThis.fetch=async(input,options={})=>{
   const url=new URL(input.url??String(input),location.href)
   if(!url.pathname.includes('/grass-window/'))return fallback(input,options)
   const name=url.pathname.match(/^\/v01f\/grass-window\/(index\.json|(?:[0-9]|[1-3][0-9]|4[0-8])\.wsgb)$/)?.[1]
   assert(name&&url.origin===location.origin&&!url.search&&!url.hash)
   assert.equal(options.mode,'same-origin');assert.equal(options.redirect,'error')
   assert.equal(options.cache,'no-store')
   const signal=options.signal,s=load13
   if(!s.requests){s.firstRequest=elapsed13();notice('request')}
   s.requests++
   const file=await os13.open(local('area/'+name),'r')
   s.opened++;s.open++;s.peakOpen=Math.max(s.peakOpen,s.open)
   let closed=false
   const end=async()=>{
     if(closed)return
     closed=true
     if(signal.aborted)s.aborted++
     try{await file.close()}finally{s.open--;s.finished++;s.lastClose=elapsed13()}
   }
   try{
     signal.throwIfAborted()
     const {size}=await file.stat()
     signal.throwIfAborted()
     const stream=new ReadableStream({
       async pull(controller){
         try{
           signal.throwIfAborted()
           const chunk=new Uint8Array(65536)
           s.readsLive++;s.peakRead=Math.max(s.peakRead,s.readsLive)
           let count
           try{count=(await file.read(chunk,0,chunk.length,null)).bytesRead}finally{s.readsLive--}
           s.reads++;s.lastRead=elapsed13();s.fsBytes+=count
           if(count&&!s.firstBytes){s.firstBytes=s.lastRead;notice('firstBytes')}
           signal.throwIfAborted()
           if(count){controller.enqueue(chunk.subarray(0,count))}
           else{await end();controller.close()}
         }catch(e){await end();controller.error(e)}
       },
       cancel:end
     },{highWaterMark:0})
     return new Response(stream,{headers:{'content-length':String(size)}})
   }catch(e){await end();throw e}
 }
}
