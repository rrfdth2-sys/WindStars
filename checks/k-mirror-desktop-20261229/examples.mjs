// Construct two legal synthetic files off-line. Only the game's file picker imports them.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
process.umask(0o077)
const [code,mirror,out]=process.argv.slice(2).map(x=>resolve(x))
const h=b=>createHash('sha256').update(b).digest('hex')
assert.equal(h(read(join(mirror,'prepare.mjs'))),'d77410ca03fb7ccdd76df3bb85d8fc5775637232bdbc6dc619fb98070479f92a')
assert.equal(h(read(join(code,'src/core/save.ts'))),'f4d499313a275ac851865afacda5a8de9ecf3c6b2a7dbd5d23c464c7a227d371')
const binary=createRequire(join(code,'package.json'))('esbuild').buildSync({entryPoints:[join(code,'src/core/save.ts')],platform:'node',format:'esm',bundle:true,write:false,logLevel:'silent'}).outputFiles[0].contents
const {SaveBook,SITE_IDS,STAR_IDS,decodeSave}=await import('data:text/javascript;base64,'+Buffer.from(binary).toString('base64'))
mkdirSync(out,{mode:0o700})
execFileSync(process.execPath,[join(mirror,'prepare.mjs'),out],{cwd:code})
const reference=JSON.parse(read(join(mirror,'inputs.json'))),result={}
for(const [label,position,stars,quest,point] of [['A','station',[3,11,21],'dawn',4],['B','lake',[8],'dusk',1]]){
 const basis=read(join(out,position+'.local.json'),'utf8')
 assert.equal(h(basis),reference[position].sha)
 const data=await decodeSave(basis)
 data.unlocked.push(SITE_IDS[point])
 data.stars=stars.map(n=>STAR_IDS[n])
 data.quests=['windstars.cloud-harbor.'+quest+'.beacon']
 data.prefs.volume=label==='A'?.37:.69
 data.prefs.shake=true
 const s=new Map(),book=new SaveBook({getItem:k=>s.get(k)??null,setItem:(k,v)=>s.set(k,v)})
 assert(book.writable)
 book.data=data
 assert(book.persist())
 const bytes=await book.export()
 assert.deepEqual(await decodeSave(bytes),data)
 assert(!data.enabled.length&&!data.clock.flow&&data.prefs.quality===2&&!data.prefs.adaptive)
 write(join(out,label+'.local.json'),bytes,{mode:0o600,flag:'wx'})
 result[label]={basis:position,source:reference[position].sha,file:h(bytes),payloadHash:JSON.parse(bytes).sha256,sites:data.unlocked.length,stars:data.stars.length,quests:data.quests.length,volume:data.prefs.volume}
}
const b=JSON.parse(read(join(out,'A.local.json')))
b.sha256='0'.repeat(64)
const broken=JSON.stringify(b)
await assert.rejects(decodeSave(broken),/校验失败/)
write(join(out,'invalid.local.json'),broken,{flag:'wx',mode:0o600})
write(join(out,'inputs-summary.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(result))
