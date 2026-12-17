import assert from 'node:assert/strict';import {readFileSync as read} from 'node:fs';import {createHash} from 'node:crypto';import {createServer} from 'vite';import {resolve} from 'node:path';
const [f,repo]=process.argv.slice(2),sha=p=>createHash('sha256').update(read(p)).digest('hex'),J=p=>JSON.parse(read(p)),file=p=>resolve(repo,p);
const liftSpec='studio/examples/m02/ridge-tide.manifest.json',root=J(file(liftSpec)),[ridge,tide]=root.regions,D=J(f);
const [world,waterRepo]=['src/cartography/world.json','src/cartography/water/network.json'].map(file);
const source={field:sha(f),world:sha(world),water:sha(waterRepo),manifest:sha(file(liftSpec))};
assert.equal(source.field,root.terrain);assert(!root.regions.some(r=>r.links.length||r.ports.some(p=>p.authorized)));
const knobs={shaftLength:5.55,shaftWidth:4.55,roofLimitFromDatum:2.775,reach:1.72,upperBound:.16,minRadius:6};
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const tool=await createServer({root:repo,configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
const {height,path,reserved}=await tool.ssrLoadModule('/src/land.ts');
const {waters}=await tool.ssrLoadModule('/src/cartography/water/map.ts');
const {cellAt,underground,cablePlaza}=await tool.ssrLoadModule('/src/cartography/cells.ts');
const {withinWorld}=await tool.ssrLoadModule('/src/cartography/active.ts');
const {wayNodes}=await tool.ssrLoadModule('/src/cartography/wayfinding.ts');
const {compileFixedRailLane}=await tool.ssrLoadModule('/src/cartography/rail-line.ts');
const dryOld=[wayNodes['dry-bend'],wayNodes['tide-in'],wayNodes.tide];
const distance=(x,z,A,B)=>{const dx=B.x-A.x,dz=B.z-A.z,t=Math.min(1,Math.max(0,((x-A.x)*dx+(z-A.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-(A.x+dx*t),z-(A.z+dz*t));};
const oldWay=(x,z)=>Math.min(...dryOld.slice(1).map((b,i)=>distance(x,z,dryOld[i],b)));
const A=compileFixedRailLane('main',ridge.runs[0].edges,.16,6,0), B=compileFixedRailLane('main',tide.runs[0].edges,.16,6,0);
const score={shaft:0,wrongAreas:0,wetDeep:0,challengedMouth:0,upperGround:0,lowerTangent:0,upperTangent:0,lowerProtected:0,upperProtected:0,paired:0};
const keep=[], upperGround=[], firstShaft=[],rejectReasons={};let furthest=null;
const stockPts=A.edges.flatMap(e=>Array.from({length:Math.ceil((e.s1-e.s0)/.5)+1},(_,i)=>A.at(Math.min(e.s1,e.s0+.5*i)).position));
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k);
const tangent=(P)=>{const n=Math.hypot(P[0],P[2]);return [P[0]/n,P[1]/n,P[2]/n];};
const U=J(file('studio/examples/m02/silver-ridge.earthwork.json')).strips.filter(q=>q.kind!=='formation');
const aprons=U.flatMap(q=>q.rows.flatMap(p=>[p.left,p.right,p.left.map((x,i)=>(x+p.right[i])/2)]));
const place=(x,z)=>{
 let floorTop=-Infinity,floorLow=Infinity,dry=true,other=null,building=false,water=false;
 for(let a=-2.275;a<2.29;a+=.325)for(let b=-2.775;b<2.78;b+=.32){
   const X=x+a,Z=z+b,H=height(X,Z); floorTop=Math.max(floorTop,H);floorLow=Math.min(floorLow,H);
   if(!withinWorld(X,Z)||path(X,Z)<2||reserved(X,Z,.15)||cablePlaza(X,Z,.25))building=true;
   const cell=cellAt(X,Z);if(cell&&cell.floor(X,Z)<H-1)other??=cell.id;
   if(waters.surface(X,Z,H)||waters.sample({x:X,y:-26+.05,z:Z},10.35,.035))water=true;
 }
 return {x,z,floorTop,floorLow,building,water,other};
};
function curve(P,dir,Q,v0,l1,l2,id){const W=[0,0,1];return {id,points:[P,add(P,mul(dir,l1)),add(Q,mul(W,-l2)),Q]};}
function tryRail(spec,kind){
 try{const L=compileFixedRailLane('main',[spec],.16,6,0);return L;}catch{score[kind+'Tangent']++;return null;}
}
function lowerGuard(L){
 let last=null, throughWall=0,maxTunnel=0,firstBore=null;
 for(let s=1.5;s<L.lengthM;s+=.30){
  const F=L.at(s),[x,y,z]=F.position,t=tangent(F.tangent);
  for(const w of [-1.35,0,1.35]){
    const X=x-w*t[2],Z=z+w*t[0],c=cellAt(X,Z);
    const why=oldWay(X,Z)<1.6?'protected original tide walkway':waters.sample({x:X,y:y+.05,z:Z},10.35,.035)?'protected actual S4':c&&c.id!=='tide-hall'?c.id:null;
    if(why){rejectReasons[why]=(rejectReasons[why]??0)+1;const F={why,s,fraction:s/L.lengthM,world:[X,y,Z],fullLengthM:L.lengthM};if(!furthest||F.fraction>furthest.fraction)furthest=F;return null;}
    if(w===0){
     if(!c){firstBore??={s,x,z};maxTunnel=L.lengthM-s;throughWall++;}
     if(last===null&&s>2.0){/* portal into accepted dry room or new rock */}
     last=c?.id??'new-rock';
    }
  }
 }
 return {throughWall,firstBore,maxTunnel};
}
function upperGuard(L){
 let delta=0, pier=0, oldOverlap=0;
 for(let s=.25;s<L.lengthM;s+=.30){
 const F=L.at(s),[x,y,z]=F.position,t=tangent(F.tangent);
  for(const w of [-1.3,0,1.3]){
   const X=x-w*t[2],Z=z+w*t[0],g=height(X,Z),h=y-g;delta=Math.max(delta,-h);
   if(h<-.4||h>4||!withinWorld(X,Z)||path(X,Z)<2||reserved(X,Z,.15)||waters.surface(X,Z,g)||aprons.some(p=>Math.hypot(p[0]-X,p[2]-Z)<.40&&p[1]>y-.23&&p[1]<y+2.56))return null;
   if(w===0){pier=Math.max(pier,h);if(stockPts.some(p=>Math.hypot(p[0]-x,p[2]-z)<2.60))oldOverlap=s;}
  }
 }
 // Existing green route is never dismantled. Shared points only belong to the
 // initial turnout reservation; this is not a physical turnout approval.
 return oldOverlap<=6.8?{delta,pier,oldOverlap}:null;
}
for(let X=-115;X<=-97;X+=1.5)for(let Z=-188.25;Z<=-173;Z+=1.5){
 score.shaft++;const c=place(X,Z);
 if(c.other||c.building){score.wrongAreas++;continue;}if(c.water){score.wetDeep++;continue;}
 if(c.floorTop-c.floorLow>2.30){score.upperGround++;continue;}
 firstShaft.push(c);
 const lower=[X,-25.936,Z-2.775],top=[X,c.floorTop+.30,Z-2.775];
 const lv=[],uv=[];
 for(const a of [4.8,6.8,8.8,10.3])for(const x of [4,6,8,11])for(const y of [4,6,8,11]){
  const p=B.at(a),t=tangent(p.tangent).map(x=>-x),E=curve(p.position,t,lower,0,x,y,'tide-branch-study');
  const r=tryRail(E,'lower');if(!r)continue;
  const q=lowerGuard(r);if(!q){score.lowerProtected++;continue;}
  lv.push({a,E,len:r.lengthM,R:r.edges[0].radius,grade:r.edges[0].grade,q});
 }
 if(!lv.length)continue;
 for(const a of [0,3.8,7.8,11.8,15.8,19.8,24])for(const x of [4,6,8,11])for(const y of [4,6,8,11]){
  const p=A.at(a),t=tangent(p.tangent).map(x=>-x),E=curve(p.position,t,top,0,x,y,'ridge-branch-study');
  const r=tryRail(E,'upper');if(!r)continue;
  const q=upperGuard(r);if(!q){score.upperProtected++;continue;}
  uv.push({a,E,len:r.lengthM,R:r.edges[0].radius,grade:r.edges[0].grade,q});
 }
 upperGround.push({c,lowerCandidateCount:lv.length,upperCandidateCount:uv.length,lower:lv.sort((a,b)=>a.len-b.len)[0]});
 if(!uv.length)continue;
 score.paired++;
 keep.push({shaft:c,verticalTravelM:top[1]-lower[1],lower:lv[0],upper:uv.sort((a,b)=>a.len-b.len)[0]});
}
console.log(JSON.stringify({source,scope:'Different start condition: a side-shaft south of the existing rooms, from actual interior takeoff points on both verified lines. No current lines moved. Only approximate ground and boundary screen; no accepted facility or routed physical connection.',score,firstShaft,upperGround,keep,rejectReasons,furthest,operative:false},null,2));
}finally{await tool.close();}
