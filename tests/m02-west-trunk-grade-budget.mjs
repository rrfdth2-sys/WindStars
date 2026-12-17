import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const [field,repo,mirrorLow1,mirrorLow2,silverLow]=process.argv.slice(2);
const sha=p=>createHash('sha256').update(read(p)).digest('hex'), J=p=>JSON.parse(read(p));
assert.deepEqual([sha(field),sha(mirrorLow1),sha(mirrorLow2),sha(silverLow)],['5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','24b14a635de4a07354af785095fff6468fb890f39eb06bfd3e9fda2b6daf83e2','9d34598543014968671038e8c47da28d36195b9d8a816e5a0fa6862e5035dfa8','50164718c9b13acd39614ad399772931c0b3cfb1aeedf643fff02146172bc952']);
const D=J(field), ex=k=>resolve(repo,'studio/examples/m02/'+k);
const mirror=J(ex('mirror-lake.route.json')), silver=J(ex('silver-foothills.route.json')), ridge=J(ex('silver-ridge.route.json'));
const base=M=>M.map.runs[0].edges;
const u=p=>{const m=Math.hypot(...p);return p.map(v=>v/m)};
const P=p=>[p[0],p[2]],add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,x)=>a.map(y=>y*x),sub=(a,b)=>a.map((x,i)=>x-b[i]);
const ds=(a,b)=>Math.hypot(...sub(a,b));const G=.16,L=2.60,B=.42;
function pin(R,first){
 const e=(first?base(R)[0].points:[...base(R).at(-1).points].reverse());
 return {id:R.map.ports[first?0:1].id,xyz:e[0],p:P(e[0]),out:u(sub(P(e[0]),P(e[1])))};
}
const starts={silver:pin(silver,true),mirror:pin(mirror,false),ridgeS:pin(ridge,true),ridgeN:pin(ridge,false)};
globalThis.location={search:'?studio=2'};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:'creekwind',start:D.find(x=>x.id==='creekwind').start})};
const app=await createServer({root:repo,configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
const {height,path,reserved}=await app.ssrLoadModule('/src/land.ts');
const {waters}=await app.ssrLoadModule('/src/cartography/water/map.ts');
const {withinWorld}=await app.ssrLoadModule('/src/cartography/active.ts');
const h=([x,z])=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;return i+j<=1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):(i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);};
const lerp=(p,q,t)=>add(p,mul(sub(q,p),t)), cubic=(p,t)=>lerp(lerp(lerp(p[0],p[1],t),lerp(p[1],p[2],t),t),lerp(lerp(p[1],p[2],t),lerp(p[2],p[3],t),t),t);
const norm=(p)=>([-p[1],p[0]]);
const rad=(a,b,c)=>{const x=sub(b,a),y=sub(c,b),f=Math.abs(x[0]*y[1]-x[1]*y[0]);return f<1e-10?Infinity:ds(a,b)*ds(b,c)*ds(a,c)/(2*f);};
const inspect=(sig,e,full=true)=>{
 let xy=[...Array(281)].map((_,i)=>cubic(e,i/280));if(!full)xy=[...Array(171)].map((_,i)=>cubic(e,i/170));
 const arc=[0];for(let i=1;i<xy.length;i++)arc.push(arc[i-1]+ds(xy[i-1],xy[i])); const total=arc.at(-1);
 let R=Infinity;for(let i=2;i<xy.length;i++)R=Math.min(R,rad(...xy.slice(i-2,i+1)));
 if(R<6)return {badRadius:true,R,total,e};
 const rows=xy.map((v,i)=>{
   const S=arc[i],T=u(sub(xy[Math.min(i+1,xy.length-1)],xy[Math.max(i-1,0)])),N=norm(T), xs=[-1.32,0,1.32].map(b=>add(v,mul(N,b)));
   let min=max0(),minFloor=-Infinity,highGround=-Infinity,lowGround=Infinity,wet=false,bad=false,road=false;
   function max0(){return -Infinity;}
   for(const A of xs){const [x,z]=A,g=h(A),water=waters.surface(x,z,g),pr=path(x,z);highGround=Math.max(highGround,g);lowGround=Math.min(lowGround,g);
   if(pr<2){road=true;min=Math.max(min,g+L+B);}
   if(water){wet=true;min=Math.max(min,water.surfaceY+.5+B);}
   bad ||= !withinWorld(x,z)||reserved(x,z,.18);
   }
   const linearCap=full?Math.min(sig[0].xyz[1]+G*S,sig[1].xyz[1]+G*(total-S)):sig[0].xyz[1]+G*S;
   return {S,v,road,wet,bad,highGround,lowGround,need:min,linearCap,deficit:min-linearCap};
 });
 const ignoredWarm=.02;
 const roads=rows.filter(x=>x.road&&x.S>ignoredWarm), wet=rows.filter(x=>x.wet),protectedProbes=rows.filter(x=>x.bad);
 const first=roads[0]??null, worst=roads.reduce((a,b)=>!a||a.deficit<b.deficit?b:a,null);
 const gap=full?Math.max(0,Math.abs(sig[1].xyz[1]-sig[0].xyz[1])-G*total):0;
 const earth=rows.reduce((a,b)=>Math.max(a,b.highGround+.2-b.linearCap),0);
 const maxHeight=rows.reduce((a,b)=>Math.max(a,b.need-b.lowGround),0);
 return {e,R,total,gap,first,worst,earth,maxHeight,roadLength:roads.length/rows.length*total,wetLength:wet.length/rows.length*total,protectedProbes:protectedProbes.length,firstProtection:protectedProbes[0]??null};
};
const compare=(a,b)=>{
 const items=[];
 for(const U of [12,23,35,45,58,75])for(const V of [12,23,35,45,58,75]){
  const e=[a.p,add(a.p,mul(a.out,U)),add(b.p,mul(b.out,V)),b.p];
  const c=inspect([a,b],e);
  if(!c.badRadius)items.push(c);
 }
 const score=c=>Math.max(0,c.worst?.deficit??0)+c.gap+c.protectedProbes*.06+c.earth*.15;
 items.sort((a,b)=>score(a)-score(b));
 return {from:a.id,to:b.id,horizontalChordM:ds(a.p,b.p),heightRiseM:b.xyz[1]-a.xyz[1],minRunM:Math.abs(b.xyz[1]-a.xyz[1])/G,geometricOptions:items.length,successfulNecessaryBudget:items.filter(c=>score(c)<1e-8).length,top:items.slice(0,3)};
};
const m=starts.mirror,n=norm(m.out), around=(s,w)=>add(add(m.p,mul(m.out,s)),mul(n,w));
const mirrorOptions=[];
for(const [a,b,c] of [[7,18,0],[7,22,4],[8,29,8],[10,32,-7]]){
 const pts=[m.p,around(a,0),around(b,c*.4),around(36,c)];
 const v=inspect([m],pts,false);
 const lowA=J(mirrorLow1).ports[1].xyz,lowB=J(mirrorLow2).ports[1].xyz;
 const line=[m.p,P(lowA),P(lowB)];
 v.overlapWithProtectedLowerCorridorM=Array.from({length:161},(_,i)=>cubic(pts,i/160)).filter(p=>line.slice(1).some((B,i)=>{
   const A=line[i],d=sub(B,A),q=sub(p,A),t=Math.max(0,Math.min(1,(q[0]*d[0]+q[1]*d[1])/(ds(A,B)**2)));return ds(p,lerp(A,B,t))<2.65;
 })).length/161*v.total;
 mirrorOptions.push(v);
}
const {compileFixedRailLane}=await app.ssrLoadModule('/src/cartography/rail-line.ts');
const upstream=compileFixedRailLane('main',base(silver),.16,6,0);
function pUp(s){const f=upstream.at(s);return {id:silver.map.id+'.existing-axis-s'+s,xyz:f.position,p:P(f.position),out:u([-f.tangent[0],-f.tangent[2]])};}
const low=Array.from({length:Math.ceil(upstream.lengthM/.30)+1},(_,i)=>upstream.at(Math.min(i*.30,upstream.lengthM)).position);
const overlap=v=>Array.from({length:501},(_,i)=>cubic(v.e,i/500)).slice(0,100).filter(pos=>low.some(q=>ds(P(q),pos)<2.65)).length/501*v.total;
const upResults=[];
for(const arc of [7,11,15,19,23,27,31,35]){
 for(const dst of [starts.ridgeS,starts.ridgeN]){
 const A=pUp(arc),v=compare(A,dst);v.origin=A;
 for(const C of v.top)C.approxParallelConflictM=overlap(C);
 upResults.push(v);
 }}
console.log(JSON.stringify({scope:"Upper bound from true old walking profile, 2.60m plus .42m structure, actual ports; no earthwork or links. No conclusion about unsampled alignments.",source:[sha(field),sha(mirrorLow1),sha(mirrorLow2),sha(silverLow),sha(ex('mirror-lake.route.json')),sha(ex('silver-foothills.route.json')),sha(ex('silver-ridge.route.json'))],starts,mirrorOptions,through:[compare(starts.silver,starts.ridgeS),compare(starts.silver,starts.ridgeN)],upstream:upResults,operative:false},null,2));
}finally{await app.close();}
