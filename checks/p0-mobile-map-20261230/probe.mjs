// Stage markers inside only the in-memory runtime. Full-panel and out-of-frame draws are excluded.
export function instrument(s,one,mode){
 s=one(s,'function Sd(n,l,t,e,u,o,i,a,s){','function Sd(n,l,t,e,u,o,i,a,s){globalThis.radarStep("setup");')
 s=one(s,'q5=()=>Cd(n,l,t,e,u,o,i,a,s),q5()}','q5=()=>Cd(n,l,t,e,u,o,i,a,s),q5(),globalThis.radarStep("end"),globalThis.radarState(n,l,t,i,Z0,s0,J8,B1,s)}')
 if(mode==='profile'||mode==='audit'){
  for(const [k,x]of [
   ['bo(Hl,i,a)','base'],['s?.line.length&&j5(Hl','path'],['E4?.(Hl,i','rail'],['e.forEach(L=>L&&go(L)','icons'],
   ['Hl.translate(p*x,g*x)','heading']
  ])s=one(s,k,'globalThis.radarStep("'+x+'"),'+k)
  s=one(s,'if(l==="L0"&&l1){n.save()','globalThis.radarStep("settlements");if(l==="L0"&&l1){n.save()')
  s=one(s,'for(const e of p0){if(!e.points.some','globalThis.radarStep("transit");for(const e of p0){if(!e.points.some')
 }
 if(mode==='audit'){
  s=one(s,'u&&(n.save(),n.clip(u.mask));','globalThis.radarArea(e,u),u&&(n.save(),n.clip(u.mask));')
  s=one(s,'u&&dd(n,t,e),u&&n.restore()','u&&(globalThis.radarStep("foundations"),dd(n,t,e),globalThis.radarStep("settlements")),u&&n.restore()')
  s=one(s,'u.area!==t||!u.live()','u.area!==t||!globalThis.radarCheck(u)')
 }
 return s
}
export function rail(s,one,mode){
 if(mode!=='profile'&&mode!=='audit')return s
 s=one(s,'const k=w.map(),u=fr(k.atlas,v,k.dynamic);ur(l,u,v,!1),',
 'globalThis.radarStep("atlas");const k=w.map();globalThis.radarStep("project");const u=fr(k.atlas,v,k.dynamic);globalThis.radarStep("stroke");ur(l,u,v,!1),globalThis.radarStep("count"),globalThis.radarRail(k,u,v),')
 if(mode==='audit'){
  s=one(s,'const y=i.map(),e=i.state();return[y.atlas.id','const y=i.map(),e=i.state();globalThis.radarSnapshot(i,y);return[y.atlas.id')
  s=one(s,'globalThis.radarRail(k,u,v)','globalThis.radarRail(k,u,v,w)')
 }
 return s
}
