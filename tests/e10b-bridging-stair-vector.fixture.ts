// Bounded QA fit seeded by the real eight-ray refusal in b2a45bb.
// Neutral position and approach run may change; none of the gates do.
const centers=[[32,131],[32,131.5],[32.5,129.5],[-8,121]];
const offsets=[[0,0],[-.75,0],[.75,0],[0,-.75],[0,.75]];
const along=[-4.15,-3.60,-2.65,-2,-1.26,-.79,-.45,0,.45,.79,1.26,2,2.65,3.6,4.15];
const X=[0,-.62,.62,-.82,.82,-1.2,1.2];
const approaches=[2.25,3.0,3.75];
type Row={dx:number;dz:number;height:number};
type Seed={x:number;z:number;yaw:number;run:number;gradient:number[]};
const zKnots=(outer:number)=>[...new Set([...along.filter(z=>Math.abs(z)<outer),
 ...[-1,1].flatMap(s=>[outer,outer+.30,outer+.50,outer+.75].map(z=>s*z))])].sort((a,b)=>a-b);
export function fitSlopeVector(debug:any){
 const {ground,phys,p,blockers}=debug;
 const position=(s:Seed,x:number,z:number)=>[s.x+Math.cos(s.yaw)*x+Math.sin(s.yaw)*z,
  s.z-Math.sin(s.yaw)*x+Math.cos(s.yaw)*z];
 const sample=(s:Seed,get:(x:number,z:number)=>number)=>X.flatMap(dx=>
  zKnots(2.65+s.run).map(dz=>{const [x,z]=position(s,dx,dz);return {dx,dz,height:get(x,z)};}));
 const evaluate=(s:Seed,rows:Row[])=>{
  const denied:string[]=[];
  if(rows.some(r=>!Number.isFinite(r.height)||r.height<3.5))return {denied:['nonfinite_or_wet'],deficit:99};
  const outer=2.65+s.run;
  const sideMax=(z:number)=>Math.max(...rows.filter(r=>r.dz===z).map(r=>r.height));
  const northEdge=sideMax(-outer)+.025, southEdge=sideMax(outer)+.025;
  const top=(z:number,datum:number)=>z<-2.65
   ? (datum+.78)+(northEdge-datum-.78)*(-2.65-z)/s.run
   : z>2.65?datum+(southEdge-datum)*(z-2.65)/s.run
   : datum+(z<-.26?.78:z<=.26?.52:z<=.79?.26:0);
  const gradeLow=Math.max(northEdge-.78-.21*s.run,southEdge+.02*s.run);
  const gradeHigh=Math.min(northEdge-.78-.02*s.run,southEdge+.21*s.run);
  let clearLow=-Infinity,clearHigh=Infinity;
  for(const r of rows.filter(r=>Math.abs(r.dz)<outer)){
   const bias=top(r.dz,0),multiplier=top(r.dz,1)-bias;
   clearLow=Math.max(clearLow,(r.height+.006-bias)/multiplier);
   clearHigh=Math.min(clearHigh,(r.height+.72-bias)/multiplier);
  }
  const low=Math.max(gradeLow,clearLow),high=Math.min(gradeHigh,clearHigh);
  if(gradeLow>gradeHigh)denied.push('grade');
  if(clearLow>clearHigh)denied.push('footprint_intersects_or_excess_fill');
  if(low>high)denied.push('no_datum_satisfies_grade_and_footprint');
  if(rows.some(r=>Math.abs(r.dz)>outer&&Math.abs(r.height-(r.dz<0?northEdge:southEdge))>.25))
   denied.push('outer_shoulder_continuity');
  const outerGaps=rows.filter(r=>Math.abs(r.dz)===outer).map(r=>(r.dz<0?northEdge:southEdge)-r.height);
  if(outerGaps.some(g=>g<.006||g>.125))denied.push('shoulder_crossfall');
  const datum=low<=high?Math.max(low,Math.min(high,sideMax(2.65)+.08)):(low+high)/2;
  const samples=rows.map(r=>({ ...r,deck:top(r.dz,datum),gap:top(r.dz,datum)-r.height }));
  const grade=[(northEdge-datum-.78)/s.run,(datum-southEdge)/s.run];
  // Numerical sanity: only exact original admission intervals are accepted.
  if(!denied.length&&(grade.some(g=>g<.02-1e-9||g>.21+1e-9)||
   samples.some(r=>Math.abs(r.dz)<=outer&&(r.gap<.006-1e-9||r.gap>.72+1e-9))))denied.push('numeric_gate');
  return {denied,deficit:Math.max(0,low-high),bounds:{gradeLow,gradeHigh,clearLow,clearHigh,low,high},datum,northEdge,southEdge,grade,samples};
 };
 const denials:Record<string,number>={}, seeds=[];
 for(const [cx,cz] of centers)for(const [dx,dz] of offsets){
  const x=cx+dx,z=cz+dz;
  if(Array.isArray(blockers)&&blockers.some((r:number[])=>Math.hypot(r[0]-x,r[1]-z)<r[2]+2.1))continue;
  const gx=(ground(x+2,z)-ground(x-2,z))/4,gz=(ground(x,z+2)-ground(x,z-2))/4;
  if(Math.hypot(gx,gz)<.02)continue;
  // Quantization permits exact route-aligned input from the original eight
  // world keyboard directions, with no camera or controller manipulation.
  const yaw=Math.round(Math.atan2(-gx,-gz)/(Math.PI/4))*(Math.PI/4);
  for(const run of approaches){
   const seed={x,z,yaw,run,gradient:[gx,gz]},model=evaluate(seed,sample(seed,ground));
   for(const reason of model.denied)denials[reason]=(denials[reason]??0)+1;
   seeds.push({seed,model});
  }
 }
 const order=(a:(typeof seeds)[number],b:(typeof seeds)[number])=>
  a.model.denied.length-b.model.denied.length||a.model.deficit-b.model.deficit||
  a.seed.run-b.seed.run||a.seed.x-b.seed.x||a.seed.z-b.seed.z;
 const chosen=seeds.sort(order).slice(0,8);
 const physicalProbes=[],down=p.clone().set(0,-1,0);
 for(const {seed,model} of chosen){
  phys.stream(p.clone().set(seed.x,ground(seed.x,seed.z),seed.z));
  phys.world.updateSceneQueries();
  const physical=(x:number,z:number)=>{
   const y=ground(x,z),at=p.clone().set(x,y+1.8,z),distance=phys.ray(at,down,3.2);
   return distance>=3.2-1e-5?NaN:at.y-distance;
  };
  const surveyed=sample(seed,physical);
  const delta=surveyed.map(r=>{const [x,z]=position(seed,r.dx,r.dz);return Math.abs(r.height-ground(x,z));});
  const missing=delta.filter(e=>!Number.isFinite(e)).length,peakError=Math.max(0,...delta.filter(Number.isFinite));
  const fit=evaluate(seed,surveyed);
  const rejected=[...(missing||peakError>.095?['terrain_ray_concordance']:[]),...fit.denied];
  physicalProbes.push({seed,preflightDenied:model.denied,denied:rejected,missing,peakError,
   grade:fit.grade??null,bounds:fit.bounds??null});
  if(!rejected.length&&fit.grade)
   return {status:'FIT',...seed,outer:2.65+seed.run,seedCount:seeds.length,denials,physicalProbes,
    datum:fit.datum,northEdge:fit.northEdge,southEdge:fit.southEdge,grade:fit.grade,samples:fit.samples};
 }
 return {status:'NO_FIT',seedCount:seeds.length,denials,physicalProbes,
  reason:'Measured near-refusals still lack a feasible grade/clearance/shoulder seat with unchanged gates.'};
}
