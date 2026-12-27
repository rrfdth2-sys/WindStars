// Build the untouched unified production entry. OFF is the default, even with unrelated ambient flags.
import assert from "node:assert/strict"
import {readFileSync as read,existsSync} from "node:fs"
import {resolve,join} from "node:path"
import {pathToFileURL} from "node:url"
import {createHash} from "node:crypto"
import {spawnSync} from "node:child_process"
import {createRequire} from "node:module"
process.umask(0o077)
const [checks,host,stage,rec,dest]=process.argv.slice(2,7).map(x=>resolve(x)),mode=process.argv[7]??"off"
assert(dest&&["off","tour"].includes(mode)&&!existsSync(dest),"CHECKS57 WORK69 STAGE REC NEW_WEB [tour]")
const lib=join(checks,"inputs.mjs")
assert.equal(createHash("sha256").update(read(lib)).digest("hex"),"a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262")
const {baseEnv,source,sha,save,json,webInventory,namespace,recovery}=await import(pathToFileURL(lib))
const root=join(stage,"coach"),orig=join(host,"coach"),recipe=json(join(host,"recipe.json")),pin=json(join(stage,"stage.json"))
assert.equal(sha(read(join(host,"recipe.json"))),"ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519")
const base=source(orig),candidate=source(root)
assert.equal(base.sha256,"87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f")
assert.equal(candidate.sha256,pin.candidate)
assert.deepEqual(source(join(stage,"restore")),base)
assert.equal(Object.keys(recipe.flags).length,34)
const reference=join(host,"web-coach"),before=webInventory(reference)
assert.equal(before.manifest.sha256,"809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a")
recovery(rec)
for(const k of [".env",".env.local",".env.production",".env.production.local"])assert(!existsSync(join(root,k)))
const enabled=mode==="tour"
const env={...baseEnv(),...recipe.flags,WS_PRIVATE_C03_MODEL:join(rec,recipe.privateBindings.WS_PRIVATE_C03_MODEL),...(enabled?{WS_M04_69:"1"}:{})}
const run=(args,out=false)=>{
  const q=spawnSync(process.execPath,args,{cwd:root,env,encoding:"utf8",stdio:out?["ignore",2,2]:"pipe"})
  if(q.status!==0)throw Error([args[0],q.stderr,q.stdout,q.error].join("\n").slice(0,2800))
  return q.stdout
}
const req=createRequire(join(root,"package.json"))
for(const [k,v] of Object.entries(recipe.versions))assert.equal(json(join(root,"node_modules",k,"package.json")).version,v,k)
for(const [k,v] of Object.entries(recipe.pinnedThree))assert.equal(sha(read(join(root,"node_modules/three",k))),v,k)
run([join(root,"node_modules/typescript/bin/tsc"),"--noEmit","-p","tsconfig.json"])
const tests=JSON.parse(run(["tests/u01-v2-scope.mjs"]))
assert(tests.status==="PASS"&&tests.cases.length===30)
const bundle=req("esbuild").buildSync({entryPoints:[join(root,"src/core/u01-v2-copy.ts")],bundle:true,write:false,format:"esm",platform:"node",
  define:{"import.meta.env":JSON.stringify({VITE_WS_M02_UNIFIED:"1",VITE_WS_PRIVATE_M02_R8_COACH:"1"})}})
const {prepareV2Copy,copyPrefix}=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].contents).toString("base64"))
assert.equal(copyPrefix,namespace)
const reads=[],blank={length:0,getItem:k=>{reads.push(k);return null},setItem:()=>assert.fail("premature write")}
const origin=new URL(recipe.origin).origin
const reject=["http://127.0.0.1:4747/","http://127.0.0.1:4848/",origin+"/",origin+"/index.html?x=1",origin+"/index.html#x",origin+"/preview.html"]
for(const url of reject)assert.throws(()=>prepareV2Copy(blank,url),/存档保护/)
assert.equal(reads.length,0)
assert(prepareV2Copy(blank,recipe.origin).book.writable)
run(["tools/m02-unified-web.mjs",...["field-habitat-v1","return.json","shaft.json","flora.json"].map(n=>join(rec,n)),dest],true)
const w=webInventory(dest)
assert.deepEqual(w.fixed,before.fixed)
assert.deepEqual(json(dest+".receipt.json").source,json(reference+".receipt.json").source)
assert.deepEqual(source(orig),base)
assert.deepEqual(source(root),candidate)
if(!enabled)assert.deepEqual(w,before)
const graph=new Set([read(join(dest,"index.html"),"utf8").match(/<script\b[^>]*\bsrc=["'](?:\.\/|\/)?(assets\/index-[\w-]+\.js)["']/)?.[1]])
let js=""
for(const name of graph){
  assert(w.files.some(f=>f.name===name))
  const body=read(join(dest,name),"utf8");js+=body+"\n"
  for(const m of body.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']\.\/([\w.-]+\.js)["']/g))graph.add("assets/"+m[1])
}
assert.equal(graph.size,w.files.filter(x=>/^assets\/.*\.js$/.test(x.name)).length)
for(const key of ["召唤客车","靠窗落座","m02Coach",namespace,origin,"KHR_parallel_shader_compile","playerPath58","s43-leaf-edit:"])assert(js.includes(key),key)
for(const key of ["m04-six-walks","m04-a/L0/","windstars/m04b/dry-wall","windcomb","petalshade","mica-brow","copper-slit","沿大石西侧下坡"])assert.equal(js.includes(key),enabled,key)
for(const key of ["m02-dual-entry","m02-unified-yard.local","m02-forge-p054.local","p0-owner53","sealed-cells","p0-query56","p0-terrain59","p0-warm59","dock-sweep"])assert.equal([...graph].filter(k=>k.startsWith("assets/"+key+"-")).length,1,key)
for(const key of ["m02-forge-cold-cohort.local","m02-forge-co-install-recovery.local"])assert(![...graph].some(k=>k.startsWith("assets/"+key+"-")))
for(const id of ["__p0Query56","__p0Dock55","__p0Guard53"])assert.equal([...js.matchAll(/Object\.defineProperty\([^,]+,"(__p0\w+)",\{value:/g)].filter(m=>m[1]===id).length,1,id)
assert.equal(js.split("m04-six-walks").length-1,Number(enabled))
const result={status:"PASS",mode,source:candidate.sha256,files:candidate.count,baseFlags:34,selector:enabled?"WS_M04_69=1":"absent",
  entry:recipe.origin,builder:"tools/m02-unified-web.mjs",typecheck:true,scope:tests.cases.length,refusedBeforeRead:reject.length,
  web:w.manifest,original:before.manifest,receipt:w.receipt,identicalReceipt:w.receipt===before.receipt,graph:graph.size,
  sameByPath:before.files.filter(x=>w.files.some(y=>x.name===y.name&&x.sha256===y.sha256)).length,
  fixed:w.fixed.length,worldReceiptIdentical:true,oldColdModule:false,hostUnmodified:true,delta:w.manifest.bytes-before.manifest.bytes}
save(dest+".proof.json",result)
console.log(JSON.stringify(result))
