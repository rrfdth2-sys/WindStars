import assert from 'node:assert/strict';import {readFileSync as read} from 'node:fs';import {createHash} from 'node:crypto';import {createServer} from 'vite';import {resolve} from 'node:path';
const [field,repo,closed,lakeLow]=process.argv.slice(2),sha=p=>createHash('sha256').update(read(p)).digest('hex'),J=p=>JSON.parse(read(p)),fk=p=>resolve(repo,p);
assert.deepEqual([sha(field),sha(closed),sha(lakeLow)],['5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868','9d34598543014968671038e8c47da28d36195b9d8a816e5a0fa6862e5035dfa8']);
const D=J(field), src=J(closed), m=J(fk('studio/examples/m02/mirror-lake.route.json')),mE=J(fk('studio/examples/m02/mirror-lake.earthwork.json'));
const source={field:sha(field),ring:sha(closed),lake:sha(fk('studio/examples/m02/mirror-lake.route.json')),earth:sha(fk('studio/examples/m02/mirror-lake.earthwork.json')),lowLakeExtension:sha(lakeLow)};
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const app=await createServer({root:repo,configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
const {height,path,reserved}=await app.ssrLoadModule('/src/land.ts'),{withinWorld}=await app.ssrLoadModule('/src/cartography/active.ts'),{waters}=await app.ssrLoadModule('/src/cartography/water/map.ts'),{compileFixedRailLane}=await app.ssrLoadModule('/src/cartography/rail-line.ts');
const plots=J(fk('src/world/plots.json')), subset=v=>v[0]>30&&v[0]<180&&v[1]>-76&&v[1]<176, rocks=plots.stones.filter(subset),trees=plots.plants.filter(subset);
const roadRequired=2.60,beam=.42,maxGrade=.16,minR=6,safeSupport=5.4;
const clay=X=>{const [x,z]=X,a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;return i+j<1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):(i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);};
const p3=p=>[p[0],p[2]],d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),sub=(a,b)=>a.map((x,k)=>x-b[k]),add=(a,b)=>a.map((x,k)=>x+b[k]),mul=(a,x)=>a.map(y=>y*x),u=a=>mul(a,1/Math.hypot(...a));
const der=(p,t)=>{const r=1-t;return p[0].map((_,i)=>3*r*r*(p[1][i]-p[0][i])+6*r*t*(p[2][i]-p[1][i])+3*t*t*(p[3][i]-p[2][i]));};
const pos=(p,t)=>{const a=1-t;return p[0].map((_,i)=>a*a*a*p[0][i]+3*a*a*t*p[1][i]+3*a*t*t*p[2][i]+t*t*t*p[3][i]);};
const bend=(p,t,l,q,v,r)=>[p,add(p,mul(t,l)),add(q,mul(v,-r)),q];
const base=compileFixedRailLane('main',m.map.runs[0].edges,.16,6,0);
const block=src.sections.find(s=>s.id==='dry-approach'),to=compileFixedRailLane('main',block.edges,.16,6,0);
const at=(q,s,dir)=>{const t=q.at(s);return {s,P:p3(t.position),Y:t.position[1],xyz:t.position,T:mul(u(p3(t.tangent)),dir)};};
const oldRail=[base,to].map(q=>Array.from({length:Math.ceil(q.lengthM/.3)+1},(_,i)=>p3(q.at(Math.min(q.lengthM,i*.3)).position)));
oldRail[0].push(...[J(lakeLow).edges[0]].flatMap(e=>Array.from({length:30},(_,i)=>p3(e.points[0].map((x,k)=>x+(e.points[3][k]-x)*i/29)))));
const docks=mE.strips.filter(z=>z.kind!=='formation').flatMap(z=>z.rows.flatMap(q=>[p3(q.left),p3(q.right)]));
const region=(x,z)=>{if(!withinWorld(x,z))return 'OUTSIDE';if(reserved(x,z,.18))return 'existing protected asset';return null;};
const scan=(L,a,b)=>{
 const rows=[];let s=0,prev=null,minCurve=Infinity,pastDir=null;
 for(const e of L){
   const samples=Math.ceil((d2(e[0],e[1])+d2(e[1],e[2])+d2(e[2],e[3]))/.72);
   for(let j=0;j<=samples;j++){
     if(rows.length&&j===0)continue;
     const t=j/samples,P=pos(e,t),Dir=u(der(e,t)),N=[-Dir[1],Dir[0]];
     if(prev){const ds=d2(prev,P),da=Math.acos(Math.max(-1,Math.min(1,pastDir[0]*Dir[0]+pastDir[1]*Dir[1])));if(da>1e-8)minCurve=Math.min(minCurve,ds/da);s+=ds;}
     let hi=-Infinity,lo=Infinity,ob=-Infinity,water=0,road=false,wetId=null,collision=null;
     for(const d of [-1.30,0,1.30]){
       const q=add(P,mul(N,d)),[x,z]=q,h=clay(q),w=waters.surface(x,z,h),pathM=path(x,z);
       hi=Math.max(hi,h);lo=Math.min(lo,h);
       if(w){wetId=w.body.id;ob=Math.max(ob,w.surfaceY+.55+beam);water++;}
       collision??=region(x,z);
       if(pathM<2){road=true;ob=Math.max(ob,h+roadRequired+beam);}
     }
     rows.push({s,P,hi,lo,ob,water,wetId,road,collision});prev=P;pastDir=Dir;
   }
 }
 let firstBlock=null,worstHeadroom={deficit:0},maxCut=0, protectedCount=0, wetCount=0, roadCount=0,roadBlocks=[];
 if(minCurve<minR)return {rejectShape:true,minCurve,lengthM:s};
 const dockSpots=[];
 for(const q of rows){
   const k=q.s,y=Math.min(a.Y+k*maxGrade,b.Y+(s-k)*maxGrade),least=Math.max(a.Y-k*maxGrade,b.Y-(s-k)*maxGrade);
   if(y<q.ob){const op={type:q.road?'old road':'water',...q,optimisticRailY:y,deficit:q.ob-y};firstBlock??=op;roadBlocks.push(op);if(op.deficit>worstHeadroom.deficit)worstHeadroom=op;}
   if(q.collision){protectedCount++;firstBlock??={type:q.collision,...q};}
   if(q.water)wetCount++;if(q.road)roadCount++;
   maxCut=Math.max(maxCut,q.hi+.18-y);
   if(k<15)dockSpots.push(q);
 }
 const overlapStart=rows.findLast(q=>q.s<s*.25&&oldRail[0].some(p=>d2(p,q.P)<2.65))?.s??0;
 const overlapEnd=(s-(rows.find(q=>q.s>s*.75&&oldRail[1].some(p=>d2(p,q.P)<2.65))?.s??s));
 const dockConflict=!!dockSpots.find(q=>q.s>.5&&docks.some(p=>d2(p,q.P)<1.50));
 const beamHolds=[...new Set(rows.filter(q=>q.wetId).map(q=>q.wetId))];
 return {lengthM:s,minCurve,firstBlock,worstHeadroom,maxCut,protectedCount,wetCount,roadCount,overlapStart,overlapEnd,dockConflict,beamHolds,a,b,e:L};
};
const result=[],shape=[];
for(const sa of [11,17,23,29,34])for(const sb of [8,14,20,26,31]){
 const a=at(base,sa,1),b=at(to,sb,-1),into=mul(b.T,-1);
 for(const [x,z] of [[90,37],[99,42],[110,42],[121,45],[105,64],[120,65]]){
    const G=[x,z], D=u([.15,1]), s=scan([bend(a.P,a.T,15,G,D,28),bend(G,D,27,b.P,into,22)],a,b);
    if(s.rejectShape)shape.push(s);else result.push(s);
 }
}
const sc=x=>x.worstHeadroom.deficit*4+x.protectedCount*.3+x.maxCut*.4+Math.max(0,x.overlapStart-6)+Math.max(0,x.overlapEnd-6)+(+x.dockConflict)*30;
result.sort((a,b)=>sc(a)-sc(b));
console.log(JSON.stringify({source,scope:'One routed family only, from actual Mirror upstream to approved Jade dry-approach on the verified ring; upper-bound road/water budget and protected footprints, no authority to connect. Cubics do not define a built route.',measurements:{tested:shape.length+result.length,geometryPassed:result.length,clearancePositive:result.filter(q=>!q.firstBlock&&q.maxCut<.6&&q.overlapStart<6&&q.overlapEnd<6&&!q.dockConflict).length},winners:result.slice(0,4),physicalWork:false,operative:false},null,2));
}finally{await app.close();}
