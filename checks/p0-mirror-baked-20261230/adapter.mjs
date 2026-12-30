// The caller is the original installed field and the real private MeadowMask path.
// Vite transform lives only in this test. Original generation body stays intact for the timing process.
const controllers=new WeakMap()
const bind12=globalThis.__inspect12={
 bind:(scene,tiles,material,trial,tile,select,apply)=>controllers.set(scene,{scene,tiles,material,trial,tile,select,apply}),
 choose,
 random:n=>{if(current.trace)current.trace.words.push(n*4294967296);return n},
 mark:(i,x,z,y,start)=>{if(current.trace)current.trace.accepted.push([i,x,z,y,start])}
}
const once=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,()=>y)}
const probe={name:'read-only-meadow-sample',enforce:'pre',transform(src,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(src),profile.inputs['src/nature.ts'])
 const first=src.indexOf('        g.setDrawRange('),last=src.indexOf('trial!.adjust(g);',first)+'trial!.adjust(g);'.length
 assert(first>0&&last>first)
 const range=src.slice(first,last)
 // Only the five sampled keys enter this Map. The original trialScatter owns every refresh.
 const add='  function select(a:number,b:number){return globalThis.__inspect12.choose(a,b,scene,material,trial,tile)}\n'+
  '  globalThis.__inspect12.bind(scene,tiles,material,trial,tile,select,(g:T.BufferGeometry,q:number,i:number,j:number)=>{'+range+'});\n'
 let s=once(src,',"meadow",10,tiles,tile)',',"meadow",10,tiles,select)')
 s=once(s,'tiles.set(key, tile(a, b))','tiles.set(key, select(a, b))')
 s=once(s,'  const crag =',add+'  const crag =')
 assert.equal(s.replace(add,'').replace('tiles.set(key, select(a, b))','tiles.set(key, tile(a, b))').replace(',"meadow",10,tiles,select)',',"meadow",10,tiles,tile)'),src)
 if(stage!=='measure'){
  s=once(s,'    const rand = () =>','    const next = () =>')
  s=once(s,'    const pos: number[] = [],','    const rand=()=>globalThis.__inspect12.random(next());\n    const pos: number[] = [],')
  s=once(s,'      let size = 0.164','      globalThis.__inspect12.mark(i,x,z,y,sway.length);\n      let size = 0.164')
 }
 return {code:s,map:null}
}}
function newLayer(nature){
 const scene=new T.Scene()
 nature.meadow(scene)
 const h=controllers.get(scene)
 assert(h&&h.trial&&h.tiles.size===0&&h.material.isShaderMaterial&&h.material.side===T.DoubleSide)
 h.before=scene.children.length
 h.materialDigest=sha(JSON.stringify([h.material.vertexShader,h.material.fragmentShader,h.material.side,Object.keys(h.material.uniforms)]))
 assert.equal(h.materialDigest,'2fca23dad8f4ebc4cbed0b6ab24865003eb06bf9ffac7190548a4530b941976f')
 return h
}
function generated(h,a,b){
 current.trace={accepted:[],words:[]}
 try{
  const m=h.tile(a,b),t=current.trace
  let s=stageKey(a,b)
  for(const n of t.words){s=(Math.imul(s,1664525)+1013904223)>>>0;assert.equal(s,n)}
  assert(t.words.length>=2*nt&&t.words.length<=15*nt)
  t.randomHash=sha(Uint32Array.from(t.words))
  assert(m.parent===h.scene&&m.material===h.material)
  return {m,t}
 }finally{current.trace=null}
}
function dispose(h,m){
 h.scene.remove(m);m.geometry.dispose()
}
function empty(h){
 for(const m of h.tiles.values())dispose(h,m)
 h.tiles.clear()
 assert.equal(h.scene.children.length,h.before)
}
function checkMesh(h,m){
 const g=m.geometry
 assert(g.index===null&&m.parent===h.scene&&m.visible&&m.frustumCulled&&m.layers.mask===1)
 assert(!m.castShadow&&!m.receiveShadow&&m.material===h.material&&m.material.visible&&m.material.depthWrite&&m.material.depthTest&&!m.material.transparent)
 assert.deepEqual(Object.keys(g.attributes),['position','tint','sway'])
 for(const [k,v]of Object.entries(g.attributes)){
  assert(v instanceof T.Float32BufferAttribute&&v.array instanceof Float32Array&&!v.normalized)
  assert.equal(v.itemSize,k==='sway'?1:3);assert.equal(v.count,g.attributes.position.count)
  assert.equal(v.array.byteLength,v.array.buffer.byteLength)
 }
 return hashAttr(g)
}
