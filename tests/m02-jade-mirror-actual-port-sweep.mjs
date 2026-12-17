import assert from 'node:assert/strict';import * as T from 'three';import {readFileSync as read} from 'node:fs';import {createHash} from 'node:crypto';import {createServer} from 'vite';import {resolve} from 'node:path';
const [field,repo,closed,lakeLow]=process.argv.slice(2),sha=p=>createHash('sha256').update(read(p)).digest('hex'),J=p=>JSON.parse(read(p)),fk=p=>resolve(repo,p);
assert.deepEqual([sha(field),sha(closed),sha(lakeLow)],['5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868','9d34598543014968671038e8c47da28d36195b9d8a816e5a0fa6862e5035dfa8']);
const D=J(field), src=J(closed), m=J(fk('studio/examples/m02/mirror-lake.route.json')),mE=J(fk('studio/examples/m02/mirror-lake.earthwork.json'));
const source={field:sha(field),ring:sha(closed),lake:sha(fk('studio/examples/m02/mirror-lake.route.json')),earth:sha(fk('studio/examples/m02/mirror-lake.earthwork.json')),lowLakeExtension:sha(lakeLow)};
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const app=await createServer({root:repo,configFile:false,resolve:{alias:{'@dimforge/rapier3d-compat':fk('node_modules/@dimforge/rapier3d-compat/rapier.es.js')}},logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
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
const study=J(process.argv[6]),win=study.winners[0];
const engine=fk('node_modules/@dimforge/rapier3d-compat/rapier.es.js');
const R=(await app.ssrLoadModule(engine)).default;await R.init();
const {mountM02Earthwork}=await app.ssrLoadModule('/src/cartography/m02-earthwork-mount.ts');
const {railFrame}=await app.ssrLoadModule('/src/cartography/rail-volume.ts');
const lake=compileFixedRailLane('main',m.map.runs[0].edges,.16,6,0),dock=m.map.stops.find(z=>z.id==='m02.mirror-lake.east-bank');
const append=(W,a)=>{
 const f=Float32Array.from(a.positions),c=[0,0,0];for(let i=0;i<f.length;i++)c[i%3]+=f[i]/(f.length/3);
 return W.createCollider(R.ColliderDesc.trimesh(f.map((x,i)=>x-c[i%3]),Uint32Array.from(a.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c));
};
const W=new R.World({x:0,y:0,z:0}), scene=new T.Scene(), nm=new Map();
mountM02Earthwork(scene,{world:W},mE.strips,m.map.stops);
let n=0;const strips=mE.strips.flatMap(s=>[s.id+'.top',s.id+'.foundation']);
W.forEachCollider(c=>nm.set(c.handle,strips[n++]));
const endWorld=new R.World({x:0,y:0,z:0}),eNames=new Map();
for(const stage of src.sections.filter(z=>['supported-fold','dry-approach','stone.311-span'].includes(z.id)))for(const piece of stage.partGroups.flat()){
 const c=append(endWorld,piece);eNames.set(c.handle,piece.id);
}
const topo=[];for(let x=59;x<69;x++)for(let z=-46;z<-35;z++){
 const pair=[[x,clay([x,z]),z],[x+1,clay([x+1,z]),z],[x,clay([x,z+1]),z+1],[x+1,clay([x+1,z+1]),z+1]];
 topo.push(pair[0],pair[2],pair[1],pair[1],pair[2],pair[3]);
}
const ground=append(W,{positions:topo.flat(),indices:[...Array(topo.length)].map((_,i)=>i)});nm.set(ground.handle,'exact old terrain mesh');
const volume=new R.Cuboid(1.70,(2.56-.352)/2,1.145), frame=railFrame(lake.at(dock.sM)), bp=frame.p.clone().addScaledVector(frame.u,(2.56+.352)/2);
const passenger=W.createCollider(R.ColliderDesc.cuboid(1.70,(2.56-.352)/2,1.145).setRotation(frame.q).setTranslation(...bp.toArray()));
nm.set(passenger.handle,'original floating-island berth test full cart');W.updateSceneQueries();endWorld.updateSceneQueries();
const c0=.352,c1=2.56,center=(p,q)=>new T.Vector3(0,(c0+c1)/2,0).applyQuaternion(q).add(p);
const N=[-win.a.T[1],win.a.T[0]], hard=[-1.33,1.33].map(w=>{
 const h=add(win.a.P,mul(N,w)), y=topo.length?W.castRay(new R.Ray({x:h[0],y:4,z:h[1]},{x:0,y:-1,z:0}),6,true,undefined,undefined,undefined,undefined,c=>c.handle===ground.handle):null;
 return {world:h,terrainY:y?4-y.timeOfImpact:null,railY:win.a.Y};
});
const sample=(target,S,reverse,nBound)=>{
 const p=reverse?[...target].reverse():target, steps=1000;let area=0, prev=null;const rows=[];
 for(let i=0;i<=steps;i++){
   const x=i/steps,P=pos(p,x),u0=u(der(p,x));if(prev)area+=d2(prev,P);prev=P;
   if(area>nBound)break;
   rows.push({s:area,P,u0});
 }
 return rows;
};
const test=(match,edge,reverse,myWorld,labels,includePassenger)=>{
 const fr=sample(edge,12,reverse,12), logs={allHeightContactRows:0,clearAtAnyHeight:0,cartBerthRows:0,first:null,regular:0};
 for(const prev of fr.filter(q=>q.s>1).slice(0,230)){
  const [x,z]=prev.P, p1=fr.find(q=>q.s>=prev.s+.055);if(!p1)break;
  let k=0,contact=[];
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.atan2(prev.u0[1],prev.u0[0]));
  // Test the entire generous rail height interval at 25mm resolution.
  for(let railY=match.Y-.16*prev.s;railY<=match.Y+.16*prev.s+.001;railY+=.025){
    const p=new T.Vector3(x,railY,z),C=center(p,q);
    const h=myWorld.castShape(C,q,new T.Vector3(p1.P[0]-x,0,p1.P[1]-z),volume,.022,1,true,undefined,undefined,undefined,undefined,c=>!includePassenger||c.handle!==passenger.handle);
    k++; if(h)contact.push(labels.get(h.collider.handle));
  }
  if(contact.length===k){logs.allHeightContactRows++;logs.first??={at:prev.s,point:[x,z],hits:[...new Set(contact)]};}else logs.clearAtAnyHeight++;
  if(includePassenger){
   const railY=match.Y+.16*prev.s,p=new T.Vector3(x,railY,z),C=center(p,q);
   const h=myWorld.castShape(C,q,new T.Vector3(p1.P[0]-x,0,p1.P[1]-z),volume,.022,1,true,undefined,undefined,undefined,undefined,c=>c.handle===passenger.handle);
   logs.cartBerthRows+=+!!h;
  }
  logs.regular++;
 }
 return logs;
};
const sourceFit=test(win.a,win.e[0],false,W,nm,true),targetFit=test(win.b,win.e[1],true,endWorld,eNames,false);
console.log(JSON.stringify({source,scope:"Exact old Mirror native dock/foundation, real closed Jade mesh, and necessary endpoint placement only. 25mm vertical extrusion screen; occupied-berth collision is separate from infrastructure.",hard,walkupAtM:dock.sM,entryGeometryOffset:sourceFit,exitGeometryOffset:targetFit,untouched:true,physicalSwitchApproved:false},null,2));
}finally{await app.close();}
