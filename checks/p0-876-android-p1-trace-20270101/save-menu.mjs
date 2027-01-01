// Only the exact A02 Web product, with in-memory Storage, fake DOM and synthetic events.
// No WebView, user files, GPU, network, or actual user gesture.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {runInNewContext} from 'node:vm'
const web=resolve(process.argv[2])
const sha=b=>createHash('sha256').update(b).digest('hex')
const s=read(resolve(web,'assets/index-CM-Uu2cM.js'),'utf8')
assert.equal(sha(s),'cb70365d12a2bb8c5e959596f1511f0a4d9a8f391d3660bcacded28e8cbdc2e5')
const cuts={}
function cut(tag,a,b){
 const i=s.indexOf(a),j=s.indexOf(b,i)
 assert(i>0&&i===s.lastIndexOf(a)&&j>i&&j===s.lastIndexOf(b),tag)
 const code=s.slice(i,j)
 cuts[tag]=[i,j,sha(code)]
 return code
}
const code=[
 'const '+cut('protocol','M0="windstars"','function j3('),
 cut('save','const k3="wind-stars-v1"','const Fp={ox:'),
 cut('scope','const rw="windstars.m02-through."','const Jn=new km'),
 cut('endpoint','const e5=new URL("./",document.baseURI)','function da('),
 cut('exportAndMenu','const Y2=location.origin','const ay="https:'),
 'globalThis.start=()=>'+cut('selection','dw(L6(localStorage,',',t=l?.book??new ai(')+';',
 'globalThis.api={manage:iy,decode:jp,slot:hn,back:M3,old:k3,prefix:cw,android:Y2};'
].join('\n')
const origin='https://appassets.androidplatform.net',url=origin+'/index.html'
const pre='windstars.drybank876.trace2.',copy='windstars.u01-g-m02-unified-copy-v2.'
const main=pre+copy+'windstars.save.2',back=pre+copy+'windstars.backup.import',legacy=pre+copy+'wind-stars-v1'
assert(s.includes('q1="windstars.content.1"')&&s.includes('q1+".drybank876-trace2"')&&s.includes('Jn.start("u01-g-m02-unified")'))
assert(s.includes(pre+'windstars.u01-g-copy-v2.wayfinding.1'))
assert(!s.includes('windstars.drybank876.trace1.')&&!s.includes('windstars.mirror-perf.127k.'))
const html=read(resolve(web,'index.html'),'utf8')
const checks=[]
const test=(name,v)=>{assert(v,name);checks.push(name)}
const names=['windstars.drybank876.trace1.','windstars.mirror-perf.127k.','windstars.cloudbrook876.trace1.','']
const seeded=Object.fromEntries(names.flatMap(p=>['windstars.save.2',copy+'windstars.save.2',copy+'windstars.backup.import',
 copy+'wind-stars-v1','m02-unified-yard.park.v1','windstars.u01-g-copy-v2.wayfinding.1'].map(k=>[p+k,'untouched:'+p+k])))
