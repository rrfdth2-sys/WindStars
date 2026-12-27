// Disposable desktop candidate: only the Web manifest, count and separate profile name change.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write,mkdirSync,linkSync,existsSync} from "node:fs"
import {resolve,join,dirname} from "node:path"
import {pathToFileURL} from "node:url"
import {createHash} from "node:crypto"
import {spawnSync} from "node:child_process"
process.umask(0o077)
const [original,web,out]=process.argv.slice(2).map(x=>resolve(x))
assert(out&&!existsSync(out),"BUNDLE69 TOUR_WEB NEW_BUNDLE")
const hash=b=>createHash("sha256").update(b).digest("hex")
const base=read(join(original,"play.mjs"))
assert.equal(hash(base),"146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf")
const host=await import(pathToFileURL(join(original,"play.mjs")))
const old=host.validate()
const list=host.inventory(web),receipt=JSON.parse(read(web+".proof.json"))
assert.equal(receipt.status,"PASS")
assert.equal(hash(JSON.stringify(list)),receipt.web.sha256)
assert.equal(receipt.web.sha256,"c31c63591750b8ad8c40ad9c1b1fa4aa50005fad67406600d59c72d14632e55b")
assert.equal(list.length,101)
assert.equal(receipt.original.sha256,host.expected)
const start="Start-WindStars.cmd"
assert.equal(hash(read(join(original,start))),"6ef82c9f0cd7f95e2c18e8e116307a3599b03b35697802bf99117cdd44e7d398")
const script=base.toString().replace(host.expected,receipt.web.sha256).replace("web.length,100","web.length,101")
  .replace("'R8-69','Profile'","'R8-69-M04-07','Profile'")
assert(script.includes("'R8-69-M04-07','Profile'"))
mkdirSync(out)
const add=(src,k)=>{mkdirSync(dirname(join(out,k)),{recursive:true});linkSync(src,join(out,k))}
for(const f of list)add(join(web,f.name),"web/"+f.name)
for(const f of host.inventory(join(original,"runtime")))add(join(original,"runtime",f.name),"runtime/"+f.name)
add(join(original,start),start)
write(join(out,"play.mjs"),script,{flag:"wx"})
const child=spawnSync(process.execPath,[join(out,"play.mjs"),"--verify"],{encoding:"utf8"})
assert.equal(child.status,0,child.stderr)
console.log(JSON.stringify({entry:host.entry,source:host.expected,originalFiles:old.length,originalLauncher:hash(base),launcher:hash(script),
  start:hash(read(join(out,start))),runtime:17,verify:child.stdout.trim(),profileSeparate:true},null,2))
