import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {forgeRelief} from './m04b-forge.mjs'

// No build flag, no plugin and no artist chunk. Main source is never patched in place.
export function dryMinePlugins(districts){
 const m=process.env.WS_M04_B
 if(!m)return []
 assert(['atrium','paired'].includes(m),'unknown M04-B trial')
 for(const k of ['M02_UNIFIED','RECOVERY_SEALED_FORGE','M02_UNIFIED_YARD_OPTIN','M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN','M02_YARD_SAFE_RELOAD_OPTIN']){
   assert.equal(process.env['WS_'+k],'1','M04-B pinned private Web host required')
 }
 assert(process.env.WS_M02_SHAFT_PIN&&!process.env.WS_ANDROID_RAIL_PREVIEW&&!process.env.WS_M03_RIVER_LOOKOUT_RECEIPT,
   'M04-B requires one private full-world Web entry')
 let mounted=0
 return [{
  name:'m04b-pinned-relief',enforce:'pre',apply:'build',
  async transform(code,id){
   if(resolve(id)!==resolve('src/main.ts'))return null
   assert.equal(createHash('sha256').update(code).digest('hex'),'173f581c41e59ff63540a9fa376f3b7df232fb09056382a9ff31cb9a9f8fc835','entry drift')
   const datum='  const rockQuality=paintWorld(scene, assets.paint, assets.scenery.scene, quality);'
   assert.equal(code.split(datum).length,2)
   assert.equal(createHash('sha256').update(readFileSync('studio/examples/m04b-lamina.json')).digest('hex'),
    '625f2a6eaa8836a08bc5230e817754b0234156e76faee5111d72e6b54d6a0cbc','unmeasured scene recipe')
   const {sites}=await forgeRelief(districts,'studio/examples/m04b-lamina.json')
   assert.deepEqual(sites.map(x=>x.id),['mica-brow','copper-slit'])
   const source=JSON.stringify(sites.slice(0,m==='atrium'?1:2))
   mounted++
   return 'import {mountRelief as mountM04B} from "./cartography/m04b-lamina.local";\n'+
    code.replace(datum,datum+'\n  const m04b = mountM04B(scene,'+source+');')
  },
  buildEnd(err){if(!err)assert.equal(mounted,1,'trial entry was not mounted exactly once')}
 }]
}
