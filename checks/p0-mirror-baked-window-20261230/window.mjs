// Bake exactly one observed original arrival window. No other map assets are produced.
async function oneWindow({mod}){
 const seen=JSON.parse(here('coords.json')),{prior}=JSON.parse(here('inputs.json'))
 const fs=require('node:fs'),layer=newLayer(await mod('nature')),cells=[],audit=[]
 const [x0,z0]=seen[0].split(',').map(Number)
 fs.mkdirSync(local('area'),{mode:0o700})
 for(const [id,key]of seen.entries()){
   const [a,b]=key.split(',').map(Number),orig=prior[key]
   assert.equal(a,x0+Math.floor(id/7));assert.equal(b,z0+id%7)
   const {m,t}=generated(layer,a,b)
   assert.equal(checkMesh(layer,m),orig.data)
   assert.equal(t.words.length,orig.random);assert.equal(t.accepted.length,orig.accepted)
   const w=encode(a,b,m,t,'raw')
   assert.equal(w.file.length,160+32*orig.accepted+orig.bytes)
   const digest=sha(w.file)
   write(local('area/'+id+'.wsgb'),w.file,{flag:'wx',mode:0o600})
   cells.push([a,b,w.file.length,digest])
   audit.push({id,bytes:w.file.length,geometry:orig.bytes,groups:orig.accepted,random:orig.random,
     data:orig.data,roots:w.rootsHash,packet:digest,randomDigest:t.randomHash})
   dispose(layer,m)
 }
 const n=cells.reduce((v,r)=>v+r[2],0)
 assert.equal(n,30391784);assert.equal(layer.scene.children.length,layer.before)
 const json=JSON.stringify({v:1,epoch:profile.epoch,n,cells})+'\n'
 write(local('area/index.json'),json,{flag:'wx',mode:0o600})
 flush('window.json',{epoch:profile.epoch,cells:audit,bytes:n,indexBytes:Buffer.byteLength(json),pin:sha(json),material:layer.materialDigest})
 console.log('Once only',audit.length,n,'index',Buffer.byteLength(json),'original matches',audit.length)
}
await withHost(null,null,oneWindow,'field')
