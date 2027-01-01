// Optional hit check for an isolated desktop profile. Does not change the served game code.
import {prepare,pins} from './board.mjs'
import {arm,prefix,redact} from './probe.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
export async function observations(page){
 const raw=await page.evaluate(k=>performance.getEntriesByName(k).map(e=>JSON.parse(e.detail)),prefix)
 const notes=raw.map(redact)
 const choices=notes.filter(u=>u.tag==='choice'&&!u.error)
 const tags=Object.fromEntries([...new Set(notes.map(x=>x.tag))].map(k=>[k,notes.filter(i=>i.tag===k).length]))
 const signature=notes.find(u=>u.tag==='stamp')
 const hit=choices.length===6&&choices.every(v=>v.count===6&&v.same&&v.owned)&&!tags.ray
 const corroboration=tags.get===6&&!tags.ray&&!!signature?.actual&&signature.actual===signature.expected
 return {notes,tags,hit,corroboration}
}
async function main(){
 const [app,delta]=process.argv.slice(2)
 assert(app&&delta,'node witness.mjs APP DELTA')
 const q=await prepare(app,delta,true)
 let dev,sha,paused=false
 const {page,ctx}=await q.launch(null,async(context,p)=>{
  dev=await context.newCDPSession(p)
  await arm(dev,q,e=>{
   if(e.kind==='loadedJS')sha=e.sha
   if(e.kind==='paused')paused=true
  })
 })
 try{
  await dev.send('Debugger.disable')
  const {tags,hit,corroboration,notes}=await observations(page)
  const matched=sha===pins.candidate&&hit&&corroboration&&!paused&&tags.panel===5&&!notes.some(o=>o.error)
  console.log(JSON.stringify({status:matched?'HIT':tags.ray?'ORIGINAL SEARCH':'UNVERIFIED',source:sha,tags,paused}))
  if(!page.isClosed())await page.waitForEvent('close',{timeout:0})
 }finally{await ctx.close().catch(()=>{})}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main()
