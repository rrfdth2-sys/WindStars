
// No browser file picker here. Place Chromium's actual second export in the CPU DOM host's file input.
// Only the game's change, confirmation and startup callbacks may write a game key.
import {openAsBlob} from 'node:fs'
const file=resolve(process.argv[8]),rawBytes=read(file), envelope=JSON.parse(rawBytes)
const expectedFile='c8babfa6363f5ac2ac3183551a1942b28aa9512bf9e63fe372a0412d3c1c47af'
const expectedMain='0f369dd77669450517b1a15ad35c6fdf52c0ab369ab9c79ed4996fa680306d92'
assert.equal(sha(rawBytes),expectedFile)
assert.equal(sha(envelope.payload),expectedMain)
assert.equal(envelope.sha256,expectedMain)
const original=JSON.parse(envelope.payload),backup=prefix+'windstars.backup.import'
const getBackup=()=>storage.getItem(backup)
const pick=mode==='pick'
let reloads=0,metadata=0
const oldFetch=globalThis.fetch
globalThis.fetch=async (req,opts={})=>{
 if(req==='/__windstars_installed_build.json'&&!opts.headers&&!opts.body&&(opts.method??'GET')==='GET'){
  metadata++
  return new Response(null,{status:204})
 }
 return oldFetch(req,opts)
}
assert(location.href==='https://appassets.androidplatform.net/index.html')
assert(!location.reload)
location.reload=()=>{reloads++;log('reload-request',{reloads})}
function audit(label){
 const s=view(),b=getBackup(),raw=storage.getItem(slot)
 const backupHash=b?sha(b):null
 const d=raw?JSON.parse(raw):null
 const changed=d?Object.keys(original).filter(k=>J(d[k])!==J(original[k])):[]
 const q={...s,backupHash,changed,adaptive:d?.prefs.adaptive,prefs:d&&sha(J(d.prefs)),yaw:d?.position?.yaw}
 log('storage',{label,...q})
 return q
}
function progress(snapshot,guide=false){
 assert.deepEqual(snapshot.visits,['windstars.base.trail.summit',id])
 assert(snapshot.region==='windstars.base.site.starfall'&&snapshot.layer==='L+1')
 assert(snapshot.quality===2&&snapshot.adaptive===false)
 assert(snapshot.changed.every(k=>k==='position'||k==='clock'),snapshot.changed.join(','))
 for(const k of ['stars','quests','items','unlocked'])assert.deepEqual(snapshot[k],original[k],k)
 assert.deepEqual(snapshot.keys,(guide?[slot,mirror,backup,navigation]:[slot,mirror,backup]).sort())
 assert(snapshot.backupHash)
 const expectedGuide=J({target:null,signs:true})
 assert.equal(storage.getItem(navigation),guide?expectedGuide:null)
 assert.equal(snapshot.navigation,guide?sha(expectedGuide):null)
}
async function boot(){
 const start=audit('boot')
 log('fixture',{mode,source:pin.source,web:pin.manifest,raw:pin.indexSHA,observed:sha(observed),file:expectedFile,expectedMain,
  inputTrusted:false,realBrowser:false,host:'CPU lists + Node experimental localStorage',world:true,oneFileFromColdExport:true})
 if(pick)assert(storage.length===0&&!start.backupHash)
 else{
  assert.equal(start.sha,expectedMain)
  progress(start)
  assert.equal(start.backupHash,JSON.parse(read(join(root,'prior.json'))).backupHash)
 }
 await import(entry.href)
 await globalThis.__ready
 hook.deregister()
 ts=performance.now()
 const f1=await frame('birth'),f2=await frame('ready')
 assert(f1.ground&&f2.ground&&!inputAdaptive())
 return start
}
const inputAdaptive=()=>el('adaptive').checked
async function receive(){
 await boot()
 assert(distance(xy(),[0,0,115])<.1)
 click('settings')
 assert(dialog().open&&!el('options').hidden&&el('title').textContent==='世界设置')
 // This DOM fixture has no OS chooser or default details toggle.
 const content=el('content');assert(content.isConnected&&!content.hidden)
 content.open=true
 content.ontoggle(new Event('toggle'))
 assert(!el('importSave').disabled&&!el('importSave').hidden&&el('exportPrevious').hidden)
 const before=audit('fresh')
 assert.deepEqual(before.keys,[slot,mirror].sort())
 assert.deepEqual(before.visits,[])
 const picker=el('saveFile')
 let activations=0
 picker.addEventListener('click',e=>{assert(!e.isTrusted);activations++})
 click('importSave')
 assert.equal(activations,1)
 const actual=await openAsBlob(file,{type:'application/json'})
 assert.equal(actual.size,rawBytes.length)
 assert.equal(sha(new Uint8Array(await actual.arrayBuffer())),expectedFile)
 picker.files=[actual]
 const signal=new Event('change')
 log('host-file',{actualDiskFile:true,size:actual.size,sha:expectedFile,activations,simulatedChooser:true,trusted:signal.isTrusted})
 await picker.onchange(signal)
 const preview=el('previewPack'),actions=preview.querySelectorAll('button')
 log('preview',{message:preview.textContent,buttons:actions.map(e=>e.textContent),metadata})
 assert.equal(preview.querySelector('p')?.textContent,'导入存档 · 2 个观景点 / 0 枚星光。当前进度将先备份。')
 assert.deepEqual(actions.map(b=>b.textContent),['恢复并重启','取消'])
 assert.deepEqual(audit('before-confirm'),before)
 assert.equal(reloads,0)
 const accept=actions.find(b=>b.dataset.action==='confirm')
 click(accept,'恢复并重启')
 await tick()
 assert.equal(reloads,1)
 assert(!preview.children.length)
 const restored=audit('after-confirm')
 progress(restored)
 assert.equal(restored.sha,expectedMain)
 const prior=JSON.parse(getBackup())
 assert.deepEqual(prior.visits,[]);assert.deepEqual(prior.stars,[])
 assert.deepEqual(prior.unlocked,['windstars.base.site.meadow'])
 assert.equal(prior.position.region,before.region)
 assert(Math.hypot(...prior.position.xyz.map((v,i)=>v-before.xyz[i]))<.25)
 log('backup',{region:prior.position.region,layer:prior.position.layer,offset:prior.position.xyz,sha:restored.backupHash,earned:prior.visits.length})
 assert.equal(prior.position.layer,'L0')
 assert.equal(restored.mirror,before.mirror)
 dispatchEvent(new Event('pagehide'))
 await tick()
 assert.deepEqual(audit('closed'),restored)
 assert.equal(metadata,1)
}
async function revisit(){
 const initial=await boot()
 const arrived=audit('after-world')
 progress(arrived)
 assert.equal(arrived.backupHash,initial.backupHash)
 assert.equal(arrived.mirror,'7e82ebc77a7151c270bb82c930f803bea92aaf0dc144b830c279f1f65a8cd497')
 assert(distance(xy(),savedXZ(initial))<.25)
 const landing=distance(xy(),savedXZ(initial))
 log('landing',{p:xy(),saved:savedXZ(initial),landing,ground:el('world').c03ReadOnly.grounded})
 click('map')
 assert(dialog().open&&el('title').textContent.includes('L+1'))
 click(el('layerNav').children.find(x=>x.dataset.layer==='L0'),'view L0')
 const card=el('trailCard')
 assert(card.isConnected&&!el('journey').hidden)
 log('card',{text:card.textContent,count:el('count').textContent})
 assert(/循星之旅\s*1\s*\/\s*7/.test(card.textContent)&&card.textContent.includes('流灯茶棚'))
 assert.equal(String(el('count').textContent),'0')
 click('close')
 const panel=show()
 assert.equal(panel.heading,badge)
 progress(audit("before-guidance"))
 panel.select(again)
 progress(audit("guidance"),true)
 await walk('KeyW',watch,.52)
 for(let i=0;i<16&&!route().includes('答题');i++)await frame('observe')
 assert(route().includes('答题'),route())
 const q=show()
 assert.equal(q.heading,'松梢向哪一簇花偏？')
 q.select('冰蓝星花')
 await frame('turn-around')
 const before=audit('before-return')
 progress(before,true)
 await walk('KeyS',home,.57)
 for(let i=0;i<12&&!route().includes('风写在松梢');i++)await frame('wait-badge')
 log('returned',{message:route(),ground:el('world').c03ReadOnly.grounded})
 assert.equal(route(),'再访 · 风写在松梢')
 const after=audit('after-return')
 progress(after,true)
 assert.deepEqual(before,after)
 for(let i=0;i<32&&route().includes('风写在松梢');i++)await frame('finish-message')
 const last=show()
 assert.equal(last.heading,badge)
 assert(el('wayList').textContent.includes(again))
 click('close')
 const f=await frame('end')
 assert(f.ground&&distance(xy(),home)<1.1)
 dispatchEvent(new Event('pagehide'))
 await tick()
 const exited=audit('closed')
 progress(exited,true)
 assert.equal(exited.backupHash,initial.backupHash)
 assert.equal(exited.mirror,arrived.mirror)
 assert(distance(savedXZ(exited),home)<1.1)
 assert.equal(reloads,0);assert.equal(metadata,0)
}
try{
 if(pick)await receive()
 else await revisit()
 assert(!env.errors.length)
 assert.equal(sha(read(file)),expectedFile)
 log('exit',{mode,frameCount,errors:env.errors.length,reloads,metadata,fileRetained:true})
 console.log(mode,n,frameCount)
 process.exit(0)
}catch(err){
 const reason=String(err).split('\n')[0].slice(0,155)
 log('failure',{reason,call:err.stack?.match(/driver\.mjs:\d+:\d+/)?.[0]})
 console.error(String(err.stack).slice(0,760))
 process.exit(1)
}
