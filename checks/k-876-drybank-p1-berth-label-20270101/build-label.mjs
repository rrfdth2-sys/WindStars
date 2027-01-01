// Explicit P1 CSS overlay. Work only on a new, private QA tree on the same filesystem.
// Existing asset files are shared read-only. New files are exclusive and never reused.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
process.umask(0o077)
const [base,out]=process.argv.slice(2).map(v=>path.resolve(v))
const here=path.dirname(fileURLToPath(import.meta.url))
const read=(dir,n)=>fs.readFileSync(path.join(dir,n)),sha=b=>createHash('sha256').update(b).digest('hex')
const encode=x=>Buffer.from(JSON.stringify(x))
const id=JSON.parse(read(here,'identity.json')),src=JSON.parse(read(here,'source.json'))
assert.equal(sha(read(here,'identity.json')),'7403ad156a19094808ae580b6be4873b33cfd878275cc71f3c423366711a7eb9')
assert(!fs.existsSync(out)&&!out.startsWith(base+path.sep))
const boot=read(base,'desktop.mjs')
assert.equal(sha(boot),id.app.launcher)
for(const [n,want]of Object.entries(id.app.add))assert.equal(sha(read(base,n)),want)
const p1=await import(pathToFileURL(path.join(base,'desktop.mjs')))
const prev=p1.desktopAssets()
assert.equal(sha(encode(prev.files)),id.app.web)
const originals=p1.inventory(base)
assert.equal(originals.length,124)
const css='assets/index-7VF0IE2q.css',origin=read(base,'web/'+css),patch=read(here,'p1-driving.css')
assert(!prev.patched.has(css)&&sha(origin)==='cd8d22e1112e04d76d96251841c5d5623cd6d237a3df7e091b1bda49df532f72')
assert.equal(sha(patch),src.append)
assert.equal(sha(read(here,'p1-driving.patch')),src.patch)
const changed=Buffer.concat([origin,Buffer.from('\n'),patch])
assert.equal(src.row,'4fed16d6270ef7ef2bf57afd424a7a57af19593b5a5a9fc4da01ce36809de5a4')
const tail=read(here,'berth-label.css')
assert.equal(sha(tail),src.label)
const split=changed.length-tail.length-1
assert.equal(sha(changed.subarray(0,split)),'f16c69f836e0763314cdefa908f9c0f345475d76b0b9549ab1ade86c004239f7')
assert.deepEqual(changed.subarray(split),Buffer.concat([Buffer.from('\n'),tail]))
const rows=JSON.parse(read(base,'desktop-update.json')),stride=24576,blocks=[]
assert.equal(rows.length,15)
for(let k=0;k<changed.length;k+=stride){
 const dictionary=origin.subarray(Math.max(0,k-1024),k+stride+1024)
 blocks.push(deflateSync(changed.subarray(k,k+stride),{dictionary,level:9}).toString('base64'))
}
rows.push([css,css,changed.length,sha(changed),blocks])
const payload=encode(rows),files=prev.files.map(v=>v.name===css?{name:css,bytes:changed.length,sha256:sha(changed)}:v)
const manifest=sha(encode(files))
const profile='R8-63-127K-DryBank-Desktop-P1-BerthLabel-QA-20270101'
let script=boot.toString()
for(const [from,to]of [['desktop-update.json','label-update.json'],[id.app.add['desktop-update.json'],sha(payload)],
  ['rows.length,15','rows.length,16'],[id.app.web,manifest],['R8-63-127K-DryBank-Desktop-P1-20270101',profile]]){
 assert.equal(script.split(from).length,2,from);script=script.replace(from,to)
}
fs.mkdirSync(out,{mode:0o700})
for(const f of originals){
 const dest=path.join(out,f.name)
 fs.mkdirSync(path.dirname(dest),{recursive:true,mode:0o700})
 fs.linkSync(path.join(base,f.name),dest)
}
for(const [n,b]of [['label.mjs',script],['label-update.json',payload]])fs.writeFileSync(path.join(out,n),b,{flag:'wx'})
const pilot=await import(pathToFileURL(path.join(out,'label.mjs')))
assert.equal(pilot.entry,p1.entry)
const after=pilot.desktopAssets()
assert.deepEqual(after.files,files)
assert.deepEqual(after.patched.get(css),changed)
assert.deepEqual(changed.subarray(0,origin.length),origin)
assert.deepEqual(after.files.filter((f,j)=>f.sha256!==prev.files[j].sha256).map(f=>f.name),[css])
for(const [n,b]of prev.patched)assert.deepEqual(after.patched.get(n),b)
const art=files.filter(f=>!f.name.startsWith('assets/')&&f.name!=='index.html')
assert.equal(art.length,70);assert.equal(sha(encode(art)),id.app.art)
for(const [boot,want]of [['label.mjs',manifest],['desktop.mjs',id.app.web]]){
 assert.equal(execFileSync(process.execPath,[boot,'--verify'],{cwd:out,encoding:'utf8'}).trim(),'OK 101 '+want)
}
assert.deepEqual(p1.inventory(base),originals)
console.log(JSON.stringify({before:id.app.web,row:'c602650d1d2f82a6e2385d0592217864ad2283d9c77285227f16d09b7dd0a48e',after:manifest,priorSource:src.before,candidateSource:src.after,
    method:'One original P1 CSS asset plus newline and exact source delta; same asset name, isolated profile',
    changed:css,originalCSS:sha(origin),candidateCSS:sha(changed),assetCount:101,unchanged:100,art:sha(encode(art)),artCount:70,
    railChunk:files.find(v=>v.name.startsWith('assets/m02-dual-entry-')),profile,launcher:sha(script),payload:sha(payload),
    jsChanges:0,identity:sha(read(here,'identity.json')),priorLauncherRetained:true,originalEntry:p1.entry===pilot.entry},null,1))
