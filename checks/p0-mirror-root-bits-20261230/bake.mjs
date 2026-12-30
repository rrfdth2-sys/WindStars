// Only per-candidate decisions and accepted double heights reach disk. No mesh or coordinate tables.
async function bake14({mod,active}){
 assert(!active.trial&&active.districts.length===3&&active.exteriors.length===1)
 const h=newLayer(await mod('nature'))
 const header=makeHeader14(),rows=[]
 const fd=fs14.openSync(local('roots.bin'),'wx',0o600)
 let off=base14
 const put=(b,pos)=>{
  let i=0
  while(i<b.length){const n=fs14.writeSync(fd,b,i,b.length-i,pos+i);assert(n>0);i+=n}
 }
 try{
  for(let id=0;id<N;id++){
   const {m,t,meta}=trace14(h,id,'original')
   const body=encode14(t)
   assert.equal(body.length,meta.packet)
   writeSlot14(header,id,off,body);put(body,off)
   off+=body.length
   rows.push({...meta,digest:sha(body)})
   dispose(h,m)
  }
  header.writeUInt32LE(off,16);put(header,0)
 }finally{fs14.closeSync(fd)}
 assert.equal(fs14.statSync(local('roots.bin')).size,off)
 const pin=sha(header)
 write(local('pin'),Buffer.from(pin,'hex'),{flag:'wx',mode:0o600})
 assert.equal(h.before,h.scene.children.length)
 assert.deepEqual(watch,{installations:2,reads:0,writes:0})
 flush('bake.json',{profile:profile.epoch,epoch:epoch14,host:[process.version,process.versions.v8,process.arch],
   pin,proof:proof14,material:h.materialDigest,n:N,head,slot,block,maxPacket,base:base14,bytes:off,pinBytes:32,
   oldGeometry:ctx12.basis.filter(q=>q.expected).length,oldRoots:ctx12.basis.filter(q=>q.roots).length,rows})
 console.log('Baked',N,'compact bytes',off,'+ 32 pinned','representative arrival',
   head+32+rows.slice(0,49).reduce((s,v)=>s+slot+v.packet,0),'storage accesses',watch.reads+watch.writes)
}
await withHost(null,null,bake14,'field')
