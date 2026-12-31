 if(op==='yard'){
  if(!['passenger','deploy','sit','depart','return','stand','retract'].includes(k)||dialog.open||!yLive876(k))return false
  const b=yard876(k)
  event76('coach',k,{text:b.textContent,options:options876(),phase:coach876()?.phase})
  inputs.push([report.ticks,'yard',k])
  b.click()
  tick()
  return !coach876()?.hold
 }
 if(op==='cabin'){
  const c=coach876()
  if(!c?.door||!c.fixed||c.v||!stationary76()||!c.stand)return false
  const f=c.foot,u=c.sill,p=c.stand,dx=u[0]-f[0],dz=u[2]-f[2]
  const a=((p[0]-f[0])*dx+(p[2]-f[2])*dz)/(dx*dx+dz*dz)
  const [x,z]=k==='aisle'?[f[0]+a*dx,f[2]+a*dz]:[c[k][0],c[k][2]]
  const ok=move76(x,z,false,.09,430)
  event76('walk',k,{x,z,ok})
  return ok&&(k==='foot'?coach876().deck:k==='stand'?yLive876('sit'):coach876().coachFloor)
 }
 if(op==='guide')return k==='east'&&eastNav876()
 if(op==='checkpoint'){
  const r=read76()
  if(k==='ashore')return stationary76()&&r.coach.deck&&!r.coach.door&&r.coach.legs===3
  if(k==='high')return stationary76()&&r.r&&r.call&&r.foot==='ready'&&!r.nav&&!r.calling&&r.shell&&r.coach.legs===3
  if(k==='low')return until76('out')
  if(k==='stamp')return r.stamped&&!r.guideActive&&stationary76()
  return false
 }
 if(op==='journal')return journal76(k)
