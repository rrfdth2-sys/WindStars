// Cloud audit only. Three non-pausing V8 locations. Never modify a geometry or the running game.
import assert from 'node:assert/strict'
import {sha,pins} from './terrain.mjs'
const json=JSON.stringify
export const prefix='WS-TERRAIN-876 '
function summary(items){
 let base=0,outer=0,cuts=0,stone=0,high=0,low=0,extra=0,shared=0
 for(const o of items){
  if(o.isLOD){
   const [a,b]=o.levels,g=a.object.geometry,h=b.object.geometry
   base++
   if(g.index===h.index)cuts++
   if(g.hasAttribute('ravineLithology'))stone++
   if(['normal','position','color'].every(s=>g.attributes[s]===h.attributes[s]))shared++
   high+=g.index.count/3;low+=h.index.count/3
  }else if(o.isMesh&&o.name.startsWith('forge-exterior:')){
   outer++;extra+=o.geometry.index.count/3
  }
 }
 return {base,outer,cuts,stone,high,low,extra,shared}
}
export function targets(s){
 assert.equal(sha(s),pins.candidate)
 const result=[]
 function add(tag,token,extra,data){
  const n=s.indexOf(token)
  assert(n>0&&s.lastIndexOf(token)===n)
  const start=n+extra
  const lineNumber=s.slice(0,start).split('\n').length-1
  const columnNumber=start-s.lastIndexOf('\n',start)-1
  const head=JSON.stringify({tag})
  const condition='(()=>{try{performance.mark('+json(prefix)+',{detail:JSON.stringify({...'+head+',t:performance.now(),...('+data+')})})}catch(e){performance.mark('+json(prefix)+',{detail:JSON.stringify({...'+head+',error:String(e).slice(0,100)})})}return false})()'
  return result.push({tag,lineNumber,columnNumber,condition})
 }
 const site='const y=vs(d);y(h),ss();'
 const head='count:d.children.length,seed:E4,openings:ne.length,colliders:x.world.colliders.len(),bodies:x.world.bodies.len()'
 add('begin',site,0,'({'+head+'})')
 add('tile','o.setAttribute("color",new jl(i,3));const a=es',0,
  '({east:e,north:u,bank:__grid.constructor.name,bytes:__grid.byteLength,finite:__grid.reduce((s,v)=>s+Number.isFinite(v),0)})')
 result[1].condition='(e===u&&(u===-5||u===4))&&'+result[1].condition
 add('end',site,'const y=vs(d);'.length,'({'+head+',shape:('+summary.toString()+')(d.children.slice(-123))})')
 return result
}
export async function arm(cdp,q,out){
 const url=new URL(pins.target,q.entry).href
 const points=targets(q.body.toString())
 const names=new Map()
 cdp.on('Debugger.paused',e=>{out({kind:'paused',reason:e.reason});cdp.send('Debugger.resume').catch(()=>{})})
 cdp.on('Debugger.breakpointResolved',b=>{
  const {lineNumber,columnNumber}=b.location
  out({kind:'resolved',tag:names.get(b.breakpointId),lineNumber,columnNumber})
 })
 cdp.on('Debugger.scriptParsed',event=>{
  if(event.url!==url)return
  cdp.send('Debugger.getScriptSource',{scriptId:event.scriptId}).then(v=>{
   out({kind:'loadedJS',sha:sha(v.scriptSource),bytes:Buffer.byteLength(v.scriptSource)})
  }).catch(()=>out({kind:'missingBrowserSource'}))
 })
 await cdp.send('Debugger.enable')
 for(const {tag,...point}of points){
  const {breakpointId}=await cdp.send('Debugger.setBreakpointByUrl',{url,...point})
  names.set(breakpointId,tag)
  out({kind:'armed',tag,lineNumber:point.lineNumber,columnNumber:point.columnNumber})
 }
}
