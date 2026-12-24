import {readFileSync as read} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {loadForge} from '../tools/forge-loader.mjs'
import {forgeRelief} from '../tools/m04b-forge.mjs'
import {sha} from './m04b-host.mjs'
const file=join(process.argv[2],'field-habitat-v1/districts.json'),recipe='studio/examples/m04b-lamina.json'
const raw=JSON.parse(read(recipe)),districts=JSON.parse(read(file)),before=sha(JSON.stringify(districts))
const {compileRelief}=await loadForge('/studio/forge/m04b-relief.ts')
const plan=compileRelief(raw,districts)
const {field,...cli}=await forgeRelief(file,recipe)
assert.deepEqual(plan,cli)
assert.equal(sha(JSON.stringify(districts)),before)
assert.deepEqual(plan.sites.map(s=>[s.pivot,s.profile]),[[[-111.85,-9.7,-100],'karst'],[[-89,-9.7,-100.94],'adit']])
assert.equal(plan.sites.length,2)
let rejected=0
for(const bad of [{target:'tide-hall'},{layer:'L-2'},{center:[-112,-8.7,-99.8]},{center:[-113,-9.7,-89]},
 {scale:2},{roadClearance:{width:2,margin:.79}},{assetMix:{rocks:['missing-asset']}},{seed:1.1},{collider:true},{template:'mine_corridor'}]){
 const r=structuredClone(raw);Object.assign(r.sites[0],bad)
 assert.throws(()=>compileRelief(r,districts));rejected++
}
for(const r of [{...raw,world:'foreign'},{...raw,sites:[raw.sites[0],raw.sites[0]]},{...raw,unlock:true}]){
 assert.throws(()=>compileRelief(r,districts));rejected++
}
const cloned=structuredClone(districts)
delete cloned.find(d=>d.id===raw.district).caveStudy.preserveLegacy
assert.throws(()=>compileRelief(raw,cloned));rejected++
assert.equal(sha(JSON.stringify(districts)),before)
console.log(JSON.stringify({status:'PASS_G04_DRY_WALL_BINDING',field,planSHA:sha(JSON.stringify(plan)),rejected,sites:plan.sites}))
