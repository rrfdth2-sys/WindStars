// B only. Keep the real renderer, RAF, clock, controls, physics, game and all assets.
import {apply,done} from './candidate.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
export const probe={name:'measurement-only-live',enforce:'pre',transform(s,id){
 const code=apply(s,id)
 if(code===s)return
 if(id!==resolve('src/world/p0-motion83.ts'))return code
 const needle='try{return owner.check(a[2],a[3],a[4])===true}catch{return false}'
 assert.equal(code.split(needle).length,2)
 return code.replace('const armOwners=', 'const audit=(globalThis as any).__armSession={checks:0,miss:0,uncertain:0};const armOwners=')
 .replace(needle,'audit.checks++;try{const clear=owner.check(a[2],a[3],a[4])===true;if(clear)audit.miss++;return clear}catch{audit.uncertain++;return false}')
}}
export function verify(){done()}
