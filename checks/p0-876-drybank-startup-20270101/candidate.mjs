// Source overlay for an isolated verifier only. No filesystem writes, no production flag.
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const hash=s=>createHash('sha256').update(s).digest('hex')
export const mainSha='e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289'
const anchor='  const world = new WorldCore('
export const sourceLine='  await new Promise<void>((resolve) => setTimeout(resolve, 0));\n'
export function candidate(source, opt=false){
 assert.equal(hash(source),mainSha)
 if(opt!==true)return source
 const i=source.indexOf(anchor)
 assert(i>0&&i===source.lastIndexOf(anchor))
 return source.slice(0,i)+sourceLine+source.slice(i)
}
export function undo(source){
 const stock=source.replace(sourceLine+anchor,anchor)
 assert.equal(hash(stock),mainSha)
 return stock
}
// At the exact pinned compiled WorldCore expression. Never changes disk assets.
export function beforeWorld(opt=false){
 return opt===true?'await new Promise((resolve)=>setTimeout(resolve,0)),':''
}
