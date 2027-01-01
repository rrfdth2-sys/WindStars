// Run only on a new QA copy. Compare all effective assets with P1 and the separately tested CSS candidate.
import assert from 'node:assert/strict'
import { readFileSync, lstatSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
const here=dirname(fileURLToPath(import.meta.url)), [app,tested]=process.argv.slice(2).map(x=>resolve(x))
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=(p,n)=>readFileSync(join(p,n))
const info=JSON.parse(read(here,'build.json'))
const delta=join(app,'P1-Driving-QA')
for(const [n,h] of Object.entries(info.guarded))assert.equal(sha(read(app,n)),h)
for(const [n,m] of Object.entries(info.added))assert.equal(sha(read(delta,n)),m.sha256)
assert.equal(sha(read(tested,'label.mjs')),'0e8420995cd22d26bb2efed1cab2d226b3af3dbc6ddaa18761df8abf685b02bd')
assert.equal(sha(read(tested,'label-update.json')),'1b83b8ae26a9c3c51c25d1be0689ea0404bc05c6437a531234a82156cef0733e')
const load=(p,n)=>import(pathToFileURL(join(p,n)))
const plain=await load(app,'desktop.mjs'),known=await load(tested,'label.mjs'),qa=await load(delta,'driving.mjs')
assert.equal(qa.root,app);assert.equal(plain.entry,qa.entry);assert.equal(known.entry,qa.entry)
assert.equal(qa.expected,info.web);assert.equal(plain.expected,info.p1);assert.equal(known.expected,info.web)
const prev=plain.desktopAssets(),old=known.desktopAssets(),next=qa.desktopAssets()
assert.equal(sha(JSON.stringify(prev.files)),info.p1)
assert.equal(sha(JSON.stringify(next.files)),info.web)
assert.deepEqual(next.files,old.files)
assert.deepEqual(qa.desktopAssets().files,next.files)
assert.equal(next.files.length,101)
assert.equal(prev.patched.size,15);assert.equal(next.patched.size,16)
function bytes(p,x,n){return x.patched.get(n)??read(p,'web/'+n)}
let same=0,js=0
const changed=[]
for (const f of next.files){
 const n=f.name,b=bytes(app,next,n)
 assert.equal(sha(b),f.sha256);assert.equal(b.length,f.bytes)
 assert.deepEqual(b,bytes(tested,old,n))
 const a=bytes(app,prev,n)
 if(!a.equals(b)){
  assert.equal(n,info.css)
  assert.equal(sha(a),info.cssBefore);assert.equal(sha(b),info.cssAfter)
  assert.deepEqual(b,Buffer.concat([a,Buffer.from('\n'),read(delta,'p1-driving.css')]))
  changed.push(n)
 }else{same++;if(n.endsWith('.js'))js++}
}
assert.equal(same,100);assert.deepEqual(changed,[info.css])
const art=next.files.filter(f=>!f.name.startsWith('assets/')&&f.name!=='index.html')
assert.equal(art.length,70);assert.equal(sha(JSON.stringify(art)),info.art)
const code=read(delta,'driving.mjs').toString(),p1=read(app,'desktop.mjs').toString()
assert(code.includes(info.profile)&&!code.includes('R8-63-127K-DryBank-Desktop-P1-20270101'))
const sameBody=s=>s.slice(s.indexOf('  const executablePath='),s.indexOf('if(process.argv[1]')).replace('WindStars P1 Driving QA ·','WindStars DryBank Desktop P1 ·')
assert.equal(sameBody(code),sameBody(p1))
assert(!code.includes('localStorage')&&!code.includes('sessionStorage')&&!code.includes('copyFile')&&!code.includes('readFileSync('))
assert(code.includes("import(pathToFileURL(join(root,'desktop-save.mjs')))")&&code.includes('installSavePort(page,test?.directory??homedir())'))
console.log(JSON.stringify({stockWeb:info.stockWeb,p1Web:info.p1,candidate:info.web,matchedTestedFiles:101,unchangedFromP1:same,unchangedGameJS:js,changed,art:art.length,artSHA256:info.art,bridge:sha(read(app,'desktop-save.mjs')),sameGameEntry:true,profile:info.profile,repeatReadIdentical:true,changedOnDisk:0},null,1))
