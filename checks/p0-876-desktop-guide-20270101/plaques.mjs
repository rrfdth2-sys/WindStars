// Isolated boot subphase. The observer only suppresses the rest of boot and exports original constructors.
// 'bad-seal' is an explicit corruption control. It never contributes a timing sample.
import {registerHooks,createRequire} from 'node:module'
import {readFileSync as read,writeFileSync as write,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {localDOM,sha} from '../p0-876-unified-source-20270101/fixture.mjs'
const {createCanvas,Path2D:Path}=createRequire(import.meta.url)('@napi-rs/canvas')
const [stage,root,dest]=process.argv.slice(2,5).map(v=>resolve(v)),kind=process.argv[5]
const stamp=()=>performance.now(),round=n=>Math.round(n*1000)/1000
const bad=process.argv[5]==='bad-seal'
async function run(){
 const get=localDOM()
 const maker=document.createElement
 globalThis.Path2D=Path
 document.createElement=name=>{
   const f=maker(name)
   if(name==='canvas')f.getContext=function(k){assert.equal(k,'2d');this.paint??=createCanvas(this.width,this.height);return this.paint.getContext('2d')}
   return f
 }
 const original=kind==='control'
 const pkg=join(stage,original?'WindStars-DryBank-Complete-Terrain-20270101':'WindStars-DryBank-Terrain-Guide-QA','web'),readJSON=p=>JSON.parse(read(p))
 const meta=readJSON(join(stage,original?'build.json':'final/build.json'))
 const main=pathToFileURL(join(pkg,meta.index)),stock=read(main,'utf8')
 assert.equal(sha(stock),meta.indexSHA)

 assert.equal(meta.indexSHA,original?'aa03347e807bd4dd7d4693b4d4e5ecfd74b9edc222cfdc4761737c16d09d550c':'9d8183ac69d9cf8e3f2deb428cf5e942ce5820dec20443f77b17d7e72dcc2a29')
 let raw=stock,count=0
 if(bad){
    assert(!original)
    const seal=readJSON(join(stage,'check/target.json')).table
    assert.equal(raw.split(seal).length,2)
    raw=raw.replace(seal,'0'.repeat(64))
 }
 {
    const n=raw.indexOf('wayfinding/boards'),s=raw.slice(n,n+1700)
    const k=s.match(/[\w$]+\.intersectObjects\([\w$]+,!1\)\[0\]/)
    assert(k)
    globalThis.__testProbe=()=>count++
    raw=(raw.slice(0,n)+s.replace(k[0],()=>'(globalThis.__testProbe(),'+k[0]+')')+raw.slice(n+s.length))
 }
 const j=raw.indexOf('wayfinding/boards')
 const grab=(s,r,k=1)=>{const got=s.match(r);assert(got,r.source);return got[k]}
 const Guide=grab(raw.slice(raw.lastIndexOf('class ',j)),/^class ([\w$]+)\{/)
 const fit=raw.slice(raw.indexOf('t.fitNextMineShell('),raw.indexOf(',this.drip='))
 assert(fit.startsWith('t.fitNextMineShell(')&&fit.endsWith('}})'))
 const end=raw.slice(raw.indexOf('.mountM02Landscape()'))
 const suffix=grab(end,/[\w$]+\(\)\.catch\([\w$]+\);export\{/,0)
 const names=end.match(/Promise\.all\(\[w\.load\(i\),([\w$]+)\(\)\]\);await [ue];const [\w$]+=new ([\w$]+),/)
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
  return new Response(read(join(pkg,url)))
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

 const before=counts(),clock=process.threadCpuUsage(),start=stamp()
 const guide=new api.Guide(scene,{},phys)
 const elapsed=round(stamp()-start),cpu=process.threadCpuUsage(clock)
 assert.deepEqual(counts(),before)
 assert.equal(guide.boards.length,5)
 assert(guide.boards.every(b=>!b.mesh.visible))
 assert.equal(count,(bad||original)?268:0)
 const boards=guide.boards.map(({mesh:m,data:b})=>({id:b.id,normal:m.userData.mountNormal,pose:m.position.toArray(),quat:m.quaternion.toArray(),scale:m.scale.toArray(),surface:[m.material.type,m.material.side,m.material.transparent,m.material.map.colorSpace],geometry:Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,a])=>[k,sha(a.array)])),pixels:sha(m.material.map.image.getContext('2d').getImageData(0,0,512,236).data)}))
 const record={entry:meta.indexSHA,scope:'guide constructor only, CPU and 2D canvases, fresh process',source:meta.source,role:original?'reference':bad?'damaged table seal':'candidate',wallMs:bad?null:elapsed,threadUs:bad?null:cpu,pre:before,post:counts(),probes:count,boards}
 write(dest,JSON.stringify(record)+'\n',{flag:'wx'})
 console.log(record.role,record.wallMs,record.threadUs,record.probes)
 hook.deregister()
}
run().then(()=>process.exit(0),e=>{console.error(String(e.stack||e).slice(0,740));process.exit(1)})
