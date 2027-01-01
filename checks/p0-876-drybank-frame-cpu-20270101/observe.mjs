// Standalone selector and end-state observer. No timings include digest generation.
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const h=v=>createHash('sha256').update(v).digest('hex')
const ids=new Int32Array(16000*9)
let offset=0
export function submit(pass,g,m,o,group,start,count,n){
 ids[offset++]=pass==='shadow'?0:pass==='mirror'?1:pass==='main'?2:3
 ids[offset++]=o.id;ids[offset++]=g.id;ids[offset++]=m.id;ids[offset++]=group?.materialIndex??-1
 ids[offset++]=start;ids[offset++]=count;ids[offset++]=n;ids[offset++]=o.renderOrder
}
export function finish(calls){
 assert(offset<=ids.length&&offset===9*calls)
 const d=h(Buffer.from(ids.buffer,0,4*offset))
 offset=0
 return d
}
const full=new Float64Array(22000*36),selected=new Float64Array(22000*36)
function stream(buf){
 let n=0
 return {put(o){
  buf[n++]=o.id;buf[n++]=+o.visible;buf[n++]=+o.matrixWorldNeedsUpdate;buf[n++]=o.layers.mask
  buf.set(o.matrix.elements,n);n+=16;buf.set(o.matrixWorld.elements,n);n+=16
 },digest(){assert(n<=buf.length);return h(Buffer.from(buf.buffer,0,n*8))}}
}
export function states(scene,owner){
 const s=stream(full),t=stream(selected)
 scene.traverse(s.put)
 const eligible=owner.snap(t.put)
 return {eligible,all:s.digest(),selected:t.digest()}
}
