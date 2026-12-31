// Offline number check only. No browser, state or player file access.
// Resolve the pinned terrain data from the original build inputs in memory.
import path from 'node:path'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [job,inputs]=process.argv.slice(2).map(s=>path.resolve(s))
const work=path.join(job,'brook/coach')
const require=createRequire(path.join(work,'package.json'))
const h=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const land=path.join(work,'src/land.ts')
const info=path.join(job,'brook/web1/observed.json')
const districts=path.join(inputs,'field-habitat-v1/districts.json')
const flora=path.join(inputs,'flora.json')
assert.equal(h(land),'f8a98615b28009610fc03a70e105aae80eb41cbf70577022dd59fc798ade3914')
assert.equal(h(districts),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4')
assert.equal(h(flora),'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c')
assert.equal(h(info),'93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2')
const env=JSON.parse(readFileSync(info)).effective
const actual=require('esbuild')
const result=await actual.build({absWorkingDir:work,entryPoints:[land],bundle:true,format:'cjs',platform:'node',write:false,
 logLevel:'silent',define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true',
 'import.meta.env':JSON.stringify({...env,DEV:false,PROD:true}),
 'location':JSON.stringify({origin:'https://appassets.androidplatform.net',pathname:'/index.html',search:'',hash:''})},
 plugins:[{name:'locked-districts',setup(build){
  build.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>{
   assert(a.importer.endsWith('cartography/active.ts'))
   return {path:a.path.includes('districts')?districts:flora}
  })
 }}]})
const mod={exports:{}}
new Function('module','exports','require',result.outputFiles[0].text)(mod,mod.exports,require)
const {sites,ground}=mod.exports
const [,x,z]=sites[0]
assert.equal(x,0);assert.equal(z,115)
const y=ground(x,z)
assert(Number.isFinite(y))
console.log(JSON.stringify({source:h(land),districts:h(districts),flora:h(flora),esbuild:actual.version,
 site:'windstars.base.site.meadow',origin:[x,y,z],method:'Read the base terrain reference only. Compare the resulting encoded location digest with the actual Web save to detect any coordinate mismatch.'},null,2))
