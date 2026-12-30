async function bake({mod,active,waters}){
 const {prior}=JSON.parse(here('inputs.json'))
 const h=newLayer(await mod('nature'))
 const rows=[],files={}
 const start=threadUs()
 for(const name of names12){
  const [a,b]=ctx12.area[name],old=prior[[a,b].join(',')]
  const left=generated(h,a,b),{m,t}=left
  const rawHash=checkMesh(h,m),n=m.geometry.attributes.position.count
  assert(t.accepted.length>0&&t.accepted.every(([,x,z])=>active.withinWorld(x,z)))
  if(old){
    assert.equal(rawHash,old.data);assert.equal(t.accepted.length,old.accepted);assert.equal(t.words.length,old.random)
    assert.equal(n*28,old.bytes)
  }
  const r={name,priorMatch:!!old,groups:t.accepted.length,flowers:(n-12*t.accepted.length)/21,vertices:n,
   attributes:n*28,table:t.accepted.length*32,random:t.words.length,randomDigest:t.randomHash,
   geometry:rawHash,material:h.materialDigest}
  assert(Number.isInteger(r.flowers)&&r.flowers>=0&&r.flowers<=r.groups)
  files[name]={}
  for(const mode of methods){
    const built=encode(a,b,m,t,mode),file=built.file
    assert(file.length<=header+limit&&file[6]===methods.indexOf(mode))
    r.rootDigest??=built.rootsHash;assert.equal(r.rootDigest,built.rootsHash)
    files[name][mode]={size:file.length,sha:sha(file),mode}
    r[mode]=file.length;write(fileOf(name,mode),file,{flag:'wx',mode:0o600})
  }
  rows.push(r);dispose(h,m)
  console.log(name,r.groups,r.vertices,r.raw,r.gzip,r.br,r.priorMatch)
 }
 assert(rows.filter(r=>r.priorMatch).length===4&&h.scene.children.length===h.before&&waters.ports.length===1)
 const version=JSON.stringify({version:1,profile:profile.epoch,files})+'\n'
 write(local('manifest.json'),version,{flag:'wx',mode:0o600})
 write(local('manifest.pin'),sha(version)+'\n',{flag:'wx',mode:0o600})
 flush('bake.json',{rows,header,stride,vertexStride:vStride,ceiling:header+limit,priorInputs:139,version:profile.epoch,
   packageFiles:15,indexBytes:Buffer.byteLength(version),indexHash:sha(version),exportThreadUs:Math.round(threadUs()-start)})
}
await withHost(null,null,bake,'field')
