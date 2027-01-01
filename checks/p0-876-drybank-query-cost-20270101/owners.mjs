// Short attribution of guard.close() only. No replacement decisions or additional observer reads.
import {readFileSync as read}from 'node:fs'
import {basename,dirname,resolve}from 'node:path'
import {fileURLToPath}from 'node:url'
import {registerHooks,createRequire}from 'node:module'
import assert from 'node:assert/strict'
import {sha}from './sites.mjs'
const native=new URL('../p0-876-drybank-frame-cpu-20270101/native.mjs',import.meta.url)
const root=resolve(process.argv[2],'web/assets'),ticks=createRequire(import.meta.url)(resolve(process.argv[8]))
let src=read(native,'utf8')
assert.equal(sha(src),'918a5690cd7ee40dd7ff9016459b7ffbfeeb0303cf22722d8e839f571fe5bbcc')
const replace=(s,k,t)=>{
 const i=s.indexOf(k)
 assert(i>=0&&i===s.lastIndexOf(k),k)
 return s.slice(0,i)+t+s.slice(i+k.length)
}
const groups=['step','close','services','yard','vehicle','lift','framePlan','service0','service1','service2']
const timers=new Float64Array(12),stack=new Uint8Array(12)
let awake=false,depth=0,now=null,event=null,nowParent=null
const rows=[],proofs={},frames=[]
const q=globalThis.__qOrigins={
 start(){awake=true},
 step(){
  if(!awake)return
  assert(!depth)
  now=new Float64Array(2*groups.length+2*groups.length)
  q.begin(0)
 },
 begin(k){
  if(!now)return
  stack[depth]=k
  timers[depth++]=ticks()
 },
 end(k,result){
  if(!now)return result
  const t=ticks()
  if(stack[--depth]!==k)throw Error('wrong owner depth')
  now[k*2]++;now[k*2+1]+=t-timers[depth]
  if(!k){
   rows.push(Array.from(now))
   now=null
  }
  return result
 },
 call(id){
  if(!now||depth<2)return
  if(id!=='m02.ridge-tide.switch'||event!==null)throw Error('other mechanism')
  nowParent=stack[depth-1];event=ticks()
 },
 done(){
  if(event===null)return
  const t=ticks()-event,j=2*(groups.length+nowParent)
  now[j]++;now[j+1]+=t
  nowParent=event=null
 },
 frame(f,g,l){
  frames.push([f.steps,f.layer,f.anim,f.grounded,f.queries,g.plans,g.covered,l.demand,f.position,f.active,f.colliders,f.renderer])
 },
 result(){
  assert(!now&&!depth&&event===null&&rows.length===72)
  return {scope:'Nested inclusive thread ns, complementary first 30 standing steps and first 42 jump steps. No release change.',
   groups,frames,proofs,rows}
 }
}
function change(file,entries){
 const s=read(root+'/'+file,'utf8')
 let out=s
 for(const [k,t]of entries)out=replace(out,k,t)
 out='const _o876=globalThis.__qOrigins;'+out
 proofs[file]=[sha(s),sha(out)]
 return out
}
const e=new Map(),patch=(file,es)=>e.set(file,change(file,es))
const timer=(call,k)=>[call,'(_o876.begin('+k+'),_o876.end('+k+','+call+'))']
patch('p0-owner53-DwjTtmW_.js',[
 timer('d.proof[i]?.()','i==="services"?2:3'),
 timer('i.read()','i.role==="lift"?5:4'),
 timer('Q.planFrame({complete:!k,expected:C,actors:I,geometryEpoch:te.get(e)})',6)])
patch('sealed-cells-DqABIJqB.js',[timer('L.close()',1)])
patch('m02-jade-mirror-entry-CXSpwpcY.js',[
 ['const Y=e.map().dynamic.vehicles;', 'const Y=(_o876.begin(7+G),_o876.end(7+G,e.map())).dynamic.vehicles;']])
patch('m02-s43-carrier-CKq7wiNE.js',[
 ['function he(){const t=n<.001?', 'function he(){_o876.call(e.id);try{const t=n<.001?'],
 ['railProved:b}}function me(t,i)', 'railProved:b}}finally{_o876.done()}}function me(t,i)']])
q.app=change('index-xSwoJ4VJ.js',[['v.fixed(),La(a1),n0-=a1','v.fixed(),_o876.step(),_o876.end(0,La(a1)),n0-=a1']])
q.hook=(url,mod)=>{
 if(!url.startsWith('file:'))return mod
 const path=fileURLToPath(url),name=basename(path)
 if(dirname(path)!==root||!e.has(name))return mod
 assert.equal(sha(Buffer.from(mod.source)),proofs[name][0])
 return {...mod,source:e.get(name)}
}
src=replace(src,'const marked=observe(source)','const q=globalThis.__qOrigins,marked=observe(q.app)')
src=replace(src,'return mod\n}})','return q.hook(url,mod)\n}})')
src=replace(src,'frames.push(f)','q.frame(f,g,canvas.__p0LocalRead());frames.push(f)')
src=replace(src,"await route('surface');await visit();await route('cave')",`
 for(let i=0;i<5;i++)await frame('settle',100)
 q.start()
 for(let i=0;i<5;i++)await frame('stand',100)
 key(true,'Space');key(false,'Space')
 for(let i=0;i<7;i++)await frame('jump',100)
 `)
src=replace(src,"write(out,json(run)+'\\n',{flag:'wx'})","write(out,JSON.stringify(q.result())+'\\n',{flag:'wx'})")
const hook=registerHooks({load(url,ctx,next){
 if(url===native.href)return {format:'module',source:src,shortCircuit:true}
 return next(url,ctx)
}})
try{await import(native)}finally{hook.deregister()}
