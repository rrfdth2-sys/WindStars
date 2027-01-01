// Make one contiguous reversible byte span, never write an assembled module or the installation.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {apply,undo,sha,original} from '../p0-876-drybank-land-20270101/overlay.mjs'
const [app,out]=process.argv.slice(2)
const target='assets/index-xSwoJ4VJ.js',manifest='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
const a=read(join(app,'web',target)),change=apply(a.toString(),true)
assert(change.enabled&&change.changes.length===4&&sha(a)===original)
const b=Buffer.from(change.source)
assert(sha(b)==='22b367c08375d2a8bb64314a882f3deaa8c5e3ee909371c7a7b993a4c4463385')
assert(Buffer.from(undo(change)).equals(a))
let offset=0,last=0
while(a[offset]===b[offset])offset++
while(a[a.length-1-last]===b[b.length-1-last])last++
const before=a.subarray(offset,a.length-last),after=b.subarray(offset,b.length-last)
const span={schema:1,target,manifest,original,candidate:sha(b),unit:'byte',offset,before:before.toString(),after:after.toString()}
assert(Buffer.from(span.before).equals(before)&&Buffer.from(span.after).equals(after))
const bytes=Buffer.from(JSON.stringify(span)+'\n')
write(out,bytes,{flag:'wx',mode:0o600})
console.log(JSON.stringify({original,candidate:sha(b),target,manifest,unit:span.unit,offset,
 before:before.length,after:after.length,tail:last,originalBytes:a.length,candidateBytes:b.length,
 originalSpan:sha(before),newSpan:sha(after),delta:sha(bytes),deltaBytes:bytes.length,undo:true},null,1))
