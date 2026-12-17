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

 const fs=await import('node:fs'),raw=JSON.parse(fs.readFileSync('src/cartography/world.json')).features;
 const groups=[['巡矿环线','miners-loop'],['沉星阶道','dry-descent'],['悬瀑望台','river-balcony'],['沉星矿梯','ore-lift'],['回光湿区','echo-run'],['潮汐廊','tide-hall']];
 const measured=[];
 for(const [label,id] of groups){
  const f=raw.find(q=>q.id===id);let match;
  for(const [end,s] of [['north',0],['south',lane.lengthM]]){
   const point=lane.at(s).position;
   for(let i=0;i<f.points.length-1;i++){
    const a=f.points[i],b=f.points[i+1];
    for(let u=0;u<=100;u++){
     const p=a.slice(0,3).map((x,j)=>x+(b[j]-x)*u/100),dx=Math.hypot(p[0]-point[0],p[2]-point[2]),dy=p[1]-point[1],val=Math.hypot(dx,dy);
     if(!match||val<match.distanceM)match={id,label,end,mouth:point,legacy:p,horizontalM:dx,dyM:dy,distanceM:val,straightGrade:Math.abs(dy)/dx};
    }
   }
  }measured.push(match);
 }
 
for(const row of measured){const a=row.mouth,b=row.legacy;let cover=Infinity,read=0,wet=0,old=0,mouthWet=null;
 for(let j=0;j<=Math.ceil(row.horizontalM*4);j++){const t=j/Math.ceil(row.horizontalM*4),p=a.map((x,k)=>x+(b[k]-x)*t);
 const col=waters.sample({x:p[0],y:p[1]+.65,z:p[2]},0,.22);if(t===1)mouthWet=col?.body.id??'none';if(col)wet++;
 if(cellAt(p[0],p[2]))old++;read++;cover=Math.min(cover,height(p[0],p[2])-p[1]-3.3);}
 Object.assign(row,{pointRead:read,waterHit:wet,oldCaveHit:old,closestSurfaceCoverM:cover,mouthWet});}
console.log(JSON.stringify(measured,null,2));
}finally{await server.close();}
