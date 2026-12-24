import assert from 'node:assert/strict'
import {surveySeed} from './m04b-seed.mjs'
import * as api from '../src/core/save'
import {prepareV2Copy,copyPrefix} from '../src/core/u01-v2-copy'
import type {WorldCore} from '../src/world/world'
export function verifySeed(world:WorldCore,stops:unknown[]){
 const {start,legacy}=surveySeed(api,stops)
 const data=new Map<string,string>(Object.entries(legacy))
 const writes:string[]=[]
 const memory:Storage={
   get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,
   setItem:(k,v)=>{writes.push(k);data.set(k,v)},
   removeItem:()=>{throw Error('unexpected erase')},clear:()=>{throw Error('unexpected reset')}
 }
 assert.equal(copyPrefix,'windstars.u01-g-m02-unified-copy-v2.')
 const key=copyPrefix+api.SLOT
 let point:number[]=[]
 for(const initial of [true,false]){
   const candidate=prepareV2Copy(memory,'https://appassets.androidplatform.net/index.html')
   assert.equal(writes.length,initial?0:1)
   const pos=world.restore(candidate.book.data.position!)
   assert(pos)
   point=pos.toArray()
   const delta=Math.hypot(...point.map((v,i)=>v-start.xyz[i]))
   assert(delta<.03)
   const found=world.locate(pos,0)
   assert.equal(found.layer,'L-1')
   assert.equal(found.region,start.zone)
   candidate.confirm(true,[],found)
   assert.deepEqual(writes,[key])
   assert.equal(data.get(key),legacy[api.SLOT])
   for(const [k,v] of Object.entries(legacy))assert.equal(data.get(k),v)
 }
 return {scope:'Synthetic Map only',restored:point,region:start.zone,oldKeysUnchanged:4,copyWrites:writes.length,reloadWrites:0}
}
