// A06. Called only by qa.py following the pinned isolated menu harness.
// Simulated DOM / storage / ports. The only input file is a previously closed, anonymous QA export.
const priorFile=read(process.argv[3])
const priorSha='c8babfa6363f5ac2ac3183551a1942b28aa9512bf9e63fe372a0412d3c1c47af'
assert.equal(priorFile.length,782);assert.equal(sha(priorFile),priorSha)
const envelope=JSON.parse(priorFile),payload=envelope.payload,data=JSON.parse(payload)
assert.equal(sha(payload),envelope.sha256)
assert.equal(data.saveSchemaVersion,2)
assert.deepEqual(data.visits,['windstars.base.trail.summit','windstars.base.journal.windward'])
const old=new Blob([priorFile])
const corrupted=new Blob([priorFile.toString().replace('journal.windward','journal.cascade')])
const bad=fixture({[back]:'synthetic-incomplete'})
assert.throws(()=>bad.ctx.start(),/存档保护/)
test('damaged A06 scope stops before any prior slot reads',!bad.writes.length&&bad.protectedValues())
const urlGuard=fixture()
urlGuard.ctx.location.href=url+'?other=1'
assert.throws(()=>urlGuard.ctx.start(),/存档保护/)
test('unexpected entry fails before storage',!urlGuard.writes.length&&!urlGuard.reads.length)
const trial=fixture()
const pending=trial.ctx.start()
assert.throws(()=>pending.confirm(false,[],null),/存档保护/)
test('failed world confirmation does not seed a slot',!trial.writes.length&&trial.protectedValues())
const g=fixture(), b=g.begin()
const fresh=g.mem.get(main),mirror=g.mem.get(legacy),count=g.writes.length
const untouched=()=>g.mem.get(main)===fresh&&g.mem.get(legacy)===mirror&&!g.mem.has(back)&&count===g.writes.length&&g.protectedValues()
test('new v2 slot separated from A01-A05, desktop, earlier preview and original',untouched()&&JSON.parse(fresh).visits.length===0)
g.send('windstars-frame-v1')
await g.fire('exportSave')
test('frame port cannot export a save and HTTP 200 cannot activate desktop bridge',g.text().includes('没有可用的存档导出通道')&&g.files.length===0&&g.requests.join()==='WindStars-save.json'&&!g.calls.length)
await g.choose(old)
test('previous journal save previews without write',g.item('confirm')&&untouched())
g.item('cancel').onclick()
test('cancel leaves backup and both slots alone',!g.item('confirm')&&g.text()==='未变更'&&untouched())
await g.choose(corrupted)
test('mismatched envelope refuses changed journal and leaves slots alone',g.text().includes('存档校验失败')&&!g.item('confirm')&&untouched())
await g.choose(old)
test('valid selection clears previous failure, preserves pre-confirmation bytes',!g.text()&&g.item('confirm')&&untouched())
await g.item('confirm').onclick()
test('explicit restore receives original v2 bytes and stores pre-import backup',g.mem.get(main)===payload&&g.mem.get(back)===fresh&&g.writes.slice(count).join()===[back,main].join()&&g.mem.get(legacy)===mirror)
test('stale page cannot overwrite imported save',!b.persist()&&g.mem.get(main)===payload&&g.calls.join()==='reload')
const reopen=g.ctx.start()
const beforeGuard=g.writes.length
assert.throws(()=>reopen.confirm(true,[],null),/落脚点与旧进度不一致/)
assert.throws(()=>reopen.confirm(true,[],{...data.position,layer:'L-2'}),/落脚点与旧进度不一致/)
test('missing or wrong-layer position rejected without writing',beforeGuard===g.writes.length&&g.mem.get(main)===payload)
// A matching world result is an interface input, not a player spawn or new gameplay claim.
reopen.confirm(true,[],JSON.parse(payload).position)
const book=reopen.book
assert.equal(JSON.stringify(book.data),payload)
test('reopen exact natural journal payload',book.hasBackup()&&book.data.visits.length===2&&book.data.stars.length===data.stars.length&&g.protectedValues())
const savesBefore=g.writes.length
const wind=g.api.notes(book.data.visits,()=>{assert.fail('repeat visit wrote progress')})('windward')
test('existing note returns repeat message without writing',wind.collected&&wind.finish()==='再访 · 风写在松梢'&&savesBefore===g.writes.length&&g.mem.get(main)===payload)
const frozenSnapshot=JSON.stringify(book.data)
const refused=g.api.notes(book.data.visits,()=>false)('brook')
test('unsaved visit rolls back without reward or added ID',refused.finish().includes('未确认保存')&&!refused.collected&&JSON.stringify(book.data)===frozenSnapshot&&savesBefore===g.writes.length)
g.api.manage({packs:[],slots:[],writable:true},book,{points:[]},()=>book.persist(),()=>{})
g.send('windstars-export-v1')
const decode=m=>{assert(m.startsWith('save:'));return Buffer.from(m.slice(5),'base64')}
await g.fire('exportSave')
test('Android save re-export matches all 782 original bytes',g.files.length===1&&decode(g.files[0]).equals(priorFile)&&g.requests.length===1)
g.el('content').ontoggle()
await g.fire('exportPrevious')
test('previous backup exported by save port, not frame port',g.files.length===2&&JSON.parse(decode(g.files[1])).payload===fresh&&g.mem.get(back)===fresh)
const firstNormal=g.writes.length
test('export refreshed only the legacy mirror after restore and further saves leave all bytes alone',g.writes.slice(count).join()===[back,main,legacy].join()&&book.persist()&&g.mem.get(main)===payload&&g.mem.get(back)===fresh&&g.writes.length===firstNormal)
const after=JSON.parse(g.mem.get(legacy))
test('compatibility mirror still only carries open and found',Object.keys(after).sort().join()==='found,open'&&after.found.length===data.stars.length&&after.open.length===data.unlocked.length)
const collision=fixture()
collision.begin()
await collision.choose(old)
collision.mem.set(main,'synthetic-concurrent-change')
await collision.item('confirm').onclick()
test('concurrent update blocks restore and backup',collision.text().includes('另一页面')&&!collision.mem.has(back)&&!collision.calls.length)
const prior04=read(0),oldBlob=new Blob([prior04])
const preJournal=JSON.parse(prior04)
assert(sha(preJournal.payload)===preJournal.sha256&&JSON.parse(preJournal.payload).visits.length===0)
const compat=fixture();compat.begin();await compat.choose(oldBlob)
test('earlier A04 menu export without notes previews',compat.item('confirm')&&!compat.mem.has(back))
await compat.item('confirm').onclick()
const preSlot=compat.ctx.start();preSlot.confirm(true,[],null)
test('pre-journal format loads, zero invented notes',compat.mem.get(main)===preJournal.payload&&preSlot.book.data.visits.length===0&&
 ['windward','roost','aerie','cascade','brook'].every(k=>!compat.api.notes(preSlot.book.data.visits,()=>{assert.fail('read-only')})(k).collected))
