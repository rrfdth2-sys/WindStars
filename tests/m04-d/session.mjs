// Synthetic F02 transition cases. Gameplay evidence comes from trail.mjs only.
import * as T from 'three'
import {createServer} from 'vite'
import {resolve} from 'node:path'
import {writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
import {Mem,json} from './world.mjs'
const v=await createServer({configFile:false,logLevel:'error',cacheDir:resolve('.m04d-cache'),
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {trailSession}=await v.ssrLoadModule('/src/preview/m04-d/session.ts')
 const {recordSite,newExploration}=await v.ssrLoadModule('/src/exploration/exploration.ts')
 const save=await v.ssrLoadModule('/src/core/save.ts')
 const r=json('src/preview/m04-d/swallow-pass.generated.json')
 const pine=r.stops.at(-1)
 const at=new T.Vector3(...pine.at)
 const cam=new T.PerspectiveCamera(53,16/9,.1,260)
 cam.position.set(...r.sight)
 cam.lookAt(at.clone().add(new T.Vector3(0,1.51,0)))
 const key='windstars.m04d.session.swallow-pass.v1'
 const legacy=[save.OLD,save.SLOT,save.ORIGINAL,save.RESTORE,'windstars.u01-g-m02-unified-copy-v2.slot',
   ...save.SITE_IDS,...save.STAR_IDS]
 assert.equal(save.STAR_IDS.length,30)
 assert.equal(save.SITE_IDS.length,7)
 assert(legacy.every(x=>typeof x==='string'))
 const results=[]
 function run(name,perform){
   const memory=new Mem(),writes=[],toasts=[]
   for(const k of legacy)memory.setItem(k,'original '+k)
   const baseline=[...memory.data]
   const store={getItem(k){assert.equal(k,key);return memory.getItem(k)},
     setItem(k,v){assert.equal(k,key);writes.push(k);memory.setItem(k,v)}}
   const env={layer:'L0',region:pine.region,visible:true}
   const world={identify:()=>env.region,layer:()=>env.layer}
   function instance(mem=store){
     return trailSession(r,world,x=>toasts.push(x),(_o,_d,l)=>env.visible?l:1,mem)
   }
   const sess=instance()
   assert.equal(sess.key,key)
   for(const site of sess.catalog.sites)assert(!legacy.includes(site.id))
   const position=(i)=>new T.Vector3(...r.stops[i].at)
   function enter(i,target=sess,walk=true){
     env.region=r.stops[i].region
     const p=position(i)
     for(let step=40;step>=0;step--)target.step(new T.Vector3(p.x-.09*step,p.y,p.z),walk)
     target.step(p,walk)
   }
   function through(target=sess){for(const i of [0,1,2,3])enter(i,target)}
   function hold(frames=40,{target=sess,view=cam,play=true}={}){
     for(let j=0;j<frames;j++)target.expose(view,1/60,play)
     return target.snapshot().collected.length
   }
   perform({memory,writes,toasts,env,instance,sess,position,enter,through,hold})
   assert.deepEqual([...memory.data].filter(([k])=>k!==key),baseline)
   results.push(name)
 }
 run('ordinary approach, dwell, single award, repeated and reopened visit',({sess,through,hold,writes,instance})=>{
   through();assert.equal(hold(26),0);assert.equal(hold(3),1)
   through();assert.equal(hold(),1)
   const reload=instance()
   assert.deepEqual(reload.snapshot(),sess.snapshot())
   through(reload);assert.equal(hold(51,{target:reload}),1)
   assert.equal(writes.length,5)
 })
 run('no award from pine alone',({enter,hold})=>{enter(3);assert.equal(hold(),0)})
 run('spawn at mark and discontinuities',({sess,env,position,hold})=>{
   for(let i=0;i<4;i++){
     env.region=r.stops[i].region
     for(let j=0;j<5;j++)sess.step(position(i),true)
   }
   assert.equal(hold(),0);assert.equal(sess.snapshot().revision,0)
 })
 run('first approach in air or seated',({enter,sess,hold})=>{
   for(let i=0;i<4;i++)enter(i,sess,false)
   sess.step(at,true);assert.equal(hold(),0);assert.equal(sess.snapshot().revision,0)
 })
 run('wrong layer',({through,sess,env,hold})=>{
   env.layer='L-1';through();assert.equal(hold(),0);assert.equal(sess.snapshot().revision,0)
 })
 run('wrong region, wrong elevation and missing chamber',({through,sess,env,hold})=>{
   through();env.region='windstars.base.site.foreign';sess.step(at,true);assert.equal(hold(),0)
   env.region=pine.region;sess.step(at.clone().add(new T.Vector3(0,2.3,0)),true)
   assert.equal(hold(),0)
 })
 run('lost footing resets progress',({through,sess,hold})=>{
   through();assert.equal(hold(25),0)
   sess.step(at,false);sess.step(at,true);assert.equal(hold(),0)
 })
 run('camera facing away',({through,hold})=>{
   through()
   const view=cam.clone();view.rotateY(Math.PI)
   assert.equal(hold(48,{view}),0)
 })
 run('camera parallax, free view or pause',({through,hold})=>{
   through()
   const view=cam.clone();view.position.x+=1.28;view.lookAt(at)
   assert.equal(hold(48,{view}),0)
   assert.equal(hold(25),0)
   assert.equal(hold(7,{play:false}),0)
   assert.equal(hold(25),0)
 })
 run('actual sightline callback can veto award',({through,hold,env})=>{
   through();env.visible=false;assert.equal(hold(),0)
   env.visible=true;assert.equal(hold(),1)
 })
 run('malformed and foreign session keys are preserved',({memory,through,instance,hold})=>{
   for(const invalid of ['{','[]',JSON.stringify({schema:1,revision:1,catalogId:'windstars.m04d.swallow-pass',
     discovered:[save.SITE_IDS[0]],collected:[]})]){
     memory.setItem(key,invalid)
     const target=instance()
     assert.equal(target.snapshot().revision,0)
     through(target);assert.equal(hold(31,{target}),1)
     assert.equal(memory.getItem(key),invalid)
   }
 })
 run('blocked storage stays in memory',({through,instance,hold,memory})=>{
   const denied=()=>{throw Error('storage unavailable')}
   for(const getItem of [denied,()=>null]){
     const target=instance({getItem,setItem:denied})
     through(target);assert.equal(hold(36,{target}),1)
     assert.equal(memory.getItem(key),null)
   }
 })
 run('F02 validates action, area and old ids',({sess})=>{
   const c=sess.catalog,zero=newExploration(c),star=c.sites.at(-1),site=c.sites[0]
   for(const [id,action,at,error] of [[star.id,'discover',star.at,'WRONG_ACTION'],
    [site.id,'collect',site.at,'WRONG_ACTION'],[save.STAR_IDS[0],'collect',star.at,'UNKNOWN_SITE'],
    [star.id,'collect',site.at,'OUT_OF_RANGE'],[star.id,'collect',{...star.at,xyz:[NaN,2,3]},'INVALID_LOCATION']]){
      assert.deepEqual(recordSite(c,zero,id,action,at),{ok:false,error})
   }
 })
 const receipt={kind:'unit / synthetic samples only',results,oldStarIds:save.STAR_IDS.length,
   oldSiteIds:save.SITE_IDS.length,oldSaveKeys:[save.OLD,save.SLOT,save.ORIGINAL,save.RESTORE],onlyWriter:key}
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(receipt,null,2)+'\n')
 console.log('PASS',results.length)
}finally{await v.close()}
