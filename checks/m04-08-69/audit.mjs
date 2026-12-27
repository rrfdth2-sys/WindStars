// Read only. Verify both shipped JS sets, not the existence of an unselected option in the source.
import assert from "node:assert/strict"
import {createHash} from "node:crypto"
import {readFileSync as read,writeFileSync as write} from "node:fs"
import {resolve,join} from "node:path"
import {pathToFileURL} from "node:url"
process.umask(0o077)
const [checks,original,candidate,driver,out]=process.argv.slice(2).map(x=>resolve(x))
assert(out,"CHECKS_57 WORK69 PRIVATE_07 DRIVER NEW_JSON")
const hash=b=>createHash("sha256").update(b).digest("hex")
const lib=join(checks,"inputs.mjs")
assert.equal(hash(read(lib)),"a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262")
const {source,webInventory,json}=await import(pathToFileURL(lib))
const inventory=json(join(driver,"inventory.json"))
const a=source(join(original,"coach")),b=source(join(candidate,"work/coach"))
assert.equal(a.sha256,inventory.base.sha256)
assert.equal(b.sha256,inventory.opened.sha256)
assert.equal(a.count,849);assert.equal(b.count,852)
const diff=Object.keys({...a.files,...b.files}).filter(k=>a.files[k]!==b.files[k]).sort()
assert.deepEqual(diff,json(join(candidate,"work/stage.json")).changed.map(x=>x.file).sort())
assert(diff.every(p=>p.startsWith("src/preview/")||p.startsWith("tools/m04-")))
const sourceFiles=["src/main.ts","src/physics.ts","src/game.ts","src/core/save.ts","src/core/u01-v2-copy.ts",
  "src/world/sealed-cells.ts","src/world/p0-owner53.ts","tools/m02-unified-web.mjs","vite.m02-world.config.ts",
  ...["m02-world-ride","m02-shaft-entry","m02-jade-mirror-entry","m02-silver-foothills-entry","m02-through-service",
  "m02-speed-choice","m02-coach-service.local","m02-lift-through","m02-s43-scoped-route","rail-cart","rail-hold"].map(k=>"src/cartography/"+k+".ts")]
for(const k of sourceFiles)assert(a.files[k]&&a.files[k]===b.files[k],k)
const flags=json(join(original,"recipe.json")).flags
assert.equal(Object.keys(flags).length,34)
assert(!Object.keys(flags).some(k=>/RIDER_SPEED|RETURN_AUTOMATIC/.test(k)))
const check=(dir,pin)=>{
 const {manifest,files}=webInventory(dir)
 assert.deepEqual(manifest,pin)
 const js=files.filter(f=>f.name.endsWith(".js")).map(f=>[f,read(join(dir,f.name),"utf8")])
 const matches=label=>js.filter(([,code])=>code.includes(label)).map(([f])=>f.name)
 const names=["目标车速","m02SpeedPanel","编辑巡航","确认巡航","暂停巡航","取消巡航","环线（当前未闭合）","自动一圈",
  "手动停靠","启动升降机","载车井·银岭","请先在任一站台停稳再下车","驶往东端","返回银岭","东端停稳 · 此处不开门"]
 const chunks=names.map(label=>[label,matches(label)])
 assert(chunks.slice(0,2).every(([,v])=>!v.length))
 assert(chunks.slice(2).every(([,v])=>v.length))
 return {manifest,jsScanned:js.length,chunks:Object.fromEntries(chunks)}
}
const settings=read(join(original,"coach/tools/m02-unified-web.mjs"),"utf8")
assert(settings.includes("WS_U01_G_MANUAL_LIFT")&&!settings.includes("WS_M02_UNIFIED_RIDER_SPEED"))
const ride=read(join(original,"coach/src/cartography/m02-world-ride.ts"),"utf8")
for(const c of ['VITE_WS_M02_UNIFIED_RIDER_SPEED==="1"&&!shaft&&!lift','function stationAt()','cruise.hidden=!through','loop.disabled=true','!phys.grounded','transferClear(game.p,s,k.p)','stationFoot(anchor)']){
 assert(ride.includes(c),c)
}
const clean=check(join(original,"web-coach"),inventory.original)
const tour=check(join(candidate,"web-tour"),inventory.web)
const result={baseline:"f9ce431b961a466cb44cfa655973a391966fcc55",overlay:"ba34c3c5d2f49fc4c7e56c36e925fa7724d35d66",
 donor:"97debe97a421b4aa2603a4465ca3a841a817f89f",...inventory,diff,
 unchanged:Object.fromEntries(sourceFiles.map(k=>[k,a.files[k]])),clean,tour,
 scope:"File and build identity. Literal presence alone cannot establish that a control is exposed or operable."}
write(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"})
console.log("PASS",a.count,b.count,diff.length,clean.jsScanned,tour.jsScanned)

