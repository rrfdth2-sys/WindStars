// CPU-only host. Real source modules, pinned geometry, no WebGL or browser storage.
import {createRequire} from 'node:module'
import { build } from 'esbuild'
import { readFileSync as read, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs'
import { join, resolve, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
export const sha = b => createHash('sha256').update(b).digest('hex')
export const pins = {
  'field-habitat-v1/districts.json': '5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
  'flora.json':'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c',
  'shaft.json':'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
  'return.json':'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
}
export const r8 = '72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d'
export function inventory(root){
  return readdirSync(root,{recursive:true}).sort().flatMap(name=>{
    const path=join(root,name),s=statSync(path)
    return s.isFile()?[{name,bytes:s.size,sha256:sha(read(path))}]:[]
  })
}
export function verify(root){
  for(const [name,pin] of Object.entries(pins))assert.equal(sha(read(join(root,name))),pin,name)
  const web=join(root,'c03-composite-r8-on')
  const inv=inventory(web)
  assert.equal(sha(JSON.stringify(inv)),r8,'wrong Web donor')
  return web
}
export async function boot(root,entry){
  root=resolve(root)
  const web=verify(root)
  // Native canvas and glTF image decoding. DOM shells exercise no browser UI.
  // No image or rendering metric from this native pass is a screenshot.
  globalThis.location = new URL('https://appassets.androidplatform.net/index.html')
  globalThis.self=globalThis
  globalThis.ProgressEvent=class extends Event {constructor(type,opts){super(type);Object.assign(this,opts)}}
  const native=createRequire(import.meta.url)('@napi-rs/canvas')
  globalThis.createImageBitmap=async b=>native.loadImage(Buffer.from(await b.arrayBuffer()))
  globalThis.Path2D=native.Path2D
  class Element extends EventTarget {
    dataset={}; style={}; hidden=false; children=new Map(); classList={toggle(){},add(){},remove(){}}
    insertAdjacentHTML(_,s){this.innerHTML+=s} removeAttribute(){} setAttribute(){} append(){} prepend(){} before(){} after(){} replaceChildren(){}
    querySelector(k){ if(!this.children.has(k))this.children.set(k,new Element());return this.children.get(k) }
    getContext(){return (this.surface??=native.createCanvas(this.width||512,this.height||512)).getContext('2d')}
  }
  const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
  globalThis.document=Object.assign(new Element(),{createElement:()=>new Element(),getElementById(k){return this.querySelector(k)},body:new Element()})
  globalThis.window=new EventTarget()
  globalThis.sessionStorage=memory();globalThis.localStorage=memory()
  const fetchLocal=globalThis.fetch
  globalThis.fetch=async (input,options)=>{
    const url=new URL(typeof input==='string'?input:input.url??input.href,location.href)
    if(url.protocol==='blob:')return fetchLocal(input,options)
    assert.equal(url.origin,location.origin)
    assert.match(url.pathname,/^\/(?:e10b-assets\/objects\/[a-f0-9]{64}\.(?:gltf|bin|png|jpg)|v01f\/(?:ridge-tide-site|return-closed)\.json)$/)
    return new Response(read(join(web,url.pathname)))
  }
  const dir=mkdtempSync(resolve('.m04b-native-'))
  try{
    const output=join(dir,'audit.mjs')
    const env={DEV:false,PROD:true,VITE_WS_M02_WORLD:'1',VITE_WS_M02_DUAL:'1',
      VITE_WS_M02_SHAFT_PIN:pins['shaft.json'],VITE_WS_M02_UNIFIED:'1',VITE_WS_RECOVERY_SEALED_FORGE:'1',
      VITE_WS_U01_G:'1',VITE_WS_U01_RETURN_MOUTH_PILOT:'lap',VITE_WS_U01_REGIONAL:'1',VITE_WS_U01_RETURN_COLD:pins['return.json'],
      ...Object.fromEntries(('M02_THROUGH U01_JOINT U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43 M02_JADE_RETURN M02_UPLAND '+
      'M02_UNIFIED_YARD M02_UNIFIED_YARD_DOCK M02_UNIFIED_YARD_BENCH M02_UNIFIED_YARD_SEAT M02_YARD_SHAFT_CLOSED_RECEIVER M02_YARD_SAFE_RELOAD '+
      'PRIVATE_YARD_TRACK_REGIONS PRIVATE_TURNOUT_INSTANCES PRIVATE_YARD_OCCUPANCY_BROAD PRIVATE_FORGE_COLD_COHORT PRIVATE_FORGE_VISUAL_TILES')
      .split(' ').map(k=>['VITE_WS_'+k,'1']))}
    await build({entryPoints:[entry],outfile:output,bundle:true,format:'esm',target:'node22',platform:'node',packages:'external',
      define:{'import.meta.env':JSON.stringify(env),__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true'},
      plugins:[{name:'native-pinned-districts',setup(b){
        b.onResolve({filter:/^@dimforge\/rapier3d-compat$/},()=>({path:'@dimforge/rapier3d-compat/rapier.es.js',external:true}))
        b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>{
          if(relative('.',a.importer)!=='src/cartography/active.ts')return
          return {path:join(root,a.path.includes('districts')?'field-habitat-v1/districts.json':'flora.json')}
        })
      }}]})
    const {run}=await import(pathToFileURL(output).href)
    return await run({root,web,sha})
  } finally {rmSync(dir,{recursive:true,force:true})}
}
