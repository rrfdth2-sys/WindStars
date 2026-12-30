
const keys=JSON.parse(here('keys-private.json')), stamp=() => createHash('sha256')
const once=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,()=>y)}
const handles=new WeakMap()
let trace
const api=globalThis.__pointTest={
 reg:(scene,map,tile)=>handles.set(scene,{map,tile}),
 fail:false,force:null,
 take:(v)=>{if(trace)trace.rng[trace.n++]=v*4294967296;return v},
 ground:(x,z,y)=>{if(trace){trace.world[trace.w++]=x;trace.world[trace.w++]=z;trace.world[trace.w++]=y}return y},
 road:(p)=>{if(trace)trace.world[trace.w++]=p;return p},
 accepted:()=>{if(trace)trace.roots++},
 flag:(enabled,masked)=>{if(trace){trace.direct=!!enabled;trace.masked=!!masked}}
}
function instrument(source,name){
 let s=source.slice(source.indexOf('export function meadow('))
 const direct=name!=='A'
 if(name==='Off')s=once(s,'import.meta.env.VITE_WS_PRIVATE_K_POINT','"0"')
 s=once(s,'export function meadow(','export function meadow'+name+'(')
 s=once(s,'    const rand = () =>','    const next = () =>')
 s=once(s,'    const pos: number[] = [],','    const rand=()=>globalThis.__pointTest.take(next());\n    const pos: number[] = [],')
 s=once(s,'        y = height(x, z),','        y = globalThis.__pointTest.ground(x,z,height(x,z)),')
 s=once(s,'        p = path(x, z);','        p = globalThis.__pointTest.road(path(x,z));')
 s=once(s,'        reserved(x, z) ||','        globalThis.__pointTest.force==="none" || (globalThis.__pointTest.force!=="all" && (reserved(x, z) ||')
 s=once(s,'        p < 1.12 + rand() * 0.49','        p < 1.12 + rand() * 0.49))')
 s=once(s,'      if (rand() < 0.071','      if (globalThis.__pointTest.force==="all" || rand() < 0.071')
 s=once(s,'      let size = 0.164','      globalThis.__pointTest.accepted();let size = 0.164')
 s=once(s,'    function point(', '    globalThis.__pointTest.flag('+(direct?'data':'false')+',groups);function point(')
 if(direct)s=once(s,'try { work.data = new Float32Array','try { if(globalThis.__pointTest.fail)throw new RangeError("test allocation");work.data = new Float32Array')
 const call=direct?'tile(a,b,packed?work:undefined)':'tile(a,b)'
 s=once(s,'  const crag =','  globalThis.__pointTest.reg(scene,tiles,(a,b,work)=>'+call+');\n  const crag =')
 return s
}
const probe={name:'k-check-vertices',enforce:'pre',transform(source,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(source),'5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86')
 const candidate=here('src/nature.ts')
 return {code:[source,instrument(source,'A'),instrument(candidate,'B'),instrument(candidate,'Off')].join('\n'),map:null}
}}
function geometry(mesh,work){
 const g=mesh.geometry,h=stamp()
 assert(!g.index&&mesh.visible&&mesh.material.visible)
 assert.deepEqual(Object.keys(g.attributes),['position','tint','sway'])
 assert.equal(g.attributes.position.count%3,0)
 let bytes=0
 for(const [name,a]of Object.entries(g.attributes)){
  assert(a instanceof T.Float32BufferAttribute)
  assert(a.array instanceof Float32Array)
  assert.equal(a.normalized,false)
  assert.equal(a.itemSize,name==='sway'?1:3)
  assert.equal(a.count,g.attributes.position.count)
  assert.equal(a.array.buffer.byteLength,a.array.byteLength)
  assert.notEqual(a.array.buffer,work?.data?.buffer)
  bytes+=a.array.byteLength;h.update(a.array)
 }
 assert.equal(bytes,g.attributes.position.count*28)
 return {bytes,vertices:bytes/28,digest:h.digest('hex')}
}
function one(handle,a,b,work){
 trace={rng:new Uint32Array(1560*15),world:new Float64Array(1560*4),n:0,w:0,roots:0}
 let mesh=handle.tile(a,b,work)
 const r=trace;trace=null
 assert.equal(r.w,6240);assert(r.n<=23400)
 const rng=r.rng.subarray(0,r.n)
 const shape=geometry(mesh,work)
 assert.equal(mesh.parent,handle.scene)
 let count=0;mesh.geometry.addEventListener('dispose',()=>count++)
 handle.scene.remove(mesh);mesh.geometry.dispose();assert.equal(count,1)
 return {shape,mesh,rng,world:r.world,n:r.n,roots:r.roots,direct:r.direct,masked:r.masked}
}
async function check({mod}){
 const nature=await mod('nature')
 function make(label){
  const scene=new T.Scene(),update=nature['meadow'+label](scene)
  return {...handles.get(scene),scene,update,mask:m=>nature.reserveMeadow(scene,m)}
 }
 const A=make('A'),B=make('B'),Off=make('Off')
 const sum=stamp(),rng=stamp(),terrain=stamp(),plain=stamp()
 const summary={keys:keys.length,comparisons:0,roots:0,randomWords:0,queries:0,bytes:0,direct:0,maskedFallback:0,changed:0,disposing:0,maxVertices:0,extra:[]}
 let first,distinct,work={}
 for(const key of keys){
  const [a,b]=key.split(',').map(Number)
  let n=0
  for(const masked of [false,true]){
    const mask={bounds:[a*10,b*10,(a+1)*10,(b+1)*10],contains:(x,z,y)=>Math.sin(x*.6+z*.4+y*.1)>0}
    const m=masked?[A.mask(mask),B.mask(mask)]:[]
    const left=one(A,a,b,undefined),right=one(B,a,b,work)
    assert.equal(left.direct,false);assert.equal(right.direct,!masked)
    assert.equal(right.masked,masked);assert.equal(left.masked,masked)
    assert.deepEqual(left.rng,right.rng);assert.deepEqual(left.world,right.world)
    assert.deepEqual(left.shape,right.shape);assert.equal(left.roots,right.roots)
    if(!masked){
     n=left.shape.vertices;summary.roots+=left.roots;summary.direct++
     assert.equal(work.data.byteLength,1441440)
     if(!first){first=right;distinct=key}
     plain.update(left.shape.digest)
    }else{
     assert(right.shape.vertices<=n);if(right.shape.vertices<n)summary.changed++
     summary.maskedFallback++
    }
    for(const k of ['vertexShader','fragmentShader','side'])assert.equal(left.mesh.material[k],right.mesh.material[k])
    for(const k of ['time','day','walker','gust'])assert.equal(left.mesh.material.uniforms[k],right.mesh.material.uniforms[k])
    for(const k of ['position','tint','sway']){
      const l=left.mesh.geometry.attributes[k].array,q=right.mesh.geometry.attributes[k].array
      assert(Buffer.from(l.buffer).equals(Buffer.from(q.buffer)))
      sum.update(l)
    }
    terrain.update(left.world);rng.update(left.rng)
    summary.disposing+=2;summary.comparisons++;summary.bytes+=left.shape.bytes
    summary.randomWords+=left.n;summary.queries+=1560
    summary.maxVertices=Math.max(summary.maxVertices,right.shape.vertices)
    for(const z of m)z.release()
  }
 }
 summary.geometry=sum.digest('hex');summary.random=rng.digest('hex');summary.world=terrain.digest('hex');summary.plain=plain.digest('hex')
 assert.equal(summary.geometry,'24b1d8d2a88091d2cf788abedda1879d627feb69c26c98e9a8b0c93f1f030a4b')
 assert.equal(summary.comparisons,140);assert.equal(summary.roots,97295)
 work.data.fill(NaN);assert.deepEqual(geometry(first.mesh),first.shape);summary.extra.push('scratch overwrite does not affect prior output')
 const bits=new Uint32Array(first.mesh.geometry.attributes.tint.array.buffer)
 assert(bits.length>0);bits[0]^=1
 assert.notEqual(geometry(first.mesh).digest,first.shape.digest)
 bits[0]^=1;assert.deepEqual(geometry(first.mesh),first.shape)
 summary.extra.push('single tint bit rejected and restored on isolated output')
 const [a,b]=distinct.split(',').map(Number)
 assert.deepEqual(one(Off,a,b,{}).shape,first.shape)
 assert(!one(Off,a,b,{}).direct);summary.extra.push('flag off')
 api.fail=true
 const blocked={}
 const reverted=one(B,a,b,blocked)
 assert.equal(blocked.data,null);assert(!reverted.direct)
 assert.deepEqual(reverted.shape,first.shape);assert.deepEqual(reverted.rng,first.rng)
 api.fail=false;summary.extra.push('allocation RangeError')
 for(const force of ['all','none']){
   api.force=force
   const left=one(A,a,b,undefined),right=one(B,a,b,work)
   assert.deepEqual(left.shape,right.shape);assert.deepEqual(left.rng,right.rng)
   assert.equal(right.shape.vertices,force==='all'?51480:0)
   summary.extra.push(force==='all'?'all roots flower at exact capacity':'empty after dense')
 }
 api.force=null
 const snap=(handle)=>[...handle.map].map(([k,m])=>[k,geometry(m).digest,m.geometry.drawRange.start,m.geometry.drawRange.count])
 const same=()=>assert.deepEqual(snap(A),snap(B))
 const x=a*10+4,z=b*10+4
 const visit=(q)=>{for(const h of [A,B])h.update(x,z,q,0,1);same();assert.equal(B.map.size,(Math.min(4,q+1)*2+1)**2)}
 visit(2)
 const clean=snap(B),mask={bounds:[a*10,b*10,(a+1)*10,(b+1)*10],contains:()=>true}
 const on=[A.mask(mask),B.mask(mask)];same();assert.equal(B.map.get(distinct).geometry.attributes.position.count,0)
 assert.deepEqual(on[0].inspect(),on[1].inspect());summary.extra.push('live full cut')
 const overlap=[A.mask({...mask,contains:(x,z)=>x+z>0}),B.mask({...mask,contains:(x,z)=>x+z>0})]
 same();for(const hand of on)hand.release()
 same();for(const hand of overlap)hand.release()
 same();assert.deepEqual(snap(B),clean);summary.extra.push('overlap and release')
 for(const h of [A,B])assert.throws(()=>h.mask({...mask,contains:()=>{throw Error('predicate test')}}),/predicate test/)
 same();assert.deepEqual(snap(B),clean);summary.extra.push('throwing predicate rollback')
 for(const q of [0,1,2])visit(q)
 summary.extra.push('quality 2 to 0 to 1 to 2')
 summary.patch='52766214e3c699f674245fc4a82807f3b8848490fd7c5483f70f92a8c24fe8d2'
 summary.passed=true
 flush('guard.json',summary);console.log('PASS',JSON.stringify(summary))
}
await withHost(null,null,check,'field')
