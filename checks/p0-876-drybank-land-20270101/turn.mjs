// Reverse-order control. Same host and first six steps. No settings or travel after that point.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {registerHooks} from 'node:module'
import {sha} from './overlay.mjs'
const entry=new URL('./boot.mjs',import.meta.url)
assert.equal(sha(read(entry)),'dfe6b9c02036d91eeb355be2c6c63a0298d26770d2a4d7a1dbbfd7204f65c631')
registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 const s=Buffer.from(got.source).toString()
 const source=s.replace(/ click\('settings'\);assert\.equal\(el\('quality'\)[\s\S]*? assert\.equal\(checks,1\)/,
   " assert.equal(checks,0);assert(!env.errors.length&&!globalThis.failBoot);run.early=true")
 assert(!source.includes('await visit(')&&source.includes('landingChecks(birth)')&&source.includes('run.early=true'))
 return {...got,source}
}})
await import(entry.href)
