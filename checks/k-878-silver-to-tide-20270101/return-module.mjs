// A/B of only the public navigation module on positions observed in the 878 reverse run.
// DOM is a fixture. No game, vehicle or save is started by this check.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const [stable,walk,logs]=process.argv.slice(2).map(x=>resolve(x))
const sha=b=>createHash("sha256").update(b).digest("hex")
const raw=execFileSync('python3',['-B','-c',[
 "import lzma,sys,pathlib",
 "for k in ['010','011','020','021']:sys.stdout.buffer.write(lzma.decompress((pathlib.Path(sys.argv[1])/('physics-'+k+'.jsonl.xz')).read_bytes()))"
].join('\n'),logs],{maxBuffer:8*1024*1024})
assert.equal(sha(raw),'1a6e2f9a4493a9075ef7140b7d6fd56dda38b64df060d66f07bb465aedc5005f')
const rows=raw.toString().trim().split('\n').map(x=>JSON.parse(x))
assert.equal(rows.length,6000)
const points=rows.slice(2850,5335).map(({n,p:[x,y,z],layer,ground,cap,busy,wet,riding},i)=>{
 assert(n===2851+i&&cap&&!busy&&!wet&&!riding&&ground)
 return {x,y,z,layer,n,ground}
})
const file='src/preview/m04-tour/guide.ts'
const src=['e1c219cc4a6a180c7b00ec0d2046325b088803dabc1b6ed50c9014ffc34aa495','9c09f920b6270956ea8ffcdbb8fb4eeaef561c6ef03347df578572926c4fcd06']
async function load(dir,hash){
 assert.equal(sha(read(join(dir,file))),hash)
 const require=createRequire(join(dir,'package.json'))
 const {outputFiles}=await require("esbuild").build({entryPoints:[file],absWorkingDir:dir,bundle:true,write:false,platform:"node",format:"cjs",define:{'import.meta.env':'{}','__WS_PRIVATE_CREEK__':'false'},logLevel:'silent'})
 const mod={exports:{}}
 Function('module','exports','require',outputFiles[0].text)(mod,mod.exports,require)
 return mod.exports
}
const a=await load(stable,src[0]),b=await load(walk,src[1])
let panel
const element=tag=>({tag,dataset:{},children:[],append(...els){this.children.push(...els)},prepend(el){this.children.unshift(el)}})
globalThis.document={createElement:element,getElementById:id=>{assert.equal(id,'m02-unified-yard-controls');return panel}}
const stale=Object.freeze({m02Station:"m02.jade-west-return.bank",m02LiftRide:'{"rider":true}',m02CanBoard:'false'})
function test(mod,p,view=stale){
 const logs=[]
 const t=mod.makeTour(q=>q.layer,view,{ridge:()=>"idle",star:()=>false},s=>logs.push(s))
 const list=element('div')
 t.menu(list,p,()=>{})
 const choices=list.children[0].children.filter(x=>x.tag==='button')
 const names=choices.map(x=>x.children[1].children[0])
 return {t,logs,names,select(s){const k=names.indexOf(s);assert(k>=0,s);choices[k].onclick()}}
}
const home='松岭南站 · 东坡绕行',name='返回松岭南站',coach='换乘银岭客车'
const start=points[0],end=points.at(-1)
assert(!a.silverExit&&b.silverExit(start)&&!b.silverExit(end)&&b.coachStart(end))
assert.deepEqual(test(a,start).names,[])
assert.deepEqual(test(b,start).names,[name])
assert.deepEqual(test(b,start,{}).names,[name])
assert.deepEqual(test(b,end).names,[coach])
const off={
 underground:{...start,layer:'L-2'},wrongSurface:{...start,layer:'L0'},shaft:{...start,y:start.y-58.435},
 above:{...start,y:start.y+1.5},below:{...start,y:start.y-1.1},opposite:{...start,x:start.x-2},
 plate:{...start,x:-62.98,z:-203.29},seat:{...start,x:-64.095,z:-204.285},directLine:{...start,x:(start.x+end.x)/2,z:(start.z+end.z)/2,y:(start.y+end.y)/2},
 meadow:{x:0,y:18.3,z:115,layer:'L0'},tide:{x:-97,y:-26,z:-201,layer:'L-2'}
}
for(const [key,p] of Object.entries(off))assert(!test(b,p).names.includes(name),key)
const obs=test(b,start)
obs.select(name)
obs.t.step(start,true,0,false)
// Actual door to ramp direction is 20.40 degrees east of -Z (eight-way threshold 22.5 degrees).
const bearing=Math.atan2(-61.47-start.x,start.z+203.59)
assert(bearing>0&&bearing<Math.PI/8)
assert.equal(obs.t.hint(start,0)[0],'↑')
assert.equal(obs.t.hint(start,Math.PI)[0],'↓')
assert(obs.t.hint(off.directLine,0).includes('偏离步道'))
obs.t.step(start,true,0,true);assert(!obs.t.active())
const moved=test(b,start);moved.select(name);moved.t.step(start,true,0,false);moved.t.step(off.directLine,true,0,false)
assert(!moved.t.active())
const cancel=test(b,start);cancel.select(name);cancel.t.clear()
assert(!cancel.t.active()&&!cancel.t.hint(start,0))
let retained=0,offered=0
for(const p of points.filter((_,i)=>i%8===0)){
 const old=test(a,p),now=test(b,p)
 assert.deepEqual(now.names.filter(k=>k!==name),old.names)
 if(now.names.includes(name)){offered++;assert(!old.names.includes(home))}
 for(const k of [home,coach])if(old.names.includes(k)){
  old.select(k);now.select(k)
  for(const w of [0,.58,Math.PI,-1.4])assert.equal(old.t.hint(p,w),now.t.hint(p,w))
  retained++
 }
}
assert(retained>200&&offered>=8)
const real=test(b,start)
real.select(name)
let list=[],unhinted=[],transition,ended
for(const p of points){
 if(!real.t.active())break
 const before=real.t.snapshot()
 real.t.step(p,p.ground,0,false)
 if(!real.t.active()){ended=p.n;break}
 const snap=real.t.snapshot()
 assert.equal(snap.leg,'home')
 if(before.index===3&&snap.index===12)transition=p.n
 const hint=real.t.hint(p,0),label=hint.split(" · ")[0].slice(2)
 if(!'↑↗→↘↓↙←↖'.includes(hint[0]))unhinted.push([p.n,hint])
 if(list.at(-1)?.label!==label)list.push({n:p.n,label,hint})
}
assert.deepEqual(unhinted,[])
assert.equal(list.length,14)
const reached=points.find(p=>Math.hypot(p.x+94.56,p.z+194.12)<=.32)
assert.equal(ended,reached.n)
assert.equal(ended,5256) // first qualifying solve, before the end of the frame at 5257
assert(transition&&transition>3000&&transition<3220)
assert(!real.t.active()&&real.logs.at(-1)==='已到松岭南站 · 请留在站台内')
assert.deepEqual(real.t.snapshot().visited,[])
console.log(JSON.stringify({scope:'module-only; replay of observed player coordinates, not a gameplay session',footPrefix:sha(raw),samples:points.length,firstBearingDegrees:bearing*180/Math.PI,old:test(a,start).names,add:test(b,start).names,rejected:Object.keys(off),oldChoiceComparisons:retained,sampledEntrances:offered,cancel:true,boardCancel:true,offRouteCancelled:true,hints:list,noGaps:!unhinted.length,transition,ended,logs:real.logs},null,1))
