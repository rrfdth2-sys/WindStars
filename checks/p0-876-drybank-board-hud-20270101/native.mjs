// Reuse the delivered terrain and original marker selection. No game boot, renderer, persistent profiles, traffic or storage.
import {registerHooks} from 'node:module'
import {readFileSync as read} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const sha=b=>createHash('sha256').update(b).digest('hex')
export function localDOM(){
 const noop=()=>{}
 const node=()=>({style:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},textContent:'',
   addEventListener:noop,removeEventListener:noop,append:noop,relList:{supports:()=>true},getContext(type){
    assert.equal(type,'2d')
    const gradient=()=>({addColorStop:noop})
    const ops={canvas:this,createLinearGradient:gradient,createRadialGradient:gradient,measureText:s=>({width:s.length*17})}
    return new Proxy(ops,{get:(o,k)=>k in o?o[k]:noop})
   }})
 const ids=new Map()
 const get=id=>{if(!ids.has(id))ids.set(id,node());return ids.get(id)}
 Object.assign(globalThis,{document:{baseURI:"https://appassets.androidplatform.net/index.html",getElementById:get,body:node(),head:{appendChild:noop},getElementsByTagName:()=>[],createElement:node,createElementNS:node,querySelector:()=>null,
  addEventListener:noop,querySelectorAll:()=>[],documentElement:node()},window:globalThis,innerHeight:390,innerWidth:844,devicePixelRatio:1,
  location:new URL('https://appassets.androidplatform.net/index.html'),addEventListener:noop,dispatchEvent:()=>true,
  Path2D:class{moveTo(){} lineTo(){} closePath(){} arc(){} rect(){} quadraticCurveTo(){} bezierCurveTo(){}},
  matchMedia:()=>({matches:false,addEventListener:noop}),fetch:()=>{throw Error("unexpected network")}})
 return get
}
export async function loadModule(root){
 const stock=JSON.parse(read(new URL('./stock.json',import.meta.url)))
 const allowed=new Map()
 for(const [k,[n,key]] of Object.entries(stock.staged)){
  const b=read(join(root,k))
  assert.equal(b.length,n)
  assert.equal(sha(b),key)
  if(k.endsWith('.js'))allowed.set(pathToFileURL(join(root,k)).href,b.toString())
 }
 const main=pathToFileURL(join(root,'assets/index-xSwoJ4VJ.js')).href
 const s=allowed.get(main)
 const only=(p)=>{assert(s.indexOf(p)>=0&&s.indexOf(p)===s.lastIndexOf(p))}
 only('rw().catch(z6);')
 for(const k of ['class Ip{','this.drip=hg(l,t)','new Ip(d,A,x)','function op(n){','a=new j7(56,1,.07,950),d=new I7'])only(k)
 const fit=s.slice(s.indexOf('t.fitNextMineShell('),s.indexOf(',this.drip=hg(l,t)'))
 assert(fit.startsWith('t.fitNextMineShell(')&&fit.endsWith('bound:ra}})'))
 const hook=registerHooks({load(url,ctx,next){
  if(!allowed.has(url))return next(url,ctx)
  const source=url===main?s.replace('rw().catch(z6);','export function fit(l,t){'+fit+'}export {Ip as Guide,pf as initPhysics,mf as Physics,hf as sky,hg as dig,op as hint,I7 as Scene,j7 as Camera,U as Vector,W2 as Ray,Cl as Mesh,Xr as records};'):allowed.get(url)
  return {shortCircuit:true,format:'module',source}
 }})
 const css=Object.keys(stock.staged).filter(k=>k.endsWith('.css'))
 assert.equal(css.length,1)
 document.getElementsByTagName=tag=>tag==='link'?[{rel:'stylesheet',href:pathToFileURL(join(root,css[0])).href}]:[]
 const sites=[]
 globalThis.fetch=async(url,options)=>{
  assert(['./v01f/ridge-tide-site.json','./v01f/return-closed.json'].includes(url),'unexpected fetch: '+url)
  assert.equal(options.mode,'same-origin')
  sites.push(url)
  return new Response(read(join(root,url)))
 }
 try{
  const api=await import(main)
  const loaded=await import(new URL('./m02-dual-entry-BlaxTn9f.js',main))
  await loaded.n.mountM02Landscape()
  return {...api,raw:s,sites}
 }finally{hook.deregister()}
}
export async function fixture(root){
 const get=localDOM()
 const api=await loadModule(root)
 const {Guide,Scene,dig,Ray}=api
 const scene=new Scene()
 await api.initPhysics()
 const physics=new api.Physics()
 api.sky(scene).quality(2)
 api.fit(scene,physics)
 dig(scene,physics)
 let rays=0
 const query=Ray.prototype.intersectObjects
 Ray.prototype.intersectObjects=function(...args){rays++;return query.apply(this,args)}
 let guide
 try{guide=new Guide(scene,{},physics)}finally{Ray.prototype.intersectObjects=query}
 const walls=['network/rock','network/geology'].map(name=>{
  const mesh=scene.getObjectByName(name)
  return [name,mesh?.geometry.index.count/3]
 })
 return {api,guide,scene,get,walls,rays,physics}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const {api,guide,scene,walls,rays}=await fixture(resolve(process.argv[2]))
  console.log({sites:api.sites,records:api.records.length,available:guide.available,count:guide.boards.length,rays,walls,children:scene.children.length})
 }catch(e){console.error(e.stack.slice(0,670));process.exitCode=1}
}
