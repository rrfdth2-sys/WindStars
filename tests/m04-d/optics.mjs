// Synthetic optical negatives only. An Adventure walk is checked separately by from-spawn.
import * as T from 'three'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {createServer} from 'vite'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {Mem,json,hash} from './world.mjs'
const v=await createServer({configFile:false,logLevel:'error',cacheDir:resolve('.m04d-optics'),
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {trailSession}=await v.ssrLoadModule('/src/preview/m04-d/session.ts')
 const trail=json('src/preview/m04-d/swallow-pass.generated.json')
 const V=T.Vector3,at=new V(...trail.stops.at(-1).at),focus=at.clone().add(new V(0,1.46,0))
 const wings=trail.wings.map(w=>new V(...w.center))
 function camera(aspect=16/9,dx=0,yaw=0){
   const view=new T.PerspectiveCamera(53,aspect,.1,260)
   view.position.set(...trail.sight);view.position.x+=dx
   view.lookAt(focus);view.rotateY(yaw);view.updateMatrixWorld(true)
   return view
 }
 const straight=camera(),portrait=camera(9/20),crop=camera(9/20,0,-.125)
 const dots=wings.map(w=>w.clone().sub(crop.position).normalize().dot(crop.getWorldDirection(new V())))
 const ndc=wings.map(w=>w.clone().project(crop).toArray())
 assert(dots.every(d=>d>.94)&&ndc.every(([x])=>x< -1))
 function start(){
   const env={region:'',visible:true,layer:'L0'}
   const mem=new Mem()
   const session=trailSession(trail,{layer:()=>env.layer,identify:()=>env.region},()=>{},
     (_e,_d,l)=>env.visible?l:1,mem)
   for(const mark of trail.stops){
     env.region=mark.region
     const p=new V(...mark.at)
     for(let i=40;i>=0;i--)session.step(new V(p.x-.09*i,p.y,p.z),true)
     session.step(p,true)
   }
   assert.equal(session.snapshot().revision,4)
   const tick=(p=at,c=straight,dt=1/60)=>{
     session.step(p,true)
     return session.expose(c,dt,true)
   }
   return {env,mem,session,tick}
 }
 function trial(test){
   const s=start()
   const value=test(s)
   const result=s.session.snapshot()
   assert.equal(s.mem.length,1)
   assert.equal(result.revision,4+result.collected.length)
   return {awards:result.collected.length,value}
 }
 const cases={}
 for(const [name,view] of [['ordinary',straight],['portrait',portrait],['offscreen',crop]]){
   cases[name]=trial(({tick})=>{for(let i=0;i<36;i++)tick(at,view)})
 }
 for(const [name,step] of [['walking',.012],['creeping',.0035]]){
   cases[name]=trial(({tick})=>{for(let i=0;i<40;i++)tick(at.clone().add(new V(step*i,0,0)))})
 }
 cases.betweenFrames=trial(({tick,session})=>{
   for(let i=0;i<26;i++)tick()
   session.step(at.clone().add(new V(.08,0,0)),true)
   session.step(at,true)
   tick(at,straight,3/60)
 })
 cases.drift=trial(({tick})=>{
   for(let i=0;i<38;i++)tick(at.clone().add(new V(.001*Math.sin(i),0,0)))
 })
 cases.hint=trial(({tick,env})=>{
   const list=[]
   for(const dx of [2.6,1.8,1.28]){
     const view=camera(16/9,dx)
     for(let i=0;i<45;i++)tick(at,view)
     list.push(tick(at,view))
   }
   env.visible=false
   list.push(tick(at,camera(16/9,1.28)))
   return list
 })
 cases.timing=trial(({tick})=>{
   const output=[]
   for(let i=0;i<6;i++)output.push(tick(at,straight,5))
   return output
 })
 const result={scope:'synthetic optical cases only',source:hash(read('src/preview/m04-d/session.ts')),ndc,dots,cases}
 console.log(JSON.stringify(result))
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(result,null,2)+'\n')
 for(const [name,value] of Object.entries(cases)){
   assert.equal(value.awards,Number(['ordinary','portrait','drift','timing'].includes(name)),name)
 }
 const [far,mid,close,blocked]=cases.hint.value
 assert(0<far&&far<mid&&mid<close&&close<.5&&blocked===0)
 assert(cases.timing.value.slice(0,5).every(n=>n<1)&&cases.timing.value[5]===1)
 console.log('PASS',Object.keys(cases).length)
}finally{await v.close()}
