// Exercise the already-compiled product. Node-only GPU/DOM adapter and read-only observations.
// The two Web payloads and the launcher stay byte-for-byte unchanged.
import {readFileSync as read,readdirSync,writeFileSync as write,existsSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {capture} from './capture.mjs'
import {host} from './env.mjs'
const phase=process.argv[2],candidate=phase==='brook',root=resolve('web')
const sha=b=>createHash('sha256').update(b).digest('hex')
const seals={aerie:'42ace1563776108301d8b1f821a19fe1eaa7d1ea4f4b93cc0b59c94316b153ca',brook:'df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'}
const rows=readdirSync('web',{recursive:true,withFileTypes:true}).filter(v=>v.isFile()).map(v=>{
 const f=resolve(v.parentPath,v.name),buf=read(f)
 return {name:f.slice(root.length+1),bytes:buf.length,sha256:sha(buf)}
}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)
assert.equal(rows.length,101);assert.equal(sha(JSON.stringify(rows)),seals[phase])
const scripts=JSON.parse(read('dom.json')).filter(q=>q[0]==='script'&&q[1].type==='module')
assert.equal(scripts.length,1)
const file=resolve(root,scripts[0][1].src)
const entry=pathToFileURL(file).href
const env=host(process.cwd())
globalThis.innerWidth=992;globalThis.innerHeight=600
// A real renderer synchronizes camera and scene matrices. No view or pose is set by the test.
globalThis.CPUOnly=class MatrixAdapter extends globalThis.CPUOnly{
 render(s,c){if(c?.parent===null&&c.matrixWorldAutoUpdate)c.updateMatrixWorld()}
}
const ev={scope:'Node CPU on sealed Web index, empty memory-only store, simulated DOM and keyboard. GPU renderer replaced in Node only. No trusted browser or device claim.',
 phase,manifest:seals[phase],entry:scripts[0][1].src,entryHash:sha(read(file)),hostHash:sha(read('env.mjs')),driverHash:sha(read('play.mjs')),
 events:[],menus:[],actions:[],trace:[],toasts:[],legs:[],gates:[],approach:[],motion:[],frames:{},final:false}
const save=()=>write('passage.json',JSON.stringify(ev)+'\n')
function adapt(s){
 const replace=(pattern,subst)=>{
   const all=[...s.matchAll(pattern)];assert.equal(all.length,1,String(pattern))
   s=s.replace(pattern,subst)
 }
 const visualName=candidate?'Y':'G',look=candidate?'Nl':'Bl'
 assert(s.includes('J.snapshot().leg')&&s.includes(visualName+'.visual,m.scenery.scene')&&s.includes('J.clear(),'+look+'=nl,r1=yl,P.warp')&&s.includes('surface:Ul.sample(R,Il,.025)')&&s.includes('i.render(d,a),J.active()&&J.observe(a,'))
 replace(/i=new [\w$]+\(\{canvas:s,antialias:/g,'i=new globalThis.CPUOnly({canvas:s,antialias:')
 const last=s.match(/([\w$]+)=performance\.now\(\),[\w$]+=!0;async function [\w$]+\(\)\{await [\w$]+\.confirm\(\)/)?.[1]
 assert(last)
 const suffix=/requestAnimationFrame\(([\w$]+)\)\}([\w$]+)\(\)\.catch\(([\w$]+)\);export\{/g
 replace(suffix,(_,frame,boot,fail)=>'globalThis.readFrame=()=>({canvas:s,camera:a,scene:d,game:P,phys:x,hero:V,rail:E,world:A,tour:J,visual:'+visualName+'.visual,waters:Ul,quality:h,dt:a1,last:'+last+',yaw:'+look+',pitch:r1});requestAnimationFrame('+frame+')}globalThis.actualBoot='+boot+'().catch(e=>{globalThis.failBoot=e;return '+fail+'(e)});export{')
 ev.adapterHash=sha(s)
 return s
}
registerHooks({load(url,context,next){
 if(url===entry)return {source:adapt(read(file,'utf8')),format:'module',shortCircuit:true}
 return next(url,context)
}})
function tap(id){
 const el=env.id(id)
 assert(el&&el.isConnected&&!el.disabled&&!el.hidden,'unavailable '+id)
 el.click()
}
async function run(){
 assert(localStorage.length===0&&sessionStorage.length===0)
 await import(entry)
 await globalThis.actualBoot
 if(globalThis.failBoot)throw globalThis.failBoot
 const get=globalThis.readFrame
 let ts=get().last
 env.raf(ts)
 for(let i=0;i<400&&document.body.dataset.ready!=='1';i++)await new Promise(setImmediate)
 assert.equal(document.body.dataset.ready,'1')
 const {game,phys,rail,canvas,tour,world,camera,scene,visual}=get()
 const dialog=document.querySelector('dialog')
 const sealed=()=>canvas.__p0SealedRead()
 const now=()=>sealed().steps,at=()=>game.p.toArray(),leg=()=>tour.snapshot().leg||'',index=()=>tour.snapshot().index||0
 const act=(type,extra={})=>ev.actions.push({type,step:now(),xyz:at(),owner:leg(),stage:index(),open:dialog.open,...extra})
 const keys=()=>[localStorage,sessionStorage].map(k=>Array.from({length:k.length},(_,j)=>sha(k.key(j))).sort())
 tap('settings')
 const qual=env.id('quality'),adaptive=env.id('adaptive')
 qual.selectedIndex=2;qual.onchange(new Event('change'))
 if(adaptive.checked)adaptive.click()
 tap('close')
 assert.equal(get().quality,2);assert(!adaptive.checked);assert.equal(get().dt,1/60)
 ev.mode={size:[innerWidth,innerHeight],dt:get().dt,quality:get().quality,adaptive:adaptive.checked,loaded:env.loaded.size,missing:env.errors}
 ts=get().last+.001
 const kit=capture(get()),badge='m04Brook',start=keys()
 let key='',part='spawn',route=false,last=game.p.clone(),metres=0
 env.monitor((el,k,v)=>{if(el.id==='toast'&&k==='text')ev.toasts.push({step:now(),text:v})})
 const safety=()=>{
   const r=sealed()
   assert.deepEqual(r.buffers,[true,true]);assert(!r.fallback&&r.total===7784)
   assert(!rail.busy()&&!rail.mounted()&&rail.perfTravelClear()===true&&rail.yardTransferSaveTarget()===undefined)
   assert((part==='access'||(!game.fly&&!game.glide))&&(!route||!game.air)&&!game.swim&&!game.climb&&phys.capsule.isEnabled())
   assert(get().quality===2&&!adaptive.checked)
   return r
 }
 function tick(k=1){
  assert(!dialog.open&&k<=6&&k>=1)
  const n=now()
  ts+=k*1000/60
  env.raf(ts)
  const r=safety(),lvl=world.layer(game.p),q=at()
  assert.equal(r.steps-n,k,'unexpected fixed time')
  if(route){
   assert(phys.grounded&&lvl==='L0')
   const d=Math.hypot(last.x-q[0],last.z-q[2]);assert(d<k*.14)
   metres+=d
  }
  last.copy(game.p)
  if(part==='access')ev.approach.push([r.steps,...q,phys.grounded,game.fly,game.wing,key,game.glide])
  ev.trace.push([r.steps,part,...q,phys.grounded,key,lvl,leg(),index(),r.buffers.map(Number).join(''),r.fallback||'',kit.face(),env.id('route').textContent])
 }
 const advance=k=>{while(k>0){const n=Math.min(5,k);tick(n);k-=n}}
 function mark(id){
  const s=safety(),g=get()
  const q={id,steps:s.steps,p:at(),ground:phys.grounded,layer:world.layer(game.p),label:world.label(game.p),index:index(),owner:leg(),active:tour.active(),angle:[g.yaw,g.pitch],eye:camera.position.toArray(),fov:camera.fov,buffers:s.buffers,fall:s.fallback||'',total:s.total,enabled:s.active,railClear:rail.perfTravelClear(),parts:kit.face(),regions:kit.allVisible(),stamps:[!!tour.snapshot().brook,!!tour.snapshot().aerie],budget:kit.area(),hud:env.id('route').textContent}
  ev.events.push(q);save()
  console.log(id,q.steps,q.p.map(x=>+x.toFixed(3)),q.index,q.parts)
 }
 const open=()=>{tap('map');assert(dialog.open&&env.id('title').textContent.startsWith('自由传送'))}
 const close=()=>{tap('close');assert(!dialog.open)}
 function menu(){
  open();tap('wayNavigate')
  const el=env.id('wayList'),tabs={},selectors={}
  assert(el&&el.isConnected)
  for(const node of el.querySelectorAll('details')){
   for(const k of Object.keys(node.dataset))if(k.startsWith('m04')){
    tabs[k]=node.querySelector('summary')?.textContent;selectors[k]=node
   }
  }
  ev.menus.push({step:now(),part,layer:world.layer(game.p),tabs,clear:!env.id('wayClear').disabled})
  console.log('menu',Object.keys(tabs))
  assert(Object.keys(tabs).filter(k=>['m04Aerie','m04Roost','m04Windward','m04Cascade',badge].includes(k)).length<=1)
  return selectors
 }
 function select(m,tag,words){
  assert(m[tag],'absent '+tag)
  const bs=m[tag].querySelectorAll('button').filter(b=>b.textContent.includes(words))
  assert.equal(bs.length,1,words)
  assert(bs[0].isConnected&&!bs[0].disabled)
  bs[0].click();assert(!dialog.open)
  act('choice',{tag,words})
 }
 const cancel=()=>{tap('wayClear');assert(!tour.active());close();act('clear')}
 function travel(level,id){
  assert(!route)
  open();const tab=env.id('layerNav').children.find(k=>k.dataset.layer===level)
  assert(tab);tab.click();tap('wayFast')
  const target=env.id(id)
  assert(target?.isConnected&&env.id('destinations').contains(target)&&!target.disabled,id)
  const label=target.textContent
  tap(id)
  assert(!dialog.open,env.id('ws-travel-note')?.textContent||id)
  act('mapTarget',{level,id,label})
  assert(!tour.active())
  advance(36)
  assert(phys.grounded&&world.layer(game.p)===level)
 }
 function walk(code,done,cap,chunk=1){
  const n=now(),p=at(),d=ev.trace.length
  const input=(pressed)=>globalThis[pressed?'onkeydown':'onkeyup'](new KeyboardEvent(pressed?'keydown':'keyup',{code}))
  assert(!key);key=code;input(true);act('down',{code})
  while(!done()&&now()-n<cap)tick(chunk)
  input(false);act('up',{code});key=''
  ev.legs.push({code,from:p,to:at(),start:n,end:now(),distance:ev.trace.slice(d).reduce((s,r,i)=>s+Math.hypot(r[2]-(i?ev.trace[d+i-1][2]:p[0]),r[4]-(i?ev.trace[d+i-1][4]:p[2])),0)})
  if(!done())throw Error('leg cap '+part+' '+JSON.stringify(at()))
 }
 advance(30)
 mark('spawn')
 let m=menu();assert(!m[badge]);close()
 ev.menuOrigins=world.markers.filter(o=>o.layer==='L0'&&o.at.x>75).map(o=>[o.id,o.title,...o.at.toArray()])
 ev.records=Object.fromEntries(['brook','aerie','roost','cascade','windward'].map(t=>[t,kit.records(t)]))
 part='approach-marker'
 save()
 travel('L0','windstars.base.network.jade-entrance')
 mark('cave-gate')
 assert(Math.abs(get().yaw)<1e-5)
 // Normal, unmodified wing ability and movement. This is a separate approach.
 part='access'
 const held=new Set(),press=(code,down)=>{
  if(held.has(code)===down)return
  globalThis[down?'onkeydown':'onkeyup'](new KeyboardEvent(down?'keydown':'keyup',{code}))
  if(down)held.add(code);else held.delete(code)
  key=[...held].join('+');act(down?'down':'up',{code})
 }
 const pulse=code=>{press(code,true);tick();press(code,false)}
 const {p,v}=game
 const aimX=341.464,aimZ=84.848
 const pilot=(stop,limit,chunk=4)=>{
  const n=now()
  while(!stop()&&now()-n<limit){
    tick(chunk)
    if((now()-n)%120===0)save()
    if(!game.fly)break
  }
  if(!stop())throw Error('approach interrupted at '+JSON.stringify(at())+' wing '+game.wing)
 }
 pulse('KeyR')
 advance(3)
 assert(game.fly,'wing takeoff')
 press('Space',true);pilot(()=>p.y>=40,250);press('Space',false)
 press('KeyW',true);press('KeyD',true)
 pilot(()=>p.z+.325*v.z<=aimZ+1.6,620,5)
 pilot(()=>p.z+.325*v.z<=aimZ+.08,32,1)
 press('KeyW',false)
 pilot(()=>p.x+.325*v.x>=aimX-1.65,285,5)
 pilot(()=>p.x+.325*v.x>=aimX-.10,40,1)
 press('KeyD',false)
 mark('above-path')
 press('ShiftLeft',true)
 pilot(()=>p.y<=25.4,136,2)
 press('ShiftLeft',false)
 pilot(()=>p.y<=22,60,1)
 pulse('KeyR')
 for(let i=0;i<155&&!phys.grounded;i++)tick()
 advance(22)
 assert(!game.fly&&!game.glide&&!game.air&&phys.grounded&&world.layer(p)==='L0')
 mark('footfall')
 for(let i=0;i<4;i++){
   const x=aimX-p.x,z=aimZ-p.z
   if(Math.hypot(x,z)<.09)break
   const axis=Math.abs(x)>=Math.abs(z)?'x':'z',goal=axis==='x'?aimX:aimZ
   const sign=Math.sign(goal-p[axis]),code=axis==='x'?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyS':'KeyW')
   walk(code,()=>sign*(goal-p[axis])<.09,65)
   advance(12)
 }
 assert(Math.hypot(aimX-p.x,aimZ-p.z)<.42)
 const transit=ev.approach
 ev.connection={xz:transit.slice(1).reduce((total,t,i)=>total+Math.hypot(t[1]-transit[i][1],t[3]-transit[i][3]),0),
  minWing:Math.min(...transit.map(t=>t[6])),ceiling:Math.max(...transit.map(t=>t[2])),usedRealFlightControl:true}
 part='ferry'
 advance(15)
 mark('arrive')
 ev.entry=kit.area()
 ev.support=kit.support();ev.parts=kit.digestParts()
 assert.equal(ev.parts.length,candidate?4:0)
 const origin=game.p.clone(),landed=keys()
 m=menu()
 if(candidate){
  const ref=JSON.parse(read('ref.json'))
  for(const [i,o]of ev.parts.entries()){
   assert(o.name.includes('/brook-'+ref.parts[i].name+'/')&&o.material===ref.parts[i].material&&o.shared&&!o.cast)
   assert.deepEqual(o.attrs,ref.parts[i].attrs)
  }
  select(m,badge,'去溪边观鹿');assert.equal(leg(),'brook')
  select(menu(),badge,'结束观鹿指引');assert(!tour.active())
  select(menu(),badge,'去溪边观鹿');assert.equal(leg(),'brook')
 }else{assert(!m[badge]);close()}
 part='approach';route=true
 walk('KeyW',()=>game.p.z<=77.12,186)
 for(let t=0;t<22;t++)tick()
 part='watch'
 ev.watch={p:at(),origin:origin.toArray(),place:world.label(game.p),layer:world.layer(game.p),eye:camera.position.toArray(),matrix:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray()}
 mark('watch')
 ev.setting=kit.environment()
 if(candidate){
  assert.equal(index(),1)
  ev.poses=kit.poses;kit.observed('drink',now())
  // Opening and closing the guide cancels any partial watch. No writes to clocks or guide.
  menu();const prior=now();env.raf(ts+=1000/60);assert.equal(now(),prior);close();act('reviewMap')
  const sample=()=>ev.motion.push({step:now(),matrix:kit.matrix()})
  sample()
  for(let i=0;i<138&&index()===1;i++){
   tick();sample()
   if(i===63){kit.observed('lift',now());mark('lifting')}
  }
  assert(index()===2&&leg()==='brook'&&!tour.snapshot().brook)
  kit.observed('raised',now());mark('ready')
 }
 part='return'
 walk('KeyS',()=>game.p.z>=origin.z-.38,190)
 for(let j=0;j<22;j++)tick()
 route=false
 ev.depart=kit.area();ev.travel=metres;ev.back=game.p.distanceTo(origin)
 mark('back')
 m=menu()
 if(candidate){
   assert(!tour.active()&&tour.snapshot().brook===true)
   assert(m[badge]?.textContent.includes('已收录 · 芦汀见鹿'))
   ev.collected=true;select(m,badge,'重访芦汀')
   menu();cancel()
   ev.cleared=!tour.active()&&!!tour.snapshot().brook
   assert(ev.cleared)
   kit.observed('rest',now())
 }else{assert(!m[badge]);close()}
 ev.keys={initial:start.map(z=>z.length),landing:landed.map(z=>z.length),end:keys().map(z=>z.length),unchanged:JSON.stringify(landed)===JSON.stringify(keys())}
 mark('exit')
 ev.gates=kit.gates()
 ev.walkDone=true
 save()
 // Existing journals are checked after the round trip, not counted as part of it.
 if(candidate)await other()
 ev.final=true;save()
 async function other(){
  const rows=[]
  ev.shared=rows
  function probe(tag,words,expected){
   const list=menu()
   assert(!list[badge]);assert(list[tag],tag+' absent')
   select(list,tag,words);assert(leg()===expected)
   tick();assert(leg()===expected)
   mark(expected+'-on')
   const next=menu();assert(!next[badge]&&next[tag])
   cancel()
   assert(leg()===''&&!!tour.snapshot().brook)
   const e={tag,part,pos:at(),stamp:!!tour.snapshot().brook,active:tour.active(),root:visual.root.visible,added:kit.face()}
   rows.push(e);save()
  }
  part='cloud'
  travel('L+2','windstars.base.network.constellation-1')
  mark('port')
  probe('m04Aerie','看金隼穿环','aerie')
  select(menu(),'m04Aerie','看金隼穿环')
  walk('KeyW',()=>game.p.z<=-176.08,96)
  for(let i=0;i<220&&index()===1;i++){
   tick()
   if(i===74)mark('cross')
  }
  assert(index()===2&&leg()==='aerie')
  select(menu(),'m04Aerie','转向外侧云海')
  walk('KeyS',()=>game.p.z>=-170.98,96)
  advance(21)
  mark('sky-back')
  assert(tour.snapshot().aerie&&tour.snapshot().brook&&!tour.active())
  part='summit'
  travel('L+1','site-3')
  mark('summit')
  probe('m04Windward','沿金环看偃松','windward')
  part='underfall'
  travel('L-2','windstars.base.network.cascade')
  mark('balcony')
  assert(!visual.root.visible&&!kit.face().length)
  walk('KeyA',()=>game.p.x<=-105.57,182,3);advance(19)
  probe('m04Cascade','沿北壁寻露','cascade')
  part='grove'
  travel('L0','site-4')
  mark('forest')
  // Follow the original named forest landing, using ordinary keyboard input.
  const legStart=now()
  for(let i=0;i<16&&now()-legStart<540;i++){
   const x=-112.5-game.p.x,z=-16-game.p.z
   if(Math.abs(x)<1.18&&Math.abs(z)<1.4)break
   const s=Math.sin(get().yaw),c=Math.cos(get().yaw)
   const f=x*s-z*c,r=x*c+z*s
   const key=Math.abs(f)>Math.abs(r)?f>0?'KeyW':'KeyS':r>0?'KeyD':'KeyA'
   const n=now(),cap=Math.min(96,Math.max(3,Math.round((Math.max(Math.abs(f),Math.abs(r))-.12)/.071)))
   const p=game.p.clone()
   walk(key,()=>now()-n>=cap,cap,3)
   advance(8)
   if(game.p.distanceTo(p)<.09)break
  }
  mark('grove-status')
  if(Math.abs(game.p.x+112.5)<1.82&&game.p.z>-22.7&&game.p.z< -13.7)probe('m04Roost','沿林径看双鸮','roost')
  else {ev.groveLimit='HOLD: no further corrections or simulated map taps';save()}
  part='persistence'
  travel('L+2','windstars.base.network.constellation-1')
  const fresh=menu()
  ev.afterOther=!fresh[badge]&&!!fresh.m04Aerie?.textContent.includes('已收录 · 云环逐隼')&&!!tour.snapshot().brook
  close();assert(ev.afterOther)
  mark('stamp-retained')
 }
}
process.once('beforeExit',()=>{console.error('premature',env.loaded.size,env.errors);process.exitCode=1})
run().then(()=>process.exit(0),e=>{save();console.error(String(e.stack||e).split('\n').slice(0,12).map(s=>s.slice(0,240)).join('\n'));process.exit(1)})
