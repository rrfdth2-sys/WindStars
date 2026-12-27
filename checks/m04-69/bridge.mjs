// Private build-only adapter. attachRidge is taken verbatim from the pinned M04-06 plugin by stage.mjs.
import assert from "node:assert/strict"
import {readFileSync as read} from "node:fs"
import {resolve} from "node:path"
import {hash,digest,json,pins} from "./m04-a/pins.mjs"
import {forgeRelief} from "./m04b-forge.mjs"

export function tour69(env){
  assert.equal(env.WS_M04_69,"1")
  assert.equal(env.WS_M02_UNIFIED,"1")
  assert.equal(env.WS_M02_DISTRICT_SHA256,pins.field)
  assert.equal(env.WS_U01_FLORA_SHA256,pins.surface)
  assert.equal(env.WS_M02_SHAFT_PIN,pins.shaft)
  assert(!env.WS_ANDROID_RAIL_PREVIEW && !env.WS_M03_RIVER_LOOKOUT_RECEIPT)
  const names=Object.keys(env).filter(k=>/^(VITE_)?WS_(M04|PRIVATE_)/.test(k))
  for(const [key,v] of Object.entries(proof.flags))assert.equal(env[key],v,key)
  for(const k of names)assert(k==="WS_PRIVATE_C03_MODEL"||k==="WS_M04_69"||Object.hasOwn(proof.flags,k),k)
  for(const [file,pin] of Object.entries(proof.files))assert.equal(hash(read(file)),pin,file)
  const plan=json("checks/m04-a/receipts/pair/habitat.plan.json")
  const receipt=json("checks/m04-a/receipts/pair/native.json")
  assert.equal(digest(plan),proof.plan)
  assert.equal(receipt.planSHA256,proof.plan)
  assert(receipt.route.sameAsOriginal && receipt.status==="PASS_NATIVE_R8")
  let mounts=0
  return [{name:"private-m04-69",enforce:"pre",apply:"build",
    async transform(code,id){
      if(id!==resolve("src/main.ts"))return null
      assert.equal(++mounts,1)
      assert.equal(hash(code),proof.files["src/main.ts"])
      const {sites}=await forgeRelief(env.WS_M02_DISTRICTS,"studio/examples/m04b-lamina.json")
      assert.equal(digest(sites),proof.sites)
      const add=(anchor,line)=>{
        assert.equal(code.split(anchor).length,2,anchor)
        code=code.replace(anchor,()=>anchor+"\n  "+line)
      }
      add("const rockQuality=paintWorld(scene, assets.paint, assets.scenery.scene, quality);",
        "const m04b=mountM04B(scene,"+JSON.stringify(sites)+");\n  const meadow04=mountHabitat(scene,assets.scenery.scene,"+JSON.stringify(plan)+");")
      add("lod(camera, quality, underground);","meadow04.update(camera,quality,underground);")
      code='import {mountRelief as mountM04B} from "./cartography/m04b-lamina.local";\n'+
           'import {mountHabitat} from "./cartography/m04-a-surface";\n'+code
      return attachRidge(code,true)
    },
    buildEnd(err){if(!err)assert.equal(mounts,1)}
  }]
}
