import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const [coach,model]=process.argv.slice(2)
const get=createRequire(resolve(coach,'package.json'))
const T=get('three'),{MeshoptDecoder}=get('meshoptimizer')
const b=readFileSync(model)
const hash=createHash('sha256').update(b).digest('hex')
assert.equal(hash,'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
await MeshoptDecoder.ready
const len=b.readUInt32LE(12),json=JSON.parse(b.subarray(20,20+len)),buf=b.subarray(28+len)
const cache=new Map()
function read(i) {
 const a=json.accessors[i],v=json.bufferViews[a.bufferView]
 const c=v.extensions?.EXT_meshopt_compression
 if(!cache.has(a.bufferView)){
  const dst=new Uint8Array(v.byteLength)
  if(c)MeshoptDecoder.decodeGltfBuffer(dst,c.count,c.byteStride,buf.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter)
  else dst.set(buf.subarray(v.byteOffset,v.byteOffset+v.byteLength))
  cache.set(a.bufferView,dst)
 }
 const data=cache.get(a.bufferView)
 const n=a.type==='SCALAR'?1:+a.type.slice(-1)
 assert([5126,5122].includes(a.componentType))
 const raw=a.componentType===5126?new Float32Array(data.buffer,a.byteOffset||0,n*a.count):new Int16Array(data.buffer,a.byteOffset||0,n*a.count)
 return Array.from({length:a.count},(_,i)=>Array.from(raw.subarray(i*n,(i+1)*n),x=>a.normalized?Math.max(-1,x/32767):x))
}
const clips=json.animations.filter(v=>v.name.includes('dodge'))
assert.equal(clips.length,1)
const clip=clips[0]
const report={model:hash,clips:json.animations.length,clip:clip.name,channels:clip.channels.length,joints:json.skins[0].joints.length}
const round=x=>+x.toFixed(6)
const tracks={}
for(const ch of clip.channels){
 const s=clip.samplers[ch.sampler]
 const t=ch.target,n=json.nodes[t.node].name
 const data=read(s.output),time=read(s.input).flat()
 assert(time.length===25&&data.length===25&&Math.abs(time[24]-.4)<1e-4)
 if(!tracks[n])tracks[n]=[]
 tracks[n].push(t.path)
 if(t.path==='translation'){
  report[n+"Translation"]={duration:round(time.at(-1)),keys:time.length,peakLocalXZ:round(Math.max(...data.map(v=>Math.hypot(v[0],v[2])))),drop:round(data[0][1]-data[12][1])}
 } else if(['chest','head','thigh1','thigh-1','pelvis','root'].includes(n)){
  const e=data.map(row=>new T.Euler().setFromQuaternion(new T.Quaternion().fromArray(row).normalize(),'XYZ'))
  report[n+"Rotation"]={midPitchRad:round(e[12].x),maxYawRad:round(Math.max(...e.map(u=>Math.abs(u.y))))}
 }
}
report.targets=tracks
assert(report.joints===65&&report.clips===28&&report.channels===19)
assert(report.pelvisTranslation.peakLocalXZ===0 && report.chestRotation.maxYawRad<.001)
assert(Math.abs(report.chestRotation.midPitchRad+.92)<.001)
assert(!tracks.root&&tracks.pelvis.join(',')==='translation')
console.log(JSON.stringify(report,null,2))
