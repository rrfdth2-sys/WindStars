// Opt-in equivalent of the land.ts hunk within the byte-pinned delivered module.
// Only the controlled local harness calls this function. Never write the returned source.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
export const sha=b=>createHash('sha256').update(b).digest('hex')
export const original='0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639'
const helper=read(new URL('./window.ts',import.meta.url),'utf8')
const plan=JSON.parse(read(new URL('./source.json',import.meta.url)))
assert.equal(sha(helper),plan.window)
assert.equal(sha(read(new URL('./terrain.patch',import.meta.url))),plan.patch)
export const code=helper.replaceAll(': Float64Array','').replaceAll(': number','').replaceAll('scopedTerrain','bt').replaceAll('height(','xl(')
assert(code.includes('function tileHeight(')&&!code.includes('number')&&!code.includes('scopedTerrain'))
export function apply(raw,enabled=false){
 const off={source:raw,changes:[],enabled:false}
 if(enabled!==true||sha(raw)!==original)return off
 let s=raw
 const changes=[]
 function edit(a,b){
  const at=s.indexOf(a)
  assert(at>0&&at===s.lastIndexOf(a)&&s.indexOf(b)<0)
  changes.push({at,from:a,to:b})
  s=s.slice(0,at)+b+s.slice(at+a.length)
 }
 const select=raw.slice(raw.indexOf('function ws(n,l,t,e){'),raw.indexOf('function bs(n,l){'))
 assert.equal(select.split('xl(').length,7)
 edit(select,select.replace('ws(n,l,t,e)','ws(n,l,t,e,__at=xl)').replaceAll('xl(','__at('))
 const v='function vs(n,l=!0){const t=[];'
 edit(v,code+'\n'+v+'const __grid=new Float64Array(57*57);')
 edit('const o=new Q1(52,52,52,52)','const __tile=tileHeight(__grid,e*52,u*52);const o=new Q1(52,52,52,52)')
 edit('x=xl(w,m);s.setY(g,x);const v=ws(w,m,x);','x=__tile(w,m);s.setY(g,x);const v=ws(w,m,x,void 0,__tile);')
 return {source:s,changes,enabled:true}
}
export function undo(change){
 let s=change.source
 for(const {at,from,to}of change.changes.toReversed()){
  assert.equal(s.slice(at,at+to.length),to)
  s=s.slice(0,at)+from+s.slice(at+to.length)
 }
 assert.equal(sha(s),original)
 return s
}
