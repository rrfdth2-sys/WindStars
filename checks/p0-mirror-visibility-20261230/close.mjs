// Only the cave and one recorded surface matrix. Capture all non-empty ranges
// here for clip/coverage diagnostics. Keep the earlier observation files immutable.
async function closeups({scene,sky,grass,canvas}){
 const earlier=JSON.parse(here('samples.json')),exposed=JSON.parse(here('exposures.json'))
 const origin=exposed.find(s=>s.id==='landing-0')
 const route=exposed.find(s=>s.id==='route-148'&&s.pass==='main')
 const seal=()=>{const x=canvas.__p0SealedRead();assert(!x.fallback&&x.buffers.filter(Boolean).length===2);return x.steps}
 const start=seal(),checks=[],shots=[]
 function capture(q,k,i,c,view,compare){
  sky.quality(q)
  const row=audit(scene,sky,grass,c,q,k,i,null,null,false,view.walker,view.time)
  if(compare){
   const orig=earlier.find(x=>x.q===q&&x.k===k&&x.i===i)
   for(const a of ['w','mainTri','reflectTri','mirror'])assert.deepEqual(row[a],orig[a])
  }
  checks.push(row)
  const v=viewPair(sky,scene,c,q),map=ctx.get(scene),detail=new Map(row.w.map(d=>[d.k,d]))
  const all=[],united=[],bounds=[]
  for(const [k,mesh]of map){
    const g=mesh.geometry
    if(!g.drawRange.count)continue
    const d=detail.get(k),key=dataOf(k,mesh).digest
    if(!bins.has(key)){
      const b=Buffer.concat(['position','tint','sway'].map(k=>Buffer.from(g.attributes[k].array.buffer)))
      // Cross-check any existing evidence before adding new bins.
      const name=local('pixels/'+key+'.bin')
      if(require('node:fs').existsSync(name))assert(b.equals(read(name)))
      else write(name,b)
      bins.add(key)
    }
    const item=[key,g.drawRange.count]
    all.push(item)
    if(d.draw)united.push(item)
    if(d.keep)bounds.push(item)
  }
  for(const [name,camera,fr]of [['main',c,v.main],['mirror',v.cam,v.mirror]]){
    if(!fr)continue
    sampleImage(k+'-'+i,camera,name,fr,map,detail,view.walker,view.time)
    const pose=poseList.at(-1)
    shots.push({...pose,q,all,united,bounds})
  }
 }
 for(const q of [0,1,2,3]){
  const c=camera(origin.eye)
  c.projectionMatrix.fromArray(origin.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  capture(q,'landing',0,c,origin,true)
 }
 const [p,quat,mat]=input.cameras[148]
 const recorded=camera(p)
 recorded.quaternion.fromArray(quat);recorded.projectionMatrix.fromArray(mat);recorded.projectionMatrixInverse.copy(recorded.projectionMatrix).invert()
 capture(3,'route',148,recorded,route,true)
 // Same physical eye, stress the actual mirror at a steep allowed downward tilt.
 const pitch=.115+300*.004
 const c=camera(p,0,pitch,53)
 capture(2,'down',0,c,route,false)
 c.aspect=390/844;c.updateProjectionMatrix()
 capture(2,'down',1,c,route,false)
 const flip=camera(p,.005*628,.115,53)
 capture(2,'down',2,flip,route,false)
 const up=camera(origin.eye,0,.115-.004*320,53)
 capture(2,'up',0,up,origin,false)
 assert.equal(start,seal())
 flush('detail.json',checks)
 flush('detail-exposures.json',shots)
 console.log('PASS closeups',checks.length,shots.length,'meadow meshes',sums.measuredGrids,'sphere results',checks.map(r=>[r.q,r.k,r.i,r.w.filter(d=>d.drawMain).length,r.w.filter(d=>d.drawReflect&&!d.drawMain).length,r.w.filter(d=>d.cr&&!d.cm).length]))
}
await withHost(null,null,closeups,'tour')