const all=[g,trial,collision,bad,urlGuard,compat]
test('no prior key values read, written or removed',all.every(x=>x.protectedValues()))
assert.equal(sha(read(process.argv[3])),priorSha)
console.log(JSON.stringify({scope:'Pinned A06 minified handlers in VM. Simulated DOM, storage, world confirmation and WebMessage ports. Actual prior test file, no player data. No Android runtime, gameplay or browser cold start.',
 entry:sha(s),cuts,checks,protectedKeys:Object.keys(seeded).length,priorValueReads:all.flatMap(x=>x.reads).filter(k=>!k.startsWith(pre)).length,
 importToExportOrder:g.writes.slice(count).map(k=>k===main?'main':k===legacy?'mirror':'backup'),oldKeyWrites:all.flatMap(x=>x.writes).filter(k=>!k.startsWith(pre)).length,slots:[main,legacy,back],sourceReadOnly:true,sourceFileSHA:priorSha,
 preJournalA04:{fixture:true,bytes:prior04.length,exportSHA:sha(prior04),notes:0},sourceBytes:priorFile.length,payloadSHA:sha(payload),restoredPayloadSHA:sha(g.mem.get(main)),newBackupSHA:sha(g.mem.get(back)),
 visitIDs:data.visits,allRestoredFields:Object.keys(data),reexportSHA:sha(decode(g.files[0])),androidSaveRequests:g.files.length,desktopOffers:0,
 boundary:'Prefix discovery may enumerate key names. Visit callbacks checked directly. No new gameplay claim.'},null,1))
