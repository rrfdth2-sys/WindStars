import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const read=p=>readFileSync(p,"utf8"),sha=p=>createHash("sha256").update(read(p)).digest("hex");
const dir="studio/examples/m02/",westFile=dir+"ridge-west.candidate.json",saddleFile=dir+"ridge-link.candidate.json";
const west=JSON.parse(read(westFile)),saddle=JSON.parse(read(saddleFile));
const wset=[west,saddle];
export async function stage({mod,pair,old,height,path,water}){
 const {registerShaftCorridor}=await mod("m02-shaft-register");
 const {surveyM02TerrainWaterRoad,serializeProtectedFootprint:wire}=await mod("m02-template-protected");
 const {spreadBearing}=await mod("m02-spread-bearing");
 assert.equal(createHash("sha256").update(wire(west)).digest("hex"),"90426e7d13a89edc1f87ad85ce420753778e1906ae8fc20afad6c008a1cf7206");
 assert.equal(createHash("sha256").update(wire(saddle)).digest("hex"),"a2df9844f49601c5a00a6c2cc58b1afacae643763917659b9fdcc63bad541926");
 for(const district of wset){
   const {grid,hour,samples,sha256}=district.guard;
   const survey=surveyM02TerrainWaterRoad(grid,hour,height,path,(x,z,h)=>water.surface(x,z,h));
   assert.equal(survey.totalSamples,samples);
   assert.equal(createHash("sha256").update(survey.canonical).digest("hex"),sha256);
   const seat=spreadBearing(district.strips);
   for(const strip of district.strips)for(const [n,row] of strip.rows.entries())for(const side of ["left","right"]){
      const [x,,z]=row[side];
      assert(Math.abs((seat(strip.id,n)??height(x,z))-row[side+"GroundY"])<.013);
   }
 }
 const input={pair,tide:old.tide.map,upland:[old.ridge.map,...wset.map(e=>e.map)]};
 const corridor=await registerShaftCorridor(input);
 assert.equal(corridor.index.links.length,3);
 assert.equal(corridor.index.regions.length,5);
 assert(!corridor.index.links.some(s=>s.from.layer!==s.to.layer||s.from.portId===saddle.externalPort.id));
 assert.deepEqual(corridor.stations.map(s=>s.id),["m02.tide-ledge.a","m02.tide-ledge.b",
   "m02.silver-ridge.a","m02.silver-ridge.b","m02.ridge-west.bench","m02.ridge-link.saddle"]);
 assert(Math.abs(corridor.high.line.routes.main.lengthM-saddle.fullM)<.00001);
 const foreign={...pair,takeoffM:pair.takeoffM+.02};
 await assert.rejects(()=>registerShaftCorridor({...input,pair:foreign}),/receiver/);
 const layers=[...corridor.index.regions].flatMap(s=>s.runs.map(r=>[r.id,r.layer,r.lengthM]));
 const paths=[westFile,saddleFile,"src/cartography/m02-shaft-register.ts","src/cartography/m02-shaft-host.ts",
   "src/cartography/m02-through-service.ts","src/cartography/rail-region.ts","src/cartography/rail-atlas.ts",
   "src/cartography/rail-service-atlas.ts","tests/m02-shaft-host.mjs"];
 return {corridor,wset,receipt:{
   prior:corridor.prior.fingerprint,active:corridor.index.fingerprint,links:corridor.fixed.map(v=>[v.link.id,v.sM,v.link.gapM,v.link.tangentDot]),
   sources:Object.fromEntries(paths.map(p=>[p,sha(p)])),layers,
   stations:corridor.stations.map(s=>[s.id,s.title,s.layer,s.position]),measurements:[],
   rejectedChangedToe:true,externalClosed:saddle.externalPort.id
 }};
}

export async function checkAtlas({mod,host,receipt,corridor,cart}){
 const {projectRailAtlas}=await mod("rail-atlas");
 const q=()=>host.map();
 return (step,side,layer)=>{
    const a=q();
    assert.equal(a.index,corridor.index);assert.equal(a.atlas,corridor.chart(side));
    assert.equal(a.dynamic.vehicles.length,1);assert.equal(a.dynamic.vehicles[0].layer,layer);
    assert.deepEqual(a.dynamic.vehicles[0].position,cart.at(1).position);
    let views=0;
    for(const circle of [false,true]){
     let stops=0,vehicles=0;
     for(const tier of ["L-2","L-1","L0"]){
       const view={scope:"world",layer:tier,project:(x,z)=>[x+125,z+192],w:2048,h:1024,circle};
       const p=projectRailAtlas(a.atlas,view,a.dynamic);
       assert.equal(p.route.length,0);
       assert.equal(p.vehicles.length,Number(tier===layer));
       if(tier==="L-1")assert.equal(p.network.length,0);
       else assert(p.network.length>0);
       stops+=p.stops.length;vehicles+=p.vehicles.length;views++;
     }
     assert.equal(stops,6);assert.equal(vehicles,1);
    }
    receipt.measurements.push({step,s:cart.view().s,side,layer,views});
 };
}
