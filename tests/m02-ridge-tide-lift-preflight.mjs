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
const trials=[];
for(const [i,low] of tide.ports.entries()){
 const dir=i?1:-1;
 for(const extension of [.30,1.15,2.5,4,6,8]){
  const C=[low.position[0]+dir*(knobs.shaftLength/2+extension),low.position[1],low.position[2]], lower=[]; let n=0;
  let outerFloorMin=Infinity,outerFloorMax=-Infinity,upperFloorMin=Infinity,upperFloorMax=-Infinity,roofMin=Infinity,footMargin=Infinity,spheres=0;
  let lowerWrong=0,lowerWater=0,lowerOld=0,upperProtected=0,otherDepth=0;
  for(let a=-knobs.shaftLength/2;a<=knobs.shaftLength/2+.001;a+=knobs.shaftLength/20)
  for(let b=-knobs.shaftWidth/2;b<=knobs.shaftWidth/2+.001;b+=knobs.shaftWidth/18){
   const x=C[0]+a,z=C[2]+b,c=cellAt(x,z),y=c?.floor(x,z)??-26, g=height(x,z),road=oldWay(x,z);
   const wet=waters.sample({x,y:y+.05,z},10.35,.035), valid=c?.id==='tide-hall'&&c.layer==='L-2'&&!c.shaft&&!c.exit&&!c.open;
   if(!valid)lowerWrong++;if(wet)lowerWater++;if(road<1.65)lowerOld++;
   if(!withinWorld(x,z)||path(x,z)<2||reserved(x,z,.15)||cablePlaza(x,z,.25)||waters.surface(x,z,g))upperProtected++;
   footMargin=Math.min(footMargin,road);if(valid){outerFloorMin=Math.min(outerFloorMin,y);outerFloorMax=Math.max(outerFloorMax,y);roofMin=Math.min(roofMin,c.height);}
   upperFloorMin=Math.min(upperFloorMin,g);upperFloorMax=Math.max(upperFloorMax,g);
   for(let py=y+3;py<g-.4;py+=.5){const cell=underground({x,y:py,z});if(cell&&cell.id!=='tide-hall')otherDepth++;spheres++;}
   n++;if ((!valid||wet||road<1.65)&&lower.length<3)lower.push({xyz:[x,y,z],cell:c?.id??null,wet:wet?.body?.id??null,oldPathMarginM:road});
  }
  const highStops=ridge.ports.map((u,i)=>{
   const forward=u.forward.map(x=>x*(i?1:-1)), onward=forward[0],dist=Math.hypot(u.position[0]-C[0],u.position[2]-C[2]);
   const minTravel=upperFloorMax+.36-C[1];
   return {id:u.id,dist,travelM:minTravel,relativeHeight:upperFloorMax+.36-u.position[1],startFacingMaxLongitudinalBudget:Math.hypot(u.position[0]-C[0],u.position[2]-C[2])*.16,forward};
  });
  trials.push({low:low.id,extension,center:C,n,lowerWrong,lowerWater,lowerOld,upperProtected,otherDepth,spheres,outerFloorMin,outerFloorMax,upperFloorMin,upperFloorMax,roofMin,footMargin,upperRelief:upperFloorMax-upperFloorMin,lower,highStops});
 }}
const nearest=trials.filter(c=>!c.lowerWrong&&!c.lowerWater&&!c.lowerOld&&!c.upperProtected&&!c.otherDepth).sort((a,b)=>a.highStops[0].dist-b.highStops[0].dist);
console.log(JSON.stringify({scope:'True prior Silver Ridge L0 and Tide L-2; placement only, no shaft excavation, track/deck output or proven terminal connection.',source,knobs,trials,unobstructedRasterWindows:nearest.length,nearest:nearest.slice(0,3),zeroPublicLinks:true},null,2));
}finally{await tool.close();}
