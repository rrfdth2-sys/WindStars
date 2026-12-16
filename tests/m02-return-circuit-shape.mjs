/** Geometry only. This deliberately starts no driving session and never
 * offers authority. The existing dynamic lift sampler is left parked. */
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {Group} from "three";
const [input,field]=process.argv.slice(2).map(p=>read(p));
assert.equal(createHash("sha256").update(field).digest("hex"),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const districts=JSON.parse(field),es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const vite=await createServer({configFile:false,logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
const J=p=>JSON.parse(read(new URL("../studio/examples/m02/"+p+".json",import.meta.url)));
const flip=edges=>edges.slice().reverse().map(e=>({...e,points:e.points.slice().reverse()}));
try {
 const R=(await vite.ssrLoadModule(es)).default;await R.init();
 const {height}=await vite.ssrLoadModule("/src/land.ts");
 const {prepareUnifiedReturn}=await vite.ssrLoadModule("/src/cartography/m02-return-unified-closed.ts");
 const {compileMeasuredReturnCircuit}=await vite.ssrLoadModule("/src/cartography/m02-return-circuit-shape.ts");
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
 const {mountM02LoadedLiftDevice}=await vite.ssrLoadModule("/src/cartography/m02-loaded-lift-device.ts");
 const {loadedThroughRail}=await vite.ssrLoadModule("/src/cartography/m02-lift-through.ts");
 const bytes=input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),asset=await prepareUnifiedReturn(bytes,height);
 const jade=J("jade-west-return.geometry"),old=J("jade-south.route").map.runs[0],east=J("creekwind-south.route").map.runs[0];
 const raw=J("meadow-jade-lift.geometry"),g=raw.lift;
 const branch=J("creekwind-return-foothill-s43.candidate");
 const make=edges=>compileFixedRailLane("main",edges,.16,6,0);
 const oldWest=flip(jade.map.runs[0].edges);
 const low=make([...oldWest,...old.edges,...raw.lower.edges]),high=make([...flip(raw.upper.edges),...east.edges]);
 const homeM=make(oldWest).lengthM-jade.map.stops[0].sM;
 const world=new R.World({x:0,y:-9.81,z:0}),parent=new Group();
 const lift=mountM02LoadedLiftDevice(parent,world,{id:"m02.lift.meadow-jade.engineering",measuredRiseM:g.verticalTravelM,deckLengthM:g.alternativeMovingDeck.lengthM,
  deckWidthM:g.alternativeMovingDeck.widthM,sweptHeadroomM:2.8,maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05},{
   center:[g.axisXZ[0],g.lowerOutsidePort[1],g.axisXZ[1]],forward:[1,0,0],
   low:{position:g.lowerOutsidePort,tangent:[1,0,0],gaugeM:g.gaugeM},high:{position:g.upperOutsidePort,tangent:[1,0,0],gaugeM:g.gaugeM}});
 const carriage=loadedThroughRail({low,high,center:lift.datum(),deckLength:g.alternativeMovingDeck.lengthM,startM:homeM,finishM:high.lengthM-.8,
  commissionedUpperM:high.lengthM-.8,lift,world,installed:()=>[false,false],canvas:{dataset:{}}});
 const x={loaded:carriage.line.routes.main,footing:low,westThroat:make([{id:branch.stableDeviceCandidateId+".stock",points:branch.candidate.controls}]),
  returning:make(asset.compiled.flatMap(q=>q.run.edges)),homeM,westNativeM:9,
  switchM:carriage.out+make(flip(raw.upper.edges)).lengthM+branch.candidate.start,liftDockM:carriage.seam};
 const {withinWorld}=await vite.ssrLoadModule("/src/cartography/active.ts");
 const c=compileMeasuredReturnCircuit(x);assert.equal(c.authorization,false);assert.deepEqual(c.at(0).position,c.at(c.metres).position);
 assert.equal(c.fits.length,4);
 assert.throws(()=>compileMeasuredReturnCircuit({...x,returning:{...x.returning,at:s=>x.returning.at(x.returning.lengthM-s)}}),/incompatible/);
 assert.throws(()=>compileMeasuredReturnCircuit({...x,homeM:x.liftDockM+.01}),/requires real/);
 assert.throws(()=>c.at(c.metres+.001),/non-wrapping/);
 const count=Math.ceil(c.metres/.25),badOutline=[];
 for(let j=0;j<=count;j++){
   const m=j*c.metres/count,xyz=c.at(m).position;
   if(!withinWorld(xyz[0],xyz[2]))badOutline.push({m,xyz});
 }
 assert.deepEqual(badOutline,[],"same real world outline must contain the whole first-circuit path");
 assert.equal(lift.permitted("low"),null);
 console.log(JSON.stringify({result:"Read-only measured single lap fits; movement still NOT RUN and no authority",
  metres:c.metres,verticalM:g.verticalTravelM,parkXYZ:c.beginning,returnXYZ:c.ending,fits:c.fits,
  oldLiftStopM:c.liftStopM,registeredOutlineWitnesses:count+1,routeGrant:c.authorization},null,2));
 world.free();
}finally{await vite.close();}
