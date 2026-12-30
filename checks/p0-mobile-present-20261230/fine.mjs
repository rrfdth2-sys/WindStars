// Optional second-level timers, enabled in another fresh baseline and in the separate counter run.
export function fine(s,one) {
 for(const [name,key] of [
  ['worldLighting','x.update(s,Sl?h1:F'],['cavern','A.cavern(Al,F,s)'],['waterfall','B.update(s,F,h,Al)'],
  ['wake','P.wake.draw(P.time)'],['water','j.update(s,h,Al'],['N.draw','N.draw(s.position,h)'],
  ['b','b(s.position.x,s.position.z,h)'],['z','z(s.position.x,s.position.z,h,s.position.y,s.zoom)'],
  ['collectibles','ml.forEach((Gl,Zl)'],['weather','Cl.update(s.position'],['sound','Xr({dt:ol'],
  ['waypoint','_.update(F,Ll'],['miniMap','Sd(F.x,F.z,Rl']
 ])s=one(s,key,'globalThis.fineMark("'+name+'"),'+key)
 return s
}
export const railFile='assets/m02-jade-mirror-entry-AOFwHn0-.js'
export function railParts(s,one){
 for(const [name,key] of [
  ['select','const o=a()??k()??u()??r.find(i=>i.callPanel());'],
  ['others','for(const i of r)i!==o&&i.updateUI(!1);'],
  ['selected','(o??w).updateUI(!0,!o)'],
 ])s=one(s,key,'globalThis.fineMark("'+name+'");'+key)
 s=one(s,'n.m02DualActive=o?.map()', 'globalThis.fineMark("summary"),n.m02DualActive=o?.map()')
 return s
}
