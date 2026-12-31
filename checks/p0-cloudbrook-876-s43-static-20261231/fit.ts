// Guarded CloudBrook S43 static profiles only. No updates after construction.
// The visual emitter still receives every original beam at the original pose.
type Shape876={p:T.Vector3;q:T.Quaternion;span:number};
type Row876=Shape876 & {name:string;side:number;j:number;n:number;h:number;w:number;id:string};
type Fit876={id:string;p:T.Vector3;q:T.Quaternion;half:T.Vector3;members:Row876[]};
function fitFixed876(rows:Row876[]){
 const result=new Map<string,Fit876>(),runs=new Map<string,Row876[]>()
 const counts:Record<string,number>={stock:49,main:42,west:40}
 if(rows.length!==524)return
 for(const r of rows){
  if(counts[r.name]!==r.n||Math.abs(r.side)!==1||
    !(r.h===.024&&r.w===.105||r.h===.062&&r.w===.038)||
    !(r.span>.09&&r.span<.105)||!(Math.abs(r.q.lengthSq()-1)<1e-6)||
    !r.p.toArray().every(v=>Number.isFinite(v)&&Math.abs(v)<512))return
  const key=r.name+'/'+r.side+'/'+r.h
  const chain=runs.get(key)??[]
  if(chain.length!==r.j)return
  chain.push(r);runs.set(key,chain)
 }
 if(runs.size!==12||new Set(rows.map(r=>r.id)).size!==524)return
 const f=Math.fround
 for(const chain of runs.values()){
  const first=chain[0],n=chain.length
  if(n!==first.n)return
  // Preserve both lips at the carrier, termini and the receiver's last 0.5 m.
  const end=n-(first.name==='west'?6:2)
  for(let k=2;k+4<=end;k+=4){
   const members=chain.slice(k,k+4),a=members[0],b=members[3]
   const p=a.p.clone().lerp(b.p,.5),q=a.q.clone().slerp(b.q,.5)
   const inv=q.clone().invert(),lo=new V(Infinity,Infinity,Infinity),hi=lo.clone().negate()
   for(let i=0;i<4;i++){
    const r=members[i]
    if(i>0){
     const last=members[i-1]
     const tail=new V(last.span/2,0,0).applyQuaternion(last.q).add(last.p)
     const tip=new V(-r.span/2,0,0).applyQuaternion(r.q).add(r.p)
     if(tail.distanceTo(tip)>.00008||last.q.angleTo(r.q)>.012)return
    }
    // Match Float32 source boxes, including the individual oriented corners.
    const o=new V(f(r.p.x),f(r.p.y),f(r.p.z)),rot=new Q(f(r.q.x),f(r.q.y),f(r.q.z),f(r.q.w)).normalize()
    for(const i of [-1,1])for(const j of [-1,1])for(const z of [-1,1]){
     const c=new V(i*f(r.span/2),j*f(r.h/2),z*f(r.w/2)).applyQuaternion(rot).add(o).sub(p).applyQuaternion(inv)
     lo.min(c);hi.max(c)
    }
   }
   const half=hi.clone().sub(lo).multiplyScalar(.5).addScalar(.00006)
   if(!(half.x<.21&&half.y*2-a.h<.002&&half.z*2-a.w<.004))return
   const pos=p.add(lo.lerp(hi,.5).applyQuaternion(q))
   const group={p:pos,q,half,id:a.id+'..'+b.j,members}
   for(const m of members)result.set(m.id,group)
  }
 }
 return result.size===448?result:undefined
}
