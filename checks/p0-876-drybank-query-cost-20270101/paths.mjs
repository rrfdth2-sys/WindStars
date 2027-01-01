// Caller census only. Resolve the three shared adapters in two normal six-step callbacks.
import {readFileSync as read,readdirSync as ls,writeFileSync as write}from 'node:fs'
import {basename,dirname,resolve}from 'node:path'
import {fileURLToPath}from 'node:url'
import {registerHooks}from 'node:module'
import assert from 'node:assert/strict'
import {mapSources,sha}from './sites.mjs'
const native=new URL('../p0-876-drybank-frame-cpu-20270101/native.mjs',import.meta.url)
const root=resolve(process.argv[2],'web/assets')
const {table,sites,patched}=mapSources(root,read,ls(root),true)
let src=read(native,'utf8')
assert.equal(sha(src),'918a5690cd7ee40dd7ff9016459b7ffbfeeb0303cf22722d8e839f571fe5bbcc')
let phase='outside',sample='',origin=-1,armed=false
const frames={},modes=[],groups=new Map(),role={}
const q=globalThis.__q876={
 enter(k){if(!armed)return;modes.push(phase);if(k===1)phase='rail';if(k===6)phase='plan'},
 out(k,v){if(armed)phase=modes.pop();return v},
 begin(){if(armed)phase='fixed'},
 finish(){if(armed)phase='outside'},
 from(n){origin=n},
 ask(id,...info){
   if(!armed)return
   const key=JSON.stringify([sample,id,phase,...info,id===7?origin:null])
   groups.set(key,(groups.get(key)??0)+1)
   if(id===7)origin=-1
 },
 back(k,v){return v},ret(v){return v},sealed(){},reachDone(){},read(){},raw(){},local(){},
 start(name){assert(!modes.length);sample=name;armed=true},
 end(){assert(phase==='outside'&&!modes.length);armed=false},
 push(frame){
   const {steps,layer,queries,anim,grounded,label}=frame
   frames[label]={steps,layer,queries,anim,grounded}
 },
 result(){
   const hits=Array.from(groups,([key,n])=>[...JSON.parse(key),n])
   for(const label of ['stationary','firstPower']){
    const f=frames[label],prior=frames[label==='stationary'?'settle':'stationary']
    const count=hits.filter(a=>a[0]===label&&a[1]!==4).reduce((n,a)=>n+a.at(-1),0)
    assert.equal(f.queries-prior.queries,count)
    assert.equal(f.steps-prior.steps,6)
   }
   assert(frames.stationary.grounded&&!frames.firstPower.grounded&&frames.firstPower.anim==='flight')
   return {scope:'counts only, clean L0, fresh host, two six-step observations',frames,role,hits}
 }
}
const replace=(s,k,t)=>{
 const i=s.indexOf(k)
 assert(i>=0&&i===s.lastIndexOf(k),k)
 return s.slice(0,i)+t+s.slice(i+k.length)
}
const s43=sites[48][0],main=sites[7][0]
assert.equal(s43,'m02-s43-carrier-CKq7wiNE.js')
patched.set(s43,replace(patched.get(s43),'_q876.ask(48)','_q876.ask(48,e.id,e.vehicleId,c,r,h,I?.v??null,I?.arm??null)'))
let app=patched.get(main)
for(const m of read(root+'/'+main,'utf8').matchAll(/([\w$]+(?:\.[\w$]+)*)\.ray\(/g)){
 const i=m.index,id=Buffer.byteLength(read(root+'/'+main,'utf8').slice(0,i))
 const receiver=m[1],k=m[0]
 const key=read(root+'/'+main,'utf8').slice(i-6,i+k.length+18)
 if(!app.includes(key))continue
 if(app.indexOf(key)!==app.lastIndexOf(key))continue
 app=replace(app,key,key.replace(k,'(_q876.from('+id+'),'+receiver+').ray('))
 role[id]=sha(key)
}
patched.set(main,app)
q.app=app
q.hook=(url,mod)=>{
 if(!url.startsWith('file:'))return mod
 const path=fileURLToPath(url),name=basename(path)
 if(name===main||dirname(path)!==root||!patched.has(name))return mod
 assert.equal(sha(Buffer.from(mod.source)),table[name][0])
 return {...mod,source:patched.get(name)}
}
src=replace(src,'const marked=observe(source)','const q=globalThis.__q876,marked=observe(q.app)')
src=replace(src,'return mod\n}})','return q.hook(url,mod)\n}})')
src=replace(src,'frames.push(f)','q.push(f);frames.push(f)')
src=replace(src,"await route('surface');await visit();await route('cave')",`
 for(let i=0;i<4;i++)await frame('settle',100)
 q.start('stationary');await frame('stationary',100);q.end()
 key(true,'KeyR');key(false,'KeyR')
 q.start('firstPower');await frame('firstPower',100);q.end()
 `)
src=replace(src,"write(out,json(run)+'\\n',{flag:'wx'})","write(out,JSON.stringify(q.result(),null,1)+'\\n',{flag:'wx'})")
const hook=registerHooks({load(url,ctx,next){
 if(url===native.href)return {format:'module',source:src,shortCircuit:true}
 return next(url,ctx)
}})
try{await import(native)}finally{hook.deregister()}
