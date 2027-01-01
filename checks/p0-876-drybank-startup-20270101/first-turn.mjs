// Only the QA driver changes. Dispatch its first pending animation callback
// after the event loop advances, sampling the real monotonic clock at dispatch.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {hash} from './candidate.mjs'
import {readFileSync as read} from 'node:fs'
const driver=new URL('probe.mjs',import.meta.url).href
const pin=hash(read(new URL(import.meta.url)))
assert(['A','B'].includes(process.argv[5])&&process.argv.length===6)
registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==driver)return got
 let s=Buffer.from(got.source).toString()
 assert.equal(hash(s),'cd0ba2970305d28fd6cb400b530b54624cd7cc83a5ab2735920be56e138c282b')
 function inject(a,b){assert.equal(s.split(a).length,2);s=s.replace(a,b)}
 inject(' let ts=__snap().last',` const base=__snap().last
 await wait()
 let ts=performance.now()
 const firstTurn={driver:'${pin}',gapMs:+(ts-base).toFixed(3)}`)
 inject(' const record={mode,',' const record={firstTurn,mode,')
 return {...got,source:s}
}})
await import(driver)
