// Reuse the tested native B2 host with no changes to gameplay.
// Original production Web module on the pinned CPU Three list / DOM host.
// Actual menu callbacks, keyboard and pose observation. No renderer or browser timing claims.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as append} from 'node:fs'
import {resolve,join} from 'node:path'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex'), J=JSON.stringify
const [root,three,helper,out,app]=process.argv.slice(2,7).map(x=>resolve(x))
const mode=process.argv[7]
assert(['collect','restart','more'].includes(mode))
const old=false
const pin=JSON.parse(read(join(root,'pin.json')))
const entry=pathToFileURL(join(app,'web',pin.index))
const raw=read(entry,'utf8')
assert.equal(sha(raw),pin.indexSHA)
assert.equal(sha(read(join(root,'dom.json'))),pin.dom)
assert.equal(sha(read(join(helper,'env.mjs'))),pin.env)
assert.equal(sha(read(join(helper,'lists.mjs'))),pin.lists)
assert(raw.includes('windstars.base.journal.')===!old)
for(const t of ['m04Windward','m04Roost','m04Aerie','m04Brook','m04Cascade','windstars.mirror-perf.127k.','windstars.u01-g-m02-unified-copy-v2.'])assert(raw.includes(t),t)
const storage=globalThis.localStorage
const {host}=await import(pathToFileURL(join(helper,'env.mjs')))
const env=host(root),el=env.id
assert(storage===globalThis.localStorage)
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:q=>({media:q,matches:false,addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
const {setup}=await import(pathToFileURL(join(helper,'lists.mjs')))
await setup(three,{begin(){},end(){},draw(){}})
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)}
const renderer=old?'Ka':'Xa'
let observed=once(raw,'new '+renderer+'({canvas:s,antialias:!matchMedia','new globalThis.CPUOnly({canvas:s,antialias:!matchMedia')
observed=once(observed,'cw().catch(z6);','globalThis.__ready=cw();globalThis.__ready.catch(z6);')
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),pin.indexSHA)
 return {...got,source:observed}
}})
const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const navigation='windstars.u01-g-copy-v2.wayfinding.1'
const slot=prefix+'windstars.save.2',mirror=prefix+'wind-stars-v1'
let n=0,ts,frameCount=0
write(out,'',{flag:'wx',mode:0o600})
function log(event,data={}){append(out,J({event,n,...data})+'\n')}
function view(){
 const keys=Array.from({length:storage.length},(_,i)=>storage.key(i)).sort()
 const raw=storage.getItem(slot),m=storage.getItem(mirror)
 if(!raw)return {keys}
 const d=JSON.parse(raw)
 const {stars,quests,items,unlocked,visits}=d
 assert(d.worldId==='windstars'&&d.saveSchemaVersion===2)
 return {keys,navigation:storage.getItem(navigation)&&sha(storage.getItem(navigation)),bytes:Buffer.byteLength(raw),sha:sha(raw),mirror:m&&sha(m),stars,quests,items,unlocked,visits,region:d.position?.region,xyz:d.position?.xyz,layer:d.position?.layer,quality:d.prefs.quality}
}
const tick=()=>new Promise(r=>setImmediate(r))
const dialog=()=>document.querySelector('dialog')
const xy=()=>el('world').c03ReadOnly.p
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const route=()=>el('route').textContent
async function frame(label){
 env.raf(ts+=100)
 await tick()
 if(document.body.dataset.ready!=='1'){
  for(let t=0;t<400&&document.body.dataset.ready!=='1';t++)await tick()
  assert.equal(document.body.dataset.ready,'1',el('loading')?.textContent)
 }
 const canvas=el('world'),hero=canvas.c03ReadOnly,g=canvas.__p0Guard53(),s=canvas.__p0SealedRead(),sol=canvas.__p0SolverRead()
 const yard=JSON.parse(canvas.dataset.m02UnifiedYard)
 n=s.steps
 const f={label,p:hero.p,ground:hero.grounded,anim:hero.anim,hint:route(),steps:s.steps,restored:sol.restored,bypass:sol.bypass,fallback:s.fallback,buffers:s.buffers,locked:yard.receiver.closed&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.routeGrant,vehicles:g.vehicles,lifts:g.lifts,q:el('quality').selectedIndex,bones:hero.bones,clips:hero.clips.length,busy:hero.busy,colliders:hero.colliders}
 Object.assign(f,{level:el('en').textContent.split(' ')[0],toast:el('toast').style.opacity==='1'?el('toast').textContent:'',wing:+parseFloat(el('wings').style.width).toFixed(3),hp:el('hp').style.width,run:el('run').textContent,count:el('count').textContent,adaptive:el('adaptive').checked,capsule:canvas.dataset.m02AvatarCollider,active:s.active,owned:g.owned})
 log('sample',f);frameCount++
 assert(f.hp==='100%'&&!f.adaptive&&f.capsule==='true'&&f.owned===7784)
 last=f
 assert(f.bones===65&&f.clips===28&&f.q===2&&!f.busy&&f.locked&&f.vehicles===5&&f.lifts===2)
 assert(!f.bypass&&!f.fallback&&sol.steps===s.steps&&f.steps===f.restored&&s.buffers.length===2&&s.buffers.every(Boolean))
 return f
}
function click(e,why){
 const b=typeof e==='string'?el(e):e
 assert(b?.isConnected&&!b.disabled&&!b.hidden&&typeof b.onclick==='function',String(why||e))
 log('button',{control:why||e,text:b.textContent.slice(0,68)})
 b.click()
}
function key(code,down){
 assert(!dialog().open)
 const kind=down?'keydown':'keyup'
 const e=new KeyboardEvent(kind,{code})
 log(kind,{code,trusted:e.isTrusted})
 globalThis['on'+kind](e)
}

