// Pure, synchronous verifier. The generated artifact is bundled privately, never read from a save.
import {sha256} from './sha256.mjs'
const rule=(ok,reason)=>{if(!ok)throw Error(reason)}
const fn=f=>Function.prototype.toString.call(f)
const bits=n=>Object.is(n,-0)?'-0':n
const decode=n=>n==='-0'?-0:n
const serial=JSON.stringify
// Type tags preserve Infinity, undefined, signed zero and the distinction between strings and functions.
function plain(v,depth=0){
 rule(depth<16,'depth')
 if(v===null||typeof v==='boolean'||typeof v==='string')return v
 if(typeof v==='undefined')return {missing:1}
 if(typeof v==='number'){
  rule(!Number.isNaN(v),'nan')
  return Number.isFinite(v)?Object.is(v,-0)?{minus:0}:v:{infinite:Math.sign(v)}
 }
 if(typeof v==='function')return {functionSource:fn(v)}
 rule(typeof v==='object'&&!ArrayBuffer.isView(v)&&!v.isTexture,'object')
 if(Array.isArray(v))return v.map(x=>plain(x,depth+1))
 const keys=Object.keys(v).sort()
 return {fields:keys.map(k=>[k,plain(v[k],depth+1)])}
}
function material(m){
 rule(m?.isMaterial&&!Array.isArray(m)&&!m.map&&!m.alphaMap&&!m.displacementMap,'material')
 // Ignore only allocation identity. Shader source, uniforms, flags, overrides and side are fingerprinted.
 const obj=Object.fromEntries(Object.entries(m).filter(([k])=>k!=='uuid'&&k!=='id'))
 return [obj,m.type,m.side,m.shadowSide,m.onBeforeCompile,m.customProgramCacheKey,m.customProgramCacheKey()]
}
export function describe({rock,signs,ray,Mesh,Raycaster,front,back,bronze,revision,contract},hash=sha256){
 rule(typeof contract==='string'&&/^[a-f0-9]{64}$/.test(contract)&&revision==='180','version')
 rule(rock.length===2&&rock[0].name==='network/rock'&&rock[1].name==='network/geology','order')
 rule(Object.getPrototypeOf(ray)===Raycaster.prototype&&ray.near===0&&ray.far===9&&ray.layers.mask===1&&!ray.camera,'ray')
 rule(signs.length===6&&new Set(signs.map(q=>q.id)).size===signs.length,'definitions')
 let bytes=0
 function attr(a){
  rule(a?.isBufferAttribute&&!a.isInterleavedBufferAttribute&&!a.isInstancedBufferAttribute,'attribute')
  const b=a.array
  rule((b instanceof Float32Array||b instanceof Uint16Array||b instanceof Uint32Array)
   &&b.buffer instanceof ArrayBuffer&&b.buffer.resizable!==true&&b.length===a.count*a.itemSize,'typed-array')
  bytes+=b.byteLength
  const body=hash(new Uint8Array(b.buffer,b.byteOffset,b.byteLength))
  return [a.name,b.constructor.name,a.itemSize,a.count,a.normalized,a.version,a.gpuType,a.usage,a.getX,a.getY,a.getZ,body]
 }
 function geom(g){
  rule(g?.type==='BufferGeometry'||g?.type==='BoxGeometry'||g?.type==='PlaneGeometry','geometry')
  rule(g.isBufferGeometry&&!g.isInstancedBufferGeometry&&Object.keys(g.morphAttributes).length===0&&g.index,'indexed-static')
  return [g.type,g.name,g.groups,g.drawRange,g.morphTargetsRelative,g.parameters,g.boundingBox,g.boundingSphere,
    attr(g.index),Object.keys(g.attributes).sort().map(k=>[k,attr(g.attributes[k])])]
 }
 const walls=rock.map(m=>{
  rule(Object.getPrototypeOf(m)===Mesh.prototype&&!m.isSkinnedMesh&&!m.isInstancedMesh&&!m.morphTargetInfluences&&
   m.geometry.boundingSphere&&m.raycast===Mesh.prototype.raycast&&m.getVertexPosition===Mesh.prototype.getVertexPosition&&
   m._computeIntersections===Mesh.prototype._computeIntersections,'mesh')
  return [m.name,m.type,m.layers.mask,m.visible,m.castShadow,m.receiveShadow,m.matrixAutoUpdate,m.matrixWorldAutoUpdate,
   m.matrix.elements,m.matrixWorld.elements,m.position.toArray(),m.quaternion.toArray(),m.scale.toArray(),m.renderOrder,
   m.raycast,m.getVertexPosition,m._computeIntersections,m.matrixWorld.clone,m.matrixWorld.invert,m.layers.test,geom(m.geometry),material(m.material)]
 })
 const host=[revision,new Uint8Array(new Uint16Array([1]).buffer)[0],Number.EPSILON,
  Math.sqrt(2),Math.atan2(-0,-1),Math.atan2(1,0),Math.atan2(-1,0),Math.atan2(-0,1),
  ray.near,ray.far,ray.layers.mask,ray.params,ray.intersectObjects,ray.set,ray.ray.intersectTriangle,ray.ray.intersectSphere,
  ray.ray.intersectsBox,ray.ray.applyMatrix4,ray.ray.origin.fromBufferAttribute,ray.ray.origin.applyMatrix4,ray.ray.origin.normalize]
 const meta=serial(plain({contract,signs,host,walls,front:geom(front),back:geom(back),bronze:material(bronze)}))
 return {key:hash(meta),bytes}
}
export function packMount(m){
 if(!m)return null
 return [...m.point.toArray(),...m.direction.toArray(),m.score].map(bits)
}
export function check(input,source,expected,hash=sha256){
 rule(typeof source==='string'&&source.length>1&&source.length<=8192,'missing')
 rule(typeof expected==='string'&&/^[a-f0-9]{64}$/.test(expected)&&hash(source)===expected,'seal')
 const record=JSON.parse(source)
 rule(record.schema===1&&record.contract===input.contract,'contract')
 const stamp=describe(input,hash)
 rule(stamp.key===record.key&&stamp.bytes===record.bytes,'world')
 const map=new Map()
 rule(Array.isArray(record.rows)&&record.rows.length===input.signs.length,'count')
 for(let i=0;i<record.rows.length;i++){
  const row=record.rows[i],s=input.signs[i]
  rule(Array.isArray(row)&&row.length===2&&row[0]===s.id,'identity')
  if(row[1]===null){map.set(s,null);continue}
  rule(Array.isArray(row[1])&&row[1].length===7,'shape')
  const a=row[1].map(decode)
  rule(a.every(Number.isFinite)&&a[4]===0&&Math.abs(a[3])+Math.abs(a[5])===1&&Number.isInteger(a[3])&&a[6]>=.95&&a[6]<=8,'pose')
  const v=()=>input.ray.ray.origin.clone()
  map.set(s,{point:v().fromArray(a),direction:v().fromArray(a,3),score:a[6]})
 }
 rule(map.size===input.signs.length,'partial')
 return map
}
// All or nothing. Returning null makes the caller run the untouched original search for ALL signs.
export function lookup(input,source,expected){
 try{return check(input,source,expected)}catch{return null}
}
