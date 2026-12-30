// Read-only Vite transform. Hosts the real meadow, trialScatter and the unchanged vertex suffix.
const controllers=new WeakMap(),proof14={}
const once14=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,()=>y)}
const hook14=globalThis.__roots14={
 bind:(scene,tiles,material,trial,tile,select,apply)=>controllers.set(scene,{scene,tiles,material,trial,tile,select,apply}),
 pull:(a,b)=>current.mode==='compact'?load14(a,b):null,
 roll(v){if(current.trace)current.trace.words.push(v*4294967296);return v},
 test(i,v){const t=current.trace;if(t){assert.equal(t.code[i],0);t.code[i]=1}return v},
 mark(i,x,z,y,offset){
  const t=current.trace
  if(t){assert.equal(t.code[i],1);t.code[i]=2;t.accepted.push([i,x,z,y,offset])}
 },
 start:null,end:null
}
function instrument14(s,alternate){
 s=once14(s,'    const rand = () =>','    const next14 = () =>')
 s=once14(s,'    const pos: number[] = [],','    const rand=()=>globalThis.__roots14.roll(next14());\n    const pos: number[] = [],')
 if(alternate)s=once14(s,'      rand(); // threshold','      globalThis.__roots14.test(i,rand()); // threshold')
 else s=once14(s,'p < 1.12 + rand() * 0.49','p < 1.12 + globalThis.__roots14.test(i,rand()) * 0.49')
 return once14(s,'      let size = 0.164','      globalThis.__roots14.mark(i,x,z,y,sway.length);\n      let size = 0.164')
}
const probe={name:'isolated-height-bits',enforce:'pre',transform(src,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(src),profile.inputs['src/nature.ts'])
 const first=src.indexOf('  function tile('),last=src.indexOf('  const crag =',first)
 const g0=src.indexOf('        g.setDrawRange('),g1=src.indexOf('trial!.adjust(g);',g0)+'trial!.adjust(g);'.length
 assert(first>0&&last>first&&g0>last&&g1>g0)
 const orig=src.slice(first,last),range=src.slice(g0,g1)
 const begin=orig.indexOf('        z = (b + rand()) * 10,')
 const end=orig.indexOf('      if((import.meta.env.DEV || __WS_PRIVATE_CREEK__))groups?.root',begin)
 assert(begin>0&&end>begin)
 const oldDecision=orig.slice(begin,end)
 for(const term of ['height(x, z)','path(x, z)','reserved(x, z)','riverPass?.cliff(x,z)','y < 0.58','p < 1.12 + rand() * 0.49'])assert(oldDecision.includes(term))
 const logic=`        z = (b + rand()) * 10;
      const branch=(data14.flags[i>>2] >> ((i&3)*2))&3;
      if(branch===0)continue;
      rand(); // threshold
      if(branch===1)continue;
      const y=data14.y[ordinal14++];
`
 let alt=once14(orig,oldDecision,logic)
 const signature='  function tile(a: number, b: number) {'
 const replacement='  function compact14(a:number,b:number,data14:{flags:Uint8Array,y:Float64Array}){\n    let ordinal14=0;'
 alt=once14(alt,signature,replacement)
 assert.equal(alt.replace(logic,oldDecision).replace(replacement,signature),orig)
 assert(alt.endsWith(orig.slice(end)))
 Object.assign(proof14,{source:sha(src),tile:sha(orig),replace:sha(oldDecision),compact:sha(alt),
   vertexAndMeshSuffix:sha(orig.slice(end)),prefixRange:sha(range),reversible:true,unchangedSuffix:true})
 const use=stage==='check'||stage.startsWith('B')
 const trace=!timing
 const selected='  function select(a:number,b:number){\n'+
   (timing?'    globalThis.__roots14.start(a,b);\n':'')+
   (use?'    const d=globalThis.__roots14.pull(a,b);\n    const m=d?compact14(a,b,d):tile(a,b);\n':'    const m=tile(a,b);\n')+
   (timing?'    globalThis.__roots14.end(m);\n':'')+'    return m;\n  }\n'
 const bind='  globalThis.__roots14.bind(scene,tiles,material,trial,tile,select,(g:T.BufferGeometry,q:number,i:number,j:number)=>{'+range+'});\n'
 let code=src.slice(0,first)+(trace?instrument14(orig,false):orig)+(use?(trace?instrument14(alt,true):alt):'')+selected+bind+src.slice(last)
 code=once14(code,',"meadow",10,tiles,tile)',',"meadow",10,tiles,select)')
 code=once14(code,'tiles.set(key, tile(a, b))','tiles.set(key, select(a, b))')
 if(timing)assert(!code.includes('__roots14.roll')&&!code.includes('__roots14.mark'))
 return {code,map:null}
}}
function trace14(h,id,mode){
 const [a,b]=catalog14[id]
 current.mode=mode
 current.trace={accepted:[],words:[],code:new Uint8Array(nt)}
 try{
  const m=h.select(a,b),t=current.trace
  let word=seed14(a,b)
  for(const x of t.words){word=(Math.imul(word,1664525)+1013904223)>>>0;assert.equal(x,word)}
  let early=0,road=0,yes=0
  for(const x of t.code){if(!x)early++;else if(x===1)road++;else yes++}
  assert.equal(yes,t.accepted.length)
  const v=m.geometry.attributes.position.count,flowers=(v-12*yes)/21
  assert(Number.isInteger(flowers)&&flowers>=0&&flowers<=yes)
  assert.equal(t.words.length,2*nt+road+yes*12+flowers)
  const roots=createHash('sha256'),row=Buffer.alloc(32)
  let prior=-1
  for(const [k,[i,x,z,y,off]]of t.accepted.entries()){
    assert(prior<i&&i<nt&&t.code[i]===2&&x>=a*10&&x<(a+1)*10&&z>=b*10&&z<(b+1)*10&&y>=.58&&Number.isFinite(y))
    const span=(t.accepted[k+1]?.[4]??v)-off
    assert(span===12||span===33)
    row.writeDoubleLE(x);row.writeDoubleLE(z,8);row.writeDoubleLE(y,16)
    row.writeUInt32LE(off,24);row.writeUInt16LE(span,28);row.writeUInt16LE(i,30)
    roots.update(row);prior=i
  }
  const meta={id,role:ctx12.basis[id].name??(id<49?'arrival':'turn'),early,road,accepted:yes,flowers,
    random:t.words.length,words:sha(new Uint32Array(t.words)),roots:roots.digest('hex'),states:sha(t.code),vertices:v,
    geometry:checkMesh(h,m),expanded:160+32*yes+28*v,packet:block+8*yes}
  const ref=ctx12.basis[id]
  if(ref.expected)assert.equal(ref.expected,meta.geometry)
  for(const k of ['random','words','roots','accepted','road'])if(ref[k]!=null)assert.equal(meta[k],ref[k],k)
  return {m,t,meta}
 }finally{current.trace=null}
}
