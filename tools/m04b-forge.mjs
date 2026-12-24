import {loadForge} from './forge-loader.mjs'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export async function forgeRelief(districts,recipe){
 const bytes=read(districts),field=createHash('sha256').update(bytes).digest('hex')
 assert.equal(field,'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','private R8 field required')
 const {compileRelief}=await loadForge('/studio/forge/m04b-relief.ts')
 return {...compileRelief(JSON.parse(read(recipe)),JSON.parse(bytes)),field}
}
