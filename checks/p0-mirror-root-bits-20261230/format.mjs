// Offline field experiment. Only a trusted, pinned local pack, never a URL or a user file.
const fs14=require('node:fs'),thread14=require('./clock.node'),os14=require('node:os')
const ctx12=JSON.parse(here('private.json')),profile=ctx12.profile
const names12=Object.keys(ctx12.area),keys12=new Map(Object.entries(ctx12.area).map(([k,v])=>[String(v),k]))
const stage=process.argv[3],timing=/^[AB][12]$/.test(stage)
assert(timing||['bake','check'].includes(stage))
const nt=1560,block=392,maxPacket=block+8*nt,head=64,slot=48
const catalog14=ctx12.keys,N=catalog14.length,base14=head+slot*N
const seed14=(a,b)=>((a*51421+b*7331)^431)>>>0
const epoch14=sha(JSON.stringify(['WSRC/1',profile.epoch,process.versions.v8,process.arch,os14.endianness(),nt,10,block]))
const current={mode:'original',pack:null,trace:null,misses:0,fallbacks:0,hits:0,io:0,bytes:0,openings:0,
  stamp:null,fault:null,reason:'',pin:null}
const must=(ok,why)=>{if(!ok)throw Error(why)}
function hashAttr(g){
 const h=createHash('sha256')
 for(const key of ['position','tint','sway'])h.update(g.attributes[key].array)
 return h.digest('hex')
}
function encode14(t){
 const out=Buffer.alloc(block+8*t.accepted.length)
 out.writeUInt16LE(t.accepted.length)
 for(let i=0;i<nt;i++)out[2+(i>>2)]|=t.code[i]<<((i&3)*2)
 for(const [k,v]of t.accepted.entries())out.writeDoubleLE(v[3],block+8*k)
 return out
}
function makeHeader14(){
 const b=Buffer.alloc(base14)
 b.write('WSRC',0,'ascii');b.writeUInt16LE(1,4);b[6]=1;b[7]=2
 for(const [i,v]of [N,base14,0,nt,10,block].entries())b.writeUInt32LE(v,8+4*i)
 b.write(epoch14,32,'hex')
 return b
}
function writeSlot14(h,id,off,body){
 const i=head+slot*id,[a,b]=catalog14[id]
 h.writeInt32LE(a,i);h.writeInt32LE(b,i+4);h.writeUInt32LE(off,i+8);h.writeUInt32LE(body.length,i+12)
 h.write(sha(body),i+16,'hex')
}
function parseHeader14(h,pin,length,epoch){
 must(h.length===base14 && sha(h)===pin,'index-hash')
 must(h.toString('ascii',0,4)==='WSRC'&&h.readUInt16LE(4)===1&&h[6]===1&&h[7]===2,'schema')
 must(os14.endianness()==='LE'&&epoch===epoch14&&h.toString('hex',32,64)===epoch,'version')
 for(const [i,v]of [N,base14,length,nt,10,block].entries())must(h.readUInt32LE(8+4*i)===v,'header')
 const files=new Map()
 let offset=base14
 for(let i=0;i<N;i++){
  const o=head+i*slot,a=h.readInt32LE(o),b=h.readInt32LE(o+4),key=a+','+b
  must(String(catalog14[i])===key&&!files.has(key),'key')
  const from=h.readUInt32LE(o+8),bytes=h.readUInt32LE(o+12)
  must(from===offset&&bytes>=block&&bytes<=maxPacket&&bytes%8===0&&from+bytes<=length,'range')
  files.set(key,{from,bytes,pin:h.toString('hex',o+16,o+48)})
  offset+=bytes
 }
 must(offset===length,'end')
 return files
}
function decode14(buf,row){
 must(buf.length===row.bytes&&buf.byteOffset%8===0,'size')
 must(sha(buf)===row.pin,'digest')
 const n=buf.readUInt16LE(0)
 must(n<=nt&&buf.length===block+n*8,'count')
 const flags=buf.subarray(2,block),y=new Float64Array(buf.buffer,buf.byteOffset+block,n)
 let used=0
 for(let i=0;i<nt;i++){
   const state=(flags[i>>2]>>((i&3)*2))&3
   must(state!==3,'reserved-state')
   used+=+(state===2)
 }
 must(used===n,'popcount')
 for(let j=0;j<n;j++)must(y[j]>=.58&&Number.isFinite(y[j]),'height')
 return {flags,y}
}
// Only the isolated native timing adapter does synchronous range I/O. No activation in Web or Android.
function range14(fd,from,size){
 const b=Buffer.allocUnsafeSlow(size)
 for(let pos=0;pos<size;){
  const n=fs14.readSync(fd,b,pos,size-pos,from+pos)
  current.io++;current.bytes+=n
  must(n>0,'truncated');pos+=n
 }
 return b
}
function close14(){
 const p=current.pack;current.pack=null
 if(p)fs14.closeSync(p.fd)
}
function open14(epoch=epoch14,filename='roots.bin'){
 close14()
 let fd
 try{
  must(current.mode==='compact'&&current.pin,'disabled')
  fd=fs14.openSync(local(filename),'r');current.openings++
  const st=fs14.fstatSync(fd),length=st.size
  must(st.isFile()&&length>=base14&&length<=base14+N*maxPacket,'file')
  const h=range14(fd,0,base14)
  const files=parseHeader14(h,current.pin,length,epoch)
  current.pack={fd,files,epoch}
  return true
 }catch(e){
  if(fd!==undefined)fs14.closeSync(fd)
  current.reason=e.code??e.message
  return false
 }
}
function load14(a,b){
 try{
  const p=current.pack
  must(p&&p.epoch===epoch14,'unavailable')
  const row=p.files.get(a+','+b)
  must(row,'uncovered')
  const buf=range14(p.fd,row.from,row.bytes)
  if(current.stamp){current.stamp.read=performance.now();current.stamp.io=thread14()}
  const data=current.fault?current.fault(buf,row):decode14(buf,row)
  if(current.stamp){current.stamp.verified=performance.now();current.stamp.checked=thread14()}
  current.hits++
  return data
 }catch(e){current.reason=e.code??e.message;current.misses++;current.fallbacks++;return null}
}
