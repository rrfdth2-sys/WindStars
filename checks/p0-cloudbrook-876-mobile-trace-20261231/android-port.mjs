// One dedicated WebMessagePort, distinct from legacy save/photo/perf: payloads.
export function openAndroidFramePort(){
 const origin='https://appassets.androidplatform.net',block=24576
 const local=()=>window===window.top&&globalThis.isSecureContext===true&&location.href===origin+'/index.html'
 let port=null,job=null,timer,paused=false,stop=()=>{}
 const reply={
  written:'已写入所选 JSON 文档。',
  failed:'保存失败，请重试或复制 JSON。',
  cancelled:'已取消保存，记录仍可查看或复制。',
  unavailable:'当前没有安卓诊断导出通道，请查看或复制 JSON。',
  limit:'记录超过 8 MiB，请复制 JSON 或缩短记录。',
  busy:'另一个文件操作尚未完成，请稍后重试。',
  timeout:'没有收到保存回执，请先检查目标文件或复制 JSON。',
  pending:'正在传送本机记录，请稍候…',
  picker:'请选择保存位置，等待系统写入回执…'
 }
 function finish(kind,abort=false){
  const v=job
  if(!v)return
  job=null;clearTimeout(timer)
  if(abort&&port)try{port.postMessage('cancel:'+v.ticket)}catch{}
  v.done(kind,reply[kind])
 }
 function wait(ms){clearTimeout(timer);timer=setTimeout(()=>finish('timeout',true),ms)}
 function receive(data){
  if(data==='paused'){paused=true;stop();return}
  if(data==='resumed'){paused=false;return}
  if(!job||typeof data!=='string'||data.length>128||!local())return
  const v=job,[kind,key,num,...extra]=data.split(':')
  if(v.ticket!==key||extra.length)return
  if(kind==='next'){
   if(v.picker||num!==String(v.next)||v.pos>=v.bytes.length||paused||document.hidden){finish('failed',true);return}
   const end=Math.min(v.bytes.length,v.pos+block)
   try{
    const part=btoa(String.fromCharCode(...v.bytes.subarray(v.pos,end)))
    v.pos=end
    const msg='chunk:'+v.ticket+':'+(v.next++)+':'+part
    wait(30000);port.postMessage(msg)
   }catch{finish('failed',true)}
   return
  }
  if(num!==undefined)return
  if(kind==='picker'){
   if(v.pos!==v.bytes.length||v.picker){finish('failed',true);return}
   v.picker=true;v.note(reply.picker);wait(180000)
  }else if(kind==='written'||kind==='cancelled'){
   if(v.picker&&v.pos===v.bytes.length)finish(kind)
   else finish('failed',true)
  }else if(kind==='busy'||kind==='failed')finish(kind)
 }
 window.addEventListener('message',e=>{
  if(!local()||e.isTrusted!==true||e.source!=null||!['','null',origin].includes(e.origin)||
     e.data!=='windstars-frame-v1'||e.ports?.length!==1)return
  const incoming=e.ports[0]
  if(!incoming||typeof incoming.postMessage!=='function')return
  if(port){finish('failed',true);try{port.close()}catch{}}
  port=incoming;paused=false
  port.onmessage=msg=>{if(port===incoming)receive(msg.data)}
  port.onmessageerror=()=>{if(port===incoming)finish('failed',true)}
  port.start?.()
 })
 const hide=()=>{stop();if(job&&!job.picker&&job.pos<job.bytes.length)finish('failed',true)}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
 document.addEventListener('freeze',hide)
 window.addEventListener('pagehide',hide)
 return {
  lifecycle(fn){stop=fn},
  get suspended(){return paused||!!document.hidden},
  get pending(){return !!job},
  save(text,id,note,done){
   if(!local()||!port||paused||document.hidden){done('unavailable',reply.unavailable);return}
   if(job){done('busy',reply.busy);return}
   try{
    if(text.length>8388608){done('limit',reply.limit);return}
    const bytes=new TextEncoder().encode(text)
    if(!bytes.length||bytes.length>8388608){done('limit',reply.limit);return}
    const ticket=crypto.randomUUID()
    job={ticket,bytes,next:0,pos:0,note,done,picker:false}
    note(reply.pending);wait(30000)
    port.postMessage('begin:'+ticket+':'+bytes.length+':'+id)
   }catch{if(job)finish('failed',true);else done('failed',reply.failed)}
  },
  local
 }
}
const androidTrace876=openAndroidFramePort()
