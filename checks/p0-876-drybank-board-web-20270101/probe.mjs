// Non-pausing read-only logpoints on the unmodified candidate, discarded at boot.
// Emit hashes, never world geometry or actual sign poses, to the retained trace.
import assert from 'node:assert/strict'
import {sha,pins} from './board.mjs'
const json=JSON.stringify
function plate(mesh){
 const child=mesh.children[0],m=mesh.material.map
 const pack=q=>Object.fromEntries(Object.entries(q).filter(([k])=>k!=='uuid'&&k!=='id'&&k!=='map'))
 const pose=a=>a.matrix.clone().compose(a.position,a.quaternion,a.scale).elements
 const geom=g=>[g.type,g.groups,g.drawRange,Object.entries({...g.attributes,index:g.index}).map(([k,v])=>{
  const t=v.array
  return [k,Array.from(new Uint8Array(t.buffer,t.byteOffset,t.byteLength))]
 })]
 return {name:mesh.name,initial:mesh.visible,pose:[mesh.position.toArray(),mesh.quaternion.toArray(),mesh.rotation.toArray(),pose(mesh),mesh.userData.mountNormal,pose(child)],
  face:geom(mesh.geometry),back:geom(child.geometry),frontMaterial:pack(mesh.material),backMaterial:pack(child.material),
  texture:[m.image.width,m.image.height,m.flipY,m.colorSpace,m.type,m.format,m.magFilter,m.minFilter,m.wrapS,m.wrapT,m.anisotropy,m.generateMipmaps]}
}
function compact(q){
 const digest=v=>sha(json(v))
 const g=([t,u,v,w])=>digest([t,u,v,Object.fromEntries(w.map(([k,b])=>[k,sha(Buffer.from(b))]))])
 return {key:sha(q.name),initial:q.initial,pose:digest(q.pose),face:g(q.face),back:g(q.back),
  frontMaterial:digest(q.frontMaterial),backMaterial:digest(q.backMaterial),texture:digest(q.texture)}
}
export const prefix='WS-MOUNT-876 '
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
 add('start','const __ws876Mounts=',0,'({})')
 add('stamp','rule(stamp.key===record.key',0,'({actual:stamp.key,expected:record.key,bytes:stamp.bytes})')
 add('choice',';if(!x)continue;const v=new Cl',1,
  '({id:c.id,count:__ws876Mounts?.size??null,owned:__ws876Mounts?.has(c)??false,same:__ws876Mounts?.get(c)===x,selected:x?[...x.point.toArray(),...x.direction.toArray(),x.score].map(k=>Object.is(k,-0)?"-0":k):null})')
 add('panel','this.boards.push({data:c,mesh:v})',0,'({data:('+plate.toString()+')(v)})')
 add('get','__ws876Mounts.get(c):',0,'({})')
 add('ray','s.intersectObjects(o,!1)',0,'({})')
 add('finish','_=new Ip(d,A,x),I=Ap(d,x)','_=new Ip(d,A,x),I='.length,'({count:_.boards.length,signs:_.signs,hidden:_.boards.every(b=>!b.mesh.visible)})')
 return result
}
export function redact(v){
 if(v.error)return {tag:v.tag,error:v.error}
 if(v.tag==='panel')return {tag:v.tag,t:v.t,graphics:compact(v.data)}
 if(v.tag==='choice'){
  const {id,selected,...rest}=v
  return {...rest,record:[sha(id),selected===null?null:sha(json(selected))]}
 }
 return v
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
