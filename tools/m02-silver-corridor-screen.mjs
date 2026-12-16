// Read-only land survey, not a service registration or a construction planner.
// Existing published route bytes are required. Only real endpoint directions
// are used. A start-to-start footprint never becomes a runnable link.
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {serializeProtectedFootprint as wire} from "../src/cartography/m02-template-protected.ts";
const [field,ridge,cert,out]=process.argv.slice(2);
assert(field&&ridge&&cert&&out&&!existsSync(out),"usage: FIELD_JSON SILVER_ROUTE_JSON RIDGE_MANIFEST_JSON FRESH_REPORT");
const sha=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const expectedField="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4";
assert.equal(sha(read(field)),expectedField);
const old='studio/examples/m02/silver-foothills.route.json',head=json(old).map;
assert.equal(sha(read(old)),"047e651407c8af895b4e5455e420009c4fd4ec476e25c18e95bf0c8e588fccc7");
const m=json(cert),source=m.regions.find(q=>q.id==="m02.silver-ridge");
assert.equal(m.terrain,expectedField);assert(source);
assert.equal(source.routeSha256,sha(read(ridge)));
assert.equal(source.routeSha256,"4575829d42b1f5e907e7481d341862c3d6d603ab59cb23cff1e381ff77c0d8bd");
const ridgeMap=json(ridge).map;
const ds=json(field);globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:ds,id:"creekwind",start:ds.find(x=>x.id==="creekwind").start})};
const server=await createServer({configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
const TAU=Math.PI*2, norm=(x,z)=>Math.hypot(x,z), mod=a=>(a%TAU+TAU)%TAU;
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const plus=(a,b,d)=>[a[0]+d*b[0],a[1]+d*b[1]],u=a=>[Math.cos(a),Math.sin(a)],n=a=>[-Math.sin(a),Math.cos(a)];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],quant=(v,k=6)=>Number(v.toFixed(k));
const capGrade=.16,minorCut=.65,dryFill=3,structureDepth=.39,minimumRoadHead=2.45,minimumWetHead=.70,longestSmallSpan=12.5;
// Explicit circle tangents with genuine end headings, no use of the
// current rail sampler's endpoint clamping to conceal a malformed trace.
function plan(a,b,R,c1,c2){
 const A=plus(a.xz,n(a.theta),c1*R),B=plus(b.xz,n(b.theta),c2*R);
 const [x,z]=sub(B,A),D=norm(x,z),p=(c2-c1)*R/D;if(!Number.isFinite(p)||Math.abs(p)>1)return null;
 const along=Math.atan2(z,x)-Math.asin(p),j=plus(A,n(along),-c1*R),k=plus(B,n(along),-c2*R);
 const t0=mod(c1*(along-a.theta)),t1=mod(c2*(b.theta-along));
 const span=norm(...sub(k,j));if(t0>Math.PI*1.60||t1>Math.PI*1.60||span<.2)return null;
 const L=R*(t0+t1)+span,entry=R*t0,exit=L-R*t1;
 const at=s=>{
   if(s<entry){const t=a.theta+c1*s/R;return {xz:plus(A,n(t),-c1*R),theta:t};}
   if(s>exit){const t=along+c2*(s-exit)/R;return {xz:plus(B,n(t),-c2*R),theta:t};}
   return {xz:plus(j,u(along),s-entry),theta:along};
 };
 assert(norm(...sub(at(0).xz,a.xz))<1e-8&&norm(...sub(at(L).xz,b.xz))<1e-8);
 assert(angle(at(0).theta,a.theta)<1e-8&&angle(at(L).theta,b.theta)<1e-8);
 return {L,at,R,form:(c1>0?"L":"R")+"S"+(c2>0?"L":"R"),angles:[t0,t1],tangencies:[j,k],sBreak:[entry,exit]};
}
function legs(a,b,radii){
 return radii.flatMap(R=>[-1,1].flatMap(c1=>[-1,1].map(c2=>plan(a,b,R,c1,c2)))).filter(Boolean);
}
const metres=(x)=>[x.xz[0],x.y,x.xz[1]];
const oriented=(p,reverse=false)=>({id:p.id,end:p.end,xyz:p.position,xz:[p.position[0],p.position[2]],y:p.position[1],
 theta:Math.atan2(p.forward[2],p.forward[0])+(reverse?Math.PI:0)});
try{
 const {surveyRailRegion}=await server.ssrLoadModule("/src/cartography/rail-region.ts");
 const {height,path,reserved}=await server.ssrLoadModule("/src/land.ts");
 const {waters}=await server.ssrLoadModule("/src/cartography/water/map.ts");
 const {withinWorld}=await server.ssrLoadModule("/src/cartography/active.ts");
 const {plants,stones}=json("src/world/plots.json");
 const h=(x,z)=>{
  const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b,v=height(a+1,b),w=height(a,b+1);
  return i+j<1?(1-i-j)*height(a,b)+i*v+j*w:(i+j-1)*height(a+1,b+1)+(1-i)*w+(1-j)*v;
 };
 const houses=[[-55,-65,.87],[-69,-78,1.2],[-34,-81,.82],[30,71,1.11],[43,68,1.38],[49,79,.87],[29,84,.74],[89,34,.93],[117,-2,.82]];
 const O=[...houses.map(([x,z,k])=>[x,z,k*5.7,"old-house"]),[38,76,22,"old-quay"],
  ...plants.map(([x,z,k])=>[x,z,k*1.45+.35,"old-root"]),...stones.map(([x,z,k])=>[x,z,k*.85+.30,"old-stone"])];
 const objects=new Map;
 for(const [x,z,r,t] of O)for(let i=Math.floor((x-r)/9);i<=Math.floor((x+r)/9);i++)for(let j=Math.floor((z-r)/9);j<=Math.floor((z+r)/9);j++){
  const k=i*10000+j;let a=objects.get(k);if(!a)objects.set(k,a=[]);a.push([x,z,r,t]);
 }
 function tile(x,z){
  const hit=objects.get(Math.floor(x/9)*10000+Math.floor(z/9))?.find(([a,b,r])=>(a-x)**2+(b-z)**2<r*r);
  const w=waters.surface(x,z,10.35),d=path(x,z),g=h(x,z);
  return {g,w:w?.surfaceY??null,body:w?.body.id??null,road:d<=2,d,hit:hit?[hit[3],hit[0],hit[1]]:null,reserved:reserved(x,z),within:withinWorld(x,z)};
 }
 const H=(await surveyRailRegion(head,"world")).ports.find(x=>x.end==="start");
 const certified=await surveyRailRegion(ridgeMap,"world"),F=certified.ports.find(x=>x.end==="end"),N=certified.ports.find(x=>x.end==="start");
 for(const o of [F,N])assert.equal(o.fingerprint,source.ports.find(x=>x.id===o.id)?.fingerprint);
 assert.equal(H.fingerprint,"8337ad55ee220e7c4fd68a9a151e822e87fa024a7ac2fa964651ebd0d0aa877b");
 assert.equal(H.end,"start");assert.equal(F.end,"end");assert.equal(N.end,"start");
 const A=oriented(F),B=oriented(H),C=oriented(H,true),D=oriented(N),radii=[6.75,8.5,12,16,20];
 // Projected grade interval, samples with real numerical witnesses. The
 // envelope is generous: horizontal heading continuity at both ends is
 // enforced, while no stricter vertical easing can remove any violations.
 function survey(line,a,b,design,step=.55){
   const L=line.L,lim=Math.ceil(L/step),records=[],nNames=new Set,allRoad=new Set;
   let runs=[],span=null,cut=0,fill=0,sectionsMajor=0,wet=0,road=0,object=0,blocked=0,edge=0,none=0;
   let P=a.y,Q=a.y,endCap=null,firstFailure=null,worstCut=null,worstFill=null;
   for(let i=0;i<=lim;i++){
    const s=L*i/lim,{xz,theta}=line.at(s),w=([-1.75,-1.38,-.69,0,.69,1.38,1.75]).map(v=>tile(...plus(xz,n(theta),v)));
    const high=Math.max(...w.map(q=>q.g)),low=Math.min(...w.map(q=>q.g)),water=w.some(q=>q.w!==null),walk=w.some(q=>q.road),struck=w.filter(q=>q.hit),reserved=w.some(q=>q.reserved),outside=w.some(q=>!q.within);
    const bridge=water||walk,isBlocked=struck.length>0||reserved||outside;
    if(struck.length){object++;for(const y of struck)nNames.add(y.hit.join('@'));}
    if(reserved)blocked++;if(outside)edge++;
    if(water)wet++;if(walk)road++;
    if(!bridge&&span){runs.push(span);span=null;}
    if(bridge){
      if(!span)span={fromM:s,toM:s,wet:false,road:false,at:xz};
      span.toM=s;span.wet||=water;span.road||=walk;
    }
    for(const y of w)if(y.body)allRoad.add(y.body);
    const floor=bridge?Math.max(...w.map(q=>q.road?q.g+minimumRoadHead+structureDepth:q.w!==null?q.w+minimumWetHead+structureDepth:q.g+.04)):
      high+.04-minorCut;
    const ceil=bridge?Infinity:low+.04+dryFill;
    const naturalMin=Math.max(a.y-capGrade*s,b.y-capGrade*(L-s)), naturalMax=Math.min(a.y+capGrade*s,b.y+capGrade*(L-s));
    const needCut=bridge?0:Math.max(0,high+.04-naturalMax),needFill=bridge?0:Math.max(0,naturalMin-low-.04);
    if(needCut>cut){cut=needCut;worstCut={sM:s,at:xz,groundY:high,gradeEnvelopeY:naturalMax};}
    if(needFill>fill){fill=needFill;worstFill={sM:s,at:xz,groundY:low,gradeEnvelopeY:naturalMin};}
    if(needCut>minorCut||needFill>dryFill)sectionsMajor++;
    const hi=Math.min(ceil,naturalMax),lo=Math.max(floor,naturalMin),d=capGrade*L/lim;
    const p=Math.max(lo,i===0?a.y:P-d),q=Math.min(hi,i===0?a.y:Q+d);
    const fail=isBlocked?"protected or off map":naturalMin>naturalMax?"endpoint grade exceeds 16%":
      (p>q+1e-7)?(bridge?"open-span headroom conflicts with fixed grade":"local cut/fill bound conflicts with grade"):null;
    if(fail&&!firstFailure)firstFailure={sM:s,at:xz,reason:fail,ground:[low,high],verticalGradeEnvelope:[naturalMin,naturalMax],road:walk,water,struck:struck.map(x=>x.hit),reserved,outside};
    if(fail)none++;P=p;Q=q;endCap=Math.max(0,lo-hi);records.push([quant(s),...xz.map(u=>quant(u)),quant(low),quant(high),quant(naturalMin),quant(naturalMax),water?1:0,walk?1:0,struck.length,reserved?1:0,outside?1:0]);
   }
   if(span)runs.push(span);
   const actual=norm(...sub(a.xz,b.xz)),rated=runs.map(v=>({...v,lengthM:v.toM-v.fromM+L/lim}));
   return {design,horizontalM:L,straightM:actual,netGradeRequired:(b.y-a.y)/L,radiusM:line.R,
    segments:line.form,angles:line.angles,source:metres(a),target:metres(b),tangencies:line.tangencies,
    gradeCandidatesMerelyFeasible:!none&&rated.every(x=>x.lengthM<=longestSmallSpan),
    sections:lim+1,physical: {wet,road,object,blocked,edge,sectionsMajor,failedSections:none,waterBodies:[...allRoad],struckNodes:[...nNames],endCap},
    cutLowerM:cut,fillLowerM:fill,waterAndRoadSpanDemands:rated,worstCut,worstFill,firstFailure,
    samplesFingerprint:sha(wire(records)), subsamples:records.filter((_,i)=>!(i%5)||i===lim)};
 }
 const near=legs(C,D,radii).sort((a,b)=>a.L-b.L).filter(x=>x.L<=170);
 const direct=legs(A,B,radii).sort((a,b)=>a.L-b.L).filter(x=>x.L<=226);
 assert(near.length>0&&direct.length>0);
 const nearRes=near.map(L=>survey(L,C,D,"direction-incompatible left legacy port, geometry only"));
 const directRes=direct.map(L=>survey(L,A,B,"correct native end-to-start, one curved corridor"));
 const pool=[];
 for(const x of [-147,-137,-127,-117,-107,-97,-87,-77,-67,-57]){
  for(const z of [-185,-168,-151,-134,-117,-102]){
   if(!withinWorld(x,z)||reserved(x,z))continue;
   const th=Math.atan2(B.xz[1]-z,B.xz[0]-x);
   for(const a of [-.51,0,.51]){
    const P={xz:[x,z],theta:th+a};
    for(const r of [7,10.5,15]){
      const a=legs(A,P,[r]).sort((l,r)=>l.L-r.L)[0],b=legs(P,B,[r]).sort((l,r)=>l.L-r.L)[0];
      if(!a||!b||a.L+b.L>236||a.L<12||b.L<12)continue;
      const two={L:a.L+b.L,R:r,form:a.form+"/"+b.form,at:s=>s<=a.L?a.at(s):b.at(s-a.L),
        angles:[...a.angles,...b.angles],tangencies:[...a.tangencies,...b.tangencies,P.xz]};
      const q=survey(two,A,B,"end-to-start via real hillside waypoint",1.2);
      pool.push({two,q});
    }
   }
  }
 }
 const order=(a,b)=>{
   const cost=x=>1000*x.physical.edge+15*x.physical.blocked+12*x.physical.object+10*x.physical.sectionsMajor+
    7*x.physical.failedSections+9*Math.max(0,x.cutLowerM-minorCut)+6*Math.max(0,x.fillLowerM-dryFill)+x.horizontalM*.5;
   return cost(a)-cost(b);
 };
 const best=pool.sort((a,b)=>order(a.q,b.q)).slice(0,5).map(p=>survey(p.two,A,B,p.q.design,.55));
 const candidateLegal=[...directRes,...best].filter(q=>q.gradeCandidatesMerelyFeasible);
 const reduced=r=>r.map(({subsamples,...x})=>({ ...x, profile:subsamples }));
 const report={schema:"windstars.m02.silver-connector-corridor-screen.v1",
   scope:"Native L0 world survey only: no earth moved, no new rail, no graph link, no promise of completeness. Toward already-built Silver Ridge. Asset hits are conservative XZ survey buffers, not claims of runtime collision.",
   geographicDecision:"Prefer the actual far, correctly oriented port only after a complete alignment and authorized earthwork. The existing south endpoint cannot be joined through a renamed or pseudo-reversed connector.",
   source:{terrainSha256:expectedField,ridgeSource:"c564bb141a0e1708a35d1e9ea0610a753159f607",ridgeRoute:source.routeSha256,ridgeManifest:sha(read(cert)),
    foothillsSource:"d3c93fd79edf8e639aad66dd4c0240b420d6e871",foothillRoute:sha(read(old))},
   direction:{newPort:H,nearestOldPort:N,farOldPort:F,allowableCurrentPair:[F.id,H.id],
    nearReason:"Start-to-start. No legal V1 boundary. Geometry-only comparison takes the physical outward train heading at the western site; it never creates an opposite fake link.",
    farReason:"Existing Silver Ridge end feeding the Foothills start pairs exactly in operating direction and gauge, but its outgoing tangent initially heads northwest."},
   budgets:{grade:capGrade,screenMinorCutM:minorCut,screenDryFillM:dryFill,screenOpenSpanM:longestSmallSpan,crossSectionHalfM:1.75,
    proposedRoadHeadroomM:minimumRoadHead,proposedWetHeadroomM:minimumWetHead,beamDepthWithRailM:structureDepth,
    warning:"Screen bounds describe minor-work hypotheses, not release rules or permission for extensive excavation/route shifts."},
   near:{count:nearRes.length,shorterNearProfiles:reduced(nearRes.slice(0,3)),mostPracticalGeometryOnly:reduced(nearRes.sort(order).slice(0,2))},
   far:{countDirect:directRes.length,waypointExperiments:pool.length,
    shortestDirectionLegal:reduced(directRes.slice(0,2)),bestDirect:reduced(directRes.sort(order).slice(0,2)),bestWaypointProfiles:reduced(best.slice(0,3)),
    foundFeasibleVerticalEnvelopes:candidateLegal.length},
   stop:candidateLegal.length?"Feasible bound is not real construction. Requires exact local soil cross-sections, verified spans, cut budgets and region owners before making any next physically connected portion."
    :"HOLD: tested practical partial footprints did not yield a no-surprise path to the correctly oriented Silver port. Do not credit isolated construction or shortcut its wrong orientation.",
   notRun:["real formation/colliders","exact encroachment/sweep in the world","wood/rock assessment for major civil work","browser or Android for proposed connection"],
   b25Changed:false};
 write(out,JSON.stringify(report)+"\n");
 const mult=(q)=>[q.horizontalM,q.netGradeRequired,q.cutLowerM,q.fillLowerM,q.physical,q.waterAndRoadSpanDemands.map(s=>s.lengthM)];
 console.log(JSON.stringify({near:mult(nearRes.sort((a,b)=>a.horizontalM-b.horizontalM)[0]),farDirect:mult(directRes.sort((a,b)=>a.horizontalM-b.horizontalM)[0]),best:mult(best.sort(order)[0]),candidateLegal:candidateLegal.length,pool:pool.length,reportSha256:sha(read(out))}));
}finally{delete globalThis.location;delete globalThis.sessionStorage;await server.close();}
