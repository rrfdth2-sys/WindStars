import {readFileSync as read,readdirSync,lstatSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [root,base,output]=process.argv.slice(2).map(v=>resolve(v))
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
assert.equal(m.mode,'A')
assert.equal(m.observed,'5055e74ea78f129e946b54dcc93e9797da2fb3b73e19ca0e2a70e1e6beb8afca')
assert.equal(m.source,'3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024')
assert.equal(m.raw,'029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917')
const prev=new URL('../p0-mobile-present-20261230/env.mjs',import.meta.url)
const raw=read(prev,'utf8')
assert.equal(hash(raw),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const {host}=await import(prev.href),env=host(root)
const tick=()=>new Promise(setImmediate),rn=Math.round
import {evidence} from './bound.mjs'
import {setup} from './lists.mjs'
globalThis.innerWidth=800;globalThis.innerHeight=400
for(const key of ['__mark','__cause','__rebuild','__timer','__new','__deck'])globalThis[key]=()=>{}
let frame=null
const frames=[],log=[]
const observe={
 begin(pass,scene,cam,r){
  if(!frame)return
  frame.cameras[pass]=[...cam.position.toArray(),...cam.quaternion.toArray(),cam.fov,cam.aspect,cam.near,cam.far]
  frame.count=0;scene.traverse(()=>frame.count++)
  if(pass!=='grade')frame.nodes=frame.count
 },
 draw(pass,cam,g,mat,o,group,start,count,n,tris,T,r){
  if(!frame)return
  if(pass==='shadow'&&!frame.cameras.shadow)frame.cameras.shadow=[...cam.position.toArray(),...cam.quaternion.toArray(),cam.left,cam.right,cam.near,cam.far]
  const m=pass==='shadow'?(Array.isArray(o.material)?o.material[group.materialIndex]:o.material):mat
  const chain=[];let a=o
  while(a&&!a.isScene){if(a.name)chain.unshift(a.name);a=a.parent}
  evidence(r,frame,pass,cam,g,m,o,start,count,n,tris,T)
  frame.draw.push([pass,o.id,chain,o.type,g.id,g.type,m.id,m.name,m.type,m.transparent,mat.side,start,count,n,tris,o.castShadow,o.receiveShadow,!!o.isInstancedMesh,o.frustumCulled])
 },
 end(pass,scene,cam,r){
  if(pass!=='grade')return
  const {calls,triangles,lines,points}=r.info.render
  log.push({calls,triangles,lines,points})
  if(!frame)return
  assert.equal(frame.draw.length,calls)
  assert.equal(frame.draw.reduce((s,x)=>s+x[14],0),triangles)
  frame.totals={calls,triangles,lines,points}
 }
}
const pins=await setup(base,observe)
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
 console.log('ready',log.length,env.loaded.size)
 function sample(label){
  if(label)frame={label,draw:[],cameras:{},planes:{},proof:[]}
  const n=sealed().steps
  env.raf(ts+=100)
  if(globalThis.failBoot)throw globalThis.failBoot
  const t=__snap(),s=sealed(),v=canvas.__p0Guard53()
  assert.equal(s.steps,n+6);assert.equal(t.quality,2);assert.equal(t.step,1/60)
  assert(!adaptive.checked&&t.resolution===1&&s.buffers.every(Boolean)&&s.buffers.length===2&&!s.fallback&&!v.fallbacks&&v.vehicles===5&&v.lifts===2)
  if(frame){
   Object.assign(frame,{n:s.steps,p:game.p.toArray(),ground:phys.grounded,buffers:s.buffers,quality:t.quality,resolution:t.resolution,queries:s.queries})
   console.log(label,frame.n,frame.p,frame.nodes,frame.totals,frame.proof.filter(x=>x.whole).reduce((a,x)=>a+x.tris,0),[...new Set(frame.proof.flatMap(x=>x.why))])
   frames.push(frame);writeFileSync(output+'.partial',JSON.stringify(frame)+'\n',{flag:'a'});frame=null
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
 for(let i=1;i<=11;i++)sample(i>=9?'meadow'+i*6:null)
 key(true)
 for(let i=1;i<=6;i++)sample(i===3||i===6?'walk'+i:null)
 key(false);sample()
 travel('L-1','crystal')
 for(let i=1;i<=4;i++)sample(i===4?'crystal':null)
 assert(game.p.y<0&&phys.grounded)
 key(true)
 for(let i=1;i<=4;i++)sample(i===4?'crystalWalk':null)
 key(false);sample();sample()
 travel('L-2','shore')
 for(let i=1;i<=4;i++)sample(i===4?'shore':null)
 assert(game.p.y<-20&&phys.grounded)
 travel('L0','pine')
 for(let i=1;i<=4;i++)sample(i===4?'pine':null)
 assert(game.p.y>0&&phys.grounded)
 assert.deepEqual(env.errors,['__windstars_installed_build.json'])
 writeFileSync(output,JSON.stringify({m,pins,log,frames})+'\n',{flag:'wx'})
}
run().then(()=>process.exit(0),e=>{console.error(String(e.stack||e).split('\n').map(x=>x.slice(0,230)).slice(0,12).join('\n'));process.exit(1)})
