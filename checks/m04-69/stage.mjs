// Inputs are existing private directories. Nothing is installed into the original 69 tree.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,linkSync,symlinkSync,
        readdirSync,realpathSync,lstatSync} from "node:fs"
import {resolve,dirname,join} from "node:path"
import {createHash} from "node:crypto"
import {fileURLToPath,pathToFileURL} from "node:url"
import {spawnSync} from "node:child_process"
process.umask(0o077)
const [checks,host,donor,stage]=process.argv.slice(2).map(x=>resolve(x))
assert(stage&&!existsSync(stage),"CHECKS57 WORK69 M04_06 NEW_STAGE")
const self=dirname(fileURLToPath(import.meta.url))
const sha=x=>createHash("sha256").update(x).digest("hex")
const pin=(p,h)=>{const b=read(p);assert.equal(sha(b),h,p);return b}
const lib=join(checks,"inputs.mjs")
pin(lib,"a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262")
const {source,webInventory,save,sub}=await import(pathToFileURL(lib))
const orig=join(host,"coach"),root=join(stage,"coach"),base=source(orig)
const web=webInventory(join(host,"web-coach")).manifest
const recipe=JSON.parse(pin(join(host,"recipe.json"),"ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519"))
assert.equal(base.count,849)
assert.equal(base.sha256,"87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f")
assert.equal(Object.keys(recipe.flags).length,34)
assert.equal(web.files,100)
assert.equal(web.sha256,"809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a")
const m=JSON.parse(pin(join(donor,"checks/m04-ab/manifest.json"),"96bc2452a8efa9ac522ac4b5f9b7ea900fdcba5a081481a4ae87844e8c5be568"))
const mismatch=Object.keys(m.host).filter(k=>base.files[k]!==m.host[k])
assert.deepEqual(mismatch,["src/main.ts","src/game.ts","src/cartography/m02-dual-entry.ts","src/cartography/m02-world-ride.ts"])
const plugin="tools/m04-ab.mjs",bridge="tools/m04-69.mjs"
const approved=["src/preview/m04-d/ridge-dye.generated.json","src/preview/m04-d/ridge-tour.ts",
  "src/preview/m04-d/session.ts","src/preview/m04-tour/guide.ts","src/preview/m04-tour/paths.ts"]
const modules=Object.keys(m.modules)
assert.deepEqual(modules.filter(k=>m.modules[k]!==base.files[k]),[plugin,"tools/m04-ab-build.mjs",...approved])
const files=Object.fromEntries(Object.keys(m.host).map(k=>[k,base.files[k]]))
for(const k of modules){
  if(k===plugin||k==="tools/m04-ab-build.mjs")continue
  files[k]=m.modules[k]
  if(approved.includes(k))pin(join(donor,k),files[k])
}
for(const k of ["src/world/sealed-cells.ts","src/world/p0-owner53.ts","src/cartography/m02-coach-service.local.ts",
  "src/core/u01-v2-copy.ts","src/core/save.ts","src/character.ts","src/exploration/wayfinding.ts"])files[k]=base.files[k]
const proof={flags:recipe.flags,files,plan:m.planSHA256,sites:m.sitesSHA256}
const originalPlugin=read(join(orig,plugin),"utf8")
const edit=sub(originalPlugin,"export function pairedPlugins(env){",
  'import {tour69} from "./m04-69.mjs";\nexport function pairedPlugins(env){\n'+
  '  assert([undefined,"0","1"].includes(env.WS_M04_69));\n'+
  '  if(env.WS_M04_69==="1")return tour69(env);\n'+
  '  assert(!Object.keys(env).some(k=>/^(VITE_)?WS_M04_/.test(k)&&k!=="WS_M04_69"),"Legacy M04 flags refused on 69");')
const from=pin(join(donor,plugin),m.modules[plugin]).toString()
const start=from.indexOf("function attachRidge(source,tour){")
assert(start>0)
const adapter=read(join(self,"bridge.mjs"),"utf8")+"\nconst proof="+JSON.stringify(proof,null,2)+"\n"+from.slice(start)
const changes={[plugin]:edit,[bridge]:adapter,...Object.fromEntries(approved.map(k=>[k,read(join(donor,k))]))}
for(const k of Object.keys(changes))assert(k.startsWith("src/preview/m04-")||[plugin,bridge].includes(k))
assert(!realpathSync(dirname(stage)).startsWith(realpathSync(host)+"/"))
mkdirSync(stage)
const put=(f,b)=>{mkdirSync(dirname(f),{recursive:true});write(f,b,{flag:"wx"})}
let linked=0
for(const k of Object.keys(base.files)){
  if(Object.hasOwn(changes,k))continue
  const f=join(root,k)
  mkdirSync(dirname(f),{recursive:true})
  linkSync(join(orig,k),f)
  linked++
}
for(const [k,b] of Object.entries(changes))put(join(root,k),b)
mkdirSync(join(root,"node_modules"))
for(const dep of readdirSync(join(orig,"node_modules"))){
  if(dep.startsWith("."))continue
  const from=join(orig,"node_modules",dep)
  assert(lstatSync(from).isSymbolicLink(),dep)
  symlinkSync(realpathSync(from),join(root,"node_modules",dep),"dir")
}
const next=source(root),changed=Object.keys(next.files).filter(k=>next.files[k]!==base.files[k])
assert.deepEqual(changed.sort(),Object.keys(changes).sort())
assert.equal(next.count,852)
assert.equal(linked,845)
const g=(args,cwd=root)=>{let q=spawnSync("git",args,{cwd,encoding:"utf8"});assert.equal(q.status,0,q.stderr);return q.stdout}
const temp=join(stage,"diff"),shadow=join(stage,"restore")
mkdirSync(temp)
g(["init","-q"],temp)
for(const k of changed)if(base.files[k])put(join(temp,k),read(join(orig,k)))
g(["add","."],temp)
for(const k of changed){mkdirSync(dirname(join(temp,k)),{recursive:true});write(join(temp,k),changes[k])}
g(["add","-N","."],temp)
const patch=g(["diff","--no-ext-diff","--no-color","--no-renames","--full-index"],temp)
const p=join(stage,"tour-on-69.patch")
put(p,patch)
for(const k of Object.keys(next.files)){
  const file=join(shadow,k);mkdirSync(dirname(file),{recursive:true})
  if(changed.includes(k))put(file,read(join(root,k)))
  else linkSync(join(root,k),file)
}
for(const reverse of [true,false,true]){
  const args=["apply",...(reverse?["--reverse"]:[])]
  g([...args,"--check",p],shadow)
  g([...args,p],shadow)
  assert.deepEqual(source(shadow),reverse?base:next)
}
assert.deepEqual(source(orig),base)
const result={base:"f9ce431b961a466cb44cfa655973a391966fcc55",donor:"97debe97a421b4aa2603a4465ca3a841a817f89f",
  source69:base.sha256,files69:base.count,web,flags:Object.keys(recipe.flags).length,
  oldHostDifferencesKept69:mismatch,oldHostEqual:Object.keys(m.host).length-mismatch.length,
  candidate:next.sha256,count:next.count,linked,changed:changed.map(k=>({file:k,before:base.files[k]??null,after:next.files[k]})),
  inverse:source(shadow).sha256,patch:sha(patch),inverseForwardInverse:true}
save(join(stage,"stage.json"),result)
console.log(JSON.stringify(result))