import {createInterface} from 'node:readline'
let last
const entries={
 cascade:['L-2','windstars.base.network.cascade','m04Cascade','沿北壁寻露','结束寻露指引','再访双檐'],
 aerie:['L+2','windstars.base.network.constellation-1','m04Aerie','看金隼穿环','结束观隼指引','重访云环'],
 roost:['L0','windstars.base.network.fern-mouth','m04Roost','沿林径看双鸮','结束观鸮指引','再看林鸮'],
 brook:['L0','windstars.base.network.jade-entrance','m04Brook','去溪边观鹿','结束观鹿指引','重访芦汀'],
 forest:['L0','site-4'], meadow:['L0','site-0'], hill:['L+1','site-3','m04Windward']
}
const line=q=>console.log(typeof q==='string'?q:J(q))
const own=k=>Object.hasOwn(entries,k)
const readout=()=>({n,p:last.p.map(v=>+v.toFixed(3)),g:last.ground,h:last.hint,t:last.toast,a:last.anim,layer:last.level,wing:last.wing,r:last.run,hp:last.hp,dialog:dialog().open})
function mark(name){
 const v=view()
 log('slot',{name,storage:v})
 line({name,sha:v.sha.slice(0,10),visits:v.visits,stars:v.stars,items:v.items,unlocked:v.unlocked})
}
async function run(count,label){
 assert(count>0&&count<=170&&Number.isInteger(count))
 for(let j=0;j<count;j++)await frame(label)
}
const active=new Set()
function keyboard(name,yes){
 let button={W:'KeyW',A:'KeyA',S:'KeyS',D:'KeyD',R:'KeyR',rise:'Space',down:'ShiftLeft',slow:'ControlLeft'}[name]
 assert(button&&active.has(name)!==yes,name)
 key(button,yes);if(yes)active.add(name);else active.delete(name)
}
const release=()=>{for(const k of [...active])keyboard(k,false)}
async function leg(kind,keyName,ax,limit,max){
 assert(['W','A','S','D'].includes(keyName)&&['x','y','z'].includes(ax))
 assert(max>0&&max<=180&&Number.isInteger(max)&&Number.isFinite(limit))
 const input=kind==='walk',axis='xyz'.indexOf(ax),direction=Math.sign(limit-last.p[axis])
 assert(direction)
 let start=last.p,previous=start,sum=0,air=0
 async function step(label){
  const s=await frame(label)
  let d=distance(s.p,previous)
  assert(d<=2.12)
  if(!s.ground)air++
  sum+=d;previous=s.p
 }
 const at=()=>direction*(last.p[axis]-limit)>=0
 keyboard(keyName,true)
 try{for(let i=0;i<max&&!at();i++)await step(kind+keyName)}
 finally{keyboard(keyName,false)}
 const reached=at(),stop=n
 if(input)for(let i=0;i<5;i++)await step('settle')
 const receipt={kind,keyName,ax,limit,max,start,end:last.p,stop,sum,air,reached}
 line(receipt);log('leg',receipt)
}
function drag(dx,dy){
 assert(Number.isInteger(dx)&&Number.isInteger(dy)&&Math.abs(dx)<=640&&Math.abs(dy)<=230&&!dialog().open)
 const c=el('world'),start=dx<0?748:77
 const f=(type,x,y)=>{
  const e=new Event(type,{cancelable:true})
  Object.assign(e,{pointerType:'touch',pointerId:35,clientX:x,clientY:y})
  log('pointer',{type,x,y,trusted:e.isTrusted})
  c['on'+type](e)
 }
 const y=dy<0?300:64
 f('pointerdown',start,y)
 const length=Math.max(1,Math.ceil(Math.hypot(dx,dy)/55))
 for(let i=1;i<=length;i++)f('pointermove',start+i*dx/length,y+i*dy/length)
 f('pointerup',start+dx,y+dy)
}
function openMap(){
 assert(!active.size&&!dialog().open);click('map')
 assert(dialog().open&&el('title').textContent.startsWith('自由传送'))
}
function tab(layer){
 const button=el('layerNav').children.find(x=>x.dataset.layer===layer)
 click(button,layer)
}
async function command(input){
 const [op,a,b,c,d]=input.split(' ')
 if(op==='wait')await run(+a,'stand')
 else if(op==='until'){
  assert(a&&Number.isInteger(+b)&& +b>0&&+b<=130)
  const test=()=>last.hint.includes(a)||last.toast.includes(a)
  for(let i=0;i<+b&&!test();i++)await frame('look')
  log('observed',{expected:a,seen:test(),hint:last.hint,toast:last.toast})
  line({expected:a,seen:test()})
 }
 else if(op==='key')keyboard(a,b==='on')
 else if(op==='wing'){keyboard('R',true);keyboard('R',false);await frame('R')}
 else if(op==='release')release()
 else if(op==='walk'||op==='cross')await leg(op,a,b,+c,+d)
 else if(op==='drag')drag(+a,+b)
 else if(op==='map'){
  assert(own(a));const [layer,id]=entries[a];openMap();tab(layer)
  const candidates=el('destinations').children.filter(z=>!z.disabled&&z.id)
  log('map',{layer,id,options:candidates.map(x=>x.id)})
  const target=candidates.find(x=>x.id===id)
  if(!target){line(candidates.map(x=>[x.id,x.textContent.slice(0,21)]));click('close');return}
  click(target,id)
  if(dialog().open){let issue=el('ws-travel-note')?.textContent;log('rejected',{issue});line({issue});click('close');return}
  await run(6,'arrival');mark('arrive-'+a)
 }
 else if(op==='guide'){
  assert(own(a))
  const data=entries[a];openMap();click('wayNavigate')
  const panel=el('wayList').children.find(e=>e.dataset[data[2]])
  if(!panel?.open){log('unavailable',{key:a});line('not offered: '+a);click('close');return}
  assert(panel.isConnected)
  const buttons=panel.querySelectorAll('button')
  const choice={start:data[3],cancel:data[4],again:data[5],wrong:'转向岛上的亭子',correct:'转向外侧云海'}[b]
  const offer={key:a,heading:panel.querySelector('summary').textContent,buttons:buttons.map(e=>e.textContent.slice(0,54)),request:b}
  line(offer);log('panel',offer)
  const picked=choice&&buttons.find(t=>t.textContent.includes(choice))
  if(b!=='read'&&!picked){log('unavailableChoice',{key:a,requested:b});line('option missing')}
  if(picked)click(picked,choice)
  else click('close')
  assert(!dialog().open)
  await frame('guide-'+b)
 }
 else if(op==='card'){
  openMap();tab('L0')
  const card=el('trailCard')
  assert(card.isConnected)
  line(card.textContent);log('card',{text:card.textContent,count:el('count').textContent})
  click('close')
 }
 else if(op==='mark')mark(a)
 else if(op==='finish'){
  assert(!dialog().open&&!active.size&&last.ground&&!last.busy&&last.run==='奔跑')
  dispatchEvent(new Event('pagehide'));await tick()
  assert.equal(env.errors.length,0)
  const storage=view()
  assert.deepEqual(storage.keys,[navigation,slot,mirror].sort())
  log('exit',{mode,frameCount,storage})
  line({end:n,sha:storage.sha,visits:storage.visits})
  process.exit(0)
 }
 else throw Error('unrecognized test action')
}
async function play(){
 const start=view()
 log('startup',{mode,pin,entryObserved:sha(observed),storage:start})
 assert.deepEqual(start,JSON.parse(read(join(root,'prior.json'))))
 assert(start.visits.includes('windstars.base.journal.windward'))
 await import(entry.href)
 await globalThis.__ready
 hook.deregister()
 ts=performance.now()
 await run(3,'spawn')
 assert.deepEqual(view().visits,start.visits)
 line(readout())
 mark('boot')
 const rd=createInterface({input:process.stdin,crlfDelay:Infinity,terminal:false})
 line('READY')
 for await(const batch of rd){
  for(const input of batch.split('|').map(q=>q.trim()).filter(Boolean)){
   log('command',{input})
   await command(input)
  }
  line(readout());line('READY')
 }
 throw Error('missing finish')
}
try{await play()}catch(e){
 try{release()}catch{}
 const reason=String(e).split('\n')[0].slice(0,125)
 log('failure',{reason,call:String(e.stack).match(/four\.mjs:\d+:\d+/)?.[0]})
 console.error(e);process.exit(2)
}
