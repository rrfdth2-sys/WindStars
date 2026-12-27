function survey(){
 const {Y,j,l,f,n,ae,je,q,v}=window.__s105(),read=()=>document.querySelector('#world').__p0SealedRead();
 const rows=j.flatMap(a=>a.list.map(x=>({...x,zone:a.zone})));
 const segments=[];
 for(const r of rows){
   if(r.zone!==segments.at(-1)?.[0].zone)segments.push([]);
   segments.at(-1).push(r);
 }
 function sample(r){
   const lo=r[0].p.clone().setScalar(Infinity),hi=lo.clone().negate(),rot=r[r.length>>1].rot,inv=rot.clone().invert();
   for(const {p,rot:q} of r)for(const x of [-.19,.19])for(const y of [-.79,.79])for(const z of [-1.12,1.12]){
      const a=p.clone().set(x,y,z).applyQuaternion(q).add(p).applyQuaternion(inv);lo.min(a);hi.max(a);
   }
   const h=hi.clone().sub(lo).multiplyScalar(.5).addScalar(.03),p=lo.lerp(hi,.5).applyQuaternion(rot);
   const types={},groups={},ids=new Set();
   let n=0,foreign=0;
   const check=c=>{
     n++;const tag=l.physical.get(c.handle);
     if(!tag||tag.group==='intrusion'){foreign++;types[c.shapeType()]=(types[c.shapeType()]||0)+1;ids.add(c.handle)}
     else groups[tag.group]=(groups[tag.group]||0)+1;
     return false;
   };
   const sh=new ae.Cuboid(...h.toArray());
   f.intersectionWithShape(p,rot,sh,undefined,undefined,undefined,undefined,check);
   const hit=f.intersectionWithShape(p,rot,sh,undefined,undefined,undefined,undefined,c=>!c.isSensor()&&c.isEnabled()&&(!l.physical.has(c.handle)||l.physical.get(c.handle)?.group==='intrusion'));
   return {zone:r[0].zone,len:r.length,h:h.toArray(),n,foreign,types,groups,hit:hit?hit.shapeType():null,active:read().active};
 }
 const before=read(),runs=segments.map(sample),whole=sample(rows);
 return {n:Y.length,parts:j.length,before:before.active,runs,whole,after:read().active,original:n.deck.center};
}
