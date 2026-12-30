// Only one packet is read in the guard. No game ticks or timing trials here.
const meta13=JSON.parse(here('types.json')),details13=JSON.parse(here('window.json'))
const field13=new WeakMap()
globalThis.__test13=h=>field13.set(h.scene,h)
const probe={name:'isolated-guard',enforce:'pre',transform(src,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(src),meta13.original['src/nature.ts'])
 const text=here('src/nature.ts')
 assert.equal(sha(text),meta13.candidate['src/nature.ts'])
 const begin=text.indexOf('        g.setDrawRange('),stop=text.indexOf('trial!.adjust(g);',begin)
 assert(begin>0&&stop>begin)
 const def='globalThis.__test13({scene,tiles,trial,tile,bank:bank13,make:make13,material,range(g:T.BufferGeometry,q:number,i:number,j:number){'+text.slice(begin,stop+'trial!.adjust(g);'.length)+'}});'
 return {code:text.replace('  const crag =',()=>def+'\n  const crag ='),map:null}
}}
function digest13(mesh){
 const h=createHash('sha256')
 for(const k of ['position','tint','sway'])h.update(mesh.geometry.attributes[k].array)
 return h.digest('hex')
}
async function guard13({mod}){
 const n=await mod('nature')
 const scene=new T.Scene()
 n.meadow(scene)
 const {tiles,bank,make,range,material}=field13.get(scene)
 assert(bank&&!bank.current)
 assert.equal(n.archiveFor(scene),bank)
 const base=scene.children.length
 attachReader13()
 const adapter=globalThis.fetch
 const index=await os13.readFile(local('area/index.json'))
 const packet=await os13.readFile(local('area/0.wsgb'))
 const [a,b]=JSON.parse(index).cells[0],key=a+','+b
 const expected=details13.cells[0].data
 const mat=sha(JSON.stringify([material.vertexShader,material.fragmentShader,material.side,Object.keys(material.uniforms)]))
 assert.equal(mat,details13.material)
 const draw=(q=2)=>{const m=make(a,b,key,q);assert.equal(m.parent,scene);assert.equal(m.material,material);range(m.geometry,q,-3,-3);return m}
 const drop=m=>{scene.remove(m);m.geometry.dispose();assert.equal(scene.children.length,base)}
 const same=m=>{assert.equal(digest13(m),expected);drop(m)}
 const attempts=[]
 const wrong=buf=>{const copy=Buffer.from(buf);copy[copy.length-1]^=1;return copy}
 const emulate=mode=>{
   globalThis.fetch=async(url,opts)=>{
    const file=url.pathname.split('/').pop()
    if(file==='index.json'){
      if(mode==='index')return new Response(wrong(index))
      if(mode==='stall')return await new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}))
      return new Response(index)
    }
    if(file!=='0.wsgb'||mode==='missing')return new Response(null,{status:404})
    if(mode==='bad')return new Response(wrong(packet))
    if(mode==='short')return new Response(packet.subarray(0,-1))
    if(mode==='large')return new Response(Buffer.concat([packet,Buffer.from([0])]))
    if(mode==='header')return new Response(packet,{headers:{'content-length':String(packet.length-1)}})
    return adapter(url,opts)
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
   bank.finish();await ep.done;await Promise.resolve()
   assert(!bank.current&&!ep.stats.held&&!ep.stats.inflight)
 }
 same(draw())
 document.hidden=true;bank.begin();assert(!bank.current);document.hidden=false
 emulate('stall');bank.begin();const close=bank.current;bank.close();await close.done
 assert(!bank.current&&!close.stats.held&&!load13.requests)
 for(const mode of ['index','missing','bad','short','large','header','stall','normal']){
   const ep=await begin(mode,mode!=='stall')
   same(draw())
   await end(ep)
   assert.equal(ep.stats.hits,Number(mode==='normal'))
   assert.equal(ep.stats.misses,Number(mode!=='normal'))
   assert.equal(ep.stats.broken,Number(!['normal','stall'].includes(mode)))
   attempts.push({mode,hits:ep.stats.hits,fallback:ep.stats.misses,broken:ep.stats.broken})
 }
 const low=await begin('normal')
 same(draw(1));await end(low);assert(!low.stats.hits&&!low.stats.misses)
 function reserve(reject=false){
   const calls=[],bounds=[10*a+.001,10*b+.001,10*(a+1)-.001,10*(b+1)-.001]
   const mask={bounds,contains(x,z,y){calls.push([x,z,y]);if(reject)throw Error('intentional mask');return x<10*a+5}}
   return {calls,mask}
 }
 const maskCase=async(which)=>{
    const ep=which?await begin('normal'):null
    const r=reserve(),ticket=n.reserveMeadow(scene,r.mask)
    const m=draw()
    tiles.set(key,m)
    if(ep){await end(ep);assert.equal(ep.stats.hits,1)}
    const cut=ticket.inspect()[0]
    assert(cut.removed>0&&cut.kept>0&&cut.generated===details13.cells[0].groups)
    const events=reserve(true)
    assert.throws(()=>n.reserveMeadow(scene,events.mask),/intentional mask/)
    assert.equal(events.calls.length,1);assert.equal(tiles.get(key),m);assert.equal(m.parent,scene)
    let disposed=0
    m.geometry.addEventListener('dispose',()=>disposed++)
    const audit={before:cut.before,after:cut.after,removed:cut.removed,kept:cut.kept,
      masked:digest13(m),draw:m.geometry.drawRange.count,path:sha(JSON.stringify(r.calls)),calls:r.calls.length}
    ticket.release()
    assert.equal(disposed,1);assert(!ticket.inspect().length)
    const back=tiles.get(key);assert.notEqual(m,back)
    audit.restored=back.geometry.drawRange.count
    tiles.delete(key);same(back)
    return audit
 }
 const reference=await maskCase(false),recovered=await maskCase(true)
 assert.deepEqual(reference,recovered)
 const ep=await begin('normal'),throws=reserve(true),ticket=n.reserveMeadow(scene,throws.mask)
 assert.throws(()=>draw(),/intentional mask/)
 assert.equal(throws.calls.length,1);assert.equal(scene.children.length,base)
 ticket.release();await end(ep);assert.equal(ep.stats.hits,1);assert(!ep.stats.misses)
 assert(!load13.open&&!load13.readsLive)
 flush('guards.json',{attempts,hidden:true,duplicate:true,closeCancelled:true,selectedKept:true,qualityFallback:true,
   earlyAbort:true,mask:reference,maskExact:true,rollback:true,release:true,noRetryCalls:throws.calls.length,
   reference:expected,material:mat,retained:ep.stats.held,overlay:meta13.candidate,onePacketOnly:true})
 console.log('Isolation guards passed',attempts.length,'mask kept',reference.kept,'removed',reference.removed)
}
await withHost(null,null,guard13,'field')
