// Atomic, opt-in, in-memory DryBank 876 overlay. Does not create or write game files.
import assert from 'node:assert/strict'
import {hash,candidate,undo,beforeWorld} from './candidate.mjs'
export const meterSha='2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e'
const click=' run.addEventListener("click",()=>{\n'
export const check='if(document.body.dataset.ready!=="1")return;'
export const guardLine='   '+check+'\n'
export function apply({main,meter},enabled=false){
 assert.equal(hash(meter),meterSha)
 assert.equal(meter.split(click).length,2)
 const on=enabled===true
 return {main:candidate(main,on),meter:on?meter.replace(click,click+guardLine):meter}
}
export function revert({main,meter}){
 const clean=meter.replace(click+guardLine,click)
 assert.equal(hash(clean),meterSha)
 return {main:undo(main),meter:clean}
}
// The equivalent two operations for the hash-locked QA module.
export function qa(on=false){
 return on===true?{seam:beforeWorld(true),listener:check}:{seam:'',listener:''}
}
