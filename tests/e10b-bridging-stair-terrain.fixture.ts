// Independent QA only. Never place a feature in saved/production districts.
const X = [0,-.62,.62,-.82,.82,-1.2,1.2];
const Z = [-5.65,-5.40,-5.20,-4.90,-4.15,-3.60,-2.65,-2,-1.26,-.79,-.45,0,.45,.79,1.26,2,2.65,3.6,4.15,4.90,5.20,5.40,5.65];
type Floor = (x:number,z:number)=>number;
export function findGroundedStairSite(debug:any){
 const {phys,p,ground,blockers}=debug;
 const sample=(sampleGround:Floor,x:number,z:number,bearing:number)=>X.flatMap(dx=>Z.map(dz=>({dx,dz,height:sampleGround(x+bearing*dx,z+bearing*dz)})));
 const floor=(dx:number,dz:number,sections:{dx:number;dz:number;height:number}[])=>{
  const h=sections.find(r=>r.dx===dx&&r.dz===dz)?.height;
  if(h==null||!Number.isFinite(h))throw Error('missing terrain sample');
  return h;
 };
 function fit(rows:ReturnType<typeof sample>){
  const denied:string[]=[];
  if(rows.some(r=>!Number.isFinite(r.height)||r.height<3.5))return {denied:['nonfinite_or_wet']};
  const maxAt=(dz:number)=>Math.max(...X.map(dx=>floor(dx,dz,rows)));
  const northEdge=maxAt(-4.90)+.025, southEdge=maxAt(4.90)+.025;
  const datum=maxAt(2.65)+.08;
  const upper=datum+.78;
  const at=(dz:number)=>dz < -2.65
   ? upper+(northEdge-upper)*(-2.65-dz)/2.25
   : dz > 2.65 ? datum+(southEdge-datum)*(dz-2.65)/2.25
   : dz < -.79 ? upper : dz <= .79
     ? datum+(dz<-.26?.78:dz<=.26?.52:.26)
     : datum;
  const grade=[(northEdge-upper)/2.25,(datum-southEdge)/2.25];
  if(grade.some(g=>g<.02||g>.21))denied.push('grade');
  // Require agreement with slope under the entire width, stepped geometric
  // clearance on the stair, and near-flush transition into the actual ground.
  const gaps=rows.map(r=>({ ...r,deck:at(r.dz),gap:at(r.dz)-r.height }));
  const footprint=gaps.filter(r=>Math.abs(r.dz)<=4.9);
  if(footprint.some(r=>r.gap<.006))denied.push('footprint_intersects');
  if(footprint.some(r=>r.gap>.72))denied.push('footprint_excess_fill');
  if(gaps.some(r=>Math.abs(r.dz)>4.9&&Math.abs(r.height-(r.dz<0?northEdge:southEdge))>.25))denied.push('outer_shoulder_continuity');
  if(gaps.some(r=>Math.abs(r.dz)===4.9&&r.gap>.125))denied.push('shoulder_crossfall');
  return {denied,datum,upper,northEdge,southEdge,grade,gaps,at};
 }
 type Seed={x:number;z:number;bearing:number;score:number;denied:string[];centerDrop:number};
 const seeds:Seed[]=[],near:Seed[]=[];
 const stats:Record<string,{scanned:number;wrongBearing:number;prefit:number;denied:Record<string,number>}>={};
 for(const name of ['north','south'])stats[name]={scanned:0,wrongBearing:0,prefit:0,denied:{}};
 const bump=(r:Record<string,number>,keys:string[])=>{for(const k of keys)r[k]=(r[k]??0)+1;};
 // Same isolated grid and original acceptance thresholds. In addition to
 // north, reverse the footprint only where its actual game height model rises
 // in the opposite direction. Game inputs/colliders rotate with that footprint.
 for(let x=-32;x<=32;x+=2)for(let z=89;z<=149;z+=2){
  if(Math.hypot(x,z-115)<10||Math.hypot(x-38,z-76)<19)continue;
  if(Array.isArray(blockers)&&blockers.some((r:number[])=>Math.abs(r[0]-x)<1.6+r[2]&&Math.abs(r[1]-z)<5.2+r[2]))continue;
  for(const sx of [0,.5])for(const sz of [0,.5])for(const bearing of [1,-1]){
   const gx=x+sx,gz=z+sz, name=bearing===1?'north':'south', st=stats[name];
   st.scanned++;
   const centerDrop=ground(gx,gz-5.4*bearing)-ground(gx,gz+5.4*bearing);
   if(bearing===-1&&centerDrop<=0){st.wrongBearing++;continue;}
   const fit0=fit(sample(ground,gx,gz,bearing));
   const denied=fit0.denied;
   bump(st.denied,denied);
   const score=(fit0.grade?Math.abs(fit0.grade[0]-.1)+Math.abs(fit0.grade[1]-.1):10)+Math.hypot(gx,gz-115)*.001;
   const seed={x:gx,z:gz,bearing,score,denied,centerDrop};
   if(!denied.length){st.prefit++;seeds.push(seed);}
   else if(fit0.grade)near.push(seed);
  }
 }
 const order=(a:Seed,b:Seed)=>a.score-b.score||a.x-b.x||a.z-b.z||b.bearing-a.bearing;
 const selected=seeds.sort(order).slice(0,40);
 // If analytic preflight is empty, still survey up to four nearest misses
 // of each valid bearing, once. The exact same fit() decides actual eligibility.
 if(!selected.length)for(const bearing of [1,-1])
  selected.push(...near.filter(s=>s.bearing===bearing).sort((a,b)=>a.denied.length-b.denied.length||order(a,b)).slice(0,4));
 let rayRejected=0;
 const rayDenials:Record<string,number>={},probes:Record<string,unknown>[]=[];
 const down=p.clone().set(0,-1,0);
 for(const seed of selected){
  phys.stream(p.clone().set(seed.x,ground(seed.x,seed.z),seed.z));
  phys.world.updateSceneQueries();
  const physical=(x:number,z:number)=>{
   const dy=ground(x,z),start=p.clone().set(x,dy+1.8,z);
   const distance=phys.ray(start,down,3.2);
   return distance>=3.2-1e-5?NaN:start.y-distance;
  };
  const surveyed=sample(physical,seed.x,seed.z,seed.bearing);
  const errors=surveyed.map(r=>Math.abs(r.height-ground(seed.x+seed.bearing*r.dx,seed.z+seed.bearing*r.dz)));
  const missing=errors.filter(e=>!Number.isFinite(e)).length;
  const peakError=Math.max(0,...errors.filter(Number.isFinite));
  const landed=fit(surveyed);
  const denied=[...(missing||peakError>.095?['terrain_ray_concordance']:[]),...landed.denied];
  probes.push({x:seed.x,z:seed.z,bearing:seed.bearing,centerDrop:seed.centerDrop,preflightDenied:seed.denied,denied,
   grade:landed.grade??null,peakError,missing});
  if(denied.length||!landed.grade){rayRejected++;bump(rayDenials,denied);continue;}
  return {status:'FIT',x:seed.x,z:seed.z,bearing:seed.bearing,seedCount:seeds.length,rayRejected,stats,rayDenials,probes,
   datum:landed.datum,northEdge:landed.northEdge,southEdge:landed.southEdge,
   grade:landed.grade,samples:landed.gaps};
 }
 return {status:'NO_FIT',seedCount:seeds.length,rayRejected,stats,rayDenials,probes,
  reason:'One adaptive north/south survey found no station meeting unchanged terrain rules; no geometry mounted'};
}
