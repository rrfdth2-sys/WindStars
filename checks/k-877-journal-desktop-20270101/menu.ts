// Isolated settings-only harness for the pinned 877 modules.
// No game boot, world position validator, renderer, input to a game, or synthetic inventory.
import {manage} from './src/core/manage'
import {SaveBook,legacyView,SLOT,OLD} from './src/core/save'
import {localRailCandidateStorage} from './src/core/m02-save-scope'
import {prepareV2Copy,copyPrefix} from './src/core/u01-v2-copy'
import {fieldNotes} from './src/preview/m04-tour/notes'
const source=__SOURCE_ONLY__
const db=localRailCandidateStorage(localStorage,'windstars.mirror-perf.127k.')
if(copyPrefix!=='windstars.u01-g-m02-unified-copy-v2.')throw Error('unexpected storage scope')
const store=localRailCandidateStorage(db,copyPrefix)
const existing=store.getItem(SLOT)
if(source&&existing===null)throw Error('missing expected test slot')
if(existing===null&&localStorage.length)throw Error('not a blank test receiver')
if(existing!==null){
 const pre=prepareV2Copy(db,location.href)
 if(!pre.book.writable||JSON.stringify(pre.book.data)!==existing)throw Error('lossy v2 parse')
 // There is no world in this harness. Never call confirm with invented landing coordinates.
}
const onlyRead={get length(){return store.length},key:(i:number)=>store.key(i),getItem:(k:string)=>store.getItem(k)}
const book=new SaveBook(source?onlyRead as Storage:store)
if(!book.writable||book.data.enabled.length)throw Error('unsupported slot or installed packs')
if(source&&(JSON.stringify(book.data)!==existing||JSON.stringify(legacyView(book.data))!==store.getItem(OLD)))throw Error('unexpected test progress')
const persist=()=>{if(!book.persist())throw Error('save refused')}
persist()
const unavailable=()=>{throw Error('not a gameplay test')}
const notes=fieldNotes(book.data.visits,unavailable)
const observation=notes('windward')
const report=(p:any)=>console.log('QA877 '+JSON.stringify(p))
const el=(name:string)=>document.getElementById(name)!
const menu=document.querySelector('dialog')!
manage({packs:[],slots:[],writable:true} as any,book,{points:[]} as any,persist,unavailable)
el('settings').onclick=()=>{el('options').hidden=false;el('journey').hidden=true;el('title').textContent='世界设置';menu.showModal()}
el('close').onclick=()=>menu.close()
for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{
 const t=(e.target as Element).closest('button,summary')as HTMLElement|null
 if(!t)return
 const b=e as PointerEvent
 report({event:type,which:t.id||t.dataset.action||t.tagName,x:b.clientX,y:b.clientY,device:b.pointerType,
  trusted:e.isTrusted,hit:t.contains(document.elementFromPoint(b.clientX,b.clientY)),activated:navigator.userActivation?.isActive})
},true)
document.addEventListener('change',async e=>{
 const input=e.target as HTMLInputElement
 if(input.id!=='saveFile')return
 const f=input.files?.[0]
 if(!f)return
 const b=await f.arrayBuffer()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('')
 report({selected:true,input:input.id,bytes:b.byteLength,sha:hash,trusted:e.isTrusted})
},true)
el('loading').remove()
// The port requires a visible, ready document. This flag refers only to this isolated DOM.
document.body.dataset.ready='1'
report({mounted:true,sourceReadOnly:source,existing:existing!==null,parsed:observation.collected,
 badge:observation.collected?observation.badge:null,backup:book.hasBackup(),secure:isSecureContext,origin:location.href==='https://appassets.androidplatform.net/index.html'})
