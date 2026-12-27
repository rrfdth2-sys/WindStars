// Verify a GitHub readback on a new private shadow. Git never operates on the host or the working candidate.
import assert from "node:assert/strict"
import {readFileSync as read,existsSync,mkdirSync,linkSync,copyFileSync,realpathSync} from "node:fs"
import {resolve,dirname,join} from "node:path"
import {createHash} from "node:crypto"
import {pathToFileURL} from "node:url"
import {spawnSync} from "node:child_process"
process.umask(0o077)
const [checks,base,privateRoot,patchFile,fresh]=process.argv.slice(2).map(x=>resolve(x))
assert(fresh&&!existsSync(fresh),"CHECKS57 WORK69 NEW FETCHED_PATCH NEW_SHADOW")
assert(!realpathSync(dirname(fresh)).startsWith(realpathSync(base)+"/")&&realpathSync(dirname(fresh))!==realpathSync(base))
const sha=b=>createHash("sha256").update(b).digest("hex")
const lib=join(checks,"inputs.mjs")
assert.equal(sha(read(lib)),"a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262")
const {source,json,webInventory,baseEnv}=await import(pathToFileURL(lib))
const work=join(privateRoot,"work"),p=read(patchFile)
assert.equal(sha(p),"72f25c0ea931d74f24e1943a79384ca5b11b26fde0eb31f3eaaf3bceb022703d")
const blob=createHash("sha1").update("blob "+p.length+"\0").update(p).digest("hex")
assert.equal(blob,"19211b8ee015de93c4826aff452dfd9f8e8b2360")
assert.deepEqual(p,read(join(work,"tour-on-69.patch")))
const orig=join(base,"coach"),reference=source(orig),on=source(join(work,"coach"))
assert.equal(reference.sha256,"87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f")
assert.equal(on.sha256,"872ac9a6f674ede6d4a0dbf9df14c9da617b7f4415439b639f444b77087e7a83")
assert.deepEqual(source(join(work,"restore")),reference)
const touched=Object.keys(on.files).filter(k=>on.files[k]!==reference.files[k])
assert.deepEqual(touched,json(join(work,"stage.json")).changed.map(x=>x.file))
assert.deepEqual([...p.toString().matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(x=>x[1]),touched)
mkdirSync(fresh)
let linked=0
for(const k of Object.keys(reference.files)){
  const from=join(orig,k),to=join(fresh,k)
  mkdirSync(dirname(to),{recursive:true})
  if(touched.includes(k))copyFileSync(from,to)
  else{linkSync(from,to);linked++}
}
assert.equal(linked,845)
assert.deepEqual(source(fresh),reference)
function git(...args){
  const r=spawnSync("git",args,{cwd:fresh,env:baseEnv(),encoding:"utf8"})
  assert.equal(r.status,0,r.stderr)
  return r.stdout
}
for(const rev of [false,true]){
  const cmd=["apply",...(rev?["--reverse"]:[])]
  git(...cmd,"--check",patchFile)
  git(...cmd,patchFile)
  assert.deepEqual(source(fresh),rev?reference:on)
}
assert.deepEqual(source(orig),reference)
const original=webInventory(join(base,"web-coach")),off=webInventory(join(privateRoot,"web-off"))
const tour=webInventory(join(privateRoot,"web-tour"))
assert.deepEqual(off,original)
assert.equal(off.manifest.sha256,"809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a")
assert.equal(tour.manifest.sha256,"c31c63591750b8ad8c40ad9c1b1fa4aa50005fad67406600d59c72d14632e55b")
assert.deepEqual(tour.fixed,off.fixed)
const game=await import(pathToFileURL(join(privateRoot,"bundle/play.mjs")))
assert.deepEqual(game.validate(),tour.files)
assert.equal(sha(read(join(privateRoot,"bundle/Start-WindStars.cmd"))),"6ef82c9f0cd7f95e2c18e8e116307a3599b03b35697802bf99117cdd44e7d398")
const report={status:"PASS",commit:"d84e976a883db3803c6fd940616461e352e05e2f",blob,bytes:p.length,sha256:sha(p),
  git:git("--version").trim(),checkedFiles:touched.length,linked,forward:on.sha256,reverse:reference.sha256,
  afterTests:{sourceIntact:true,hostFiles:reference.count,privateFiles:on.count,off:off.manifest,tour:tour.manifest,
    offReceiptExact:true,fixed:tour.fixed.length,launcherAndCmdVerified:true}}
console.log(JSON.stringify(report,null,2))
