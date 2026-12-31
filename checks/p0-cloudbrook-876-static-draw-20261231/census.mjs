// Run the actual compiled boot, input, fixed steps, terrain and scene updates. No display/GPU estimate.
import {readFileSync as read,readdirSync,lstatSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {loadavg} from 'node:os'
const [root,addon,output]=process.argv.slice(2).map(v=>resolve(v))
const cpu=()=>{const u=process.threadCpuUsage();return u.user+u.system},us=()=>performance.now()*1000
const hash=x=>createHash('sha256').update(x).digest('hex'),dig=x=>hash(JSON.stringify(x))
const m=JSON.parse(read(join(root,'trace-build.json')))
const web=join(root,'web')
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const f=join(web,name)
 assert(!lstatSync(f).isSymbolicLink())
 if(!lstatSync(f).isFile())return []
 const buf=read(f)
 return [{name,bytes:buf.length,sha256:hash(buf)}]
})
assert.equal(m.observed,dig(files));assert.equal(files.length,101)
const entry=files.filter(x=>x.name.startsWith('assets/index-')&&x.name.endsWith('.js'))
assert.equal(entry.length,1)
assert.equal(m.mode,'census')
assert.equal(m.observed,'4893abe300d2157ece6ab9c506fa690e65d6c18ef5e46fe80edc5e6bcbe615ac')
assert.equal(m.source,'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3')
assert.equal(m.raw,'df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e')
const prev=pathToFileURL(resolve(process.argv[5]))
const raw=read(prev,'utf8')
assert.equal(hash(raw),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const {host}=await import(prev.href),env=host(root)
// Match the stock launcher's explicit HTTP 204 probe (no installed overlay).
const baseFetch=globalThis.fetch
let probes=0
globalThis.fetch=async(req,opts)=>{
 const url=new URL(typeof req==='string'?req:req.url??req,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++
  return new Response(null,{status:204})
 }
 return baseFetch(req,opts)
}
const tick=()=>new Promise(setImmediate),rn=Math.round

// Spectator only. The census build's optional collectors return objects unchanged.
globalThis.__tag876=globalThis.__hit876=(_f,_k,v)=>v
globalThis.__index876=globalThis.__mask876=()=>{}
globalThis.innerWidth=800;globalThis.innerHeight=400
const mod=resolve(process.argv[6])
assert.equal(hash(read(mod)),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
const {setup}=await import(pathToFileURL(mod))
import {staticGate} from './gate.mjs'
import {witness} from './witness.mjs'
const batch=process.argv[7]==='batch',sampler=process.argv[7]==='witness'?await witness(addon,hash,dig,cpu,us):null
let frame=null,gate,packet,previous,descriptor
const frames=[],items={},changed=new Set()
const observe={
 begin(pass,scene,cam,r){
  sampler?.begin(pass,scene,cam,r,frame)
  if(!frame)return
  if(batch&&pass!=='grade'){
   const stub={getParameter:()=>1024,drawElementsInstanced(){},isContextLost:()=>false}
   const api={renderLists:{get:()=>r.list},xr:{isPresenting:false},getRenderTarget:()=>r.getRenderTarget(),info:r.info,sortObjects:r.sortObjects,
      renderBufferDirect:r.renderBufferDirect.bind(r),getContext:()=>stub}
   gate=staticGate(api,scene,pass==='main'?cam:null,pass==='mirror'?cam:null,r.getRenderTarget(),null,(phase,b,p,q,map)=>{
    assert.equal(phase,pass);assert(!packet)
    packet=q.map(o=>o.id)
    frame.runs.push([phase,b,p,...q.map(o=>map.get(o).slot)])
   })
   if(!gate.known){
     const target=scene.getObjectByName('m02.return.foothill.s43.turnout')
     console.log('unknown',target?.children.length,target?.parent===scene,target?.children[0].geometry.type)
   }
   assert.equal(gate.known,786);assert(gate.enable())
   previous=r.renderBufferDirect;descriptor=Object.getOwnPropertyDescriptor(r,'renderBufferDirect')
   r.renderBufferDirect=api.renderBufferDirect
  }
  frame.cameras[pass]=dig([...cam.matrixWorldInverse.elements,...cam.projectionMatrix.elements])
 },
 draw(pass,cam,g,mat,o,group,start,count,n,tris,T,r){
  if(pass==='replay')return
  if(!frame)return
  const m=pass==='shadow'?(Array.isArray(o.material)?o.material[group.materialIndex]:o.material):mat
  const chain=[];let a=o
  while(a&&!a.isScene){if(a.name)chain.unshift(a.name);a=a.parent}
  if(batch){
   frame.draw.push([pass,o.id,tris,n])
   if(packet){
    assert.equal(n,packet.length);assert.equal(tris,n*12);assert.equal(packet[0],o.id)
    for(const i of packet)frame.expanded.push([pass,i,12,1])
    packet=null
   }else frame.expanded.push([pass,o.id,tris,n])
   return
  }
  const key=o.id,k=dig(o.matrixWorld.elements)
  if(!items[key]){
   const pos=o.matrixWorld.elements.slice(12,15)
   const x={chain,geo:g.id,g:g.type,m:m.id,mname:m.name,type:m.type,kind:o.type,inst:!!o.isInstancedMesh,parent:o.parent?.id,
    pos,local:o.position.toArray(),scale:o.scale.toArray(),cast:o.castShadow,receive:o.receiveShadow,trans:m.transparent,alpha:m.alphaTest,side:m.side,layer:o.layers.mask,z:o.renderOrder,
    mesh:!!o.isMesh,group:!!group,frustum:o.frustumCulled,custom:!!o.customDepthMaterial,identity:k}
   if(chain[0]==="m02.return.foothill.s43.turnout")Object.assign(x,{slot:o.parent.children.indexOf(o),tint:m.color.getHex(),cb:m.onBeforeCompile.toString(),key:m.customProgramCacheKey(),uniforms:m.onBeforeRender.toString(),render:o.onBeforeRender.toString(),after:o.onAfterRender.toString()})
   items[key]=x
  }else if(items[key].identity!==k)changed.add(key)
  frame.draw.push([pass,key,tris,n])
 },
 end(pass,scene,cam,r){
  sampler?.end(pass,scene,cam,r,frame)
  if(!frame)return
  if(batch&&pass!=='grade'){
   assert(!packet);assert(gate.disable())
   if(descriptor)Object.defineProperty(r,'renderBufferDirect',descriptor)
   else delete r.renderBufferDirect
   assert(r.renderBufferDirect===previous)
   frame.gate[pass]=gate.stats();assert(gate.dispose())
  }
  if(pass!=='grade')return
  const {calls,triangles,lines,points}=r.info.render
  assert.equal(frame.draw.length,calls)
  assert.equal(frame.draw.reduce((s,x)=>s+x[2],0),triangles)
  frame.totals={calls,triangles,lines,points}
 }
}
const pins=await setup(addon,observe)
async function run(){
 await import(pathToFileURL(join(web,entry[0].name)).href)
 await globalThis.__boot
 let ts=__snap().last
 env.raf(ts)
 for(let i=0;i<260&&document.body.dataset.ready!=='1';i++){await tick();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const {game,canvas,rail,phys,camera}=__snap()
 env.id('settings').click()
 const high=env.id('quality'),adaptive=env.id('adaptive')
 high.selectedIndex=2;high.onchange(new Event('change'))
 if(adaptive.checked)adaptive.click()
 env.id('close').click()
 const sealed=()=>canvas.__p0SealedRead()
 ts=__snap().last
 assert.equal(sealed().steps,0)
 assert.equal(camera.aspect,2)
 console.log('ready',env.loaded.size)
 function sample(label){
  if(label)frame={label,draw:[],cameras:{},planes:{},proof:[],runs:[],expanded:[],gate:{}}
  const n=sealed().steps
  env.raf(ts=Math.ceil(ts)+100)
  if(globalThis.failBoot)throw globalThis.failBoot
  const t=__snap(),s=sealed(),v=canvas.__p0Guard53()
  assert.equal(s.steps,n+6);assert.equal(t.quality,2);assert.equal(t.step,1/60)
  assert(!adaptive.checked&&t.resolution===1&&s.buffers.every(Boolean)&&s.buffers.length===2&&!s.fallback&&!v.fallbacks&&v.vehicles===5&&v.lifts===2)
  if(frame){
   Object.assign(frame,{n:s.steps,p:game.p.toArray(),ground:phys.grounded,buffers:s.buffers,quality:t.quality,resolution:t.resolution,queries:s.queries})
   console.log(label,frame.n,frame.p,frame.nodes,frame.totals,frame.proof.filter(x=>x.whole).reduce((a,x)=>a+x.tris,0),[...new Set(frame.proof.flatMap(x=>x.why))])
   frames.push(frame);writeFileSync(output+'.part',JSON.stringify({m,pins,probes,frames,items,moved:[...changed]})+'\n');frame=null
  }
 }
 function travel(level,marker){
  env.id('map').click()
  const tab=env.id('layerNav').children.find(v=>v.dataset.layer===level)
  assert(tab);tab.click();env.id('wayFast').click()
  const dest=env.id('windstars.base.strata.'+marker)
  assert(dest&&dest.isConnected&&!dest.disabled)
  dest.click()
  assert(!document.querySelector('dialog').open)
  console.log('travel',marker,game.p.toArray())
 }
 function key(down){globalThis[down?'onkeydown':'onkeyup'](new KeyboardEvent(down?'keydown':'keyup',{code:'KeyW'}))}

 canvas.setPointerCapture=()=>{}
 const turn=(x,dy=0)=>{
  const q={pointerId:27,pointerType:'touch',button:0,clientX:400-x/2,clientY:160}
  canvas.onpointerdown(q);q.clientX+=x;q.clientY+=dy
  canvas.onpointermove(q);canvas.onpointerup(q)
 }
 for(let i=1;i<=10;i++)sample(i===10?'meadow':null)
 for(const [label,dx]of [...(sampler?[['edge',168],['east',162]]:[['east',330]]),['south',310],['west',300],['return',317]]){
  turn(dx);sample(label)
 }
 travel('L-1','crystal')
 for(let i=1;i<=4;i++)sample(i===4?'crystal':null)
 travel('L0','pine')
 for(let i=1;i<=4;i++)sample(i===4?'pine':null)
 assert.equal(probes,1);assert.equal(env.errors.length,0)
 const check=sampler?.finish()
 writeFileSync(output,JSON.stringify({m,pins,probes,frames,items,moved:[...changed],check})+'\n',{flag:'wx'})
}
run().then(()=>process.exit(0),e=>{console.error(String(e.stack||e).split('\n').map(x=>x.slice(0,230)).slice(0,12).join('\n'));process.exit(1)})
