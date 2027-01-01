// Offline tests of the two original makeTour modules. Never boots or changes a game.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const [stable,walk,previous]=process.argv.slice(2).map(x=>resolve(x))
const ref="0f7d37193ce2a1fea31e0920d111fe60745d8f0c"
const sha=b=>createHash("sha256").update(b).digest("hex")
assert.equal(sha(read(join(previous,"streams.json"))),"8ad43755f08e2e068b55cc73ccc40accd4745ecc532f60bc6d1ff9cbba9b1ca8")
const raw=execFileSync("python3",["-B","-c",[
 "from pathlib import Path",
 "import json,lzma,sys,hashlib",
 "d=Path(sys.argv[1])",
 "if not __debug__:sys.exit(2)",
 "a=json.loads((d/'streams.json').read_bytes())['physics']",
 "b=b''.join(lzma.decompress((d/x['file']).read_bytes()) for x in a['chunks'])",
 "assert hashlib.sha256(b).hexdigest()==a['sha']=='c9575017e1b51e7333f2657c2b28d1576fb5b027c786eeba886baf1e5f30a321'",
 "meta=json.loads((d/'streams.json').read_bytes())['frames']",
 "f=b''.join(lzma.decompress((d/x['file']).read_bytes()) for x in meta['chunks'])",
 "assert hashlib.sha256(f).hexdigest()==meta['sha']",
 "offers={r['n']:r['offers'] for r in map(json.loads,f.splitlines()) if 11143<=r['n']<=13585}",
 "for line in b.splitlines():",
 " r=json.loads(line)",
 " if 11143<=r['n']<=13585:print(json.dumps([r[k] for k in ['n','p','layer','ground','cap','busy','wet','riding']]+[offers.get(r['n'])]))"
].join('\n'),previous])
const rows=raw.toString().trim().split('\n').map(x=>JSON.parse(x))
assert.equal(rows.length,2443)
const points=rows.map(([n,[x,y,z],layer,ground,cap,busy,wet,riding,offers],i)=>{
 assert(n===11143+i&&cap&&!busy&&!wet&&!riding)
 return {x,y,z,layer,n,ground,offers}
})
const file='src/preview/m04-tour/guide.ts'
const src=JSON.parse(read(new URL('source.json',import.meta.url))).changed[file]
async function load(dir,hash){
 assert.equal(sha(read(join(dir,file))),hash)
 const require=createRequire(join(dir,'package.json'))
 const {outputFiles}=await require("esbuild").build({entryPoints:[file],absWorkingDir:dir,bundle:true,write:false,platform:"node",format:"cjs",define:{'import.meta.env':'{}','__WS_PRIVATE_CREEK__':'false'},logLevel:'silent'})
 const mod={exports:{}}
 Function('module','exports','require',outputFiles[0].text)(mod,mod.exports,require)
 return mod.exports
}
const a=await load(stable,src.old),b=await load(walk,src.new)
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
const coach="换乘银岭客车",home="松岭南站 · 东坡绕行",announce="银岭站台 · 可点「召唤客车」"
const start=points[0],end=points.at(-1)
assert(b.coachStart(start)&&!a.coachStart)
assert.deepEqual(test(a,start).names,[])
assert.deepEqual(test(b,start).names,[coach])
assert.deepEqual(test(b,start,{}).names,[coach])
const noEntry={
 wrongLayer:{...start,layer:'L-2'},wrongHeight:{...start,y:start.y-.3},
 side:{...start,x:start.x-1},shaft:{...start,y:start.y-58.435},
 chord:{...start,x:(start.x+end.x)/2,z:(start.z+end.z)/2,y:(start.y+end.y)/2},
 spawn:{x:0,y:18.3,z:115,layer:'L0'},low:{x:-106,y:-25.574,z:-160,layer:'L-2'}
}
for(const p of Object.values(noEntry))assert(!test(b,p).names.includes(coach))
const unchanged=[]
for(const p of [...points.filter((_,i)=>i%20===0),end,...Object.values(noEntry)]){
 const old=test(a,p),now=test(b,p)
 assert.deepEqual(now.names.filter(s=>s!==coach),old.names)
 if(old.names.includes(home)){
  old.select(home);now.select(home)
  assert.deepEqual(old.t.snapshot(),now.t.snapshot())
  for(const y of [0,.5,1.9,-2.6])assert.equal(now.t.hint(p,y),old.t.hint(p,y))
  unchanged.push(p.n)
 }
}
assert(unchanged.length>50)
const on=test(b,start)
on.select(coach);on.t.step(start,true,0,false)
assert.equal(on.t.hint(start,0)[0],"↘")
assert.equal(on.t.hint(start,Math.PI)[0],"↖")
assert(on.t.hint(noEntry.side,0).startsWith('偏离步道'))
assert(on.t.hint(noEntry.chord,0).startsWith('偏离步道'))
on.t.step(start,true,0,true);assert(!on.t.active())
const moves=test(b,start);moves.select(coach);moves.t.step(start,true,0,false)
moves.t.step(noEntry.chord,true,0,false);assert(!moves.t.active())
const historical=test(b,start);historical.select(coach)
const transitions=[],outside=[]
let dock
for(const p of points){
 historical.t.step(p,p.ground,0,false)
 const state=historical.t.snapshot()
 assert(state.leg==='coach'&&!state.visited.length)
 const hint=historical.t.hint(p,0)
 if(hint.includes('偏离'))outside.push(p.n)
 if(transitions.at(-1)?.i!==state.index)transitions.push({i:state.index,n:p.n,hint})
 if(hint.includes('留在站台')&&p.ground&&!dock)dock=p
}
assert.equal(historical.logs.includes(announce),false)
assert.deepEqual(transitions.map(t=>t.i),Array.from({length:13},(_,n)=>n+1))
assert(dock)
// Run the historical overlay independently using only offers that were actually recorded.
assert(outside.length===47&&outside.every(n=>n>dock.n))
const restored=test(b,start);restored.select(coach)
let firstOffered=null,endedAt=null
for(const p of points){
 panel=undefined
 if(p.offers){
  panel={classList:{contains:()=>false},querySelectorAll:()=>p.offers.map(yard=>({dataset:{yard}}))}
  if(p.offers.includes('passenger'))firstOffered??=p.n
 }
 restored.t.step(p,p.ground,0,false)
 if(!restored.t.active())endedAt??=p.n
 else assert(!restored.t.hint(p,0).includes('偏离'))
}
assert(endedAt&&endedAt>=firstOffered&&endedAt<=dock.n+6)
assert.deepEqual(restored.logs,['步行指引 · '+coach,announce])
assert.deepEqual(restored.t.snapshot().visited,[])
const gate=test(b,points.find(p=>p.n===dock.n-15))
gate.select(coach)
const checks=[]
function offer(title,css,key,attrs={},outer={},onFoot=true){
 panel={classList:{contains:name=>name==='m02-coach-panel'&&css},querySelectorAll:()=>[{dataset:{yard:key},...attrs}],...outer}
 gate.t.step(dock,onFoot,0,false)
 assert.equal(gate.t.active(),true,title)
 assert(!gate.logs.includes(announce),title);checks.push(title)
}
offer("mine-only",false,"call")
offer("inert",false,"passenger",{},{inert:true})
offer("closed",false,"passenger",{},{hidden:true})
offer("hidden",false,"passenger",{hidden:true})
offer("disabled",false,"passenger",{disabled:true})
offer("other coach action",true,"deploy")
offer("cabin call disabled",true,"call",{disabled:true})
offer("off foot",false,"passenger",{},{},false)
for(const css of [false,true]){
 const r=test(b,points.find(p=>p.n===dock.n-15));r.select(coach)
 panel={classList:{contains:()=>css},querySelectorAll:()=>[{dataset:{yard:css?"call":"passenger"},onclick(){assert.fail('automatic call')}}]}
 for(let i=0;i<4;i++)r.t.step(dock,true,0,false)
 assert(!r.t.active()&&!r.t.snapshot().visited.length)
 assert.equal(r.logs.filter(x=>x===announce).length,1)
}
console.log(JSON.stringify({scope:'isolated guide modules, read-only prior positions, panel unit doubles, no game or new trip',ref,old:src.old,now:src.new,
 historicalPoints:points.length,transitions,firstOffered,endedAt,beforeCompletionOutside:0,
 noPanelOnly:{waitForAction:dock.n,lateOutside:[outside[0],outside.at(-1)],lateSamples:outside.length,arrival:false},rejectedStart:Object.keys(noEntry),rejectedOffer:checks,exitOnBusy:true,exitOnJump:true,
 oldChoicesCompared:Math.ceil(points.length/20)+1+Object.keys(noEntry).length,oldReverseHintComparisons:unchanged.length*4,staleMetadataIgnored:true,autoCall:false,unlockedVisits:0},null,1))
