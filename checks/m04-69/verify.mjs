// In-memory verification of the actual production transform against the 69 source. No writes into src/.
import assert from "node:assert/strict"
import {readFileSync as read} from "node:fs"
import {resolve,join} from "node:path"
import {pathToFileURL} from "node:url"
import {createRequire} from "node:module"
import {createHash} from "node:crypto"
const [checks,work,stage,rec]=process.argv.slice(2).map(x=>resolve(x))
assert(rec,"CHECKS57 WORK69 STAGE REC")
const sha=b=>createHash("sha256").update(b).digest("hex")
const lib=join(checks,"inputs.mjs")
assert.equal(sha(read(lib)),"a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262")
const {source,json}=await import(pathToFileURL(lib))
const root=join(stage,"coach"),current=source(root)
assert.equal(current.sha256,"872ac9a6f674ede6d4a0dbf9df14c9da617b7f4415439b639f444b77087e7a83")
assert.equal(sha(read(join(work,"recipe.json"))),"ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519")
process.chdir(root)
for(const k of Object.keys(process.env))if(/^(VITE_)?WS_/.test(k))delete process.env[k]
const {pairedPlugins}=await import(pathToFileURL(join(root,"tools/m04-ab.mjs")))
const {pins}=await import(pathToFileURL(join(root,"tools/m04-a/pins.mjs")))
const config={...json(join(work,"recipe.json")).flags,WS_M04_69:"1",WS_M02_UNIFIED:"1",WS_M02_SHAFT_PIN:pins.shaft,
  WS_M02_DISTRICTS:join(rec,"field-habitat-v1/districts.json"),WS_M02_DISTRICT_SHA256:pins.field,WS_U01_FLORA_SHA256:pins.surface}
assert.deepEqual(pairedPlugins({}),[])
assert.deepEqual(pairedPlugins({...config,WS_M04_69:"0"}),[])
const reject=[{WS_M04_69:"yes"},{WS_M04_TOUR:"1"},{WS_M04_AB_MODE:"ab"},{WS_ANDROID_RAIL_PREVIEW:"mobile"},
  {WS_M02_UNIFIED:"0"},{WS_M02_DISTRICT_SHA256:"changed"},{WS_U01_FLORA_SHA256:"changed"},{WS_M02_SHAFT_PIN:"changed"},
  {VITE_WS_PRIVATE_FORGE_COLD_COHORT:"1"},{VITE_WS_PRIVATE_P0_COACH_67:"0"},{VITE_WS_PRIVATE_M02_R8_COACH:"0"},
  {VITE_WS_PRIVATE_C03_OBSERVER:"0"},{VITE_WS_PRIVATE_P0_SEALED_CELLS:"0"},{WS_M02_YARD_SAFE_RELOAD_OPTIN:"0"}]
for(const mod of reject)assert.throws(()=>pairedPlugins({...config,...mod}))
const file=resolve("src/main.ts"),normal=read(file,"utf8")
const [test]=pairedPlugins(config)
await assert.rejects(test.transform(normal+" ",file))
const [plugin]=pairedPlugins(config)
assert.equal(await plugin.transform("",resolve("src/world/world.ts")),null)
const transformed=await plugin.transform(normal,file)
plugin.buildEnd()
await assert.rejects(plugin.transform(normal,file))
const unique=["const m04b=mountM04B(","const meadow04=mountHabitat(",".mountRidge(","const m04tour=makeM04Tour(",
  "m04tour.step(","m04tour.observe(","m04tour.menu(","m04d.step(","m04d.draw(","meadow04.update("]
for(const k of unique)assert.equal(transformed.split(k).length,2,k)
const keep=["new Physics(","new Adventure(","new Character(","new WorldCore(","world.tick(","game.tick(","rail?.tick(",
  "renderer.render(scene, camera);","armSealedCells(","localStorage","book.persist(","game.warp(","coachLook:","rail?.cabinCamera?.follow("]
for(const k of keep)assert.equal(transformed.split(k).length,normal.split(k).length,k)
assert(transformed.indexOf("m04tour.observe(")>transformed.indexOf("renderer.render(scene, camera);"))
const ts=createRequire(resolve("package.json"))("typescript")
const decoded=ts.readConfigFile(resolve("tsconfig.json"),ts.sys.readFile)
const cfg=ts.parseJsonConfigFileContent(decoded.config,ts.sys,root,{noEmit:true})
const host=ts.createCompilerHost(cfg.options),baseRead=host.readFile
let hits=0
host.readFile=function(f){if(resolve(f)===file){hits++;return transformed}return baseRead.call(this,f)}
const program=ts.createProgram(cfg.fileNames,cfg.options,host)
const diagnostics=ts.getPreEmitDiagnostics(program)
if(diagnostics.length)console.error(ts.formatDiagnostics(diagnostics.slice(0,8),host))
assert.equal(diagnostics.length,0)
assert.equal(hits,1)
assert.deepEqual(source(root),current)
console.log(JSON.stringify({status:"PASS",main:sha(normal),transformed:sha(transformed),ts:ts.version,
  diagnostics:diagnostics.length,readOverrides:hits,defaultOff:true,explicitZeroOff:true,negativeOptions:reject.length,
  changedEntryRejected:true,duplicateMountRejected:true,untouchedWorld:true,unique,unchangedCounts:keep},null,2))
