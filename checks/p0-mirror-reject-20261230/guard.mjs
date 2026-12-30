
// Independent correctness-only probes. Never installed in the performance arms.
const {keys}=JSON.parse(here('private.json')),stats=JSON.parse(here('census.json'))
const once=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,()=>y)}
const handles=new WeakMap(), hash=()=>createHash('sha256')
let trace
const t=globalThis.__rejectCheck={
 install:(scene,map,tile)=>handles.set(scene,{scene,map,tile}),
 start:i=>{if(trace){trace.i=i;trace.ev.push('')}},
 step:s=>{if(trace)trace.ev[trace.i]+=s},
 select:(d,m)=>{if(trace){trace.fast=!!d;trace.mask=!!m}},
 take:r=>{if(trace){t.step('r');trace.rng[trace.n++]=r*4294967296}return r},
 test:(s,v)=>{if(trace)t.step(v?s.toUpperCase():s);return v},
 data:(s,x,z,v)=>{if(trace){
   const i=trace.i*4,b=trace.points
   if(s==='A'){b[i]=x;b[i+1]=z;t.test('a',v)}
   else{assert(Number.isFinite(v));t.step(s);b[i+(s==='H'?2:3)]=v}
 }return v}
}
function instrument(src,tag){
 let s=src.slice(src.indexOf('export function meadow('))
 const on='globalThis.__rejectCheck'
 s=once(s,'export function meadow(','export function meadow'+tag+'(')
 if(tag==='Off')s=once(s,'import.meta.env.VITE_WS_PRIVATE_K_REJECT','"0"')
 s=once(s,'    const rand = () =>','    const next = () =>')
 s=once(s,'    const pos: number[] = [],','    const rand=()=>'+on+'.take(next());\n    const pos: number[] = [],')
 s=once(s,'    function point(', '    '+on+'.select('+(tag==='A'?'false':'defer')+',groups);function point(')
 s=once(s,'    for (let i = 0; i < 1560; i++) {','    for (let i = 0; i < 1560; i++) {'+on+'.start(i);')
 for(const [s0,expr]of [['H','height(x, z)'],['P','path(x, z)'],['A','reserved(x, z)']]){
  assert.equal(s.split(expr).length,(s0==='A'||tag==='A')?2:3)
  s=s.replaceAll(expr,on+'.data("'+s0+'",x,z,'+expr+')')
 }
 for(const [s0,expr]of [['b','riverPass?.cliff(x,z)'],['c','hypot(x - 38, z - 76) < 15'],['d','hypot(x - 130, z + 142) < 8'],['l','y < 0.58'],['j','p < 1.12 + rand() * 0.49']]){
  assert(s.includes(expr));s=s.replaceAll(expr,on+'.test("'+s0+'",'+expr+')')
 }
 s=once(s,'      let size = 0.164','      '+on+'.step("!");let size = 0.164')
 s=once(s,'  const crag =','  '+on+'.install(scene,tiles,tile);\n  const crag =')
 return s
}
const probe={name:'reject-guard',enforce:'pre',transform(source,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(source),stats.original)
 const candidate=here('src/nature.ts')
 assert.equal(sha(candidate),'dfb42e14a780fdbb886bcd495eb4ce221fc80f5bea73f15b77b0b22030b37bc7')
 return {code:[source,instrument(source,'A'),instrument(candidate,'B'),instrument(candidate,'Off')].join('\n'),map:null}
}}
function binary(m){
 const g=m.geometry
 assert.equal(g.index,null);assert(m.visible&&m.material.visible)
 assert.deepEqual(Object.keys(g.attributes),['position','tint','sway'])
 const chunks=[]
 for(const [k,a]of Object.entries(g.attributes)){
   assert(a instanceof T.Float32BufferAttribute&&a.array instanceof Float32Array)
   assert.equal(a.normalized,false);assert.equal(a.itemSize,k==='sway'?1:3)
   assert.equal(a.count,g.attributes.position.count);assert.equal(a.array.byteLength,a.array.buffer.byteLength)
   chunks.push(Buffer.from(a.array.buffer))
 }
 return Buffer.concat(chunks)
}
function one(h,a,b){
 trace={rng:new Uint32Array(1560*15),points:new Float64Array(1560*4).fill(NaN),ev:[],n:0}
 const m=h.tile(a,b),r=trace;trace=null
 assert.equal(r.ev.length,1560);assert(r.n<=r.rng.length)
 r.rng=r.rng.subarray(0,r.n);r.v=binary(m)
 assert.equal(m.parent,h.scene)
 let disposed=0;m.geometry.addEventListener('dispose',()=>disposed++)
 h.scene.remove(m);m.geometry.dispose();assert.equal(disposed,1)
 return r
}
function wanted(s){
 assert(s.startsWith('rrHP'))
 const v=s.slice(4)
 if(/^(A|aB|abC|abcD)$/.test(v))return 'rr'+v
 assert(/^abcd(L|lr(J|j!r+))$/.test(v))
 return v==='abcdL'?'rrabcdHL':'rrabcdHlP'+v.slice(5)
}
function compare(A,B,early,masked){
 assert.equal(A.mask,masked);assert.equal(B.mask,masked);assert.equal(B.fast,early);assert.equal(A.fast,false)
 assert.deepEqual(A.rng,B.rng);assert.deepEqual(A.v,B.v)
 let skipHeight=0,skipPath=0,accept=0
 for(let i=0;i<1560;i++){
   const original=A.ev[i],expected=early?wanted(original):original
   assert.equal(B.ev[i],expected)
   assert(original.startsWith('rrHP'))
   for(let j=0;j<4;j++){
    const from=A.points[i*4+j],to=B.points[i*4+j]
    assert(Number.isFinite(from))
    if(j===2&&!expected.includes('H')){assert(Number.isNaN(to));skipHeight++}
    else if(j===3&&!expected.includes('P')){assert(Number.isNaN(to));skipPath++}
    else assert(Object.is(from,to))
   }
   if(original.includes('!'))accept++
 }
 return {skipHeight,skipPath,accept}
}
async function guard({mod,land}){
 const n=await mod('nature')
 const make=tag=>{const scene=new T.Scene(),visit=n['meadow'+tag](scene);return {...handles.get(scene),visit,reserve:m=>n.reserveMeadow(scene,m)}}
 const A=make('A'),B=make('B'),Off=make('Off')
 // Stress the second fixed exclusion circle, a river cliff and full water.
 const extra=[land.sites[3].slice(1),[0,0],...[150,180,210,240].flatMap(x=>[15,-15].map(v=>[x,land.river(x)+v]))]
 const all=keys.concat(extra.map(([x,z])=>Math.floor(x/10)+','+Math.floor(z/10)))
 const data=hash(),rng=hash(),seq=hash()
 let changed=0,ordinary=0,masked=0,off=0,byteTotal=0,randomWords=0,offBytes=0,comparedPoints=0,released=0,neg=false
 const hits={A:0,B:0,C:0,D:0,L:0,J:0,'!':0}
 let nonempty
 for(const [i,key]of all.entries()){
   const [a,b]=key.split(',').map(Number)
   const spec={bounds:[a*10,b*10,(a+1)*10,(b+1)*10],contains:(x,z,y)=>Math.sin(x*.6+z*.4+y*.1)>0}
   let clean
   for(const cut of [false,true]){
     const hooks=cut?[A.reserve(spec),B.reserve(spec)]:[]
     const left=one(A,a,b),right=one(B,a,b)
     const result=compare(left,right,!cut,cut);released+=2
     byteTotal+=left.v.length;randomWords+=left.n;comparedPoints+=1560
     rng.update(left.rng);seq.update(left.ev.join('/'));data.update(left.v)
     if(cut){
       masked++;assert(!result.skipHeight&&!result.skipPath)
       if(clean!==sha(left.v))changed++
     }else{
       ordinary++;clean=sha(left.v)
       if(left.v.length>100&&!neg){
         const old=right.v[0];right.v[0]^=1;assert(!left.v.equals(right.v));right.v[0]=old;assert.deepEqual(left.v,right.v)
         neg=true;nonempty=key
       }
       for(const e of left.ev)for(const k of Object.keys(hits))if(e.includes(k))hits[k]++
       if(i<keys.length){
         const ref=stats.rows[i]
         assert.equal(clean,ref.data);assert.equal(left.n,ref.random)
         assert.deepEqual(result,{skipHeight:ref.skipHeight,skipPath:ref.skipPath,accept:ref.accepted})
       }
       const disabled=one(Off,a,b)
       compare(left,disabled,false,false);off++;released++;offBytes+=left.v.length
     }
     for(const m of hooks)m.release()
   }
 }
 assert(Object.values(hits).every(n=>n>0));assert(neg&&changed>0)
 function snap(h){
   return Array.from(h.map,([k,m])=>[k,sha(binary(m)),m.geometry.drawRange.start,m.geometry.drawRange.count,m.visible,m.material.visible])
 }
 const [a,b]=nonempty.split(',').map(Number)
 const same=()=>assert.deepEqual(snap(A),snap(B))
 function visit(q){for(const h of [A,B])h.visit((a+.5)*10,(b+.5)*10,q,0,1);same();assert.equal(A.map.size,(2*q+3)**2)}
 visit(2)
 const baseline=snap(B),mask={bounds:[a*10,b*10,(a+1)*10,(b+1)*10],contains:()=>true}
 const on=[A.reserve(mask),B.reserve(mask)]
 same();assert.equal(B.map.get(nonempty).geometry.attributes.position.count,0)
 assert.deepEqual(on[0].inspect(),on[1].inspect())
 const overlap=[A.reserve({...mask,contains:(x,z)=>x+z>0}),B.reserve({...mask,contains:(x,z)=>x+z>0})]
 same();for(const m of on)m.release()
 same();for(const m of overlap)m.release()
 same();assert.deepEqual(snap(B),baseline)
 for(const h of [A,B])assert.throws(()=>h.reserve({...mask,contains:()=>{throw Error('reject guard predicate')}}),/reject guard predicate/)
 same();assert.deepEqual(snap(B),baseline)
 for(const q of [0,1,2])visit(q)
 const out={keys:keys.length,extra:extra.length,ordinary,masked,off,changed,offBytes,byteTotal,randomWords,comparedPoints,released,hits,
    geometry:data.digest('hex'),rng:rng.digest('hex'),originalOrder:seq.digest('hex'),candidateOrderChecked:true,
    maskedOrderExact:true,offOrderExact:true,liveCut:true,overlapAndRelease:true,throwingPredicateRollback:true,qualitySwitch:true,bitFlipDetected:neg}
 flush('guard.json',out);console.log('GUARD PASS',JSON.stringify(out))
}
await withHost(null,null,guard,'field')
