// Shared by the isolated recorder and the local download guard. No device estimates.
function summarize878(j){
 const check=ok=>{if(!ok)throw Error("invalid W02S sample")}
 const finite=Number.isFinite
 const seq=j.frames
 check(j.schema==="windstars.solve.wall.v1"&&j.recorder==="D878-W02S"&&j.source==="60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041"&&j.web==="4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f")
 check(typeof j.id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(j.id))
 check(j.targetMs===10000&&j.cpuThreadMs===null&&j.gpuMs===null&&j.quality===2&&j.adaptive===false&&j.scale===1&&j.layer==="L0")
 check(Array.isArray(j.size)&&j.size.length===8&&j.size.every(v=>finite(v)&&v>0)&&j.size[0]===j.size[6]&&j.size[1]===j.size[7])
 check(j.startMs>=0&&j.stopMs>=j.startMs)
 check(finite(j.warmMs)&&j.warmMs>=10000&&Array.isArray(seq)&&seq.length<=3200&&finite(j.stopMs)&&finite(j.startMs)&&j.stopMs>=j.startMs)
 check(['complete','interrupted','unmatched','settings','clock','capacity','hidden','position','timeout'].includes(j.reason))
 let turn=0,prev=null,cursor=j.startMs,count=0
 const times=[],bins=new Set(),gaps=[]
 for(const r of seq){
  check(r.i===count++&&finite(r.raf)&&r.raf>=0&&finite(r.at)&&r.at>=cursor&&r.at<j.startMs+10000&&finite(r.yaw)&&Array.isArray(r.steps)&&r.fixed===r.steps.length&&r.fixed<=6)
  if(prev){
   check(r.raf>prev.raf)
   gaps.push(r.raf-prev.raf)
   const angle=Math.abs(Math.atan2(Math.sin(r.yaw-prev.yaw),Math.cos(r.yaw-prev.yaw)))
   if(angle>.0001)bins.add(Math.floor((r.at-j.startMs)/1000))
   turn+=angle
  }else check(r.at===j.startMs)
  cursor=r.at;prev=r
  for(const v of r.steps){
   check(Array.isArray(v)&&v.length===2&&v.every(finite)&&v[0]>=cursor&&v[1]>=v[0])
   if(v[0]<j.startMs+10000)times.push(v[1]-v[0])
   cursor=v[1]
  }
 }
 check(j.stopMs>=cursor)
 const issues=[]
 if(j.reason!=="complete")issues.push(j.reason)
 if(j.reason==="complete"&&j.stopMs-j.startMs>15000)issues.push("timeout")
 if(j.stopMs-j.startMs<10000||seq.length<20||times.length<60)issues.push("insufficient")
 if(turn<.5||bins.size<5)issues.push("limited-turn")
 if(!times.some(v=>v>0))issues.push("clock-resolution")
 times.sort((a,b)=>a-b)
 return {frames:seq.length,rafGaps:gaps.length,firstToLastRafMs:gaps.length?prev.raf-seq[0].raf:null,
  elapsedMs:j.stopMs-j.startMs,turnRadians:+turn.toFixed(5),turnSeconds:bins.size,fixedSamples:times.length,issues,
  solveWallP95Ms:issues.length?null:times[Math.ceil(times.length*.95)-1]}
}
