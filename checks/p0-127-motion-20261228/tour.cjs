// Natural-clock drive. Read the same rendered HUD as the player. No fixed
// timestamps, game writes, hidden events or synthetic clicks in this module.
'use strict'
const assert=require('node:assert/strict')
const {join}=require('node:path')
module.exports=async function journey({page,state,advance,rec,save,out}){
 page.on('console',msg=>{if(msg.text().startsWith('WS127-DRIVE '))console.log(msg.text())})
 const hi='m02.silver-ridge.a',lo='m02.tide-ledge.b',id='m02.ridge-tide.loaded'
 const selector=role=>role==='main'?'[data-m02-shaft="main"]':role==='low'?'[data-m02-destination="'+lo+'"]':'[data-m02="'+role+'"]'
 const click=async role=>{
  const button=page.locator('#m02-rail-controls '+selector(role)+':visible:enabled')
  await button.first().waitFor({state:'visible',timeout:120000})
  assert.equal(await button.count(),1,role)
  await button.scrollIntoViewIfNeeded({timeout:60000})
  const point=await button.evaluate(el=>{
   const b=el.getBoundingClientRect()
   for(const fx of [.5,.25,.75])for(const fy of [.5,.25,.75]){
    const x=b.left+fx*b.width,y=b.top+fy*b.height
    if(!el.disabled&&el.contains(document.elementFromPoint(x,y)))return [x,y]
   }
   return null
  })
  assert(point,'blocked control '+role)
  await page.touchscreen.tap(...point)
 }
 await page.evaluate(({hi,lo,id})=>{
  const c=document.querySelector('#world'),d=c.dataset,g=window.test127
  const ledger=g.ledger={first:null,last:null,frames:0,seen:{},motions:[0,0],switchSamples:[0,0],faults:[],edge:[],pace:[]}
  let lastTime,prior='',lastN=-1
  const view=g.view=()=>{
   const parse=key=>JSON.parse(d[key]||'null')
   const [,s,v]=parse('m02DualTrains')[2],l=parse('m02LiftRide'),z=parse('m02TideSwitch'),t=parse('m02TideCall')
   const meta=c.__p0SealedRead(),k=c.__p0Guard53(),site=parse('m02TideShaft')
   return {s,v,n:meta.steps,l,z,t,deck:site.deck,signal:site.signal,home:site.home,
    owner:d.m02DualActive,cap:d.m02AvatarCollider==='true',phase:d.m02RidePhase,
    target:d.m02Target,mode:d.m02StopMode,station:d.m02Station,back:parse('m02TideReverseBrake'),exit:parse('m02ShaftDismount'),
    busy:c.c03ReadOnly.busy,ground:c.c03ReadOnly.grounded,canBoard:d.m02CanBoard==='true',onLine:navigator.onLine,
    protected:meta.active===106&&meta.buffers.every(Boolean)&&!meta.fallback&&!k.fallbacks&&k.vehicles===5&&k.lifts===2&&
       site.noPublicRouting&&!parse('m02RecoveredForge').routable&&Object.entries(g.copy).every(([k,v])=>localStorage.getItem(k)===v),
    high:document.querySelector('#quality').selectedIndex===2&&!document.querySelector('#adaptive').checked}
  }
  const frame=t=>{
   try{
    const p=view(),{s,v,n,l,z,t:call,cap,phase}=p
    if(lastN>=0&&n<lastN)throw Error('clock rolled back')
    if(Math.floor(n/600)!==Math.floor(lastN/600))console.log('WS127-DRIVE '+JSON.stringify([n,phase,s,v,l?.phase,l?.side,l?.y,z?.real?.locked]))
    lastN=n
    if(lastTime!=null)ledger.pace.push(Math.round((t-lastTime)*1000))
    lastTime=t
    ledger.first??=n;ledger.last=n;ledger.frames++
    ledger.seen[phase]=(ledger.seen[phase]||0)+1
    if(p.onLine||!p.high||!p.protected||!call?.live||call.fault||call.id!==id||!l||l.movingWithPin||l.phase==='fault')throw Error('guard or live')
    if(phase==='ride'&&(cap||!p.busy))throw Error('mounted capsule')
    if(call.calling&&(p.canBoard||!cap||p.busy))throw Error('dispatch')
    if(Math.abs(l.dy)>1e-9){
     if(l.owner!==id||l.pins.some(Boolean)||l.gate.some(Boolean)||l.permit||!l.deckFit)throw Error('lift')
     if(l.dy<0&&(phase!=='ride'||!l.rider||l.brake!=='brake'))throw Error('descent')
     ledger.motions[Number(l.dy<0)]++
    }
    if(z?.real.occupied){
     if(z.real.moving||!z.real.proved||z.real.locked!=='west'||z.real.seated!=='west')throw Error('open turnout')
     ledger.switchSamples[Number(v<0)]++
    }
    const key=JSON.stringify([phase,l.side,l.phase,z?.real.locked,z?.real.occupied,call.calling])
    if(key!==prior){ledger.edge.push([n,s,v,phase,l.side,l.phase,z?.real.locked,z?.real.occupied,call.calling]);prior=key}
   }catch(e){ledger.faults.push([lastN,String(e.message).slice(0,100)]);return}
   if(!g.done)requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  g.matches=key=>{
   const p=view(),{n,l,s,v,z,t}=p
   const stop=x=>v===0&&Math.abs(s-x)<.00001
   const lock=side=>z?.real.locked===side&&z.real.seated===side&&!z.real.moving&&z.real.proved
   switch(key){
    case 'high':return p.station===hi&&p.canBoard&&!p.busy&&p.cap&&!t.calling&&v===0&&l.side==='high'&&lock('west')
    case 'seated':return p.station===hi&&p.phase==='ride'&&l.rider&&!p.cap
    case 'deck':return stop(p.deck)
    case 'ready':return stop(p.deck)&&l.ready&&l.brake==='brake'&&l.side==='high'&&l.deckFit&&l.rider
    case 'down':return l.dy<0&&l.phase==='transfer'&&l.side==='high'&&l.rider
    case 'low-dock':return l.phase==='dock'&&l.side==='low'&&l.permit&&l.pins[0]&&l.gate[0]&&l.align[0]&&stop(p.deck)
    case 'signal':return stop(p.signal)&&!!p.back?.observations&&!z.real.occupied
    case 'main':return stop(p.signal)&&lock('main')
    case 'target':return stop(p.signal)&&p.target===lo&&p.mode==='MANUAL'
    case 'low':return stop(p.home)&&p.station===lo&&lock('main')&&!p.target
    case 'out':return p.phase==='walk'&&p.ground&&p.cap&&!p.busy&&p.canBoard&&p.exit?.id===lo&&p.exit.capsuleEnabled&&stop(p.home)
    default:throw Error('unknown target')
   }
  }
 },{hi,lo,id})
 const wait=async(role,minutes=4)=>{
  await page.waitForFunction(k=>window.test127.ledger.faults.length||window.test127.matches(k),role,{timeout:minutes*60000})
  assert.deepEqual(await page.evaluate(()=>window.test127.ledger.faults),[])
  return state(role)
 }
 const reverse=async(role,minutes)=>{
  await page.keyboard.down('KeyS')
  try{return await wait(role,minutes)}finally{await page.keyboard.up('KeyS')}
 }
 const photo=key=>page.screenshot({path:join(out,'tour-'+key+'.png'),timeout:120000})
 try{
  await wait('high',80);await photo('high');await click('board');await wait('seated')
  await reverse('deck',50);await wait('ready');await photo('deck');await click('lift')
  await wait('down');const dock=await wait('low-dock',35);await advance(dock.n+12)
  const z=await reverse('signal',30);await advance(z.n+18);await photo('west')
  await click('main');await wait('main');await click('auto');await click('low');await wait('target')
  const end=await reverse('low',8);await advance(end.n+18);await click('exit')
  const back=await wait('out');await advance(back.n+60);const stable=await state('stable')
  assert(stable.canBoard&&stable.free&&stable.ground&&stable.train[2]===0)
  await photo('low')
 }finally{
  rec.tour=await page.evaluate(()=>{window.test127.done=true;return window.test127.ledger})
  save()
 }
 assert(!rec.tour.faults.length&&rec.tour.motions.every(q=>q>400)&&rec.tour.switchSamples.every(n=>n>8))
}
