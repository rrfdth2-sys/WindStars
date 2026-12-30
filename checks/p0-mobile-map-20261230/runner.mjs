// Reuse the verified release loader and DOM from aac67d8. Change only its measurement imports in memory.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {instrument,rail} from './probe.mjs'
const prev=new URL('../p0-mobile-present-20261230/host.mjs',import.meta.url)
const once=(s,k,v)=>{assert.equal(s.split(k).length,2,k);return s.replace(k,()=>v)}
globalThis.mapTap=instrument
globalThis.railTap=rail
globalThis.radarStep=globalThis.radarRail=globalThis.radarState=()=>{}
globalThis.radarArea=globalThis.radarSnapshot=()=>{}
globalThis.radarCheck=u=>u.live()
registerHooks({load(url,ctx,next){
 if(url!==prev.href)return next(url,ctx)
 let s=readFileSync(prev,'utf8')
 s=once(s,"'./measure.mjs'",JSON.stringify(new URL('./trace.mjs',import.meta.url).href))
 s=once(s,'return insert(useFine?fine(src,replace):src,replace)','return insert(mapTap(src,replace,mode),replace)')
 s=once(s,'if(useFine&&url===','if(url===')
 s=once(s,"railParts(readFileSync(railPath,'utf8'),replace)","railTap(readFileSync(railPath,'utf8'),replace,mode)")
 return {format:'module',source:s,shortCircuit:true}
}})
await import(prev.href)