function fixture(extra={}){
 const mem=new Map(Object.entries({...seeded,...extra})),calls=[],writes=[],reads=[],ports=[],files=[],requests=[]
 const localStorage={get length(){return mem.size},key:i=>[...mem.keys()][i]??null,
  getItem(k){reads.push(k);return mem.get(k)??null},
  setItem(k,v){writes.push(k);mem.set(k,v)},removeItem(k){assert.fail('unexpected removal '+k)},clear(){assert.fail('no clearing')}}
 const elements={}
 class Element{
  constructor(id){this.id=id;this.dataset={};this.style={};this.children=[];this.files=[];this.textContent='';this.disabled=false}
  replaceChildren(){this.children=[]}
  append(x){this.children.push(x)}
  scrollIntoView(){}
  click(){calls.push(this.id);assert(this.id==='saveFile','no DOM download')}
 }
 const el=id=>{assert(html.includes('id="'+id+'"'),id);return elements[id]??=new Element(id)}
 const win={addEventListener(k,fn){if(k==='message')ports.push(fn)}}
 const location={origin,href:url,reload(){calls.push('reload')}}
 class Reader{readAsDataURL(file){file.arrayBuffer().then(b=>{this.result='data:application/json;base64,'+Buffer.from(b).toString('base64');this.onload()})}}
 const ctx={localStorage,document:{baseURI:url,getElementById:el,createElement:n=>new Element(n)},
  navigator:{userActivation:{isActive:true}},location,top:win,window:win,isSecureContext:true,crypto:globalThis.crypto,TextEncoder,
  URL,Blob,FileReader:Reader,AbortSignal,fetch:async(u,o)=>{
   assert.equal(u,'/__windstars_installed_build.json');assert(!o.body)
   assert.deepEqual(Object.keys(o.headers),['X-WindStars-Save'])
   requests.push(o.headers['X-WindStars-Save'])
   // Game.java returns ordinary version JSON, never a 204 or a desktop offer.
   return {status:200,headers:{get(){assert.fail('not a desktop offer')}}}
  }}
 runInNewContext(code,ctx,{timeout:2000})
 const {api}=ctx
 assert(api.android&&api.prefix===copy&&api.slot==='windstars.save.2')
 const fire=id=>el(id).onclick({isTrusted:true,target:el(id),type:'click'})
 const choose=async file=>{el('saveFile').files=[file];return el('saveFile').onchange()}
 const item=id=>el('previewPack').children.find(b=>b.dataset.action===id)
 const text=()=>el('packStatus').textContent
 const send=data=>ports.forEach(fn=>fn({data,ports:[{postMessage:m=>files.push(m)}]}))
 const begin=()=>{
  const slot=ctx.start()
  slot.confirm(true,[],null)
  const book=slot.book
  assert(book.persist())
  api.manage({packs:[],slots:[],writable:true},book,{points:[]},()=>book.persist(),()=>{})
  return book
 }
 function protectedValues(){
  return reads.every(k=>k.startsWith(pre))&&writes.every(k=>[main,back,legacy].includes(k))&&
   Object.entries(seeded).every(([k,v])=>mem.get(k)===v)
 }
 return {mem,calls,writes,reads,files,requests,el,ctx,api,fire,choose,item,text,send,begin,protectedValues}
}
const bad=fixture()
bad.ctx.location.href=url+'?old=1'
assert.throws(()=>bad.ctx.start(),/存档保护/)
test('foreign URL rejected before reading',!bad.reads.length&&!bad.writes.length)
const damaged=fixture({[back]:'synthetic-incomplete'})
assert.throws(()=>damaged.ctx.start(),/存档保护/)
test('incomplete new slot does not consult old profile',damaged.protectedValues()&&!damaged.writes.length)
const trial=fixture()
const slot=trial.ctx.start()
test('no writes before world confirmation',!trial.writes.length&&trial.protectedValues())
assert.throws(()=>slot.confirm(false,[],null),/存档保护/)
test('failed confirmation stays empty',!trial.writes.length)
const g=fixture(),b=g.begin()
test('empty A02 namespace starts separately',g.protectedValues()&&g.mem.has(main)&&g.mem.has(legacy)&&!g.mem.has(back)&&g.mem.get(main).startsWith('{'))
const save=g.mem.get(main),source=await b.export()
assert.equal(JSON.parse(source).payload,save)
assert.equal(JSON.parse(source).sha256,sha(save))
const good=new Blob([source])
const invalid=new Blob(['{"kind":"windstars-save"}'])
g.send('windstars-frame-v1')
await g.fire('exportSave')
test('no save port fails closed despite trace port',g.text().includes('没有可用的存档导出通道')&&!g.files.length&&g.requests.join()==='WindStars-save.json'&&!g.calls.length)
const notice=g.text()
await g.choose(good)
test('unrelated export error kept in preview',g.text()===notice&&g.item('confirm'))
g.item('cancel').onclick()
test('cancel is read only',g.text()==='未变更'&&g.mem.get(main)===save&&!g.mem.has(back))
await g.choose(good)
test('successful preview clears cancellation',!g.text()&&g.item('confirm'))
await g.choose(invalid)
test('failed checksum removes preview',g.text().includes('存档校验失败')&&!g.item('confirm')&&!g.el('importSave').disabled)
let release
g.fire('importSave')
const held=g.choose({size:good.size,text:()=>new Promise(f=>{release=f})})
g.fire('importSave')
test('pending read disables pick and ignores second click',g.el('importSave').disabled&&g.calls.join()==='saveFile')
release(source);await held
test('successful preview clears rejection and unlocks',!g.el('importSave').disabled&&!g.text()&&g.item('confirm'))
await g.choose({size:1048577,text(){assert.fail('oversize read')}})
test('oversize rejected before read',g.text().includes('1 MiB')&&!g.el('importSave').disabled&&!g.item('confirm'))
await g.choose({size:1,text:async()=>{throw Error('fixture read error')}})
test('read failure unlocks and does not persist',g.text().includes('fixture read error')&&!g.el('importSave').disabled&&!g.mem.has(back)&&g.mem.get(main)===save)
await g.choose(good)
test('new preview after read failure',!g.text()&&g.item('confirm')&&g.mem.get(main)===save&&!g.mem.has(back))
g.send('windstars-export-v1')
await g.fire('exportSave')
const decode=m=>{assert(m.startsWith('save:'));return Buffer.from(m.slice(5),'base64').toString('utf8')}
test('Android export uses legacy port only',g.files.length===1&&decode(g.files[0])===source&&g.requests.length===1&&g.text()==='请在系统中选择保存位置')
b.data.prefs.shake=!b.data.prefs.shake
const before=JSON.stringify(b.data)
const startWrites=g.writes.length
await g.item('confirm').onclick()
test('explicit confirmation persists, backs up, then restores',g.writes.slice(startWrites).join()===[main,back,main].join()&&g.mem.get(main)===save&&g.mem.get(back)===before)
test('one reload and no pagehide overwrite',g.calls.join()==='saveFile,reload'&&!b.persist()&&g.mem.get(main)===save)
g.el('content').ontoggle()
await g.fire('exportPrevious')
test('previous export uses Android port and exact backup',g.files.length===2&&JSON.parse(decode(g.files[1])).payload===before&&!g.el('exportPrevious').hidden)
const again=g.ctx.start();again.confirm(true,[],null)
test('reopening the candidate reads its own slot',JSON.stringify(again.book.data)===save&&again.book.hasBackup()&&g.protectedValues())
const conflict=fixture();conflict.begin();await conflict.choose(good)
conflict.mem.set(main,'concurrent-writer')
await conflict.item('confirm').onclick()
test('intervening update blocks restore',conflict.text().includes('另一页面')&&conflict.mem.get(main)==='concurrent-writer'&&!conflict.mem.has(back)&&!conflict.calls.length)
test('all simulated prior keys preserved',conflict.protectedValues()&&g.protectedValues())
console.log(JSON.stringify({scope:'Exact compiled menu, SaveBook, scope and export code. Mock DOM, Storage, Android version response and ports. No device, real gestures, player files or WebView.',
 entry:sha(s),cuts,protectedKeys:Object.keys(seeded).length,checks,slots:[main,legacy,back],priorValueReads:0,
 androidSaveRequests:g.files.length,desktopOffers:0,diagnosticMessagesSeenBySave:0,
 note:'getItem and writes checked. Prefix discovery can enumerate key names. Separate installed storage and IndexedDB are not device-tested.'},null,1))
