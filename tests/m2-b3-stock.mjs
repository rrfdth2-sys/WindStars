// The slider is prismatic. Integrate occupied volume ONCE, assigning
// overlapping weld material to its contributors in equal shares. This
// determines translational mass only, not a rotational inertia certificate.
const check=(ok,reason)=>{if(!ok)throw Error("M2_SLIDER_"+reason)};
const axes=[0,1,2];
export function integrateStock(boxes,density){
 check(Array.isArray(boxes)&&boxes.length>0&&boxes.length<=24,"COUNT");
 check(Number.isFinite(density)&&density>0,"DENSITY");
 for(const b of boxes)check(axes.every(i=>Number.isFinite(b.lo[i])&&Number.isFinite(b.hi[i])&&
   b.hi[i]-b.lo[i]>1e-6),"EXTENT");
 const connected=new Set([0]);
 // A point or line contact is not a weld. Only shared material or an
 // actual face spanning both of its other dimensions connects two parts.
 for(const i of connected){
   const a=boxes[i];
   boxes.forEach((b,j)=>{
     const d=axes.map(k=>Math.min(a.hi[k],b.hi[k])-Math.max(a.lo[k],b.lo[k]));
     if(d.every(l=>l>=-1e-7)&&d.filter(l=>l>1e-6).length>=2)connected.add(j);
   });
 }
 check(connected.size===boxes.length,"DETACHED");
 const cuts=axes.map(i=>[...new Set(boxes.flatMap(b=>[b.lo[i],b.hi[i]]))].sort((a,b)=>a-b));
 const massKg=boxes.map(()=>0),where=boxes.map((b,i)=>({...b,i}));
 function sweep(active,k,volume){
   if(k===3){
     for(const b of active)massKg[b.i]+=density*volume/active.length;
     return;
   }
   const axis=cuts[k];
   for(let j=1;j<axis.length;j++){
     const lo=axis[j-1],hi=axis[j];
     const inBand=active.filter(b=>b.lo[k]<=lo&&b.hi[k]>=hi);
     if(inBand.length)sweep(inBand,k+1,volume*(hi-lo));
   }
 }
 sweep(where,0,1);
 const raw=boxes.reduce((s,b)=>s+axes.reduce((v,j)=>v*(b.hi[j]-b.lo[j]),density),0);
 const totalKg=massKg.reduce((s,v)=>s+v,0);
 check(massKg.every(v=>Number.isFinite(v)&&v>0)&&totalKg<=raw+1e-7,"INVALID_MASS");
 return {densityKgM3:density,massKg,totalKg,sumIgnoringOverlapKg:raw};
}

export function weighRod(geo){
 const p=geo.getAttribute("position");
 check(p?.count===16*24,"UNEXPECTED_STOCK");
 const boxes=[];
 for(let i=0;i<p.count;i+=24){
   const pts=Array.from({length:24},(_,k)=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k)]);
   const lo=axes.map(j=>Math.min(...pts.map(v=>v[j]))),hi=axes.map(j=>Math.max(...pts.map(v=>v[j])));
   check(new Set(pts.map(x=>x.join(","))).size===8&&pts.every(v=>axes.every(j=>v[j]===lo[j]||v[j]===hi[j])),"NONBOX");
   boxes.push({lo,hi});
 }
 // Same candidate steel as the moving blade and insert. Not a supplier rating.
 return integrateStock(boxes,7850);
}
