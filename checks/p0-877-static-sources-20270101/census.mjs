// Verified delivery, stock asset loads, Rapier and original main loop. Only WebGL output uses CPU lists.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=x=>createHash('sha256').update(x).digest('hex')
import {loadavg} from 'node:os'
const [root,three,helper,out]=process.argv.slice(2,6).map(x=>resolve(x))
const mode="stock-877",J=JSON.stringify
const pin={observed:'b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1',main:'201178811fd5b4b79c0adefdb4a59d0d1a6900693efd51867e9442381c4f7a5c',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}
const envFile=pathToFileURL(join(helper,'env.mjs')),lists=pathToFileURL(join(helper,'lists.mjs'))
assert.equal(sha(read(envFile)),'9f70e312b833e681e4a7a699cb58ed2420f87554b2246d67e9f26617a2d58fc3')
assert.equal(sha(read(lists)),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
assert.equal(sha(read(join(three,'src/Three.Core.js'))),'7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b')
assert.equal(createRequire(envFile)('@napi-rs/canvas/package.json').version,'0.1.100')
assert.equal(sha(read(join(root,'dom.json'))),pin.dom)
const web=resolve(process.argv[6],'web')
function verifyFileSet(){
 const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
  const path=join(web,name),s=lstatSync(path)
  assert(!s.isSymbolicLink())
  return s.isFile()?[{name,bytes:s.size,sha256:sha(read(path))}]:[]
 })
 assert.equal(files.length,101)
 assert.equal(sha(J(files)),pin.observed)
 return files.find(f=>/^assets\/index-.*\.js$/.test(f.name)).name
}
const entry=pathToFileURL(join(web,verifyFileSet()))
const raw=read(entry,'utf8')
for(const t of ['windstars.base.journal.','m04Windward','m04Roost','m04Aerie','m04Brook','m04Cascade','windstars.mirror-perf.127k.','windstars.u01-g-m02-unified-copy-v2.'])assert(raw.includes(t),t)
const original=pin.main,plan=sha(raw)
assert.equal(plan,original)
const {host}=await import(envFile)
const env=host(root),el=env.id
Object.assign(globalThis,{innerWidth:844,innerHeight:390,devicePixelRatio:1,matchMedia:q=>({media:q,matches:q==="(pointer:coarse)",addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
assert.equal(localStorage.length,0)
const fetchStock=globalThis.fetch
let checks=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  checks++;return new Response(null,{status:204})
 }
 return fetchStock(r,o)
}
const {setup}=await import(lists)
const r=n=>+n.toFixed(3)
const frames=[],actions=[],run={mode,plan,pin,frames,actions,node:process.version}
let ts
const clock=()=>new Promise(done=>setImmediate(done))
// Bind an owner to each newly attached scene root, even when it is anonymous.
// Weak maps only. The original attachment, return value and all visual state survive.
const origin=new WeakMap(),originSizes={}
globalThis.__stamp877=(scene,label,out)=>{
 for(const root of scene.children)if(!origin.has(root)){
  origin.set(root,label)
  originSizes[label]=(originSizes[label]??0)+1
 }
 return out
}
const tagCalls=[["sky","pf(d)"],["terrain","xs(d)"],["peaks","cy(d)"],["eco","dy(d)"],["cover","mf(d)"],["monument","bf(d)"],["bank","Yf(d,Ul)"],["valley","$y(d,x,m.house.scene,m.far.scene,m.scenery.scene,t.data.position)"],["world-props","Qg(l,t,u,e)","l"],["world-road","Am(l,t,u)","l"],["world-inn","e7(l,t,m,x,h.title)","l"],["world-ferry","Cp(l,t,u)","l"],["world-traffic","zp(l,t)","l"],["excavation","fg(l,t)","l"],["galleries","sp(l,t)","l"],["skyways","um(l,t,o)","l"],["caverns","hg(l,t,e)","l"],["terrace","u9(l,t,u,h,r.id)","l"],["timber","e7(l,t,c,h.palette,r.name)","l"],["world-other","new ly(d,x,m.house.scene,m.scenery.scene,l2.regions,t.data,k1,Q)"],["cave-guide","new jp(d,A,x)"],["court","Pp(d,x)"],["scenery","si(d,x,m.scenery.scene)"],["bloom","ap(d)"],["falls","sw(d,x,m.scenery.scene)"],["optics","uf(d,k)"],["expedition","Vy(d,x,m.scenery.scene)"],["reef","Qy(d,x,m.scenery.scene)"],["bake48","hy(d)"],["textures","df(d,m.paint,m.scenery.scene,h)"],["actor","new Ry(d,m.hero,k.sun)"],["effects","new Df(d,x,C,k1,Xf(()=>B.checked&&!B.disabled))"]]
const meta={},records={},geoMap=new WeakMap(),cameras={},matMap=new WeakMap(),worldMap=new Map(),identity=new WeakMap()
let passes={},stage,loaded=false,next=0,ts0=0
const key=x=>x?(identity.has(x)?identity.get(x):(identity.set(x,++next),next)):0
function meshKey(g){
 if(geoMap.has(g))return geoMap.get(g)
 let data=createHash("sha256")
 for(const [n,a]of [['#',g.index],...Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b))]){
  if(!a)continue
  if(a.isInterleavedBufferAttribute || !ArrayBuffer.isView(a.array))return 'ref-'+key(g)
  data.update(J([n,a.itemSize,a.count,a.normalized,a.array.constructor.name,a.gpuType]))
  data.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))
 }
 data.update(J([g.drawRange,g.groups,g.morphTargetsRelative]))
 let h=data.digest('hex');geoMap.set(g,h);return h
}
function props(o,src){
 if(meta[o.id])return meta[o.id]
 let item=o,root=o,dynamic=false,lod=false,branch=0,hooks=false,parent=o.parent
 const path=[],tags=[]
 while(item&&!item.isScene){
  root=item;path.unshift(item.name||item.type)
  dynamic ||= !!item.userData?.dynamic
  lod ||= !!item.isLOD
  if(!branch&&item.isGroup)branch=key(item)
  if(item.userData)tags.push(...Object.keys(item.userData))
  item=item.parent
 }
 const plain=o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.isBatchedMesh&&!o.geometry.isInstancedBufferGeometry
 const multiple=Array.isArray(o.material)
 const g=o.geometry
 const special=!!(o.morphTargetInfluences||o.customDepthMaterial||o.customDistanceMaterial||Object.keys(g?.morphAttributes||{}).length)
 const hook=['onBeforeRender','onAfterRender','onBeforeShadow','onAfterShadow'].some(n=>Object.hasOwn(o,n))
 const axes=o.matrixWorld.elements
 const topology=plain&&!special?meshKey(g):'ref-'+key(g)
 let form=o.isInstancedMesh||g?.isInstancedBufferGeometry?'instance':o.isSkinnedMesh?'skinned':o.isSprite?'sprite':plain?'mesh':o.type
 return meta[o.id]={id:o.id,root:key(root),name:root.name,path,tags:tags.join(','),owner:origin.get(root)||'late',parent:key(parent),branch,form,
  source:key(o.material),type:g?.type,identity:key(g),topology,multiple,lod,dynamic,special,hook,cast:o.castShadow,receive:o.receiveShadow,order:o.renderOrder,
  layers:o.layers.mask,cull:o.frustumCulled,hand:Math.sign(o.matrixWorld.determinant()),pos:axes.slice(12,15),visible:!!o.visible}
}
function flags(m){
 return [m.type,m.side,m.transparent,!!m.alphaTest,m.alphaHash,m.depthTest,m.depthWrite,m.blending,!!m.stencilWrite,!!m.polygonOffset,!!m.wireframe,
          !!m.map,!!m.vertexColors,m.color?.getHex?.(),m.opacity,m.version,m.name,m.flatShading,!!m.isShaderMaterial,!!m.isRawShaderMaterial]
}
function material(m){
 if(!matMap.has(m))matMap.set(m,new Map())
 const group=matMap.get(m),state=J(flags(m))
 if(!group.has(state))group.set(state,[key(m),group.size+1,JSON.parse(state)])
 return group.get(state)
}
const take=new Set(['surface','pre-W','surface-run','map-edge','cave-land','cave-run','cave-stop'])
const samples={}
function token(w){
 if(!worldMap.has(w))worldMap.set(w,worldMap.size+1)
 return worldMap.get(w)
}
let activePass=''
const pins=await setup(three,{
 begin(pass,scene,cam){
  activePass=pass
  if(!take.has(stage)||pass==='grade')return
  const byStage=samples[stage]??={}
  const byPass=byStage[pass]??={}
  byPass.pos=cam.matrixWorld.elements.slice(12,15)
  byPass.projection=cam.projectionMatrix.elements.slice()
  byPass.view=cam.matrixWorldInverse.elements.slice()
 },
 end(){},
 draw(pass,c,g,m,o,group,from,count,instances,triangles,T,renderer){
  const k=passes[pass]??=[0,0,0];k[0]++;k[1]+=triangles
  if(m.name==='valley-floor')k[2]++
  if(!take.has(stage))return
  const src=Array.isArray(o.material)?o.material[group?.materialIndex||0]:o.material
  const d=props(o,src)
  const gs=observeMaterial(src),sent=observeMaterial(m),axes=o.matrixWorld.elements
  const pos=token(J(axes))
  const rec=records[stage]??=[]
  const changed=axes[12]!==d.pos[0]||axes[13]!==d.pos[1]||axes[14]!==d.pos[2]
  const capture=cameras[stage]??={}
  if(!capture[pass]){
   const matrix=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
   const frustum=new T.Frustum().setFromProjectionMatrix(matrix,T.WebGLCoordinateSystem,c.reversedDepth)
   capture[pass]={planes:frustum.planes.map(p=>[...p.normal.toArray(),p.constant]),layer:c.layers.mask,from:activePass}
  }
  rec.push([pass,o.id,gs[0],gs[1],sent[0],sent[1],key(g),group?.materialIndex??-1,from,count,instances,triangles,pos,changed?1:0])
 }
})
let mats={}
const materialOriginal=material
function observeMaterial(m){
 const q=materialOriginal(m);mats[q[0]+'.'+q[1]]=q[2];return q
}
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'cw().catch(z6);','globalThis.__boot=cw();')
observed=patch(observed,'function z6(n){','function z6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new Xa(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function z5(O){try{Sa(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,scene:d,Rap:ln,actor:T,rail:E,quality:h,last:Zt,resolution:c,step:a1,landAt:Vf,block:Of});function z5(O){try{Sa(O)}')
for(const [tag,expr,scene='d']of tagCalls)observed=patch(observed,expr,'__stamp877('+scene+',"'+tag+'",'+expr+')')
for(const [from,to]of [
 ['A.cavern.artsReady,','A.cavern.artsReady,__stamp877(d,"async-art"),'],
 [';const D=Ah(d,m.scenery.scene',';__stamp877(d,"m04-mine");const D=Ah(d,m.scenery.scene'],
 ['W=[];d.updateMatrixWorld(!0)','W=[];__stamp877(d,"m04-eco");d.updateMatrixWorld(!0)'],
 ['const H=vm(A,t.data,T)','__stamp877(d,"rail");const H=vm(A,t.data,T)'],
 ['s.dataset),J=fh(','s.dataset),__rk=__stamp877(d,"ridge"),J=fh('],
 ['const{open:K,found:ll}=D7(t.data)','__stamp877(d,"weather");const{open:K,found:ll}=D7(t.data)'],
 ['.mountSettlement(d,x,A,!0,{lod:q,player:T}),t.data','.mountSettlement(d,x,A,!0,{lod:q,player:T}),__stamp877(d,"settlement"),t.data']
])observed=patch(observed,from,to)
run.hooked=sha(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),original)
 assert(!loaded);loaded=true
 return {...got,source:observed}
}})
function raf(at){
 env.raf(at)
 if(globalThis.failBoot)throw globalThis.failBoot
}
function capture(stage){
 const st=__snap(),{canvas,phys,rail,game,world}=st,a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),yard=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert(st.quality===2&&st.resolution===1&&canvas.width===844&&canvas.height===390)
 assert(g.vehicles===5&&g.lifts===2&&a.bones===65&&a.clips.length===28&&a.courtSkills)
 assert(!rail.mounted()&&!a.busy&&game.health===100&&st.step===1/60)
 if(s.fallback||sol.bypass)run.unexpected={stage,fallback:s.fallback,bypass:sol.bypass}
 assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!sol.bypass&&sol.restored===s.steps&&sol.steps===s.steps,JSON.stringify(sol))
 assert(yard&&!yard.routeGrant&&yard.receiver.closed&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.receiver.donorMounted)
 assert(phys.capsule.isEnabled()&&s.active>0)
 assert.equal(a.renderer.calls,Object.values(passes).reduce((v,k)=>v+k[0],0))
 assert.equal(a.renderer.triangles,Object.values(passes).reduce((v,k)=>v+k[1],0))
 const f={stage,steps:s.steps,restored:sol.restored,layer:world.layer(game.p),p:game.p.toArray(),grounded:a.grounded,anim:a.anim,
  quality:st.quality,resolution:st.resolution,size:[canvas.width,canvas.height],renderer:a.renderer,passes,
  colliders:a.colliders,bodies:a.bodies,sealed:s.total,active:s.active,queries:s.queries,vehicles:g.vehicles,lifts:g.lifts,
  buffers:s.buffers,bones:a.bones,clips:a.clips.length,closed:true,authority:false}
 f.masked=sol.masked;f.between=a.colliders-s.total+s.active-5
 f.solver=f.between-sol.masked;f.activated=sol.activated
 f.localState=canvas.__p0LocalRead?.()?.fallback
 f.rail=[yard.routeGrant,!!yard.receiver.closed,!!yard.receiver.bufferSolid,!!yard.receiver.bufferEnabled,!!yard.receiver.authority,!!yard.receiver.donorMounted]
 f.fullIndexes=s.fullIndexes;f.local=canvas.__p0LocalRead?.()?.local
 f.window=sol

 frames.push(f);passes={}
 console.log(mode,stage,f.steps,f.layer,f.p.map(r),f.grounded,a.renderer.calls)
 return f
}
function click(id){
 const x=el(id)
 assert(x?.isConnected&&!x.disabled&&typeof x.onclick==='function',id)
 actions.push([id,frames.at(-1).steps])
 x.click()
}
async function frame(k){stage=k;raf(ts+=100);await clock();return capture(k)}
async function walk(name){
 const at=frames.at(-1).p
 actions.push(['down','KeyW',frames.at(-1).steps])
 globalThis.onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}))
 try{await frame(name+'-start');await frame(name+'-run')}
 finally{globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}));actions.push(['up','KeyW',frames.at(-1).steps])}
 await frame(name+'-brake')
 await frame(name+'-stand')
 const stop=await frame(name+'-stop')
 assert.equal(stop.anim,'idle');assert(stop.grounded&&at[2]-stop.p[2]>.6)
}
async function launch(){
 const start=performance.now(),base=process.threadCpuUsage()
 await clock()
 await import(entry.href);await globalThis.__boot;await clock()
 stage='birth'
 ts=__snap().last+100;raf(ts)
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 hook.deregister()
 const t=process.threadCpuUsage(base)
 run.boot=[r(performance.now()-start),(t.user+t.system)/1000]
 const birth=capture('birth')
 assert(Math.hypot(birth.p[0],birth.p[2]-115)<.1&&birth.layer==='L0'&&birth.steps===6)
 click('settings');assert.equal(el('quality').selectedIndex,2)
 if(el('adaptive').checked)el('adaptive').click()
 assert(!el('adaptive').checked);click('close')
 ts=__snap().last
 for(let i=2;i<=7;i++)await frame('boot-'+i)
 await frame('surface')
 await frame('pre-W')
 await walk('surface')
 const last=await frame('map-edge');assert(last.steps===90)
 click('map');await clock()
 const dialog=document.querySelector('dialog')
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer==='L-1')
 assert(tab?.isConnected&&!tab.disabled);actions.push(['layer','L-1']);tab.click()
 click('windstars.base.strata.crystal')
 assert(!dialog.open)
 ts=__snap().last
 const arrival=await frame('cave-land')
 assert(arrival.steps===97&&arrival.layer==='L-1')
 await walk('cave')
 assert(!env.errors.length&&!globalThis.failBoot)
 assert.equal(checks,1);run.webAfter=verifyFileSet()
 run.peakKiB=process.resourceUsage().maxRSS;run.memory=process.memoryUsage()
 Object.assign(run,{originSizes,pins,meta,records,mats,cameras,samples,viewport:[844,390,1],quality:2,adaptive:!!el('adaptive').checked})
 write(join(out,'raw.json'),J(run)+'\n',{flag:'wx'})
 console.log('end',frames.length,frames.at(-1).steps,Object.keys(meta).length,run.peakKiB)
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
