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
import {writeFileSync as write,readdirSync} from 'node:fs'
import {describe,packMount,check,lookup} from './reader.mjs'
const J=JSON.stringify
const stamp=()=>performance.now()
const round=n=>Math.round(n*1000)/1000
export function observe(raw,tag){
 const rows=[]
 let input,hit,found,probe=0,start,elapsed,stampAtEntry,old
 const anchor=raw.indexOf('wayfinding/boards')
 assert(anchor>0&&anchor===raw.lastIndexOf('wayfinding/boards'))
 const frag=raw.slice(anchor,anchor+1900)
 const match=(re)=>{const x=frag.match(re);assert(x,re.source);return x}
 const expr=match(/([\w$]+)=([\w$]+)\((\{rock:\w+,signs:([\w$]+),ray:\w+,Mesh:\w+,Raycaster:\w+,front:\w+,back:\w+,bronze:\w+,revision:[\w$]+\})\)/)
 const m=match(/,(\w+)=(\w+)\?\2\.get\((\w+)\):(\w+)\[0\];if\(!\1\)continue;/)
 const ray=match(/\w+\.intersectObjects\(\w+,!1\)\[0\]/)
 assert.equal(expr[1],m[2])
 const hook=v=>{input={...v,contract:tag};stampAtEntry=describe(input,sha);assert.deepEqual(stampAtEntry,describe(input));start=stamp();return v}
 const result=x=>{elapsed=stamp()-start;hit=x!==null;found=x;return x}
 globalThis.__readInput=hook;globalThis.__readResult=result
 globalThis.__takePose=(obj,mount)=>{rows.push([obj.id,packMount(mount)])}
 globalThis.__readProbe=()=>{probe++}
 const changed=frag.replace(expr[0],()=>expr[1]+'=globalThis.__readResult('+expr[2]+'(globalThis.__readInput('+expr[3]+')))')
  .replace(ray[0],()=>'(globalThis.__readProbe(),'+ray[0]+')')
  .replace(m[0],()=>m[0].replace(';if(',()=>';globalThis.__takePose('+m[3]+','+m[1]+');if('))
 const instrumented=raw.slice(0,anchor)+changed+raw.slice(anchor+frag.length)
 const geometry=g=>sha(J([g.type,g.groups,g.drawRange,Object.entries({...g.attributes,index:g.index}).map(([k,v])=>[k,sha(new Uint8Array(v.array.buffer,v.array.byteOffset,v.array.byteLength))])]))
 const mat=m=>sha(J(Object.fromEntries(Object.entries(m).filter(([k])=>k!=='uuid'&&k!=='id'&&k!=='map'))))
 const world=g=>g.boards.map(({mesh:m,data})=>{
  const b=m.children[0],map=m.material.map
  assert(!m.visible&&!m.isInstancedMesh&&map.image.width===512&&map.image.height===236&&b.name==='wayfinding/masonry-backing')
  return {id:data.id,shape:[geometry(m.geometry),geometry(b.geometry)],materials:[mat(m.material),mat(b.material)],pose:sha(J([m.position,m.quaternion,m.userData.mountNormal,b.position,b.quaternion])),
   texture:sha(J([map.image.width,map.image.height,map.flipY,map.colorSpace,map.type,map.format,map.magFilter,map.minFilter,map.wrapS,map.wrapT,map.anisotropy,map.generateMipmaps]))}
 })
 function assess(guide){
  assert(guide.available&&guide.boards.length===5&&rows.length===6)
  assert.deepEqual(rows.filter(([k,v])=>!v).map(([k])=>k),['mine-room'])
  const data=J({schema:1,contract:tag,...stampAtEntry,rows})+'\n'
  const seal=sha(data)
  const map=check(input,data,seal)
  assert.deepEqual(rows,input.signs.map(d=>[d.id,packMount(map.get(d))]))
  assert(hit?probe===0:probe===268)
  const shapes=world(guide)
  return {data,input,proof:{seal,key:stampAtEntry.key,bytes:stampAtEntry.bytes,probe,hit,poses:sha(J(rows)),blank:'mine-room',boards:shapes,queryValidationMs:round(elapsed)}}
 }
 return {instrumented,assess,probe:()=>probe}
}
export async function fixture(stage,kind,root,gen,dest,report){
 const get=localDOM()
 const pkg=join(stage,kind,'build/web'),readJSON=p=>JSON.parse(read(p))
 const meta=readJSON(join(stage,kind+'.json')),source=readJSON(join(stage,'source.json'))
 const main=pathToFileURL(join(pkg,meta.entry)),stock=read(main,'utf8')
 assert.equal(sha(stock),meta.entrySHA)
 const {instrumented,assess,probe}=observe(stock,source.closure)
 const raw=instrumented,j=raw.indexOf('wayfinding/boards')
 const grab=(s,r,k=1)=>{const got=s.match(r);assert(got,r.source);return got[k]}
 const Guide=grab(raw.slice(raw.lastIndexOf('class ',j)),/^class ([\w$]+)\{/)
 const fit=raw.slice(raw.indexOf('t.fitNextMineShell('),raw.indexOf(',this.drip='))
 assert(fit.startsWith('t.fitNextMineShell(')&&fit.endsWith('}})'))
 const end=raw.slice(raw.indexOf('.mountM02Landscape()'))
 const suffix=grab(end,/[\w$]+\(\)\.catch\([\w$]+\);export\{/,0)
 const names=end.match(/Promise\.all\(\[w\.load\(i\),([\w$]+)\(\)\]\);await e;const [\w$]+=new ([\w$]+),/)
 assert(names)
 const Scene=grab(end,/\(56,1,\.07,950\),d=new ([\w$]+);/)
 const sky=grab(end,/[\w$]+=([\w$]+)\(d\);[\w$]+\.quality\(h\)/)
 const dig=grab(raw,/this\.drip=([\w$]+)\(l,t\)/)
 const dual=readdirSync(join(pkg,'assets')).filter(k=>/^m02-dual-entry-[\w-]+\.js$/.test(k))
 assert.equal(dual.length,1)
 const text=raw.replace(suffix,()=> 'export function fit(l,t){'+fit+'}export {'+Guide+' as Guide,'+names[1]+' as initPhysics,'+names[2]+' as Physics,'+sky+' as sky,'+dig+' as dig,'+Scene+' as Scene};export{')
 const hook=registerHooks({load(url,ctx,next){
  if(url===main.href)return {shortCircuit:true,format:'module',source:text}
  return next(url,ctx)
 }})
 const css=readdirSync(join(pkg,'assets')).filter(k=>k.endsWith('.css'))
 assert.equal(css.length,1)
 document.getElementsByTagName=t=>t==='link'?[{rel:'stylesheet',href:new URL('./'+css[0],main).href}]:[]
 const sites=[]
 globalThis.fetch=async(url,options)=>{
  assert(['./v01f/ridge-tide-site.json','./v01f/return-closed.json'].includes(url))
  assert.equal(options.mode,'same-origin')
  sites.push(url)
  return new Response(read(join(root,'job/public',url)))
 }
 const api=await import(main)
 const land=await import(new URL('./'+dual[0],main))
 await land.n.mountM02Landscape()
 const scene=new api.Scene()
 await api.initPhysics()
 const phys=new api.Physics()
 api.sky(scene).quality(2)
 api.fit(scene,phys)
 api.dig(scene,phys)
 const counts=()=>[phys.world.bodies.len(),phys.world.colliders.len()]
 const before=counts(),start=stamp()
 const guide=new api.Guide(scene,{},phys)
 const elapsed=round(stamp()-start)
 const {input,data,proof}=assess(guide)
 assert.deepEqual(counts(),before)
 const tests=[]
 const reject=(label,obj,body=data,seal=proof.seal)=>{assert.equal(lookup(obj,body,seal),null,label);tests.push(label)}
 const clone=x=>Object.create(Object.getPrototypeOf(x),Object.getOwnPropertyDescriptors(x))
 const wall=x=>({...input,rock:[x,input.rock[1]]})
 const a=input.rock[0]
 const b=clone(a)
 b.matrixWorld=b.matrixWorld.clone();b.matrixWorld.elements[12]+=.015
 reject('matrix',wall(b))
 const g=clone(a.geometry),p=clone(g.attributes.position)
 p.array=p.array.slice();p.array[3]+=.01;g.attributes={...g.attributes,position:p}
 reject('position',wall(Object.assign(clone(a),{geometry:g})))
 const m=clone(a.material);m.side=m.side===0?1:0
 reject('side',wall(Object.assign(clone(a),{material:m})))
 reject('order',{...input,rock:[...input.rock].reverse()})
 reject('definition',{...input,signs:[...input.signs].reverse()})
 reject('missing',input,'')
 reject('tamper',input,data+' ')
 reject('engine',{...input,revision:'179'})
 assert.equal(lookup(input,data,proof.seal).size,6)
 if(gen){
  assert(!proof.hit&&proof.probe===268)
  write(dest,data,{flag:'wx'})
 }else{
  assert(proof.hit&&proof.probe===0,'runtime missed the calibrated table')
  assert.equal(data,read(dest,'utf8'))
 }
 const summary={scope:'Original minified rock and guide constructors in a small isolated scene. No renderer or device.',kind,entry:meta.entrySHA,sites,counts:before,proof,ms:elapsed,tests}
 write(report,J(summary,null,1)+'\n',{flag:'wx'})
 console.log(kind,proof.probe,proof.hit,proof.seal,proof.poses,elapsed)
 hook.deregister()
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 fixture(...process.argv.slice(2,5).map((p,i)=>i===1?p:resolve(p)),process.argv[5]==='generate',resolve(process.argv[6]),resolve(process.argv[7]))
  .then(()=>process.exit(0),e=>{console.error(String(e.stack||e).slice(0,630));process.exit(1)})
}
