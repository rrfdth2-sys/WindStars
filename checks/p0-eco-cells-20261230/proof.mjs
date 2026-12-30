// Outside the timing run. First compare actual unmodified module output,
// then load a fresh host with only RNG and color counters for path identity.
import {openSync,writeSync,readSync,fstatSync,closeSync,writeFileSync as write} from "node:fs"
import {createHash} from "node:crypto"
const [dir,label]=process.argv.slice(2),reference=label==="A"
assert(reference||label==="B")
const receipt=JSON.parse(read(join(dir,"receipt.json"))),checks=JSON.parse(read(join(dir,"checked.json")))
const hash=()=>createHash("sha256"),sha=data=>hash().update(data).digest("hex")
const source=reference?checks.stock:checks.candidate
const evidence={label,source},file=join(dir,"unshared-stream.bin")
const fd=openSync(file,reference?"wx":"r",0o600),stream=hash()
let total=0,nBuffers=0,entries=0,audit=false
function check(buf){
 if(reference)assert.equal(writeSync(fd,buf),buf.length)
 else{
  const other=Buffer.allocUnsafe(buf.length)
  assert.equal(readSync(fd,other),buf.length)
  assert(buf.equals(other),"byte drift at offset "+total)
 }
 total+=buf.length;stream.update(buf)
}
const raw=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
const probe={name:"pin-exact-then-trace",enforce:"pre",transform(s,id){
 if(!id.endsWith("/src/eco.ts"))return null
 entries++;assert.equal(sha(s),source)
 if(!audit)return null
 function patch(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b)}
 patch("export function undergrowth",`export const trace={rng:[] as number[],tones:[] as number[],made:0,tiles:[] as number[][]};
 export function undergrowth`)
 patch("    let seed =",`    trace.tiles.push([i,j,trace.rng.length,trace.tones.length])
    let seed =`)
 patch("      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;",
 `      (trace.rng.push((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0)), seed / 4294967296);`)
 patch("      const q = p.length / 3,",`      trace.tones.push(tone)
      const q = p.length / 3,`)
 patch("new T.Color(tone).convertLinearToSRGB()", "(trace.made++,new T.Color(tone).convertLinearToSRGB())")
 return {code:s,map:null}
}}
async function context({mod,waters,T}){
 const {undergrowth,trace}=await mod("eco")
 const scene=new T.Scene(),eco=undergrowth(scene)
 if(waters.ports.length)(await mod("cartography/water/bank-roots")).shieldBanks(scene,waters)
 return {scene,eco,trace}
}
await withHost(null,null,async ctx=>{
 const {scene,eco}=await context(ctx),{day,time}=await ctx.mod("sky")
 assert.equal(entries,1)
 const visited=new WeakMap(),frames=[],byAttr={},perMesh=[]
 let removed=0,shader=null
 const save=(x)=>check(Buffer.from(JSON.stringify(x)+"\n"))
 function mesh(m){
  assert(m.isMesh&&m.parent===scene&&m.visible&&m.frustumCulled)
  assert(m.material.visible&&m.material.isShaderMaterial)
  if(!shader){
   shader=m.material
   assert.equal(shader.uniforms.day,day);assert.equal(shader.uniforms.time,time)
   assert.deepEqual(Object.keys(shader.uniforms).sort(),["day","gust","time"])
   const json=shader.toJSON();delete json.uuid
   evidence.material={signature:sha(JSON.stringify(json)),side:shader.side,vertex:sha(shader.vertexShader),
    fragment:sha(shader.fragmentShader),uniforms:Object.keys(shader.uniforms),visible:shader.visible,castShadow:m.castShadow,receiveShadow:m.receiveShadow}
   save(json)
  }
  assert.equal(m.material,shader)
  const g=m.geometry,keys=Object.keys(g.attributes)
  assert.deepEqual(keys,["position","shade","softness"])
  if(visited.has(m))return visited.get(m)
  const fields=[...keys.map(k=>[k,g.attributes[k]]),["index",g.index]]
  const meta=[m.type,m.name,m.visible,m.layers.mask,m.frustumCulled,m.renderOrder,m.castShadow,m.receiveShadow,
   m.matrix.toArray(),g.type,g.groups,g.drawRange.start,String(g.drawRange.count),g.boundingBox,g.boundingSphere,
   fields.map(([k,a])=>[k,a.array.constructor.name,a.array.byteLength,a.count,a.itemSize,a.normalized,a.usage,a.gpuType])]
  save(meta)
  const signature=hash().update(JSON.stringify(meta));let bytes=0
  for(const [name,a] of fields){
   const buf=raw(a.array);check(buf);signature.update(buf);nBuffers++
   bytes+=buf.length;byAttr[name]=(byAttr[name]||0)+buf.length
  }
  const info={id:perMesh.length,sha256:signature.digest("hex"),vertices:g.attributes.position.count,indices:g.index.count,bytes}
  assert.equal(g.attributes.shade.count,info.vertices)
  assert.equal(g.attributes.softness.count,info.vertices)
  g.addEventListener("dispose",()=>{removed++})
  perMesh.push(info);visited.set(m,info)
  return info
 }
 function snap(tag,n){
  const before=perMesh.length
  assert.equal(scene.children.length,n)
  const list=scene.children.map(mesh),order=list.map(r=>r.id)
  assert.equal(perMesh.length-removed,n)
  save([tag,order,removed])
  const sum=k=>list.reduce((a,r)=>a+r[k],0)
  const frame={tag,created:perMesh.length-before,disposed:removed,order,vertices:sum("vertices"),triangles:sum("indices")/3,bytes:sum("bytes"),
    fingerprint:sha(list.map(r=>r.sha256).join("")),multiset:sha(list.map(r=>r.sha256).sort().join(""))}
  frames.push(frame);return frame
 }
 for(const [i,[x,z]] of receipt.cameraXZ.entries()){
  eco(x,z,2);const f=snap("recorded-"+i,25)
  assert.equal(f.created,i===0||i===16?25:i===1?5:0)
 }
 const [x,z]=receipt.cameraXZ[16],base=frames[16]
 assert.equal(base.bytes,6543436)
 assert.equal(base.vertices,199495)
 // Additional isolated checks, never included in measured callbacks.
 eco(x,z,1);snap("nested-nine",9)
 eco(x,z,2);assert.equal(snap("recover-twenty-five",25).multiset,base.multiset)
 const {reserveMeadow}=await ctx.mod("scatter-trial")
 const test=reserveMeadow(scene,{bounds:[-152,-96,-136,-80],contains:(a,b)=>a+b < -230})
 const filtered=snap("mask",25)
 const mask=test.inspect()
 assert(mask.length&&mask.every(r=>r.layer==="undergrowth"))
 assert.equal(mask.reduce((n,r)=>n+r.before-r.after,0),base.vertices-filtered.vertices)
 assert(filtered.vertices<base.vertices)
 test.release();assert.equal(snap("release",25).multiset,base.multiset)
 eco(130,-142,2);snap("auxiliary-highland",25)
 eco(x,z,2);assert.equal(snap("revisit",25).fingerprint,base.fingerprint)
 Object.assign(evidence,{frames,perMesh,mask,removed,byAttr})
},"field")
evidence.content={geometryBytes:Object.values(evidence.byAttr).reduce((a,b)=>a+b,0),nBuffers,total,stream:stream.digest("hex"),mode:reference?"write":"direct-byte-compare"}
assert.equal(fstatSync(fd).size,total);closeSync(fd)
audit=true
await withHost(null,null,async ctx=>{
 const {eco,trace}=await context(ctx)
 assert.equal(entries,2)
 const traceRows=[]
 for(const [frame,[x,z]] of receipt.cameraXZ.entries()){
  const {rng,tones,tiles,made}=trace,from=rng.length,t=tones.length,n=tiles.length
  eco(x,z,2)
  const cells=tiles.slice(n)
  if(!cells.length){assert.equal(rng.length,from);assert.equal(tones.length,t);continue}
  const seeds=Uint32Array.from(rng.slice(from)),colors=Uint32Array.from(tones.slice(t))
  const paletteCount=cells.reduce((count,row,j)=>count+new Set(tones.slice(row[3],cells[j+1]?.[3])).size,0)
  assert.equal(trace.made-made,reference?colors.length:paletteCount)
  traceRows.push({frame,cells:cells.length,order:sha(JSON.stringify(cells)),picks:seeds.length,seeds:sha(raw(seeds)),
   blades:colors.length,colors:sha(raw(colors)),unique:new Set(colors).size,paletteCount,conversions:trace.made-made})
 }
 evidence.rngAndTones=traceRows
 evidence.palette=[...new Set(trace.tones)].map(x=>x.toString(16).padStart(6,"0")).sort()
},"field")
if(!reference){
 const stock=JSON.parse(read(join(dir,"proof-A.json")))
 for(const key of ["frames","material","perMesh","mask","removed","byAttr","palette"])assert.deepEqual(evidence[key],stock[key])
 const exclude=rows=>rows.map(({conversions,...rest})=>rest)
 assert.deepEqual(exclude(stock.rngAndTones),exclude(evidence.rngAndTones))
 assert.equal(evidence.content.stream,stock.content.stream)
}
write(join(dir,"proof-"+label+".json"),JSON.stringify(evidence)+"\n",{flag:"wx"})
console.log(label,evidence.content,evidence.palette,evidence.rngAndTones[2].conversions)
