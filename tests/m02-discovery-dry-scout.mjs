// Offline surveyed candidate only; does not register a service or cut the world.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
globalThis.location={origin:'https://appassets.androidplatform.net',pathname:'/index.html',search:'',hash:''};
const server=await createServer({configFile:"vite.config.ts",optimizeDeps:{noDiscovery:true,include:[]},appType:"custom",logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null}});
try {
 const {compileFixedRailLane}=await server.ssrLoadModule('/src/cartography/rail-line.ts');
 const {railFrame,bogieOffsets,railHeadTopM}=await server.ssrLoadModule('/src/cartography/rail-volume.ts');
 const {mountRailTrack}=await server.ssrLoadModule('/src/cartography/rail-fixed-track.ts');
 const {createRailCart}=await server.ssrLoadModule('/src/cartography/rail-cart.ts');
 const {height}=await server.ssrLoadModule('/src/land.ts');
 const {cellAt}=await server.ssrLoadModule('/src/cartography/cells.ts');
 const {waters}=await server.ssrLoadModule('/src/cartography/water/map.ts');
 const radius=11.5,grade=.106,cx=-53,cz=-153,startY=-12,n=12,total=3.36*Math.PI;
 const y=t=>startY-radius*grade*t,at=t=>[cx+radius*Math.cos(t),y(t),cz+radius*Math.sin(t)];
 const derivative=t=>[-radius*Math.sin(t),-radius*grade,radius*Math.cos(t)];
 const h=total/n/3;
 const edges=Array.from({length:n},(_,i)=>{
  const a=i*total/n,b=(i+1)*total/n,p=at(a),q=at(b);
  return {id:'discovery-spiral-'+i,bankDeg:i===0||i===n-1?0:14,
   points:[p,p.map((x,j)=>x+h*derivative(a)[j]),q.map((x,j)=>x-h*derivative(b)[j]),q]};
 });
 const lane=compileFixedRailLane('main',edges,.18,5,3,25),line={gaugeM:1.06,homeM:3,switchM:Infinity,routes:{main:lane}};
 assert(lane.lengthM>=100&&lane.lengthM<=150);

 const opts=[], cellsT=[], fw=lane.lengthM;
 let rows=[];
 for(let st=0;st<fw;st+=.48){const p=lane.at(st).position;rows.push([st,...p]);}
 const round=x=>Math.round(x);
 const point=(x,z,y)=>({x,y,z});
 const cache=new Map();
 function survey(x,z,y,source,goal){
  const key=[x,z,y,source.id,goal.id].join(',');if(cache.has(key))return cache.get(key);
  let deny='',cover=Infinity;
  const ingress=Math.hypot(x-source.x,z-source.z),egress=Math.hypot(x-goal.x,z-goal.z);
  for(const dx of [-1.2,0,1.2])for(const dz of [-1.2,0,1.2]){
   const u=x+dx,v=z+dz;cover=Math.min(cover,height(u,v)-y-2.8);
   const cell=cellAt(u,v);
   if(cell&&(ingress>3.1||cell.id!=='river-balcony'))deny='LEGACY';
   for(const dy of [-.14,.15,1.2,2.75])if(waters.sample(point(u,v,y+dy),0,.2))deny='S4';
  }
  if(cover<6)deny='COVER';
  for(const [st,x0,y0,z0] of rows)if(Math.hypot(x-x0,z-z0)<4.0&&y+2.75>y0-.55&&y-.22<y0+3.4&&
     !(egress<2.15&&Math.abs(st-goal.s)<3.0)){deny='DISCOVERY_ENVELOPE';break;}
  const result={deny,cover};cache.set(key,result);return result;
 }
 const starts=[{id:'east',x:-84,z:-163,y:-26},{id:'south-wall',x:-89,z:-163,y:-26},{id:'north-wall',x:-88,z:-157,y:-26}];
 for(let s=109;s<119;s+=1.4)for(const side of [-1,1]){
  const f=railFrame(lane.at(s)),p=f.p.clone().addScaledVector(f.right,side*3.35);
  opts.push({id:s.toFixed(1)+'/'+side,x:round(p.x),z:round(p.z),y:p.y,s,side});
 }
 const candidates=[];
 for(const source of starts)for(const goal of opts){
  if(survey(source.x,source.z,source.y,source,goal).deny||survey(goal.x,goal.z,goal.y,source,goal).deny)continue;
  const queue=[{...source,cost:0}],seen=new Map();let ends=null;
  while(queue.length){
   queue.sort((a,b)=>a.cost+Math.hypot(a.x-goal.x,a.z-goal.z)-b.cost-Math.hypot(b.x-goal.x,b.z-goal.z));
   const q=queue.shift(),key=q.x+','+q.z;if(seen.has(key))continue;seen.set(key,q);
   if(q.x===goal.x&&q.z===goal.z){ends=q;break;}
   for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[-1,-1],[1,-1]]){
    const x=q.x+dx,z=q.z+dz;if(x< -90||x> -42||z< -176||z> -149||seen.has(x+','+z))continue;
    const d=Math.hypot(x-source.x,z-source.z),remaining=Math.hypot(x-goal.x,z-goal.z);
    const y=source.y+(goal.y-source.y)*d/(d+remaining);
    const span=Math.hypot(dx,dz);if(Math.abs(y-q.y)/span>.12)continue;
    if(survey(x,z,y,source,goal).deny||survey((x+q.x)/2,(z+q.z)/2,(y+q.y)/2,source,goal).deny)continue;
    queue.push({x,y,z,cost:q.cost+span,prev:q});
   }
  }
  if(ends){const chain=[];for(let p=ends;p;p=p.prev)chain.push([p.x,p.y,p.z]);chain.reverse();
   const cover=Math.min(...chain.map(p=>survey(...[p[0],p[2],p[1]],source,goal).cover));
   candidates.push({source,goal,lengthM:ends.cost,cover,chain});}
 }
 candidates.sort((a,b)=>a.lengthM-b.lengthM);
 console.log(JSON.stringify({scope:'Conservative 2.4m width+vertical dry screening at real world positions, not a corridor or permit. Atlas only / fully sealed station stays unchanged.',total:candidates.length,best:candidates.slice(0,4),probed:cache.size},null,2));
}finally{await server.close();}
