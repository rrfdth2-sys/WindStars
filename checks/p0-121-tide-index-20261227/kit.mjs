// Load existing measured geometry in memory. No terrain generation, Vite server or export.
import {readFileSync as read} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
export const digest=b=>createHash('sha256').update(b).digest('hex')
export const root=resolve(process.argv[2]),req=createRequire(join(root,'package.json'))
const b=JSON.parse(read(join(root,'../result.json')))
assert.equal(b.source,'c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513')
const rp='@dimforge/rapier3d-compat'
export const R=(await import(pathToFileURL(join(dirname(req.resolve(rp)),'rapier.es.js')).href)).default
await R.init()
assert.equal(R.version(),'0.17.3')
const ms=['studio/forge/m02-shaft-leads','src/cartography/m02-loaded-lift-device','src/cartography/m02-lift-through','src/cartography/rail-volume','src/cartography/m02-shaft-register']
const compiled=req('esbuild').buildSync({stdin:{contents:ms.map(x=>'export * from "./'+x+'"').join('\n'),resolveDir:root},bundle:true,platform:'node',target:'node22',format:'cjs',write:false,external:[rp,'three'],define:{'import.meta.env':JSON.stringify(b.observed.effective)}})
const mod={exports:{}}
Function('module','exports','require',compiled.outputFiles[0].text)(mod,mod.exports,name=>name===rp?R:req(name))
export const {buildShaftLeads,mountM02LoadedLiftDevice,loadedThroughRail,railFrame,registerShaftCorridor}=mod.exports
export const T=req('three')
const get=k=>JSON.parse(read(join(root,'studio/examples/m02',k+'.json')))
const tide=get('tide-ledge.route').map, silver=get('silver-ridge.route').map
export const pair=buildShaftLeads(tide.runs[0],silver.runs[0],get('ridge-tide-link.recipe'))
export const {g,c,plan}=pair
assert.equal(c.measuredRiseM,58.43519482333088)
export const corridor=()=>registerShaftCorridor({pair,tide,upland:[silver,get('ridge-west.candidate').map,get('ridge-link.candidate').map]})

