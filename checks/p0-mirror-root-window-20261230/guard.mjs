// Field-only guards with one real cell. No WorldCore timing run.
const meta15=JSON.parse(here('types.json')),details15=JSON.parse(here('window.json'))
const field15=new WeakMap()
globalThis.__test15=h=>field15.set(h.scene,h)
const probe={name:'isolated-guard',enforce:'pre',transform(src,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(src),meta15.original['src/nature.ts'])
 const text=here('src/nature.ts')
 assert.equal(sha(text),meta15.candidate['src/nature.ts'])
 const begin=text.indexOf('        g.setDrawRange('),stop=text.indexOf('trial!.adjust(g);',begin)
 assert(begin>0&&stop>begin)
 const def='globalThis.__test15({scene,tiles,trial,tile,bank:bank15,make:make15,unpack:unpack15,material,range(g:T.BufferGeometry,q:number,i:number,j:number){'+text.slice(begin,stop+'trial!.adjust(g);'.length)+'}});'
 return {code:text.replace('  const crag =',()=>def+'\n  const crag ='),map:null}
}}
function digest15(mesh){
 const h=createHash('sha256')
 for(const k of ['position','tint','sway'])h.update(mesh.geometry.attributes[k].array)
 return h.digest('hex')
}
async function guard15({mod}){
 const n=await mod('nature')
 const scene=new T.Scene()
 n.meadow(scene)
 const {tiles,bank,make,range,unpack,material}=field15.get(scene)
 assert(bank&&!bank.current)
 assert.equal(n.archiveFor(scene),bank)
 const base=scene.children.length
 attachReader15()
 const adapter=globalThis.fetch
 const packet=await os15.readFile(local('area/window.wsrc'))
 assert.equal(sha(packet),meta15.pin)
 const a=packet.readInt32LE(64),b=packet.readInt32LE(68),key=a+','+b
 const x=(a+3.5)*10,z=(b+3.5)*10
 const expected=details15.cells[0].data
 const mat=sha(JSON.stringify([material.vertexShader,material.fragmentShader,material.side,Object.keys(material.uniforms)]))
 assert.equal(mat,details15.material)
 const draw=(q=2)=>{
   const t=bank.enter(x,z,q)
   const m=make(a,b,key,t)
   assert.equal(m.parent,scene);assert.equal(m.material,material);range(m.geometry,q,-3,-3)
   return m
 }
 const drop=m=>{scene.remove(m);m.geometry.dispose();assert.equal(scene.children.length,base)}
 const same=m=>{assert.equal(digest15(m),expected);drop(m)}
 const attempts=[],malformed=[]
 const reject=(reason,mutate)=>{
   const bad=new Uint8Array(packet)
   mutate(bad,new DataView(bad.buffer))
   assert.throws(()=>unpack(bad),new RegExp(reason));malformed.push(reason)
 }
 reject('schema',a=>a[4]^=1)
 reject('header',a=>a[8]^=1)
 reject('version',a=>a[32]^=1)
 reject('layout',a=>a[64+48]^=1)
 reject('range',a=>a[72]^=1)
 reject('count',a=>a[2752]^=1)
 reject('reserved',a=>a[2754]|=3)
 reject('decisions',a=>a[2754]&=252)
 reject('height',(_,d)=>d.setFloat64(2752+392,NaN,true))
 reject('height',(_,d)=>d.setFloat64(2752+392,.579,true))
 const emulate=mode=>{
   globalThis.fetch=async(url,opts)=>{
    if(mode==='stall')return await new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}))
    if(mode==='missing')return new Response(null,{status:404})
    if(mode==='bad'||mode==='version'){
      const copy=Buffer.from(packet)
      copy[mode==='version'?32:copy.length-1]^=1
      return new Response(copy)
    }
    if(mode==='short')return new Response(packet.subarray(0,-1))
    if(mode==='large')return new Response(Buffer.concat([packet,Buffer.from([0])]))
    if(mode==='header')return new Response(packet,{headers:{'content-length':String(packet.length-1)}})
    if(mode==='normal')return adapter(url,opts)
    assert.equal(mode,'fixture');return new Response(packet)
   }
 }
 const begin=async(mode,wait=true)=>{
   emulate(mode);bank.begin()
   const ep=bank.current
   assert(ep);bank.begin();assert.equal(ep,bank.current)
   if(wait)await ep.done
   ep.select();bank.close();assert.equal(ep,bank.current)
   return ep
 }
 async function end(ep){
   bank.finish(ep);bank.cancel('guard')
   await ep.done;await Promise.resolve()
   assert(!bank.current&&!ep.stats.held&&!ep.stats.inflight)
 }
 same(draw())
 document.hidden=true;bank.begin();assert(!bank.current);document.hidden=false
 emulate('stall');bank.begin();const close=bank.current;bank.close();await close.done;await Promise.resolve()
 assert(!bank.current&&!close.stats.held&&!load15.requests)
 for(const mode of ['version','missing','bad','short','large','header','stall','normal']){
   const ep=await begin(mode,mode!=='stall')
   same(draw())
   await end(ep)
   const s=ep.stats
   assert.equal(s.hits,Number(mode==='normal'))
   assert.equal(s.misses,Number(mode!=='normal'))
   assert.equal(s.broken,Number(!['normal','stall'].includes(mode)))
   attempts.push({mode,hits:s.hits,fallback:s.misses,broken:s.broken,error:s.error,reason:s.reason})
 }
 const low=await begin('fixture')
 same(draw(1));await end(low);assert(!low.stats.hits&&!low.stats.misses&&low.stats.reason==='outside')
 const elsewhere=await begin('fixture')
 assert.equal(bank.enter(x+10,z,2),undefined);await end(elsewhere);assert.equal(elsewhere.stats.reason,'outside')
 const life=await begin('fixture')
 assert.equal(bank.enter(x,z,2),life);bank.finish(life)
 assert.equal(bank.enter(x,z-10,2),life);bank.finish(life)
 assert.equal(bank.enter(x,z,2),life);bank.finish(life)
 assert(!bank.current&&!life.stats.held&&life.stats.reason==='returned');await end(life)
 function reserve(reject=false){
   const calls=[],bounds=[10*a+.001,10*b+.001,10*(a+1)-.001,10*(b+1)-.001]
   const mask={bounds,contains(x,z,y){calls.push([x,z,y]);if(reject)throw Error('intentional mask');return x<10*a+5}}
   return {calls,mask}
 }
 const maskCase=async(which)=>{
    const ep=which?await begin('fixture'):null
    const r=reserve(),ticket=n.reserveMeadow(scene,r.mask)
    const m=draw()
    tiles.set(key,m)
    if(ep){await end(ep);assert.equal(ep.stats.hits,1)}
    const cut=ticket.inspect()[0]
    assert(cut.removed>0&&cut.kept>0&&cut.generated===details15.cells[0].groups)
    const events=reserve(true)
    assert.throws(()=>n.reserveMeadow(scene,events.mask),/intentional mask/)
    assert.equal(events.calls.length,1);assert.equal(tiles.get(key),m);assert.equal(m.parent,scene)
    let disposed=0
    m.geometry.addEventListener('dispose',()=>disposed++)
    const audit={before:cut.before,after:cut.after,removed:cut.removed,kept:cut.kept,
      masked:digest15(m),draw:m.geometry.drawRange.count,path:sha(JSON.stringify(r.calls)),calls:r.calls.length}
    ticket.release()
    assert.equal(disposed,1);assert(!ticket.inspect().length)
    const back=tiles.get(key);assert.notEqual(m,back)
    audit.restored=back.geometry.drawRange.count
    tiles.delete(key);same(back)
    return audit
 }
 const reference=await maskCase(false),recovered=await maskCase(true)
 assert.deepEqual(reference,recovered)
 const ep=await begin('fixture'),throws=reserve(true),ticket=n.reserveMeadow(scene,throws.mask)
 assert.throws(()=>draw(),/intentional mask/)
 assert.equal(throws.calls.length,1);assert.equal(scene.children.length,base)
 ticket.release();await end(ep);assert.equal(ep.stats.hits,1);assert(!ep.stats.misses)
 assert(!load15.open&&!load15.readsLive)
 flush('guards.json',{attempts,hidden:true,duplicate:true,closeCancelled:true,selectedKept:true,qualityFallback:true,
   earlyAbort:true,mask:reference,maskExact:true,rollback:true,release:true,noRetryCalls:throws.calls.length,
   reference:expected,material:mat,retained:ep.stats.held,overlay:meta15.candidate,oneCellOnly:true,malformed,otherZoneDropped:true,releasedOnReturn:true})
 console.log('Isolation guards passed',attempts.length,'mask kept',reference.kept,'removed',reference.removed)
}
await withHost(null,null,guard15,'field')
