/** Local engineering receiver: no data injection, no production or B25 write.
 * Uses original Silver West actual steel and lands a genuinely supported
 * adjacent track. Railway half-physics remains the existing controller.
 */
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const [field,web,out,mode,seat]=process.argv.slice(2),earlyWest=mode==="early-west",transplant=mode==="same-slope"||earlyWest,sha=x=>createHash('sha256').update(x).digest('hex');
const readJson=n=>JSON.parse(read(n)),pathOf=n=>'studio/examples/m02/'+n+'.json';
const oldWork=readJson(pathOf('silver-foothill-west-trunk-01.candidate')),D=readJson(field),
 P=oldWork.ports.at(-1),stock=read(join(web,'scenery.glb'));
assert.equal(sha(read(field)),oldWork.source[0]);
assert.equal(sha(stock),'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7');
assert.equal(sha(read(pathOf('silver-foothill-west-trunk-01.candidate'))),'50164718c9b13acd39614ad399772931c0b3cfb1aeedf643fff02146172bc952');
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:'creekwind',start:D.find(d=>d.id==='creekwind').start})};
const es=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const server=await createServer({configFile:false,logLevel:'error',resolve:{alias:{'@dimforge/rapier3d-compat':es}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const use=p=>server.ssrLoadModule('/src/'+p+'.ts');
 const R=(await server.ssrLoadModule(es)).default;await R.init();
 const {Physics}=await use('physics'),{scenery}=await use('world/scenery');
 const {height,path,dist,reserved,sites,trail,area}=await use('land'),{waters}=await use('cartography/water/map');
 const {mountRailTrack}=await use('cartography/rail-fixed-track'),{compileFixedRailLane}=await use('cartography/rail-line');
 const {mountMeasuredRunningHeads}=await use('cartography/m02-measured-heads');
 const {railFrame}=await use('cartography/rail-volume'),{mountOuterLimit}=await use('cartography/m02-spread-install');
 const {auditReturnRunningHeads}=await use('cartography/m02-return-seam');
 const {prepareReturnMeshes,mountReturnMeshes}=await use('cartography/m02-return-shared-mesh');
 const {compileM02ThroughService}=await use('cartography/m02-through-service');
 const {mountSilverWestPocket}=await use('cartography/m02-silver-west-pocket');
 const {createRailCart}=await use('cartography/rail-cart');
 const scene=new T.Scene(),phys=new Physics(),world=phys.world,V=T.Vector3,up=new V(0,1,0),down=new V(0,-1,0);
 const loader=new GLTFLoader();loader.register(()=>({name:'survey-no-images',loadTexture:()=>Promise.resolve(new T.Texture())}));
 const glb=await loader.parseAsync(stock.buffer.slice(stock.byteOffset,stock.byteOffset+stock.byteLength),'');
 const original=readJson('src/world/plots.json').plants[398],
   options={a:[-52.8822,-54.27512],b:[-52.2822,-54.87512],
            c:[-52.3222,-54.42512],d:[-52.2822,-55.02512],e:[-52.4622,-54.57512],
            f:[-50.7822,-55.07512],g:[-50.2822,-55.67512],h:[-50.1822,-55.87512],
            i:[-50.5822,-56.77512],j:[-49.80000,-55.70000],
            k:[-50.8922,-53.10512],m:[-51.0222,-52.97512],n:[-51.1522,-52.84512]},
   destination=options[seat??"k"];
 assert(destination&&(!earlyWest||(seat??"k")==="k"));
 assert.deepEqual(original,[-56.1822,-55.27512,1.19678,1.00401,0]);
 const {layout}=await use('cartography/layout'),{stations}=await use('cartography/stations');
 const {wayNodes}=await use('cartography/wayfinding'),{cellAt}=await use('cartography/cells');
 const named=[...layout.features.flatMap(f=>f.points.map(q=>[f.id,q[0],q[2]])),
   ...stations.map(s=>[s.id,s.x,s.z]),...Object.entries(wayNodes).map(([n,q])=>[n,q.x,q.z]),
   ...sites.map(([n,x,z])=>[n,x,z]),...[[-27,83],[20,108],[72,117],[-124,-17],[-153,1],[-182,18],
     [108,-109],[128,-134],[145,-155],[28,-9],[39,-15],[67,-34],[12,1],[-72,-86],...[[-24,85],[73,114],[-118,-95]]]
     .map(([x,z],i)=>["fixed-collectible-or-monument-"+i,x,z]),
   ...Array.from({length:15},(_,i)=>["base-star-"+(i+1),89*Math.cos((i+1)*Math.PI/8),87*Math.sin((i+1)*Math.PI/8)]),
   ["first-star",trail(106),106],["moon-gate",-144,-20],["saddle-station",-130.1672,-153.3739]];
 const margin=(x,z)=>named.map(([id,a,b])=>[id,Math.hypot(x-a,z-b)]).sort((a,b)=>a[1]-b[1]).slice(0,5);
 const originalNearby=margin(original[0],original[1]),relocatedNearby=margin(...destination);
 assert(Math.min(originalNearby[0][1],relocatedNearby[0][1])>5&&
    !cellAt(...destination)&&!reserved(...destination,.62)&&path(...destination)>5.0);
 const y0=height(original[0],original[1]),targetY=height(...destination),
   native=readJson('src/world/plots.json'),excluding=(x,z)=>[...native.plants.filter((_,i)=>i!==398),...native.stones]
     .filter(([a,b])=>Math.hypot(x-a,z-b)<20).map(([a,b,scale])=>Math.hypot(x-a,z-b)-1.4*scale);
 const slope=(x,z)=>new V((height(x+.25,z)-height(x-.25,z))/.5,0,(height(x,z+.25)-height(x,z-.25))/.5);
 const aSlope=slope(original[0],original[1]),bSlope=slope(...destination);
 const sameSlope=aSlope.clone().normalize().dot(bSlope.clone().normalize());
 const condition={sameSlope,beforeSlope:aSlope.length(),afterSlope:bSlope.length(),sameArea:area(original[0],original[1],y0)===area(destination[0],destination[1],targetY)};
 assert(Math.abs(targetY-y0)<2.85&&sameSlope>.89&&bSlope.length()<.66&&condition.sameArea&&
   Math.min(...excluding(...destination))>2.3&&!waters.surface(...destination,10.35),JSON.stringify(condition));
 if(transplant){
   scenery(scene,phys,glb.scene,{plot:398,original,nextXZ:destination,maxShiftM:6.8,maxSurfaceDeltaM:2.85});
 }else scenery(scene,phys,glb.scene);
 const {blockers}=await use('nature');
 const originalRoot=[original[0],y0,original[1]],newRoot=[destination[0],targetY,destination[1]],root=transplant?newRoot:originalRoot;
 const matching=({x,y,z},at)=>Math.hypot(x-at[0],z-at[2])<.0001;
 const proxyCount=at=>blockers.filter(([x,z])=>matching({x,z},at)).length;
 const visualParts=[],fixed286=[];
 for(const mesh of scene.children)if(mesh.isInstancedMesh&&/^cc0\/(CommonTree_1|CommonTree_5)\/CommonTree_1\//.test(mesh.name)){
   for(let i=0;i<mesh.count;i++){
     const M=new T.Matrix4();mesh.getMatrixAt(i,M);
     const p=new V().setFromMatrixPosition(M);
     if(earlyWest&&Math.hypot(p.x-native.plants[286][0],p.z-native.plants[286][1])<.0001)fixed286.push({mesh,matrix:M,material:mesh.material.name,name:mesh.name});
     if(!matching(p,root))continue;
     assert(Math.abs(p.y-root[1]+.1)<.0001);
     visualParts.push({mesh,matrix:M,material:mesh.material.name,name:mesh.name});
   }
 }
 assert(visualParts.length===4&&(!earlyWest||fixed286.length===4)&&proxyCount(root)===1&&proxyCount(transplant?originalRoot:newRoot)===0);
 const sameOther=sha(JSON.stringify(blockers.filter(([x,z])=>!matching({x,z},root))));
 const display={plot:398,model:"CommonTree_1 / CommonTree_5",ordinary:true,historicalRow:original,originalNearby,relocatedNearby,
   prior:originalRoot,next:newRoot,condition,shiftM:Math.hypot(original[0]-destination[0],original[1]-destination[1]),
   priorDryPathM:path(original[0],original[1]),targetDryPathM:path(...destination),fixedOthers:sameOther,
   shapeParts:visualParts.map(x=>[x.name,x.material]),unchangedRotationScale:true,otherProxyCount:blockers.length-1,
   method:"switch same legacy row coordinates before emitting its original matrix and its single stock trunk collision; disable opt-in for exact rollback"};
 phys.stream(earlyWest?new V(-73,8,-50):new V(...P.xyz));phys.capsule.setEnabled(false);world.updateSceneQueries();
 const source=['mirror-lake','north-ring','silver-foothills'].map(n=>readJson(pathOf(n+'.route')).map);
 const service=await compileM02ThroughService(source,source.map(x=>x.id).reverse()),oldParts=[];
 mountRailTrack(service.line,[],()=>false,true,null,p=>oldParts.push(p),scene);
 const old=mountSilverWestPocket(scene,world,service.line.routes.main,oldParts);
 assert(old.farPhysical&&old.innerPhysical&&old.proof(0).proved);
 const oldShapes=new Map();world.forEachCollider(c=>oldShapes.set(c.handle,JSON.stringify([c.translation(),c.rotation(),c.isEnabled()])));
 // Start from the original true stop, follow a tangent R=7.1 m turn to
 // the inner bay, then continue tangent while the original walking road
 // peels to the west. Direct tangent continuation was rejected.
 const id='m02.silver-saddle.receiver',r=7.1,L=14.6,
   angle=Math.atan2(P.tangent[2],P.tangent[0]),s0=r*(angle-Math.PI/2),
   grade=P.tangent[1]/Math.hypot(P.tangent[0],P.tangent[2]);
 const receiverP=s=>{const a=Math.max(Math.PI/2,angle-s/r);return [P.xyz[0]+r*(Math.sin(angle)-Math.sin(a)),
   P.xyz[1]+grade*s,P.xyz[2]+r*(Math.cos(a)-Math.cos(angle))+Math.max(0,s-s0)]};
 const receiverTangent=s=>{const a=Math.max(Math.PI/2,angle-s/r);return [Math.cos(a),grade,Math.sin(a)]};
 const stops=[0,s0/3,2*s0/3,s0,(s0+L)/2,L];
 const originalEdges=stops.slice(1).map((b,i)=>{
   const a=stops[i],hh=b<=s0?4/3*r*Math.tan((b-a)/(4*r)):(b-a)/3;
   const from=receiverP(a),to=receiverP(b),f=receiverTangent(a),g=receiverTangent(b);
   return {id:id+'.e'+i,points:[from,from.map((x,j)=>x+hh*f[j]),to.map((x,j)=>x-hh*g[j]),to]};
 });
 const verifiedReceiver=compileFixedRailLane("main",originalEdges,.16,6,3.6);
 const earlyTight=earlyWest&&process.env.WS_RECEIVER_TIGHT==="1";
 const shift=earlyTight?Number(process.env.WS_RECEIVER_LEAD??"-.45"):2.0;
 assert(!earlyTight||[-.45,-.85,-1.15].includes(shift));
 const leave=s0+shift,secondR=earlyTight?6.38:8.0,theta=Math.max(Math.PI/2,angle-leave/r),
   secondTurn=Math.PI-theta,secondEnd=leave+secondR*secondTurn,full=earlyWest?50.0:L;
 const W=receiverP(leave);
 const p=s=>{
   if(!earlyWest||s<=leave)return receiverP(s);
   const a=Math.min(Math.PI,theta+(s-leave)/secondR);
   return [W[0]+secondR*(Math.sin(a)-Math.sin(theta))-Math.max(0,s-secondEnd),P.xyz[1]+grade*s,W[2]+secondR*(Math.cos(theta)-Math.cos(a))];
 };
 const tangent=s=>{
   if(!earlyWest||s<leave)return receiverTangent(s);
   const a=Math.min(Math.PI,theta+(s-leave)/secondR);
   return [Math.cos(a),grade,Math.sin(a)];
 };
 const start=earlyTight?[0,leave/3,2*leave/3,leave]:[0,s0/3,2*s0/3,s0,leave];
 const split=[...start,leave+(secondEnd-leave)/3,leave+2*(secondEnd-leave)/3,secondEnd,
   secondEnd+5,secondEnd+10,secondEnd+15,secondEnd+20,secondEnd+25,full].sort((a,b)=>a-b).filter((v,i,all)=>i===0||v-all[i-1]>1);
 const edges=earlyWest?split.slice(1).map((b,i)=>{
   const a=split[i],rr=b<=Math.min(s0,leave)?r:a>=leave&&b<=secondEnd?secondR:Infinity,hh=rr===Infinity?(b-a)/3:4/3*rr*Math.tan((b-a)/(4*rr));
   const from=p(a),to=p(b),u=tangent(a),v=tangent(b);
   return {id:id+'.west.e'+i,points:[from,from.map((x,j)=>x+hh*u[j]),to.map((x,j)=>x-hh*v[j]),to]};
 }):originalEdges;
 const lane=compileFixedRailLane("main",edges,.16,6,3.6);
 const commonM=earlyWest?lane.edges[earlyTight?2:3].s1:verifiedReceiver.lengthM;
 if(earlyWest)for(let s=0;s<commonM;s+=.015){
    assert(new V(...lane.at(s).position).distanceTo(new V(...verifiedReceiver.at(s).position))<.00015);
 }
 const line={...service.line,id,gaugeM:1.06,homeM:3.6,routes:{main:lane,siding:lane}};
 const reverse={...old.lane,at:s=>{
   const v=old.lane.at(old.lane.lengthM-s);return {...v,tangent:v.tangent.map(x=>-x),bankRad:-v.bankRad};
 }};
 const earlier=railFrame(reverse.at(reverse.lengthM)),after=railFrame(lane.at(0));
 const fit={before:reverse,after:lane,gapM:earlier.p.distanceTo(after.p),tangentDot:earlier.f.dot(after.f),rollDot:earlier.u.dot(after.u)};
 assert(fit.gapM<.0005&&fit.tangentDot>.99986&&fit.rollDot>.99986);
 const originalSteel=[];world.forEachCollider(c=>{if(old.name(c)?.includes('.continuous-steel.'))originalSteel.push(c)});
 const terrain=(x,z)=>{
   const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;
   const t=height(a,b),l=height(a+1,b),m=height(a,b+1),n=height(a+1,b+1);
   return u+v<=1?t+(l-t)*u+(m-t)*v:n+(l-n)*(1-v)+(m-n)*(1-u);
 };
 const sections=[],boxes=[],f=s=>railFrame(lane.at(s)),P0=s=>f(s).p;
 function to(s,lat,y){const a=f(s);return a.p.clone().addScaledVector(a.right,lat).addScaledVector(a.u,y);}
 function put(name,color,rows){
   const pos=rows.flatMap(a=>a.flatMap(x=>x.toArray())),idx=[];
   for(let i=1;i<rows.length;i++){const a=(i-1)*4,b=i*4;
      for(let k=0;k<4;k++){const j=(k+1)%4;idx.push(a+k,b+k,a+j,a+j,b+k,b+j);}}
   const z=(rows.length-1)*4;idx.push(0,1,2,0,2,3,z,z+2,z+1,z,z+3,z+2);
   return {id:id+'.'+name,color,positions:pos,indices:idx};
 }
 const ribbon=(name,color,left,right,bottom,top)=>put(name,color,
   Array.from({length:Math.ceil(lane.lengthM/.18)+1},(_,i)=>{
    const s=i*lane.lengthM/Math.ceil(lane.lengthM/.18);
    return [to(s,left,bottom),to(s,right,bottom),to(s,right,top),to(s,left,top)];
   }));
 boxes.push(ribbon('deck',0x755641,-1.175,1.175,-.16,-.04));
 for(const [i,k] of [-.79,.79].entries())boxes.push(ribbon('girder.'+i,0x634b36,k-.109,k+.109,-.425,-.13));
 // For the short road-parallel receiver, put both bearing uprights on the
 // dry inside bank. True cross beams carry both longitudinal girders.
 const oldBentStations=[1.19,3.44,5.72,8.09,10.49,12.90,14.31];
 const originalPlots=[...native.plants.map(([x,z,s],i)=>({x,z,r:1.28*s+.25,id:'plant.'+i})),
    ...native.stones.map(([x,z,s],i)=>({x,z,r:.85*s+.30,id:'stone.'+i}))].filter(o=>o.id!=='plant.398');
 originalPlots.push({x:destination[0],z:destination[1],r:1.28*original[2]+.25,id:'plant.398'});
 const extra=()=>{
   const prior=earlyTight?5.72:8.09,rows=[prior],pool=[];
   const safe=(s)=>{
     const at=f(s);
     return [-.78,.78].every(w=>[-.24,0,.24].every(a=>[-.24,.24].every(b=>{
       const q=at.p.clone().addScaledVector(at.f,a).addScaledVector(at.right,w+b);
       return path(q.x,q.z)>2.55&&!reserved(q.x,q.z,.18)&&!waters.sample({x:q.x,y:height(q.x,q.z)+.05,z:q.z},10.35,.045)&&
         originalPlots.every(o=>Math.hypot(q.x-o.x,q.z-o.z)>=o.r+.07);
     })));
   };
   for(let s=commonM+1.2;s<lane.lengthM-.48;s+=.20)if(safe(s))pool.push(s);
   const endpoint=lane.lengthM-.32;
   assert(safe(endpoint),"far foundation not approved");
   pool.push(endpoint);
   const options=[rows[0],...pool],cost=new Float64Array(options.length).fill(1e8),prev=new Int32Array(options.length).fill(-1);
   cost[0]=0;
   for(let j=1;j<options.length;j++)for(let i=0;i<j;i++){
     const d=options[j]-options[i];
     const special=d>12.3&&Array.from({length:13},(_,k)=>f(options[i]+d*k/12).p)
       .some(q=>path(q.x,q.z)<.50);
     if(d<2.35||d>(special?16.35:12.30))continue;
     const q=cost[i]+1+Math.pow(Math.max(0,d-5.8)/5,2);
     if(q<cost[j]){cost[j]=q;prev[j]=i;}
   }
   let last=options.length-1;assert(prev[last]>=0,"no safe foundation chain across old path and rock");
   const plan=[];for(;last>0;last=prev[last])plan.push(options[last]);
   return plan.reverse();
 };
 const stationsMade=earlyWest?[...oldBentStations.slice(0,earlyTight?3:4),...extra()]:oldBentStations;
 for(const [i,s] of stationsMade.entries()){
   const frame=f(s),side=s<5.7?[-.97,-.45]:[-.78,.78];
   const pad=earlyWest&&i>=4?.24:.16;
   for(const [j,w] of side.entries()){
     const points=[[-pad,w-pad],[pad,w-pad],[pad,w+pad],[-pad,w+pad]].map(([u,v])=>
       frame.p.clone().addScaledVector(frame.f,u).addScaledVector(frame.right,v));
     assert(points.every(q=>path(q.x,q.z)>2.15&&!reserved(q.x,q.z,.10)&&
       !waters.sample({x:q.x,y:height(q.x,q.z)+.05,z:q.z},10.35,.045)),
       'bearing enters old physical road / wet area '+JSON.stringify([s,w,points.map(q=>path(q.x,q.z))]));
     const foot=points.map(q=>new V(q.x,terrain(q.x,q.z)-.045,q.z));
     const top=points.map(q=>q.clone().addScaledVector(frame.u,-.64));
     assert(top.every((a,k)=>a.y-foot[k].y>=.12&&a.y-foot[k].y<(earlyWest?12.6:6.15)),"unfounded or overhigh pillar "+s+"/"+w);
     boxes.push(put("abut."+i+"."+j,0x665141,[foot,top]));
     sections.push({i,j,s,w,foot:foot.map(q=>q.toArray()),top:top.map(q=>q.toArray())});
   }
   const bar=s2=>[-1.22,1.22,1.22,-1.22].map((lat,j)=>to(s2,lat,j<2?-.68:-.403));
   const seatSpan=earlyWest&&i>=4?.39:.29;
   boxes.push(put("cross."+i,0x634737,[bar(s-seatSpan),bar(Math.min(lane.lengthM,s+seatSpan))]));
 }
 // This receiving spur rises to a dry, ~6 m high edge. Bracket
 // the tall framed bents with real pinned transverse and longitudinal
 // braces connecting original post interiors; never use unsupported poles.
 const c4=(corners)=>new V(...corners[0]).add(new V(...corners[1])).add(new V(...corners[2])).add(new V(...corners[3])).multiplyScalar(.25);
 let braceCount=0;
 function brace(a,b,label){
   const d=b.clone().sub(a),x=d.clone().normalize(),z=x.clone().cross(up).normalize(),y=z.clone().cross(x).normalize();
   assert(d.length()>.36&&d.length()<5.9);
   const make=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([side,t])=>p.clone().addScaledVector(y,.052*t).addScaledVector(z,.075*side));
   boxes.push(put(label,0x67503b,[make(a.clone().addScaledVector(x,-.035)),make(b.clone().addScaledVector(x,.035))]));braceCount++;
 }
 const anchor=(i,j,f)=>{const b=sections.find(q=>q.i===i&&q.j===j);return c4(b.foot).lerp(c4(b.top),f)};
 for(let i=3;i<stationsMade.length;i++){
   if(!earlyWest||i<4){
     brace(anchor(i,0,.25),anchor(i,1,.73),"cross-brace."+i+".0");
     brace(anchor(i,1,.25),anchor(i,0,.73),"cross-brace."+i+".1");
     if(i>3)for(const j of [0,1])brace(anchor(i-1,j,.78),anchor(i,j,.36),"side-brace."+i+"."+j);
   }else{
     for(const tier of [0,1,2]){
       const a=.12+tier*.28,b=a+.26;
       brace(anchor(i,0,a),anchor(i,1,b),"tier-brace."+i+"."+tier+".0");
       brace(anchor(i,1,a),anchor(i,0,b),"tier-brace."+i+"."+tier+".1");
     }
     const a=stationsMade[i-1],b=stationsMade[i],n=Math.ceil((b-a)/3.8);
     const bottom=b-a>12.3?-1.62:-.94;
     for(let k=0;k<n;k++)for(const side of [-.79,.79]){
       const x=a+(b-a)*k/n,y=a+(b-a)*(k+1)/n;
       brace(to(x,side,k%2?-.24:bottom),to(y,side,k%2?bottom:-.24),"truss."+i+"."+k+"."+(side<0?0:1));
     }
     for(const side of [-.79,.79]){
       const steps=Math.ceil((b-a)/3.8);
       for(let k=0;k<steps;k++){
         const x=a+(b-a)*k/steps,y=a+(b-a)*(k+1)/steps;
         brace(to(x,side,bottom),to(y,side,bottom),"lower-girder."+i+"."+k+"."+(side<0?0:1));
       }
     }
   }
 }
 // Before the bridge is mounted, build the immutable walking witness. This
 // checks the real old ring road in its existing world, not a new footpath.
 const footshape=new R.Capsule(.56,.30),points=[];
 for(let x=-61;x<=-51;x+=.15){
   let z0=-80,z1=-39;
   for(let j=0;j<28;j++){const z=(z0+z1)/2;if(dist(x,z)>91)z0=z;else z1=z;}
   const z=(z0+z1)/2,dx=(dist(x+.1,z)-dist(x-.1,z))/.2,dz=(dist(x,z+.1)-dist(x,z-.1))/.2;
   for(const side of [-1.02,0,1.02]){
     const a=x+side*dx,b=z+side*dz;assert(path(a,b)<1.25);
     const y=phys.surface(a,terrain(a,b),b);
     points.push({p:new V(a,y+.89,b),oldY:y,probeY:terrain(a,b)});
   }
 }
 if(earlyWest)for(let z=-46.3;z<=-37.;z+=.105){
   let x0=-111,x1=-64;
   for(let j=0;j<29;j++){const x=(x0+x1)/2;if(dist(x,z)>91)x0=x;else x1=x;}
   const x=(x0+x1)/2,dx=(dist(x+.1,z)-dist(x-.1,z))/.2,dz=(dist(x,z+.1)-dist(x,z-.1))/.2;
   for(const side of [-1.02,0,1.02]){
     const a=x+side*dx,b=z+side*dz;
     const probeY=terrain(a,b),oldY=phys.surface(a,probeY,b);
     points.push({p:new V(a,oldY+.89,b),oldY,probeY});
   }
 }
 const before=new Set(oldShapes.keys());const cov=mountReturnMeshes(scene,world,prepareReturnMeshes(boxes),true);
 let checks=0,maxRoadHeightChange=0,disturbance=null;
 for(const {p,oldY,probeY} of points){
   const hits=world.intersectionWithShape(p,{x:0,y:0,z:0,w:1},footshape,undefined,undefined,undefined,undefined,c=>!before.has(c.handle));
   assert(!hits,'new bridge shafts interfere with the actual ring-road passage');
   const current=phys.surface(p.x,probeY,p.z),delta=Math.abs(current-oldY);
   if(delta>maxRoadHeightChange){disturbance={at:p.toArray(),probeY,oldY,current};maxRoadHeightChange=delta;}
   checks++;
 }
 assert(maxRoadHeightChange<.001,JSON.stringify(disturbance));
 let foothold=0;
 for(const bx of sections){
   const top=bx.top.map(a=>new V(...a)),foot=bx.foot.map(a=>new V(...a));
   const cross=cov.colliders.get(id+".cross."+bx.i);
   for(const i of [0,1,2,3]){
     const hit=world.castRay(new R.Ray(top[i].clone().add(up.clone().multiplyScalar(.40)),down),.40,true,
         undefined,undefined,undefined,undefined,c=>c.handle===cross.handle);
     assert(hit&&hit.timeOfImpact<.195&&hit.timeOfImpact>.10,"cantilever post is not in physical top cross beam "+[bx.i,bx.j,i,hit?.timeOfImpact]);
     const bottom=world.castRay(new R.Ray(foot[i].clone().add(up.clone().multiplyScalar(.20)),down),.26,true,
       undefined,undefined,undefined,undefined,c=>[...phys.chunks.values()].some(a=>a[0]?.handle===c.handle));
     assert(bottom&&bottom.timeOfImpact<.19&&bottom.timeOfImpact>.08,"pier does not key into real original terrain "+[bx.i,bx.j,i,foot[i].toArray(),bottom?.timeOfImpact]);foothold++;
   }
 }
 const parts=[];
 mountRailTrack(line,[],()=>false,true,null,p=>{if(p.kind!=="support")parts.push(p)},scene);
 const b0=new Set();world.forEachCollider(c=>b0.add(c.handle));
 const measured=mountMeasuredRunningHeads(world,line,parts);
 const steel=[];world.forEachCollider(c=>{if(!b0.has(c.handle))steel.push(c)});
 const joinProof=auditReturnRunningHeads(world,fit,{before:originalSteel,after:steel});
 assert(joinProof.proved,JSON.stringify(joinProof));
 const stop=mountOuterLimit(scene,world,line,id+'.closed-end');
 let leafSamples=0,leafHits=0,maxWindM=0,leafRange=null;
 if(transplant)for(const {mesh,matrix:M} of [...visualParts,...fixed286]){
   const a=mesh.geometry.getAttribute("position"),indices=mesh.geometry.index;
   mesh.geometry.computeBoundingBox();
   const windy=/^Leaves/.test(mesh.material.name)?.018*Math.max(0,mesh.geometry.boundingBox.max.y)*Math.hypot(1,.31)*M.getMaxScaleOnAxis():0;
   maxWindM=Math.max(maxWindM,windy);
   const q=new T.Triangle(),shell=new T.Box3(new V(-1.70,.352,-1.145),new V(1.70,2.56,1.145)).expandByScalar(windy+.055);
   const pts=Array.from({length:a.count},(_,i)=>new V().fromBufferAttribute(a,i).applyMatrix4(M));
   for(let s=-10.0;s<lane.lengthM;s+=.04){
     const f=railFrame(s<0?reverse.at(reverse.lengthM+s):lane.at(s)),inv=f.q.clone().invert();
     const P=pts.map(x=>x.clone().sub(f.p).applyQuaternion(inv));
     for(let j=0;j<(indices?.count??P.length);j+=3){
       const v=i=>P[indices?indices.getX(i):i];q.set(v(j),v(j+1),v(j+2));leafSamples++;
       if(shell.intersectsTriangle(q)){leafHits++;leafRange??=[s,s];leafRange[1]=s;}
     }
   }
 }
 if(leafHits){
   write(out,JSON.stringify({status:"HOLD transplanted crown overlaps real receiver",plot:398,display,seat,
      leafSamples,leafHits,leafRange,maxWindM,release:"HOLD"},null,2)+"\n",{flag:"wx"});
   throw Error("same stock crown obstructs the receiver "+JSON.stringify({leafHits,leafRange,seat}));
 }
 display.renderSweep={triangles:leafSamples,contact:leafHits,maxWindM,scope:"static near/far advertised shader amplitude envelope; visual Web NOT RUN"};
 // Keep the original stop in all real builds. Remove it only in the exact
 // isolated single-fixture drive after matched steel and new end cap exist.
 const model=scene.getObjectByName(P.cap);assert(model?.parent&&old.stop.isValid());
 world.removeCollider(old.stop,false);model.parent.remove(model);world.updateSceneQueries();
 for(const [handle,q] of oldShapes)if(handle!==old.stop.handle){
   const c=world.getCollider(handle);assert(c&&q===JSON.stringify([c.translation(),c.rotation(),c.isEnabled()]));
 }
 const behind=old.shift,combined={...lane,lengthM:behind+lane.lengthM,berthM:behind+lane.lengthM-3.60,
   at:s=>s>=behind?lane.at(s-behind):reverse.at(reverse.lengthM-(behind-s))};
 const run={...line,homeM:behind-5.7,routes:{main:combined,siding:combined}};
 const body=new R.Cuboid(1.70,1.104,1.145),bound=s=>{
   const f=railFrame(combined.at(s));return {p:f.p.clone().addScaledVector(f.u,1.456),q:f.q};
 };
 const heads=new Set([...originalSteel,...steel].map(q=>q.handle));
 let bodyQueries=0,railQueries=0,firstSolid=null;
 const supported=(s)=>{
   const f=railFrame(combined.at(s));
   return [-.78,.78].every(of=>[-.53,.53].every(lat=>{
     const t=railFrame(combined.at(s+of)),pos=t.p.clone().addScaledVector(t.right,lat).addScaledVector(t.u,.38);
     const ray=world.castRayAndGetNormal(new R.Ray(pos,t.u.clone().negate()),.29,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
     railQueries++;return !!ray&&Math.abs(ray.timeOfImpact-.174)<.024&&ray.normal.y>.92;
   }));
 };
 const collisions=(a,b)=>{const x=bound(a),y=bound(b);bodyQueries++;
   return world.castShape(x.p,x.q,y.p.clone().sub(x.p),body,.022,1,true)||world.intersectionWithShape(y.p,y.q,body);
 };
 function probe(a,b){const sign=b>=a?1:-1;let p=a;
   for(let t=.12;t<=Math.abs(b-a)+.13;t+=.12){
     const q=sign>0?Math.min(b,a+t):Math.max(b,a-t),sweep=collisions(p,q);
     if(sweep||!supported(q)){
       const c=sweep?.collider??sweep;
       if(c&&typeof c.translation==="function"&&!firstSolid)firstSolid={shape:c.shapeType(),translation:c.translation(),a:p,b:q};
       return {freeM:Math.abs(p-a),blockerId:'receiver.physical-sweep-or-head'};
     }
     if(q===b)break;p=q;
   }
   return {freeM:Math.abs(b-a),blockerId:null};
 }
 let i=0;
 const cart=createRailCart(run,probe,{fixedLane:"main",reverseContinuous:true,endContinuous:true,
    localReverse:{minimum:()=>run.homeM,maxMps:1.85}});
 assert(cart.input("power"));
 for(i=0;i<5400&&Math.abs(cart.view().s-combined.berthM)>1e-7;i++){
   cart.step(1/60);
   if(cart.view().blockedBy&&cart.view().v===0)break;
 }
 const arrived=cart.view();assert.equal(arrived.v,0);
 const reached=Math.abs(arrived.s-combined.berthM)<1e-7&&!arrived.blockedBy;
 const clash=firstSolid;
 if(transplant)assert(reached,JSON.stringify({arrived,clash}));
 if(!reached){
   assert(clash&&arrived.blockedBy==='receiver.physical-sweep-or-head');
   assert(clash.a>behind-.1&&clash.a<behind+5.9,"obstruction differs or unsupported return regime");
 }
 assert(arrived.s>behind-.6,"receiver must reach its exact near limits");
 assert(cart.input("brake")&&cart.input("reverse")&&cart.input("power"));
 for(i=0;i<5400&&Math.abs(cart.view().s-run.homeM)>1e-7;i++)cart.step(1/60);
 const returned=cart.view();assert.equal(returned.v,0);
 assert(Math.abs(returned.s-run.homeM)<1e-7&&!returned.blockedBy,JSON.stringify(returned));
 const trap=bound(behind+2.2).p;
 const block=world.createCollider(R.ColliderDesc.cuboid(.26,.37,.22).setTranslation(trap.x,trap.y,trap.z));
 world.updateSceneQueries();assert(probe(behind-.50,behind+4).blockerId);
 world.removeCollider(block,false);world.updateSceneQueries();
 const remaining=cov.colliders.get(id+".cross.0");remaining.setEnabled(false);world.updateSceneQueries();
 const test=new V(...sections[0].top[0]).addScaledVector(up,.40);
 assert(!world.castRay(new R.Ray(test,down),.40,true,undefined,undefined,undefined,undefined,c=>c.handle===remaining.handle),"absent cap support must never pass");
 const receipt={schema:"windstars.m02.silver-saddle-receiver.proof.v1",earlyWest,commonM,source:{earlyTight,transitionShiftM:shift,terrain:sha(read(field)),receiver:sha(read(pathOf('silver-foothill-west-trunk-01.candidate')))},
    gauge:1.06,transplant,display,mainLink:false,authorized:false,schedulerStatus:reached?"PASS isolated mounted short receiver only":"HOLD old solid obstruction; retained in real builds",oldReceivingCap:old.farPhysical,actualReplaceCapIsolatedOnly:true,
    road:{name:"legacy 91m ring",widthTestM:2.04,checks,maxHeightDeltaM:maxRoadHeightChange},nativeRapier:R.version(),
    lengthM:lane.lengthM,radius:Math.min(...lane.edges.map(x=>x.radius??Infinity)),grade,numberOfBents:stationsMade.length,stationsMade,maxSpanM:Math.max(...stationsMade.slice(1).map((s,i)=>s-stationsMade[i])),braceCount,toesChecked:foothold,joinProof,
    oldNonCapUnchanged:oldShapes.size-1,receiverClosed:stop.evidence,cart:{arrived,returned,reached,clash,directionEachM:arrived.s-returned.s,bodyQueries,railQueries},
    built:boxes.map(x=>x.id),web:"NOT RUN",android:"NOT RUN",signed:"NOT RUN"};
 write(out,JSON.stringify(receipt,null,2)+"\n",{flag:'wx'});
 const geometry={schema:"windstars.m02.silver-saddle-receiver.geometry.v1",id,earlyWest,commonM,ownerPort:P,source:receipt.source,gauge:1.06,edges,meshes:boxes,
   lengthM:lane.lengthM,scope:"ISOLATED CONSTRUCTION, EXTERNAL CAP RETAINED ON THIS TEST"};
 write(out.replace(/\.json$/,'.geometry.json'),JSON.stringify(geometry)+"\n",{flag:'wx'});
 console.log(JSON.stringify(receipt));
 world.free();
}finally{await server.close();}
