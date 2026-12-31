// Desktop only. The pinned recorder still gates its own buttons on trusted clicks.
function Xf(){
 const local=()=>window.top===window && isSecureContext &&
   location.href==='https://appassets.androidplatform.net/index.html'
 let parked=document.hidden, current=null, onPause=()=>{}
 const pause=()=>{if(!parked){parked=true;onPause()}}
 const resume=()=>{parked=document.hidden}
 document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
 window.addEventListener('pagehide',pause)
 window.addEventListener('pageshow',resume)
 function finish(status,text){
   const job=current
   if(!job)return
   current=null
   clearTimeout(job.timer)
   job.done(status,text)
 }
 window.addEventListener('ws-frame-receipt',e=>{
   const d=e.detail
   if(!current||!local()||d?.id!==current.id)return
   const safe=new RegExp('^WindStars-Frame-'+current.id+'(?:-[1-9])?\\.json$')
   if(d.ok===true&&safe.test(d.name))finish('written','已写入 Downloads / WindStars / DryBank-876-W01 / '+d.name)
   else finish('failed','保存失败，请复制 JSON。')
 })
 function save(record,id,note,done){
   if(current||parked||!local()||document.body.dataset.ready!=='1'||navigator.userActivation?.isActive!==true||
     !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)){
     done('failed','请从 Play-Trace 窗口点击导出，也可复制 JSON。')
     return
   }
   current={id,done,timer:setTimeout(()=>finish('failed','未收到写入确认，请检查下载目录或复制 JSON。'),30000)}
   try{
     const blob=new Blob([record],{type:'application/json'})
     if(!blob.size||blob.size>8388608)throw Error()
     const url=URL.createObjectURL(blob)
     try{
       const a=document.createElement('a')
       a.href=url
       a.download='WindStars-Frame-'+id+'.json'
       note('正在写入下载目录…')
       a.click()
     }finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
   }catch{finish('failed','浏览器未能导出，请复制 JSON。')}
 }
 return {get suspended(){return parked},get pending(){return !!current},local,save,lifecycle(fn){onPause=fn}}
}
