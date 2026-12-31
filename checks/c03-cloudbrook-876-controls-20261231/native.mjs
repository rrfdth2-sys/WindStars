// CloudBrook 876 unmodified game logic. Drive only the stock DOM handlers, never scene state.
import {readFileSync as read,writeFileSync as write,appendFileSync as append,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const route=process.argv[5]??'edge'
assert(['edge','clear','switch'].includes(route))
const [root,environment,out]=process.argv.slice(2).map(k=>resolve(k))
const digest=b=>createHash('sha256').update(b).digest('hex'),J=JSON.stringify,round=n=>Math.round(n*1e5)/1e5
const web=join(root,'web'),m=JSON.parse(read(join(root,'trace-build.json')))
assert.equal(m.mode,'stock');assert.equal(m.source,'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3')
assert.equal(m.raw,'df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e')
assert.equal(m.observed,'6bf56cd26161375d8fbbfcbf34aab4aa3840d99fbbf3ca4c554be9e2f20e3004')
assert.equal(digest(read(join(root,'dom.json'))),'4b972c80a74457a3d6d01ea0dd9009a2aab235ae5c06b1e3b87b3c6ca739d4ae')
assert.equal(digest(read(environment)),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const path=join(web,name),s=lstatSync(path)
 assert(!s.isSymbolicLink())
 return s.isFile()?[{name,bytes:s.size,sha256:digest(read(path))}]:[]
})
assert.equal(digest(J(files)),m.observed)
const launch=files.filter(f=>/^assets\/index-.*\.js$/.test(f.name))
assert.equal(files.length,101);assert.equal(launch.length,1)
const {host}=await import(pathToFileURL(environment)),env=host(root),el=env.id
const originalFetch=globalThis.fetch
let probes=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++;return new Response(null,{status:204})
 }
 return originalFetch(r,o)
}
// Extend the lightweight host's no-op DOM capture API only. The test input is synthetic and untrusted.
const held=new Map(),caps=new Map(),track=[],events=[],marks=[]
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
ui.setPointerCapture=function(id){assert(held.has(id));caps.set(id,this)}
ui.hasPointerCapture=function(id){return caps.get(id)===this}
ui.releasePointerCapture=function(id){if(this.hasPointerCapture(id))caps.delete(id)}
const file=join(out,'raw.jsonl')
write(file,'',{flag:'wx'})
const put=r=>append(file,J(r)+'\n')
const tick=()=>new Promise(r=>setImmediate(r))
const cols='step anim pose action age left grounded x y z vx vy vz hold charge combo queue stamina hp sword q cooldown clip busy mounted buffers active registered support enabled queryTotal yaw modelYaw air'.split(' ')
let last,stage='boot',active,pid=31,phase='start',t0=performance.now()
async function run(){
 await import(pathToFileURL(join(web,launch[0].name)))
 await globalThis.__boot
 let ts=__snap().last
 env.raf(ts)
 for(let i=0;i<340&&document.body.dataset.ready!=='1';i++){await tick();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const {game,canvas,rail,hero,phys}=__snap(),seal=()=>canvas.__p0SealedRead()
 const guard=canvas.__p0Guard53(),q=canvas.c03ReadOnly,dialog=document.querySelector('dialog')
 const stock={source:m.source,manifest:m.raw,qa:m.observed,host:digest(read(environment)),actor:q.actor,bones:q.bones,clips:q.clips,tail:q.tail,spawn:q.p,vehicles:guard.vehicles,lifts:guard.lifts}
 assert(guard.vehicles===5&&guard.lifts===2&&q.bones===65&&q.clips.length===28&&q.courtSkills)
 assert.equal(__snap().step,1/60);assert(!globalThis.__wsF)
 assert(Math.hypot(q.p[0],q.p[2]-115)<.1)
 const bones=hero.actor.getObjectByName('Liora').skeleton.bones
 assert.equal(bones.length,65)
 const boneDigest=createHash('sha256')
 el('settings').click()
 const high=el('quality'),adaptive=el('adaptive')
 if(high.selectedIndex!==2){high.selectedIndex=2;high.onchange(new Event('change'))}
 if(adaptive.checked)adaptive.click()
 el('close').click()
 ts=__snap().last
 const step=()=>seal().steps
 const sample=()=>{
  const a=canvas.c03ReadOnly,s=seal()
  const pose=bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray(),...b.scale.toArray()])
  assert(pose.every(Number.isFinite));boneDigest.update(J(pose))
  const pins=s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback
  const row=[s.steps,a.anim,a.pose,a.action,round(a.age),round(game.left),+a.grounded,...a.p.map(round),...game.v.toArray().map(round),
   round(game.hold),a.charge,game.combo,game.queue.map(z=>z.code).join(','),round(game.energy),game.health,+a.courtSkills,el('Q').getAttribute('aria-label'),
   round(game.cd.Q),hero.last?.getClip()?.name??null,+a.busy,+rail.mounted(),+pins,s.active,a.colliders,+!!phys.support,+phys.capsule.isEnabled(),s.queries,
   round(a.controlYaw),round(a.modelYaw),+game.air]
  assert.equal(row.length,cols.length)
  track.push(row);put(['frame',...row])
  if(last?.[1]!==row[1])console.log(stage,s.steps,a.anim,a.pose,round(a.p[0]),round(a.p[2]),+a.grounded)
  last=row
  if(phys.wall){
   const k=phys.controller, contacts=[]
   for(let i=0;i<k.numComputedCollisions();i++){
    const hit=k.computedCollision(i),c=hit?.collider
    if(!c||Math.abs(hit.normal1.y)>=.56)continue
    const xyz=({x,y,z})=>[x,y,z].map(round)
    contacts.push({pos:xyz(c.translation()),shape:c.shapeType(),walkableNormal:xyz(hit.normal1),point:xyz(hit.witness1),fixed:c.parent()?.isFixed()??true,
      prop:phys.props.some(x=>x.body===c.parent())})
   }
   put(['wall',s.steps,contacts])
  }
  assert(pins&&!a.busy&&!rail.mounted()&&phys.capsule.isEnabled()&&!canvas.__p0SolverRead().bypass)
  assert(__snap().quality===2&&__snap().resolution===1&&!adaptive.checked)
  assert(a.p.every(Number.isFinite)&&a.p[1]>-2&&game.health>0)
 }
 async function advance(n=1){
  for(let k=0;k<n;k++){
   const s=step(),paused=dialog.open
   env.raf(ts+=1000/60+1e-6);await tick()
   assert.equal(step()-s,paused?0:1)
   if(!paused)sample()
  }
 }
 const until=async(fn,limit=80)=>{
  for(let i=0;i<limit&&!fn();i++)await advance()
  if(!fn())throw Error('missing '+stage+' @'+step()+': '+J(last))
 }
 const wait=(name,n)=>until(()=>game.anim===name,n)
 const mark=name=>{
  stage=name
  const r=[name,step(),game.anim,round(game.hold),game.queue.map(e=>e.code).join(','),+game.courtSkills,el('Q').getAttribute('aria-label')]
  marks.push(r);put(['mark',...r]);console.log('mark',...r)
 }
 const note=(type,id,p=null,x=null,y=null)=>{
  const r=[step(),type,id,p,x,y,game.anim,round(game.hold),game.queue.map(e=>e.code).join(','),+game.courtSkills,el('Q').getAttribute('aria-label')]
  events.push(r);put(['event',...r])
 }
 function pointer(type,n,id,x=0,y=0){
  const target=el(n),r=target.getBoundingClientRect()
  assert(target&&target.isConnected)
  if(type==='pointerdown'){
   assert(!held.has(id));held.set(id,{n,x,y,primary:held.size===0})
  }
  const a=held.get(id);assert(a&&a.n===n)
  if(type==='pointermove'){a.x=x;a.y=y}
  const ev=new Event(type,{cancelable:true})
  Object.defineProperties(ev,Object.fromEntries(Object.entries({pointerId:id,pointerType:'touch',isPrimary:a.primary,
   clientX:r.left+r.width*(.5+.355*a.x),clientY:r.top+r.height*.5-r.width*.355*a.y,
   timeStamp:ts,button:0,buttons:/up|cancel|lost/.test(type)?0:1}).map(([k,value])=>[k,{value}])))
  assert(!ev.isTrusted)
  if(type==='pointerdown')window.dispatchEvent(ev)
  target['on'+type]?.(ev)
  note(type,n,id,a.x,a.y)
  if(type==='pointerup'||type==='pointercancel'){
   if(caps.has(id)){caps.delete(id);pointer('lostpointercapture',n,id)}
   held.delete(id)
  }
 }
 const down=n=>{const id=pid++;pointer('pointerdown',n,id);return id}
 const up=(id,cancel=false)=>pointer(cancel?'pointercancel':'pointerup',held.get(id).n,id)
 const move=(id,x,y)=>pointer('pointermove','stick',id,x,y)
 const thumb=(x,y)=>{const id=down('stick');move(id,x,y);return id}
 const tap=async(n,steps=2)=>{const id=down(n);await advance(steps);up(id)}
 const click=n=>{assert(!el(n).disabled&&!el(n).hidden);el(n).click();note('click',n)}
 const key=(name,on)=>{const t=on?'keydown':'keyup';globalThis['on'+t](new KeyboardEvent(t,{code:name}));note(t,name)}
 const idle=async(n=100)=>{await until(()=>game.anim==='idle'&&phys.grounded&&!game.air&&game.left<=0&&game.hold<0&&!game.queue.length,n);await advance(3)}
 const feet=()=>phys.grounded&&!game.air
 const guardClear=()=>{assert(!held.size&&!caps.size);assert(feet()&&game.hold<0&&!game.queue.length)}
 const stable=async(max)=>{
  let n=0
  for(let i=0;i<max;i++){
   await advance()
   n=feet()&&game.anim==='idle'&&!game.queue.length&&game.hold<0?n+1:0
   if(n>=8)return
  }
  throw Error('no 8-step grounded idle: '+J(last))
 }
 await advance(12)
 assert.equal(step(),12);assert(feet())
 let axis,attack,other
 if(route==='edge'){
 mark('ordinary-jump')
 await tap('jump',4)
 await wait('fall',90)
 assert(!phys.grounded)
 mark('descending-tap')
 await tap('attack',2)
 await wait('plungeLand',48)
 assert(feet())
 mark('landing-lock')
 await tap('attack',3)
 await advance(4)
 assert.equal(game.anim,'plungeLand')
 assert(game.hold<0&&!game.queue.length)
 await until(()=>feet()&&game.anim==='idle',48)
 mark('first-free-walk')
 axis=thumb(.51,0)
 await advance(15)
 mark('walk-attack')
 attack=down('attack')
 await advance(2)
 other=down('attack')
 await advance(2);up(other)
 assert(game.hold>0)
 await advance(2);up(attack);up(axis)
 await wait('slash1',14);await idle(50)
 guardClear()
 mark('walk-run')
 axis=thumb(-.51,0)
 await advance(17)
 move(axis,-1,0);await advance(13)
 const fast=down('run')
 await advance(17)
 mark('edge-jump')
 await tap('jump',4)
 await advance(5)
 up(fast);move(axis,-.46,0)
 await until(()=>feet()&&game.anim!=='jump',116)
 mark('edge-land')
 await advance(14)
 up(axis)

 mark('wall-settle')
 await stable(104);guardClear()
 mark('back-out')
 axis=thumb(.86,0);await advance(24);up(axis)
 await stable(65);guardClear()
 mark('escape-slash')
 await tap('attack');await wait('slash1',20);await stable(64)
 }else{
 if(route==='clear'){
 mark('walk-run')
 axis=thumb(.51,0)
 await advance(17)
 move(axis,1,0);await advance(13)
 const fast=down('run')
 await wait('sprint',16)
 assert(feet())
 mark('running-jump')
 await tap('jump',4)
 assert(game.anim==='jump'&&game.air)
 await advance(5)
 up(fast);move(axis,.46,0)
 await until(()=>feet()&&game.anim!=='jump',118)
 mark('running-land')
 await advance(12);up(axis)
 await stable(75);guardClear()
 mark('dodge')
 axis=thumb(0,1)
 await tap('dodge',3);up(axis)
 await advance(17)
 mark('dodge-attack')
 await tap('attack',2)
 await wait('slash1',16)
 await advance(14)
 mark('attack-Q')
 await tap('Q')
 await wait('lunge',20)
 await advance(23);await tap('Q')
 await wait('thrust',20)
 await idle(72);guardClear()

 }
 mark('cancel-hold')
 attack=down('attack')
 await advance(28)
 assert(game.chargeStage>=1)
 up(attack,true)
 await advance(7)
 guardClear()
 mark('hold-switch')
 axis=thumb(.4,0)
 attack=down('attack')
 await advance(28);assert(game.chargeStage>=1)
 click('settings');assert(dialog.open);await advance()
 click('c03-skill-mode');assert(!game.courtSkills);await advance()
 click('close');assert(!dialog.open)
 move(axis,1,0);await advance(4)
 up(attack);up(axis);await idle(48);guardClear()
 mark('explore-Q')
 await tap('Q')
 await wait('frost',10)
 await advance(8)
 await tap('jump')
 await idle(150);guardClear()
 mark('back-to-sword')
 click('settings');click('c03-skill-mode');click('close')
 assert(game.courtSkills&&game.cd.Q>0)
 await tap('Q');await wait('lunge',20)
 await idle(80);guardClear()
 mark('keyboard-owner')
 key('KeyW',true);await advance(12)
 key('ShiftLeft',true);await advance(9)
 key('ShiftLeft',false);key('KeyW',false)
 await idle(50)
 key('KeyZ',true);await advance(3)
 other=down('attack');await advance(3);up(other,true)
 assert(game.hold>0)
 key('KeyZ',false);await wait('slash1',14)
 await idle(60);guardClear()
 mark('blur-cancel')
 axis=thumb(-.51,0);attack=down('attack')
 await advance(13)
 globalThis.onblur(new Event('blur'));note('blur','window')
 await advance(4);up(axis);up(attack)
 await idle(45)
 mark('final-return')
 axis=thumb(.54,0);await advance(17)
 await tap('attack');up(axis)
 await wait('slash1',12);await idle(58)

 }
 guardClear();mark('done')
 assert(!env.errors.length&&env.loaded.has('liora.glb'))
 const record={route,kind:'CloudBrook 876 full boot via stock CPUOnly. Controlled host callbacks. Synthetic input. No trusted device events or FPS.',
  stock,probes,assets:env.loaded.size,assetList:digest(J([...env.loaded].sort())),errors:env.errors.length,
  fixed:step(),dt:__snap().step,quality:__snap().quality,adaptive:adaptive.checked,resolution:__snap().resolution,
  poseDigest:boneDigest.digest('hex'),runtimeMs:round(performance.now()-t0),rssMiB:round(process.memoryUsage().rss/1048576),
  columns:cols,eventCols:'step type target pointer axisX axisY anim hold queue sword q',markCols:'name step anim hold queue sword q',
  events,marks,frames:track.length,hash:digest(read(file))}
 write(join(out,'native.json'),J(record,null,1)+'\n',{flag:'wx'})
 console.log('DONE',step(),record.runtimeMs,events.length)
}
run().then(()=>process.exit(0),e=>{console.error('error',stage,String(e.stack??e).split('\n').slice(0,9).map(l=>l.slice(0,230)).join('\n'));process.exit(1)})

