
// Compare only changed camera windows and the 12 prior grass-only image probes.
const base=process.argv[3], trace=JSON.parse(read(join(base,'camera-private.json'))), views=JSON.parse(read(join(base,'poses-private.json')))
const poses=JSON.parse(here('private.json')).poses, captured=new Set(),out=[]
const selected=new Map(views.map(v=>[v.i,v])),changed=new Set(poses.map(p=>p.i))
const ids=[...new Set([...changed,...selected.keys()])].sort((a,b)=>a-b)
let active
globalThis.__rejectMap=m=>{active=m}
const probe={name:'reject-pixel-inputs',enforce:'pre',transform(source,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(source),'5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86')
 const s=here('src/nature.ts')
 assert.equal(sha(s),'dfb42e14a780fdbb886bcd495eb4ce221fc80f5bea73f15b77b0b22030b37bc7')
 return {code:s.replace('  const trial=','  globalThis.__rejectMap(tiles);const trial='),map:null}
}}
async function verifyViews({mod}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,844/390,.07,950)
 const grass=(await mod('nature')).meadow(scene)
 let time=0,next=0,updated=0
 for(const i of ids){
  const [p,q,m]=trace[i]
  while(next<=i){time+=(next<18?6:3)*(1/60);next++}
  camera.position.fromArray(p);camera.quaternion.fromArray(q)
  camera.projectionMatrix.fromArray(m);camera.updateMatrixWorld(true)
  if(changed.has(i)){grass(p[0],p[2],2,p[1],1);updated++}
  assert.equal(active.size,49)
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)assert(active.has([Math.floor(p[0]/10)+a,Math.floor(p[2]/10)+b].join(',')))
  if(!selected.has(i))continue
  const frame=selected.get(i),fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const rows=[]
  for(const mesh of active.values()){
   const g=mesh.geometry
   if(!fr.intersectsObject(mesh)||!g.drawRange.count)continue
   const h=createHash('sha256'),buf=[]
   for(const name of ['position','tint','sway']){
    const a=g.attributes[name]
    h.update(JSON.stringify([name,a.itemSize,a.normalized,a.array.constructor.name]));h.update(a.array)
    buf.push(Buffer.from(a.array.buffer))
   }
   const k=h.digest('hex')
   if(!captured.has(k)){
    captured.add(k)
    const b=Buffer.concat(buf)
    assert(b.equals(read(join(base,'pixels',k+'.bin'))))
    write(local('pixels/'+k+'.bin'),b)
   }
   rows.push([k,g.drawRange.count])
  }
  const mat=active.values().next().value.material
  const v={i,rows,time,eye:camera.position.toArray(),walker:frame.walker,view:camera.matrixWorldInverse.toArray(),projection:camera.projectionMatrix.toArray(),vs:mat.vertexShader,fs:mat.fragmentShader}
  assert.deepEqual(v,frame);out.push(v)
 }
 assert.equal(out.length,12);assert.equal(updated,14)
 flush('poses-private.json',out)
 console.log('Matched probes',out.length,'distinct buffers',captured.size,'calls',updated)
}
await withHost(null,null,verifyViews,'field')
