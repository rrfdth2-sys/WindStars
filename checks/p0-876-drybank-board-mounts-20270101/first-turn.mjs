// Separately measured first event-loop turn. No route or additional startup delays.
// A and B invoke the same fixture. Select the measured elapsed clock through a test-only transform.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {digest} from './bind.mjs'
import assert from 'node:assert/strict'
const entry=new URL('scene.mjs',import.meta.url)
const sha=digest(readFileSync(entry))
assert.equal(sha,'c1aaba16202028c87d8387ca83fdab154d23fec5e9d2831437a72175bda6e24c')
registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 let s=Buffer.from(got.source).toString()
 const substitute=(k,v)=>{
  assert(s.indexOf(k)>0&&s.indexOf(k)===s.lastIndexOf(k))
  s=s.replace(k,()=>v)
 }
 substitute(" ts=__snap().last\n label('firstRAF')",` const last=__snap().last
 await wait()
 ts=performance.now()
 const elapsed=r(ts-last)
 label('firstRAF')`)
 const after=s.indexOf(" label('firstActive');"),until=s.indexOf(" const result={mode,node:")
 assert(after>0&&until>after)
 s=s.slice(0,after)+` assert(!env.errors.length&&!globalThis.failBoot&&rayCount===guideData.calls)
 assert.equal(frames.length,1)
`+s.slice(until)
 substitute('const result={mode,node:',"const result={mode,elapsed,fixture:'elapsed first frame only',node:")
 return {...got,source:s}
}})
await import(entry.href)
