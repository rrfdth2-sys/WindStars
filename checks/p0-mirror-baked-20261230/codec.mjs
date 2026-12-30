// Private offline experiment only. This module is appended to the pinned Node field host.
const fs12=require('node:fs'),zip12=require('node:zlib'),threadUs=require('./clock.node')
const profile=JSON.parse(here('profile.json')),ctx12=JSON.parse(here('layout-private.json'))
const names12=Object.keys(ctx12.area),keys12=new Map(Object.entries(ctx12.area).map(([k,v])=>[String(v),k]))
assert.equal(names12.length,5)
assert.equal(require('node:os').endianness(),'LE')
const stage=process.argv[1].split('/').pop().split('.')[0],nt=1560,header=160,stride=32,vStride=28
const limit=nt*(stride+33*vStride)
const plain='raw',methods=['raw','gzip','br']
const stageKey=(a,b)=>((a*51421+b*7331)^431)>>>0
function hashAttr(g){
 const h=createHash('sha256')
 for(const k of ['position','tint','sway'])h.update(g.getAttribute(k).array)
 return h.digest('hex')
}
function encode(a,b,m,t,mode){
 const g=m.geometry,n=t.accepted.length,v=g.attributes.position.count
 const table=Buffer.alloc(n*stride)
 for(const [j,[index,x,z,y,i]] of t.accepted.entries()){
   const p=j*stride,end=t.accepted[j+1]?.[4]??v
   assert([12,33].includes(end-i))
   table.writeDoubleLE(x,p);table.writeDoubleLE(z,p+8);table.writeDoubleLE(y,p+16)
   table.writeUInt32LE(i,p+24);table.writeUInt16LE(end-i,p+28);table.writeUInt16LE(index,p+30)
 }
 const raw=Buffer.concat([table,...['position','tint','sway'].map(k=>Buffer.from(g.attributes[k].array.buffer))])
 assert.equal(raw.length,n*stride+v*vStride);assert(raw.length<=limit)
 const alt=mode==='raw'?raw:mode==='gzip'?zip12.gzipSync(raw,{level:6}):zip12.brotliCompressSync(raw,{params:{[zip12.constants.BROTLI_PARAM_QUALITY]:5}})
 const payload=alt.length<raw.length?alt:raw
 const out=Buffer.alloc(header)
 out.write('WSGB',0,'ascii');out.writeUInt16LE(1,4);out[6]=payload===raw?0:methods.indexOf(mode);out[7]=1
 out.writeInt32LE(a,8);out.writeInt32LE(b,12)
 for(const [i,u]of [stageKey(a,b),n,v,raw.length,payload.length,t.words.length,t.words.at(-1),nt].entries())out.writeUInt32LE(u,16+4*i)
 for(const [i,h]of [profile.epoch,sha(raw),t.randomHash].entries())out.write(h,48+i*32,'hex')
 out.writeUInt32LE(stride,144);out.writeUInt32LE(vStride,148)
 return {file:Buffer.concat([out,payload]),rootsHash:sha(table),attributeHash:hashAttr(g),rootCount:n,vertexCount:v}
}
function expect12(ok,code){if(!ok)throw Error(code)}
function readFile12(path,size){
 expect12(Number.isSafeInteger(size)&&size>=header&&size<=limit+header,'size')
 const fd=fs12.openSync(path,'r')
 try{
  const stat=fs12.fstatSync(fd)
  expect12(stat.isFile()&&stat.size===size,'length')
  const data=Buffer.allocUnsafeSlow(size)
  for(let off=0;off<size;){
    const n=fs12.readSync(fd,data,off,size-off,off)
    expect12(n>0,'truncated');off+=n
  }
  return data
 }finally{fs12.closeSync(fd)}
}
function decode(data,id,a,b,epoch){
 expect12(sha(data)===id.sha,'integrity')
 expect12(data.readUInt32BE(0)===0x57534742&&data.readUInt16LE(4)===1&&data[6]<3&&data[7]===1,'format')
 expect12(data.readInt32LE(8)===a&&data.readInt32LE(12)===b,'cell')
 const u=offset=>data.readUInt32LE(offset)
 expect12(u(16)===stageKey(a,b)&&u(44)===nt,'recipe')
 expect12(data.toString('hex',48,80)===epoch,'epoch')
 expect12(u(144)===stride&&u(148)===vStride&&u(152)===0&&u(156)===0,'layout')
 const n=u(20),v=u(24),size=u(28),body=data.subarray(header)
 expect12(n<=nt&&v>=n*12&&v<=n*33&&v%3===0&&size===n*stride+v*vStride&&u(32)===body.length&&body.length<=size,'counts')
 expect12(u(36)>=2*nt&&u(36)<=15*nt,'rng-length')
 const opt={maxOutputLength:Math.max(1,size)}
 const bytes=data[6]===0?body:data[6]===1?zip12.gunzipSync(body,opt):zip12.brotliDecompressSync(body,opt)
 expect12(bytes.length===size&&sha(bytes)===data.toString('hex',80,112),'payload')
 expect12(bytes.byteOffset%4===0,'alignment')
 let start=0,previous=-1
 for(let j=0;j<n;j++){
   const o=j*stride,x=bytes.readDoubleLE(o),z=bytes.readDoubleLE(o+8),y=bytes.readDoubleLE(o+16)
   const count=bytes.readUInt16LE(o+28),index=bytes.readUInt16LE(o+30)
   expect12(bytes.readUInt32LE(o+24)===start&&(count===12||count===33)&&index>previous&&index<nt,'root-index')
   expect12(x>=10*a&&x<10*(a+1)&&z>=10*b&&z<10*(b+1)&&Number.isFinite(y)&&y>=.58,'root-coordinate')
   previous=index;start+=count
 }
 expect12(start===v,'span')
 const base=bytes.byteOffset+n*stride
 const pos=new Float32Array(bytes.buffer,base,v*3),tint=new Float32Array(bytes.buffer,base+12*v,v*3)
 const sway=new Float32Array(bytes.buffer,base+24*v,v)
 return {bytes,n,v,pos,tint,sway,draws:u(36),state:u(40),randomHash:data.toString('hex',112,144)}
}
// No catch around trial capture, mask execution, construction or scene changes.
// Only a failed lookup/read/validation BEFORE the first mask call allows retry via the original tile.
function restore(a,b,scene,material,trial,d){
 const points=[],colors=[],weights=[]
 const groups=trial.capture(a,b,points,colors,weights)
 if(groups){
  for(let j=0;j<d.n;j++){
   const p=j*stride,x=d.bytes.readDoubleLE(p),z=d.bytes.readDoubleLE(p+8),y=d.bytes.readDoubleLE(p+16)
   const i=d.bytes.readUInt32LE(p+24),e=i+d.bytes.readUInt16LE(p+28)
   groups.root(x,z,y)
   for(let k=3*i;k<3*e;k++){points.push(d.pos[k]);colors.push(d.tint[k])}
   for(let k=i;k<e;k++)weights.push(d.sway[k])
  }
 }
 const g=new T.BufferGeometry()
 groups?.finish(g)
 for(const [k,src,size]of [['position',groups?points:d.pos,3],['tint',groups?colors:d.tint,3],['sway',groups?weights:d.sway,1]])
   g.setAttribute(k,new T.Float32BufferAttribute(src,size))
 const m=new T.Mesh(g,material)
 scene.add(m)
 return m
}
const current={mode:'original',version:profile.epoch,files:null,error:null,loads:0,misses:0,fallbacks:0,used:0,trace:null}
const fileOf=(name,mode)=>local(name+'.'+mode+'.wsgb')
function manifest(text,pin){
 try{
  expect12(sha(text)===pin,'index-integrity')
  const m=JSON.parse(text);expect12(m.profile===profile.epoch&&m.version===1,'index-version')
  return m.files
 }catch{return null}
}
function loadIndex(){
 try{current.files=manifest(here('manifest.json'),here('manifest.pin').trim())}
 catch{current.files=null}
}
function loadCell(a,b,measurement){
 let phase='lookup'
 try{
  const key=keys12.get(a+','+b)
  const f=current.files?.[key]?.[current.mode]
  expect12(f&&f.mode===current.mode,'missing')
  phase='read'
  const data=readFile12(current.faultPath??fileOf(key,current.mode),f.size)
  if(measurement){measurement.ioWall=performance.now();measurement.ioCpu=threadUs()}
  phase='decode'
  const d=decode(data,f,a,b,current.version)
  if(measurement){measurement.payloadWall=performance.now();measurement.payloadCpu=threadUs()}
  current.loads++
  return d
 }catch(e){current.error=phase+':'+(e.code??e.message);current.misses++;return null}
}
function choose(a,b,scene,mat,trial,original){
 if(current.mode==='original')return original(a,b)
 const d=loadCell(a,b,current.timing)
 if(!d){current.fallbacks++;return original(a,b)}
 current.used++
 return restore(a,b,scene,mat,trial,d)
}
