// Local full-world harness. Production geometry, controller, interlocks and assets.
// Node supplies canvas/DOM and serves vetted files only. No WebGL or user storage.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,readdirSync,statSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join,dirname,resolve} from 'node:path'
import {createServer} from 'vite'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

const require=createRequire(import.meta.url)
const {loadImage,Path2D,createCanvas}=require('@napi-rs/canvas')
export const hash=b=>createHash('sha256').update(b).digest('hex')
export const json=p=>JSON.parse(read(p))
export const recovery=resolve(process.env.M04D_RECOVERY??'../private/recovery')
const web=join(recovery,'c03-composite-r8-on')
const disk=join(recovery,'field-habitat-v1/districts.json'), flora=join(recovery,'flora.json')
const receipt=json(web+'.receipt.json')
const rootUrl='https://appassets.androidplatform.net/index.html'
export class Mem{
 data=new Map()
 get length(){return this.data.size}
 key(i){return [...this.data.keys()][i]??null}
 getItem(k){return this.data.get(k)??null}
 setItem(k,v){this.data.set(k,String(v))}
 removeItem(k){this.data.delete(k)}
 clear(){this.data.clear()}
}
class Element extends EventTarget{
 style={setProperty(){},removeProperty(){}}
 dataset={};classList={add(){},remove(){},toggle(){},contains(){return false}}
 hidden=false;disabled=false;children=[];byKey=new Map();width=512;height=512
 querySelector(k){if(!this.byKey.has(k)){const child=new Element();child.parent=this;this.byKey.set(k,child)}return this.byKey.get(k)}
 querySelectorAll(){return []}
 setAttribute(){} removeAttribute(key){if(key==='id')delete this.id} remove(){} focus(){} blur(){}
 append(...c){this.children.push(...c)} appendChild(o){this.append(o);return o}
 before(...c){this.parent?.append(...c)}after(...c){this.parent?.append(...c)} prepend(...c){this.children.unshift(...c)}
 replaceChildren(...c){this.children=[...c]}
 click(){if(!this.disabled)this.onclick?.({target:this,preventDefault(){},stopPropagation(){}})}
 getContext(){this.surface??=createCanvas(this.width,this.height);return this.surface.getContext('2d')}
}
function environment(){
 const readURL=globalThis.fetch
 globalThis.window=new EventTarget()
 globalThis.location=new URL(rootUrl)
 globalThis.document=Object.assign(new Element(),{createElement:()=>new Element(),body:new Element(),getElementById(k){return this.querySelector(k)}})
 globalThis.self=globalThis
 globalThis.Path2D=Path2D
 globalThis.createImageBitmap=async blob=>loadImage(Buffer.from(await blob.arrayBuffer()))
 globalThis.ProgressEvent=class extends Event{constructor(k,d){super(k);Object.assign(this,d)}}
 globalThis.sessionStorage=new Mem()
 globalThis.localStorage=new Mem()
 globalThis.matchMedia=()=>({matches:false})
 globalThis.fetch=async u=>{
   const url=new URL(u?.url??String(u),rootUrl)
   if(['blob:','data:'].includes(url.protocol))return readURL(u)
   assert.equal(url.origin,location.origin)
   assert(/^\/(v01f|e10b-assets)\/[a-z0-9.\-_/]+$/i.test(url.pathname),url.href)
   const r=new Response(read(join(web,url.pathname)))
   Object.defineProperty(r,'url',{value:url.href})
   return r
 }
}
export async function boot({probeOnly=false,withRail=true}={}){
 const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
  const p=join(web,name);return statSync(p).isFile()?[{name,bytes:statSync(p).size,sha256:hash(read(p))}]:[]
 })
 assert.equal(hash(JSON.stringify(files)),receipt.result.sha256)
 assert.equal(receipt.result.sha256,'72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d')
 assert.equal(hash(read(disk)),receipt.source.world)
 assert.equal(hash(read(flora)),receipt.source.surfaceFlora)
 environment()
 const flags={
   M02_WORLD:'1',M02_UNIFIED:'1',M02_DUAL:'1',M02_THROUGH:'1',U01_JOINT:'1',
   U01_G:'1',U01_REGIONAL:'1',U01_NORTH:'1',U01_SIGHT:'1',U01_V2_COPY:'1',
   U01_G_MANUAL_LIFT:'1',U01_G_S43:'1',U01_RETURN_MOUTH_PILOT:'lap',
   U01_RETURN_COLD:receipt.source.closedReturn.sha256,M02_SHAFT_PIN:receipt.source.shaft.pin,
   M02_JADE_RETURN:'1',M02_UPLAND:'1',RECOVERY_SEALED_FORGE:'1',
   PRIVATE_FORGE_COLD_COHORT:'1',PRIVATE_FORGE_VISUAL_TILES:'1'
 }
 process.env.NODE_ENV='production'
 const rapier=join(dirname(require.resolve('@dimforge/rapier3d-compat')),'rapier.es.js')
 const v=await createServer({configFile:false,mode:'production',logLevel:'error',
   cacheDir:resolve('.m04d-cache'),resolve:{alias:{'@dimforge/rapier3d-compat':rapier}},
   plugins:[{name:'m04d-source',enforce:'pre',resolveId(id,src){
     if(!src?.endsWith('/cartography/active.ts'))return null
     return id==='./districts.json'?disk:id==='./surface-flora-compiled.json'?flora:null
   }}],server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
   define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true',
    ...Object.fromEntries(Object.entries(flags).map(([k,x])=>['import.meta.env.VITE_WS_'+k,JSON.stringify(x)]))}})
 const mod=n=>v.ssrLoadModule('/src/'+n+'.ts')
 try{
  const entry=await mod('cartography/m02-dual-entry')
  const land=await mod('land'),{Physics,initPhysics}=await mod('physics')
  await entry.mountM02Landscape()
  const {terrainSurface}=await mod('cartography/ravine-habitat'),{waters}=await mod('cartography/water/map')
  const floor=(x,z)=>terrainSurface(land.height,x,z)
  const {withinWorld,districtAt}=await mod('cartography/active')
  const base={v,mod,entry,land,waters,floor,withinWorld,districtAt,receipt}
  if(probeOnly)return base
  await initPhysics()
  const R=(await v.ssrLoadModule(rapier)).default
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const model=async name=>loader.parseAsync(new Uint8Array(read(join(web,name+'.glb'))).buffer,'')
  const house=await model('pavilion'),far=await model('pavilion-far'),scenery=await model('scenery')
  const scene=new T.Scene(),phys=new Physics(),canvas=new Element()
  const sky=(await mod('sky')).atmosphere(scene)
  land.beginLandmarks()
  const nature=await mod('nature')
  nature.meadow(scene)
  const zone=(await mod('valley')).valley(scene,phys,house.scene,far.scene,scenery.scene)
  const stores=await mod('core/save'),book=new stores.SaveBook(new Mem())
  const messages=[],toast=msg=>messages.push(msg)
  const {starCourt}=await mod('world/starCourt'),{scenery:mountScenery}=await mod('world/scenery')
  const {falls}=await mod('water/falls'),{expedition}=await mod('water/expedition'),{reef}=await mod('water/reef')
  // Keep this section synchronous. mountDryNook waits exactly one microtask
  // for the original E09 collisions to be registered after WorldCore.
  const world=new (await mod('world/world')).WorldCore(scene,phys,house.scene,scenery.scene,[],book.data,toast,()=>{})
  ;starCourt(scene,phys)
  const lod=mountScenery(scene,phys,scenery.scene)
  ;falls(scene,phys,scenery.scene)
  ;expedition(scene,phys,scenery.scene)
  ;reef(scene,phys,scenery.scene)
  if(world.cavern.artsReady)await world.cavern.artsReady
  const game=new (await mod('game')).Adventure(scene,phys,zone,toast)
  game.courtSkills=true
  const hero=new (await mod('character')).Character(scene,await model('liora'),sky.sun)
  const rail=withRail?await entry.openM02WorldRail({scene,phys,canvas,game,hero,save(){},toast,
    clearFootInput(){game.resetFootActions()},uiAvailable:()=>true,dryRail:()=>true,
    seatedPhysics:(p,t)=>phys.tickSeatedRail(p,t),releasePhysics:p=>phys.finishSeatedRail(p)}):null
  phys.world.updateSceneQueries()
  if(rail){
    assert.equal(JSON.parse(canvas.dataset.m02Unified).owners.length,3)
    const forge=JSON.parse(canvas.dataset.m02RecoveredForge)
    assert(forge.endBuffers===2&&!forge.routable)
  }
  return {...base,scene,phys,R,nature,world,game,hero,toast,book,rail,canvas,lod,scenery,messages}
 }catch(e){await v.close();throw e}
}
