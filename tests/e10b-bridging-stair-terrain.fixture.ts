// Independent QA only. Never place a feature in saved/production districts.
const X = [0,-.62,.62,-.82,.82,-1.2,1.2];
const Z = [-5.65,-5.40,-5.20,-4.90,-4.15,-3.60,-2.65,-2,-1.26,-.79,-.45,0,.45,.79,1.26,2,2.65,3.6,4.15,4.90,5.20,5.40,5.65];
type Floor = (x:number,z:number)=>number;
export function findGroundedStairSite(debug:any){
 const {phys,p,ground,blockers}=debug;
 const sample=(sampleGround:Floor,x:number,z:number)=>X.flatMap(dx=>Z.map(dz=>({dx,dz,height:sampleGround(x+dx,z+dz)})));
 const floor=(dx:number,dz:number,sections:{dx:number;dz:number;height:number}[])=>{
  const h=sections.find(r=>r.dx===dx&&r.dz===dz)?.height;
  if(h==null||!Number.isFinite(h))throw Error('missing terrain sample');
  return h;
 };
 function fit(rows:ReturnType<typeof sample>){
  if(rows.some(r=>!Number.isFinite(r.height)||r.height<3.5))return;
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
  if(grade.some(g=>g<.02||g>.21))return;
  // Require agreement with slope under the entire width, stepped geometric
  // clearance on the stair, and near-flush transition into the actual ground.
  const gaps=rows.map(r=>({ ...r,deck:at(r.dz),gap:at(r.dz)-r.height }));
  const footprint=gaps.filter(r=>Math.abs(r.dz)<=4.9);
  if(footprint.some(r=>r.gap<.006||r.gap>.72))return;
  if(gaps.some(r=>Math.abs(r.dz)>4.9&&Math.abs(r.height-(r.dz<0?northEdge:southEdge))>.25))return;
  if(gaps.some(r=>Math.abs(r.dz)===4.9&&r.gap>.125))return;
  return {datum,upper,northEdge,southEdge,grade,gaps,at};
 }
 const seeds:{x:number;z:number;score:number}[]=[];
 // One bounded, deterministic local fixture survey; sub-meter refinement
 // deliberately stays in the same offline L0 meadow region.
 for(let x=-32;x<=32;x+=2)for(let z=89;z<=149;z+=2){
  if(Math.hypot(x,z-115)<10||Math.hypot(x-38,z-76)<19)continue;
  if(Array.isArray(blockers)&&blockers.some((r:number[])=>Math.abs(r[0]-x)<1.6+r[2]&&Math.abs(r[1]-z)<5.2+r[2]))continue;
  for(const sx of [0,.5])for(const sz of [0,.5]){
   const gx=x+sx,gz=z+sz, fit0=fit(sample(ground,gx,gz));
   if(fit0)seeds.push({x:gx,z:gz,score:Math.abs(fit0.grade[0]-.1)+Math.abs(fit0.grade[1]-.1)+Math.hypot(gx,gz-115)*.001});
  }
 }
 let rayRejected=0;
 const down=p.clone().set(0,-1,0);
 for(const seed of seeds.sort((a,b)=>a.score-b.score||a.x-b.x||a.z-b.z).slice(0,40)){
  phys.stream(p.clone().set(seed.x,ground(seed.x,seed.z),seed.z));
  phys.world.updateSceneQueries();
  const physical=(x:number,z:number)=>{
   const dy=ground(x,z), start=p.clone().set(x,dy+1.8,z);
   const distance=phys.ray(start,down,3.2);
   return distance>=3.2-1e-5?NaN:start.y-distance;
  };
  const surveyed=sample(physical,seed.x,seed.z);
  if(surveyed.some(r=>!Number.isFinite(r.height)||Math.abs(r.height-ground(seed.x+r.dx,seed.z+r.dz))>.095)){rayRejected++;continue;}
  const landed=fit(surveyed);
  if(!landed){rayRejected++;continue;}
  return {status:'FIT',x:seed.x,z:seed.z,seedCount:seeds.length,rayRejected,
   datum:landed.datum,northEdge:landed.northEdge,southEdge:landed.southEdge,
   grade:landed.grade,samples:landed.gaps};
 }
 return {status:'NO_FIT',seedCount:seeds.length,rayRejected,reason:'No measured terrain sample met clearance, terrain concordance, approach grade and shoulder ties'};
}
