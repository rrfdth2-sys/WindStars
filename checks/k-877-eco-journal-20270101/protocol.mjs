// Isolated v2 codec and error cases only. The completed note is read from the real CPU journey.
// No export blob, save record, profile, credentials or raw player state leaves the temporary directory.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const [base,current,lib,replay]=process.argv.slice(2).map(x=>resolve(x))
const J=JSON.stringify, sha=b=>createHash('sha256').update(b).digest('hex')
const {buildSync}=createRequire(import.meta.url)(join(lib,'esbuild'))
const pins=JSON.parse(read(new URL('./source.json',import.meta.url)))
for(const f of ['src/core/save.ts','src/core/u01-v2-copy.ts','src/core/m02-save-scope.ts','src/core/files.ts','src/core/manage.ts','src/core/protocol.ts']){
 assert.equal(sha(read(join(base,f))),sha(read(join(current,f))))
 if(pins.retained[f])assert.equal(sha(read(join(current,f))),pins.retained[f])
}
const notes='src/preview/m04-tour/notes.ts'
assert.equal(sha(read(join(current,notes))),pins.changed[notes].new)
async function load(directory,extra=false){
 const contents='export * from "./src/core/save.ts";export * from "./src/core/u01-v2-copy.ts";'+(extra?'export * from "./'+notes+'";':'')
 const result=buildSync({stdin:{contents,loader:'ts',resolveDir:directory},platform:'node',format:'esm',bundle:true,write:false,define:{'import.meta.env':J({VITE_WS_M02_UNIFIED:'1'})}})
 return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
}
const old=await load(base),sys=await load(current,true)
const {SLOT,RESTORE,OLD,ORIGINAL,SaveBook,decodeSave,copyPrefix,prepareV2Copy,fieldNotes}=sys
for(const k of ['SLOT','RESTORE','OLD','ORIGINAL','copyPrefix'])assert.equal(sys[k],old[k])
const origin='https://appassets.androidplatform.net/index.html'
const prefix='windstars.mirror-perf.127k.'+copyPrefix
const keys=()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).sort()
const nav='windstars.u01-g-copy-v2.wayfinding.1'
assert.deepEqual(keys(),[prefix+SLOT,prefix+OLD,nav].sort())
const navHash=sha(localStorage.getItem(nav))
const source=localStorage.getItem(prefix+SLOT),mirror=localStorage.getItem(prefix+OLD)
const prior=JSON.parse(read(join(replay,'B2/route.jsonl'),'utf8').trim().split('\n').at(-1))
assert.equal(prior.event,'exit');assert.equal(sha(source),prior.storage.sha)
const expected='windstars.base.journal.windward'
const notesOnly=d=>d.visits.filter(v=>v.startsWith('windstars.base.journal.'))
class Isolated extends Map{
 get length(){return this.size}
 getItem(k){return this.get(k)??null}
 setItem(k,v){if(this.fail===k)throw Error('fixture quota');this.set(k,String(v))}
 key(i){return [...this.keys()][i]??null}
 removeItem(k){this.delete(k)}
}
const from=new Isolated([[SLOT,source],[OLD,mirror]])
const original=new SaveBook(from)
assert(original.writable)
assert.deepEqual(notesOnly(original.data),[expected])
const exported=await original.export()
const checked=await decodeSave(exported)
assert.deepEqual(checked,original.data)
assert.deepEqual(await old.decodeSave(exported),checked)
const empty=new Isolated(),dest=new SaveBook(empty)
const backup=empty.getItem(SLOT)
assert.deepEqual(dest.data.visits,[])
assert.equal(JSON.parse(backup).saveSchemaVersion,2)
const emptyOld=await new old.SaveBook(new Isolated()).export()
assert.deepEqual((await decodeSave(emptyOld)).visits,[])
assert.deepEqual((await decodeSave('{"open":[0,3],"found":[3]}')).visits,[])
assert.equal(empty.getItem(SLOT),backup)
await assert.rejects(decodeSave(exported.replace('journal.windward','journal.changed')),/校验失败/)
await assert.rejects(decodeSave('{"open":[999],"found":[]}'))
assert.equal(empty.getItem(SLOT),backup);assert(!dest.hasBackup())
dest.restore(checked)
assert(!dest.writable&&!dest.persist())
assert.equal(empty.getItem(RESTORE),backup)
const cold=new SaveBook(empty)
assert(cold.writable&&cold.hasBackup())
assert.deepEqual(cold.data,checked)
assert.deepEqual(await decodeSave(await cold.export(true)),JSON.parse(backup))
assert.deepEqual(notesOnly(cold.data),[expected])
assert(cold.persist())
assert.equal(empty.getItem(OLD),mirror)
assert(!empty.has(ORIGINAL))
const bad=[]
for(const [label,v]of [['broken','{'],['missing-list',J({...checked,visits:undefined})],['unsupported-schema',J({...checked,saveSchemaVersion:3})],['invalid-id',J({...checked,visits:['not a valid id']})],['duplicate',J({...checked,visits:[...checked.visits,expected]})]]){
 const box=new Isolated([[copyPrefix+SLOT,v]])
 assert.throws(()=>prepareV2Copy(box,origin),/存档保护/)
 assert.equal(box.size,1)
 assert.equal(box.getItem(copyPrefix+SLOT),v)
 bad.push(label)
}
const unit=[]
for(const [k,name]of Object.entries({roost:'月耳菌上的夜哨',aerie:'云环逐隼',cascade:'一滴过双檐',windward:'风写在松梢',brook:'芦汀见鹿'})){
 const box=new Isolated(),book=new SaveBook(box)
 const emptyRaw=box.getItem(SLOT)
 let count=0
 const a=fieldNotes(book.data.visits,()=>{count++;return book.persist()})(k)
 assert(!a.collected&&book.data.visits.length===0)
 assert.equal(a.finish(),'已收录 · '+name)
 const cached=box.getItem(SLOT)
 assert.equal(a.finish(),'再访 · '+name)
 const book2=new SaveBook(box)
 const b=fieldNotes(book2.data.visits,()=>{throw Error('repeat must not save')})(k)
 assert(b.collected&&a.collected)
 assert.equal(b.finish(),'再访 · '+name)
 assert.equal(count,1);assert.equal(box.getItem(SLOT),cached)
 assert.deepEqual(book2.data,{...JSON.parse(emptyRaw),visits:['windstars.base.journal.'+k]})
 const fail=new Isolated(),badBook=new SaveBook(fail)
 fail.fail=SLOT
 const blocked=fieldNotes(badBook.data.visits,()=>badBook.persist())(k)
 assert.match(blocked.finish(),/未确认保存/)
 assert.equal(blocked.collected,false);assert.deepEqual(badBook.data.visits,[]);assert.equal(fail.getItem(SLOT),emptyRaw)
 const denied=fieldNotes([],()=>false)(k)
 assert.match(denied.finish(),/未确认保存/);assert(!denied.collected)
 unit.push({key:k,id:book2.data.visits[0],saveCalls:count,revisit:b.message,quota:blocked.message})
}
const threshold=Array.from({length:8192},(_,i)=>'windstars.test.'+i)
const full=fieldNotes(threshold,()=>{throw Error('full visits should not save')})('roost')
assert.match(full.finish(),/已满/);assert.equal(threshold.length,8192);assert(!full.collected)
assert.equal(localStorage.getItem(prefix+SLOT),source);assert.equal(localStorage.getItem(prefix+OLD),mirror)
assert.equal(localStorage.length,3);assert.equal(sha(localStorage.getItem(nav)),navHash)
console.log(J({layer:'real CPU B2 receipt, original codec, isolated in-memory destination; fixture-only checks below do not simulate earned visits',naturalSHA:sha(source),oldMirrorSHA:sha(mirror),exportDigest:sha(exported),exportBytes:Buffer.byteLength(exported),restoreBackup:sha(backup),restoredSHA:sha(empty.getItem(SLOT)),samePayload:empty.getItem(SLOT)===source,oldParserAccepts:true,oldV2EmptyList:true,legacyEmptyVisits:true,pagehideAfterRestorePrevented:true,invalidCopyRejected:bad,wrongChecksumBlocked:true,readOnlySource:true,unitOnly:unit,fullListRefused:true,menuFilePicker:'NOT RUN'}))
