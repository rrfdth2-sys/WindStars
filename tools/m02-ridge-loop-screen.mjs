// One bounded search for a genuinely closed *mountain* alternative. Not
// circularising the four existing lines by teleport or direction changes.
// Only a route passing all generated surfaces may proceed to a host trial.
// node tools/m02-ridge-loop-screen.mjs <field dir> <report.json>
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const [base,out]=process.argv.slice(2);
const input=JSON.parse(read("studio/examples/m02/ridge-tide.inputs.json"));
const b=read(join(base,"districts.json"));
assert.equal(createHash("sha256").update(b).digest("hex"),input.terrain);
const D=JSON.parse(b),d=D.find(q=>q.caveStudy);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:d.id,start:d.start})};
const server=await createServer({root:resolve("."),configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
 const {height,path,reserved,riverPass}=await server.ssrLoadModule("/src/land.ts");
 const {withinWorld}=await server.ssrLoadModule("/src/cartography/active.ts");
 const {cellAt}=await server.ssrLoadModule("/src/cartography/cells.ts");
 const {waters}=await server.ssrLoadModule("/src/cartography/water/map.ts");
 const {plotsClear}=await server.ssrLoadModule("/src/world/strata.ts");
 const {compileFixedRailLane}=await server.ssrLoadModule("/src/cartography/rail-line.ts");
 const {buildM02Earthwork}=await server.ssrLoadModule("/studio/forge/m02-earthwork.ts");
 const P=JSON.parse(read("src/world/plots.json"));
 const obs=[...P.stones.map(([x,z,k])=>[x,z,.8*k,k+1.3]),...P.plants.map(([x,z,k])=>[x,z,.34*k,2.4*k])].filter(([x,z,r,pad])=>!plotsClear(x,z)&&!riverPass?.clear(x,z,pad));
 const extent=[["silverpine",-236,-222,-61,-55],["westpeak",-228,65,-117,206],["starfall",56,-221,196,-65]];
 const s=9,radii=[7.5,10.5],offsets=[-.20,0,.20],stride=4;
 const report={schema:"windstars.m02.ridge-loop-screen.v1",terrain:input.terrain,scope:"finite mountain screen, not an impossibility proof or operational line",extent,stride,radii,offsets,straightM:2*s,
  target:"two level berths on opposing contour tangents, smooth graded U-turns; no excavation",trialed:0,rejected:{},kept:[]};
 const reject=k=>{report.rejected[k]=(report.rejected[k]??0)+1};
 const trim=v=>+v.toFixed(6);
 for(const [name,x0,z0,x1,z1] of extent)for(let x=x0;x<=x1;x+=stride)for(let z=z0;z<=z1;z+=stride){
  const y=height(x,z);
  if(y<18||y>76||!withinWorld(x,z))continue;
  const a=Math.atan2(height(x+1,z)-height(x-1,z),height(x,z-1)-height(x,z+1));
  const local=obs.filter(([u,v,k])=>Math.hypot(x-u,z-v)<26+k);
  const guard=(x,z)=>!withinWorld(x,z)||reserved(x,z)||path(x,z)<1.45||!!cellAt(x,z)?.open||!!waters.surface(x,z)||
   local.some(([u,v,k])=>(x-u)**2+(z-v)**2<(k+.48)**2);
  if(Math.hypot(x+105,z+200)<44)continue; // leave installed ridge branch and its approaches clear
  for(const r of radii)for(const da of offsets){
   report.trialed++;
   const c=Math.cos(a+da),t=Math.sin(a+da);
   const point=(u,v)=>[x+c*u-t*v,z+t*u+c*v];
   const lineBand=side=>{
    let low=-Infinity,high=Infinity;
    for(const u of [-s,s,0,-s/2,s/2])for(const w of [-1.38,0,1.38]){
     const Y=height(...point(u,side*r+w));
     low=Math.max(low,Y+.11);high=Math.min(high,Y+1.535);
     if(low>high)return null;
    }
    return [low,high];
   };
   const lo=lineBand(-1),hi=lineBand(1);
   if(!lo||!hi){reject("station formation cannot be seated");continue;}
   const y0=lo[0],y1=hi[0];
   if(Math.abs(y1-y0)*1.5>Math.PI*r*.16){reject("U-turn climb exceeds grade");continue;}
   const h=(y0+y1)*.5,g=(y1-y0)*.25,k=4/3*Math.tan(Math.PI/8)*r;
   const A=[[-s,-r,y0],[-s/3,-r,y0],[s/3,-r,y0],[s,-r,y0]];
   const B=[[s,-r,y0],[s+k,-r,y0],[s+r,-k,h-g],[s+r,0,h]];
   const C=[[s+r,0,h],[s+r,k,h+g],[s+k,r,y1],[s,r,y1]];
   const other=seg=>seg.map(([u,v,Y])=>[-u,-v,y0+y1-Y]);
   const edges=[A,B,C,other(A),other(B),other(C)].map((seg,i)=>({id:"m02.ring.e"+i,points:seg.map(([u,v,Y])=>{const [X,Z]=point(u,v);return [trim(X),trim(Y),trim(Z)]})}));
   if(edges.some(e=>guard(e.points[0][0],e.points[0][2]))){reject("one or more ports in protected area");continue}
   try{
    const lane=compileFixedRailLane("main",edges,.16,6,0);
    const start=lane.at(0),end=lane.at(lane.lengthM);
    const gap=Math.hypot(...start.position.map((n,i)=>n-end.position[i])),dot=start.tangent.reduce((n,v,i)=>n+v*end.tangent[i],0);
    assert(gap<.001&&dot>.99985);
    const stops=[0,3].map((j,i)=>({id:"m02.ring.s"+i,sM:lane.edges[j].s0+s,platform:{side:-1,centerOffsetM:2.02,widthM:1.26,lengthM:5.9,datumOffsetM:.35}}));
    const paths=stops.map(({id},i)=>{
      const q=i?-1:1;return {stopId:id,nose:"east",anchorId:"old-slope",leadM:1.5,landingFeatherM:.75,waypoints:[6.75,8.45].map(u=>point(u*q,(-r-2.02)*q))};
    });
    const E=buildM02Earthwork(lane,stops,paths,height,guard,{maxWalkGrade:.22,maxRiseM:1.55,terrainMarginM:.018,formation:{id:"m02.contour-ring",halfWidths:()=>[1.38,1.38]}});
    if(E.benches.length||E.measurements.minFormationGapM<.038){reject("unseated formation or local cut required");continue;}
    report.kept.push({name,x,z,r,da,lengthM:lane.lengthM,gap,dot,edges,stops,paths,measurements:E.measurements});
   }catch(e){reject(e.message.split(" (")[0].split(" m02.ring.")[0]);}
  }
 }
 assert.equal(report.trialed,Object.values(report.rejected).reduce((n,v)=>n+v,0)+report.kept.length);
 report.actualHost="NOT RUN";report.release="HOLD";
 write(out,JSON.stringify(report,null,2)+"\n");
 console.log(report.trialed,report.rejected,report.kept.length);
}finally{await server.close()}
