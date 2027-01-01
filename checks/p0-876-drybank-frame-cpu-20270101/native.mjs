// Real, pinned DryBank module, in-memory inert DOM and Three r180 CPU submission path. No WebGL.
import {readFileSync as read,writeFileSync as write,realpathSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {loadavg} from 'node:os'
import assert from 'node:assert/strict'
import {profile,observeLists} from './instrument.mjs'
const [stock,root,three,helper,out]=process.argv.slice(2,7).map(x=>resolve(x))
const mode=process.argv[7]??'profile',detailed=mode==='profile'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=JSON.stringify
const envFile=pathToFileURL(join(helper,'env.mjs')),lists=pathToFileURL(join(helper,'lists.mjs'))
const release='0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639'
const md='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
function check(f,h){assert.equal(sha(read(f)),h)}
check(envFile,'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
check(lists,'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
check(join(three,'src/Three.Core.js'),'7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b')
check(join(stock,'play.mjs'),'24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50')
check(join(root,'dom.json'),'8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a')
assert.equal(createRequire(envFile)('@napi-rs/canvas/package.json').version,'0.1.100')
const manifest=await import(pathToFileURL(join(stock,'play.mjs')))
const catalog=manifest.validate()
assert.equal(sha(json(catalog)),md)
const web=realpathSync(join(root,'web'))
assert.equal(web,realpathSync(join(stock,'web')))
const entry=pathToFileURL(join(web,'assets/index-xSwoJ4VJ.js'))
const source=read(entry,'utf8')
assert.equal(sha(source),release)
const {host}=await import(envFile)
const env=host(root),el=env.id
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:q=>({media:q,matches:false,addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
assert.equal(localStorage.length,0)
const stockFetch=fetch
let checks=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  checks++;return new Response(null,{status:204})
 }
 return stockFetch(r,o)
}
const clock=()=>new Promise(done=>setImmediate(done))
const cpu=()=>{const a=process.threadCpuUsage();return(a.user+a.system)/1000}
const r=n=>+n.toFixed(3)
const run={mode,release,manifest:md,node:process.version,frames:[],inputs:[],scene:[],load:loadavg()}
const frames=run.frames
let laps,prevT,prevC,passes={},ts,armed=false
globalThis.__wsLap=id=>{
 if(!laps)return
 const t=performance.now(),c=cpu()
 laps.push([id,r(c-prevC),r(t-prevT)])
 prevT=t;prevC=c
}
function observe(src){
 const edit=(k,v)=>{assert(src.indexOf(k)>0&&src.lastIndexOf(k)===src.indexOf(k),k);src=src.replace(k,()=>v)}
 edit('rw().catch(z6);','globalThis.__boot=rw();')
 edit('function z6(n){','function z6(n){globalThis.failBoot=n;')
 edit('const s=zl("world"),i=new Ka(','const s=zl("world"),i=new globalThis.CPUOnly(')
 edit('function z5(O){try{Ca(O)}','globalThis.__snap=()=>({scene:d,cam:a,details:W,canvas:s,game:P,phys:x,world:A,actor:R,rail:E,quality:h,last:Zt,resolution:c,step:a1});function z5(O){try{Ca(O)}')
 return detailed?profile(src):src
}
const marked=observe(source)
run.observer=sha(marked)
new Function('return true')()
const hook=registerHooks({load(url,ctx,next){
 const mod=next(url,ctx)
 if(url===lists.href&&detailed){
  const s=observeLists(Buffer.from(mod.source).toString())
  run.lists=sha(s)
  return {...mod,source:s}
 }
 if(url===entry.href){
  assert.equal(sha(Buffer.from(mod.source)),release)
  assert(!armed);armed=true
  return {...mod,source:marked}
 }
 return mod
}})
const {setup}=await import(lists)
await setup(three,{begin(){},end(){},draw(pass,c,g,m,o,group,from,count,instances,triangles){
 const k=passes[pass]??=[0,0];k[0]++;k[1]+=triangles
}})
function capture(label,time,thread,profile){
 const {canvas,actor,world,quality,resolution,game,step}=__snap(),a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),v=canvas.__p0SolverRead()
 const yard=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert(quality===2&&resolution===1&&canvas.width===1280&&canvas.height===720&&!el('adaptive').checked)
 assert(g.vehicles===5&&g.lifts===2&&a.bones===65&&a.clips.length===28&&a.courtSkills)
 assert(!a.busy&&game.health===100&&step===1/60&&s.active>0)
 assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!v.bypass&&v.restored===s.steps&&v.steps===s.steps)
 assert(yard&&!yard.routeGrant&&yard.receiver.closed&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.receiver.donorMounted)
 assert.equal(a.renderer.calls,Object.values(passes).reduce((v,k)=>v+k[0],0))
 assert.equal(a.renderer.triangles,Object.values(passes).reduce((v,k)=>v+k[1],0))
 const f={label,ms:r(time),cpu:r(thread),profile,steps:s.steps,position:a.p,anim:a.anim,grounded:a.grounded,layer:world.layer(actor),passes,
  quality,resolution,renderer:a.renderer,colliders:a.colliders,bodies:a.bodies,sealed:s.total,active:s.active,queries:s.queries,
  route:el('route').textContent,vehicles:g.vehicles,lifts:g.lifts,buffers:s.buffers,bones:a.bones,clips:a.clips.length,restored:v.restored}
 frames.push(f)
 passes={}
 return f
}
function click(id){
 const item=el(id);assert(item?.isConnected&&!item.disabled&&typeof item.onclick==='function',id)
 run.inputs.push([id,frames.at(-1)?.steps??0]);item.click()
}
function key(down,code='KeyW'){
 const e={code,key:code.slice(-1).toLowerCase(),repeat:false,preventDefault(){},stopPropagation(){},target:document.body}
 run.inputs.push([code,down,frames.at(-1).steps])
 if(down)onkeydown(e);else onkeyup(e)
}
async function frame(label,dt=50){
 ts+=dt
 const c0=cpu(),t0=performance.now()
 prevC=c0;prevT=t0
 if(detailed)laps=[]
 env.raf(ts)
 const t=performance.now(),c=cpu()
 const prof=laps;laps=undefined
 if(detailed)prof.push(['tail',r(c-prevC),r(t-prevT)])
 await clock()
 return capture(label,t-t0,c-c0,prof)
}
function inspect(name){
 const {scene,details}=__snap()
 const stats={name,total:0,updating:0,world:0,visibleTraversal:0,roots:scene.children.length,sprites:details.length,types:{}}
 scene.traverse(o=>{stats.total++;stats.updating+=+o.matrixAutoUpdate;stats.world+=+o.matrixWorldAutoUpdate
  stats.types[o.type]=(stats.types[o.type]??0)+1})
 scene.traverseVisible(o=>{stats.visibleTraversal++})
 run.scene.push(stats)
}
async function route(prefix){
 for(let j=0;j<4;j++)await frame(prefix+'-warm')
 inspect(prefix)
 for(let j=0;j<8;j++)await frame(prefix+'-idle')
 key(true)
 try{for(let j=0;j<8;j++)await frame(prefix+'-walk')}
 finally{key(false)}
 for(let j=0;j<6;j++)await frame(prefix+'-stop')
 const f=frames.at(-1)
 console.log(prefix,f.steps,f.position,f.anim,f.layer,f.grounded,f.renderer)
}
async function visit(){
 click('map');await clock()
 const dialog=document.querySelector('dialog')
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer==='L-1')
 assert(tab?.isConnected&&!tab.disabled);run.inputs.push(['layer','L-1']);tab.click()
 click('windstars.base.strata.crystal')
 assert(!dialog.open,el('ws-travel-note')?.textContent)
 ts=__snap().last
 const f=await frame('travel')
 assert(f.layer==='L-1')
}
async function runGame(){
 await clock()
 await import(entry.href);assert(armed)
 await __boot;await clock()
 const last=__snap().last
 ts=last+100
 env.raf(ts)
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 hook.deregister()
 const birth=capture('birth',0,0,null)
 assert.equal(birth.steps,6)
 assert.equal(birth.renderer.calls,4755);assert.equal(birth.renderer.triangles,6625766)
 assert(Math.hypot(birth.position[0],birth.position[2]-115)<.1&&birth.layer==='L0')
 console.log('birth',birth.position,birth.renderer)
 click('settings');assert.equal(el('quality').selectedIndex,2)
 if(el('adaptive').checked)el('adaptive').click()
 assert(!el('adaptive').checked);click('close')
 ts=__snap().last
 run.loadReady=loadavg()
 await route('surface');await visit();await route('cave')
 assert.equal(checks,1);assert(!env.errors.length&&!globalThis.failBoot)
 assert.equal(sha(json(manifest.validate())),md)
 run.loadDone=loadavg();run.files=env.loaded.size
 run.memory=process.memoryUsage()
 run.peakKiB=process.resourceUsage().maxRSS
}
try{
 await runGame()
 write(out,json(run)+'\n',{flag:'wx'})
 console.log(mode,'complete',frames.length,run.scene)
 process.exit(0)
}catch(e){
 console.error(e.stack?.split('\n').map(l=>l.slice(0,210)).slice(0,8).join('\n'))
 write(out+'.partial',json(run)+'\n',{flag:'wx'})
 process.exit(1)
}
