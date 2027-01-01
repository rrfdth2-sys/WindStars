// W02S. Only present in the private in-memory overlay, manual capture after a stable high preset.
;(()=>{
/* @SUMMARY@ */
 const panel=document.createElement("div"),start=document.createElement("button"),save=document.createElement("button"),raw=document.createElement("textarea")
 raw.id="ws-full-perf-raw";raw.readOnly=true;raw.hidden=true;save.hidden=true
 panel.style.cssText="position:fixed;right:8px;top:47%;z-index:2147480000;background:#142735;color:white;padding:4px;font:13px sans-serif;max-width:260px"
 for(const button of [start,save])button.style.cssText="display:inline-block;position:static;color:white;background:#164153;padding:5px;border:1px solid #78acaf;border-radius:4px;font-size:13px"
 save.textContent="保存 JSON";save.style.display="none";start.disabled=true;start.textContent="等待草原高档暖机"
 panel.append(start,save,raw)
 let pending=false,rec=null,row=null,armed=false,warm=null,ready=false,latest=null,ref=null,report=null,timer=0
 const now=()=>performance.now(),same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
 function finish(reason){
  pending=false;armed=false;row=null
  if(reason!=="complete"){ready=false;warm=null;latest=null}
  if(!rec)return
  clearTimeout(timer)
  const j=rec;rec=null;j.reason=reason;j.stopMs=now()
  try{j.stats=summarize878(j)}catch{start.textContent="时序无效，请重新记录";start.disabled=false;return}
  report=j;raw.value=JSON.stringify(j);save.hidden=false;save.style.display="inline-block"
  start.textContent=j.stats.issues.length?"样本无效 · 再录":"已记录 · 再录";start.disabled=false
 }
 function cancel(reason){
  if(rec)finish(reason)
  else if(pending){pending=false;start.disabled=false;start.textContent="记录中断 · 重试"}
 }
 start.addEventListener("click",e=>{
  if(!e.isTrusted||!ready||pending||rec||document.hidden||!document.hasFocus())return
  ref=latest;pending=true;report=null;save.textContent="保存 JSON";raw.value="";raw.hidden=true;save.hidden=true;save.style.display="none"
  start.disabled=true;start.textContent="原地持续转镜 10 秒"
  start.blur()
 })
 save.addEventListener("click",e=>{
  if(!e.isTrusted||!report)return
  raw.hidden=false;raw.select()
  const link=document.createElement("a"),url=URL.createObjectURL(new Blob([raw.value],{type:"application/json"}))
  link.download="WindStars-Frame-"+report.id+".json";link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 })
 window.addEventListener("ws-frame-receipt",e=>{
  if(report&&e.detail?.id===report.id)save.textContent=e.detail.ok?"已保存本机":"可复制 JSON"
 })
 function pause(){cancel("hidden");ready=false;warm=null}
 document.addEventListener("visibilitychange",pause);window.addEventListener("blur",pause)
 window.addEventListener("pagehide",pause);window.addEventListener("error",()=>cancel("interrupted"))
 window.addEventListener("resize",()=>{cancel("settings");ready=false;warm=null})
 globalThis.__ws878={
  pause,
  begin(raf,menu){
   if(!pending&&!rec)return
   if(menu||document.hidden||!document.hasFocus())return cancel("interrupted")
   const at=now()
   if(pending){
    pending=false
    rec={schema:"windstars.solve.wall.v1",recorder:"D878-W02S",source:"60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041",web:"4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f",
     id:crypto.randomUUID(),targetMs:10000,startMs:at,quality:2,scale:1,adaptive:false,size:ref.size,layer:"L0",warmMs:ref.warmMs,cpuThreadMs:null,gpuMs:null,frames:[]}
    timer=setTimeout(()=>cancel("timeout"),15000)
   }
   if(row||armed)return finish("unmatched")
   if(at-rec.startMs>=10000)return finish("complete")
   if(rec.frames.length>=3200)return finish("capacity")
   row={i:rec.frames.length,at,raf,yaw:null,fixed:0,steps:[]}
  },
  fixed(dt){
   if(!rec)return
   if(!row||armed||dt!==1/60||row.steps.length>=6)return finish("unmatched")
   row.fixed++;armed=true
  },
  get active(){return !!rec},
  put(t0,t1){
   if(!rec)return
   if(!armed||!row)return finish("unmatched")
   row.steps.push([t0,t1]);armed=false
  },
  done(){if(rec&&armed)finish("unmatched")},
  end(raf,q,scale,adaptive,canvas,yaw,p,ground,under,menu,renderer){
   if(!panel.isConnected&&document.body.dataset.ready==="1")document.body.append(panel)
   if(!panel.isConnected)return
   const good=q===2&&scale===1&&!adaptive&&!under&&!menu&&ground&&!document.hidden&&document.hasFocus()&&
    Number.isFinite(yaw)&&Math.hypot(p.x,p.z-115)<2&&Math.abs(p.y-18.298)<1
   const size=[canvas.width,canvas.height,innerWidth,innerHeight,devicePixelRatio,renderer.getPixelRatio()]
   const gl=renderer.getContext();size.push(gl?.drawingBufferWidth,gl?.drawingBufferHeight)
   const valid=good&&size[0]===size[6]&&size[1]===size[7]&&size.every(v=>Number.isFinite(v)&&v>0)
   if(rec){
    if(!valid||!same(size,ref.size))return finish(!ground||under||Math.hypot(p.x-ref.x,p.y-ref.y,p.z-ref.z)>.15?"position":"settings")
    if(Math.hypot(p.x-ref.x,p.y-ref.y,p.z-ref.z)>.15)return finish("position")
    if(!row||row.raf!==raf||armed)return finish("unmatched")
    row.yaw=yaw;rec.frames.push(row);row=null;return
   }
   if(!valid||!latest||!same(latest.size,size))warm=null
   if(valid&&warm===null)warm=raf
   ready=warm!==null&&raf-warm>=10000
   latest={size,warmMs:warm===null?0:raf-warm,x:p.x,y:p.y,z:p.z}
   if(!pending){
    start.disabled=!ready
    if(!report){
     const label=ready?"录制原地转镜 10 秒":"等待草原高档暖机"
     if(start.textContent!==label)start.textContent=label
    }
   }
  }
 }
})();
