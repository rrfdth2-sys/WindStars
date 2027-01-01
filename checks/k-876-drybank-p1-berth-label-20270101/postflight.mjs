// Check the two offline entry paths again, independent of the test browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,resolve,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
const root=dirname(fileURLToPath(import.meta.url)),[original,pilot]=process.argv.slice(2).map(q=>resolve(q))
const sha=v=>createHash('sha256').update(v).digest('hex'),read=(p,n)=>readFileSync(join(p,n))
const build=JSON.parse(read(root,'build.json')),id=JSON.parse(read(root,'identity.json'))
assert.equal(sha(read(original,'desktop.mjs')),id.app.launcher)
assert.equal(sha(read(pilot,'label.mjs')),build.launcher)
assert.equal(sha(read(pilot,'label-update.json')),build.payload)
const p1=await import(pathToFileURL(join(original,'desktop.mjs'))),row=await import(pathToFileURL(join(pilot,'label.mjs')))
const prior=p1.inventory(original),now=row.inventory(pilot)
assert.equal(prior.length,124)
assert.deepEqual(now.filter(r=>!['label.mjs','label-update.json'].includes(r.name)),prior)
assert.equal(now.length,126)
const base=p1.desktopAssets(),next=row.desktopAssets()
assert.equal(sha(JSON.stringify(base.files)),build.before);assert.equal(sha(JSON.stringify(next.files)),build.after)
const body=(d,p,n)=>d.patched.get(n)??read(p,'web/'+n)
let keep=0,changed=0
for(const f of base.files){
 const n=f.name,b=body(base,original,n),a=body(next,pilot,n)
 assert.equal(sha(b),f.sha256);assert.equal(sha(a),next.files.find(q=>q.name===n).sha256)
 if(!a.equals(b)){
   assert.equal(n,build.changed)
   assert.deepEqual(a,Buffer.concat([b,Buffer.from('\n'),read(root,'p1-driving.css')]))
   changed++
 }else keep++
}
assert.equal(keep,100);assert.equal(changed,1)
const cmds=['play.mjs','desktop.mjs','label.mjs']
const verify=Object.fromEntries(cmds.map(n=>[n,execFileSync(process.execPath,[n,'--verify'],{cwd:pilot,encoding:'utf8'}).trim()]))
assert.deepEqual(verify,{...id.app.verify,'label.mjs':'OK 101 '+build.after})
const src=JSON.parse(read(root,'source.json'));assert.equal(sha(read(root,'berth-label.css')),src.label)
console.log(JSON.stringify({verify,unchangedOriginal:prior.length,isolatedOverlayAdditions:now.length-prior.length,identicalWeb:keep,changedWeb:changed,only:build.changed,
  javascriptChanges:0,cssAppend:sha(read(root,'p1-driving.css')),browserClosed:JSON.parse(read(root,'summary.json')).closed.disconnected},null,1))
