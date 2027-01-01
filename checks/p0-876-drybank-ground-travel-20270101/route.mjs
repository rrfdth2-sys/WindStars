// Observation wrapper for 0036ea5. Only the normal map, keyboard and pointer callbacks drive play.
import {readFileSync as read} from 'node:fs'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash=b=>createHash('sha256').update(b).digest('hex')
const mode=process.argv[7]
assert(['A1','B2','A3'].includes(mode))
const baseline=new URL('../p0-876-drybank-frame-cpu-20270101/native.mjs',import.meta.url)
let src=read(baseline,'utf8')
assert.equal(hash(src),'918a5690cd7ee40dd7ff9016459b7ffbfeeb0303cf22722d8e839f571fe5bbcc')
assert.equal(hash(read(new URL('./instrument.mjs',baseline))),'b017fba2549b7a3fb32da2c016264a57aa50a26fabc7bbf63d6809a94ad31315')
const patch=mode==='B2'?(await import('./candidate.mjs')).patch:s=>s
function replace(k,v){
 assert(src.indexOf(k)>=0&&src.indexOf(k)===src.lastIndexOf(k),k)
 src=src.replace(k,()=>v)
}
const channels=['shadow','mirror','main','grade']
const views={};for(const p of channels)views[p]={data:new Int32Array(18000*9),cursor:0,tiles:[]}
const seen=new WeakMap()
const round=n=>+n.toFixed(3)
const QA={
 prepare(source){
  const out=patch(source,mode==='B2')
  assert.equal(source===out,mode!=='B2')
  QA.candidate=hash(out)
  const k='return(s,i,a,d=0,r=1)=>'
  assert(out.indexOf(k)>0&&out.indexOf(k)===out.lastIndexOf(k))
  return out.replace(k,'globalThis.__grRef={t,e,u,l,n};'+k)
 },
 submit(p,g,m,o,group,from,count,n){
  const view=views[p],a=view.data
  let k=view.cursor
  a[k++]=o.renderOrder;a[k++]=group?.materialIndex??-1;a[k++]=from;a[k++]=count;a[k++]=n
  a[k++]=m.transparent?1:0;a[k++]=m.side;a[k++]=m.depthWrite?1:0;a[k++]=m.depthTest?1:0
  view.cursor=k
  if(m===globalThis.__grRef?.l)view.tiles.push([g,from,count,n])
 },
 end(run,frame,snap){
  const {cam,scene}=snap,{t,e,l,n}=globalThis.__grRef
  assert(n===scene && t.size===49)
  const map=new Map(),window=[],active=[],added=[],all=[]
  let bytes=0,complete=0
  const digest=createHash('sha256')
  for(const [key,o] of t){
   const g=o.geometry
   assert(o.parent===scene&&o.material===l&&!o.castShadow&&!o.receiveShadow&&o.visible&&o.frustumCulled)
   const p=g.attributes.position
   map.set(g,key)
   window.push(key)
   if(!p)continue
   const full=e.count(g)
   const h=createHash('sha256')
   for(const [a,n]of [['position',3],['tint',3],['sway',1]]){
    const b=g.attributes[a]
    assert(b.itemSize===n&&b.count===p.count&&b.array instanceof Float32Array)
    bytes+=b.array.byteLength;h.update(b.array)
   }
   const id=h.digest('hex')
   if(!seen.has(g)){
    seen.set(g,id);added.push(key)
    const b=g.boundingSphere
    run.tiles.push([run.frames.length,key,id,p.count,full,b?[...b.center.toArray(),b.radius]:null])
   }
   assert.equal(seen.get(g),id)
   complete++
   all.push([key,id,g.drawRange.start,g.drawRange.count,full,p.count,o.layers.mask,o.matrixWorld.elements])
   digest.update(JSON.stringify(all.at(-1)))
  }
  const totals={}
  for(const p of channels){
   const w=views[p],a=w.data
   assert(w.cursor<=a.length&&w.cursor/9===(frame.passes[p]?.[0]??0))
   const draws=w.tiles.map(([g,f,k,n])=>{
     if(!map.has(g))return ['other',f,k,n]
     assert(g.attributes.position)
     return [map.get(g),f,k,n,seen.get(g)]
   })
   const actual=draws.filter(d=>d[0]!=='other')
   for(const x of actual)active.push(x[0])
   totals[p]={stream:hash(Buffer.from(a.buffer,0,w.cursor*4)),grass:hash(JSON.stringify(draws)),calls:actual.length,
     triangles:actual.reduce((sum,d)=>sum+d[2]*d[3]/3,0),other:draws.length-actual.length}
   w.tiles.length=0;w.cursor=0
  }
  const handle=()=>{const {day,time,gust,walker}=l.uniforms
   return [day.value,time.value,...gust.value.toArray(),...walker.value.toArray()]}
  if(run.frames.length===0){
   run.shader=hash(JSON.stringify([l.vertexShader,l.fragmentShader,l.side,l.depthWrite,l.depthTest,l.transparent]))
   run.candidate=QA.candidate
  }
  const now=process.memoryUsage()
  frame.surface={center:[Math.floor(cam.position.x/10),Math.floor(cam.position.z/10)],camera:cam.position.toArray(),
    orientation:cam.quaternion.toArray(),projection:hash(JSON.stringify(cam.projectionMatrix.elements)),window:hash(JSON.stringify(window)),
    shaderState:handle(),digest:digest.digest('hex'),bytes,complete,added,active:[...new Set(active)],totals,
    memory:[now.rss,now.heapUsed,now.external,now.arrayBuffers]}
  if(typeof globalThis.__grExtra==='function')frame.extra=globalThis.__grExtra()
  if(frame.profile)frame.profile=frame.profile.filter(([k])=>['fixed','grass','eco','main-matrix','main-project','main-shadow','mirror-matrix'].includes(k))
  if(frame.label.startsWith('to-'))console.log(frame.label,frame.layer,frame.steps,frame.position,
   frame.surface.camera,frame.profile.find(a=>a[0]==='grass'),added.length,frame.surface.active.length)
 }
}
globalThis.__qaObservation=QA
replace("detailed=mode==='profile'","detailed=true")
replace("const marked=observe(source)","run.tiles=[];run.travel=[];run.runner=globalThis.__routeHash;const marked=observe(globalThis.__qaObservation.prepare(source))")
replace('const k=passes[pass]',"globalThis.__qaObservation.submit(pass,g,m,o,group,from,count,instances);const k=passes[pass]")
replace('frames.push(f)','globalThis.__qaObservation.end(run,f,__snap());frames.push(f)')
const i=src.indexOf('async function visit(){'),j=src.indexOf('async function runGame(){')
assert(i>0&&j>i)
src=src.slice(0,i)+`
function point(dx,dy){
 const c=__snap().canvas
 const args=(x,y)=>({pointerType:'mouse',pointerId:7,button:2,buttons:2,clientX:x,clientY:y,preventDefault(){}})
 run.inputs.push(['pointer',dx,dy,frames.at(-1).steps])
 const x=dx<0?920:240,y=dy<0?560:130
 c.onpointerdown(args(x,y))
 try{c.onpointermove(args(x+dx,y+dy))}
 finally{c.onpointerup(args(x+dx,y+dy))}
}
async function go(tag,layer,marker){
 click('map');await clock()
 const dialog=document.querySelector('dialog')
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer===layer)
 assert(tab?.isConnected&&!tab.disabled);run.inputs.push(['layer',layer]);tab.click()
 const c=cpu(),t=performance.now()
 click(marker==='home'?'site-0':'windstars.base.strata.'+marker)
 run.travel.push([tag,r(cpu()-c),r(performance.now()-t)])
 assert(!dialog.open,el('ws-travel-note')?.textContent)
 ts=__snap().last
 const f=await frame('to-'+tag)
 assert.equal(f.layer,layer)
 await frame(tag+'-settle')
 await frame(tag+'-still')
}
async function glance(tag){
 point(270,-225);await frame(tag+'-up')
 point(-540,150);await frame(tag+'-side')
 point(270,75);await frame(tag+'-forward')
}
async function walk(tag){
 key(true)
 try{for(let k=0;k<3;k++)await frame(tag+'-walk')}
 finally{key(false)}
 for(let k=0;k<3;k++)await frame(tag+'-recover')
}
async function itinerary(){
 await walk('birth')
 await go('crystal','L-1','crystal')
 await glance('crystal')
 await walk('crystal')
 await go('shore','L-2','shore')
 await glance('shore')
 await walk('shore')
 await go('pine','L0','pine')
 await go('below','L-1','crystal')
 await go('above','L0','pine')
 await go('mouth','L0','adit')
 await glance('mouth')
 await go('home','L0','home')
 await walk('home')
}
`+src.slice(j)
replace("await route('surface');await visit();await route('cave')",'await itinerary()')
globalThis.__routeHash=hash(src)
const hook=registerHooks({load(url,ctx,next){
 if(url===baseline.href)return {format:'module',source:src,shortCircuit:true}
 return next(url,ctx)
}})
try{await import(baseline)}finally{hook.deregister()}
