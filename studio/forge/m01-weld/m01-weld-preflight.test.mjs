import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {inspectM01StockEvidence,preflightDisposableWeld,stockPins} from "./m01-weld-preflight.mjs";
const [wallFile,bypassFile]=process.argv.slice(2);
const wall=readFileSync(wallFile,"utf8"),bypass=readFileSync(bypassFile,"utf8");
const stock=inspectM01StockEvidence(wall,bypass);
const descriptor=()=>{
 const regions=stock.regions, h="a1".repeat(32), g="b2".repeat(32);
 const b={id:"m01-test-syntax",x0:-137000,x1:-131000,y0:-15000,y1:5000,z0:-88000,z1:-87000};
 const ring=z=>{const points=[[-136000,-9700,z],[-132000,-9700,z],[-132000,-6700,z],[-136000,-6700,z]];
   return {atZ:z,outsideLoop:points,insertLoop:[...points.map(x=>[...x])].reverse()};};
 const anchorsBefore=Array.from({length:4},(_,i)=>({id:"test-not-stock-"+i,xyz:[-134000,-9700,-91000-i]}));
 return {schema:"windstars.lab.b22-shared-geology-weld.1",mode:"read-only-descriptor",scope:"disposable-stock-copy",
  source:{...stockPins,renderGeometry:h,collisionGeometry:g,objectId:"network/geology"},reservation:b,
  preserve:{outsideBefore:h,outsideAfter:h,anchorsBefore,anchorsAfter:structuredClone(anchorsBefore),regionsBefore:[...regions],regionsAfter:[...regions]},
  boundaries:[ring(b.z0),ring(b.z1)],profile:[-88000,-87500,-87000].map(z=>({x:-134000,z,floor:-9700,observedFloor:-9740,roof:-6500,separator:6500}))};
};
test("immutable real stock provenance and angles: without reservation the only outcome is HOLD",()=>{
 assert.equal(stock.owner.triangles,32046);assert.equal(stock.profilePoints,50);
 assert.equal(stock.nonStandable,33);assert.deepEqual(stock.centreNoFloorOrRoof,[-78,-74,-70]);
 assert.equal(stock.comparedBypassSamples,60);assert.equal(stock.compileAllowed,false);
 const d=descriptor();d.reservation=null;d.source.renderGeometry=null;d.source.collisionGeometry=null;
 assert.equal(preflightDisposableWeld(d).reason,"NO_AUTHORED_RESERVATION");
 assert.throws(()=>inspectM01StockEvidence(wall+" ",bypass),/SOURCE_HASH/);
 console.log(JSON.stringify(stock));
});
test("ring parity is cyclic (not same winding) and no syntax fixture can obtain build permission",()=>{
 const a=descriptor(),r=a.boundaries[0].insertLoop;r.push(r.shift());
 assert.deepEqual(preflightDisposableWeld(a),{status:"REVIEW_ONLY",reason:"REQUIRES_INDEPENDENT_HOST_CERTIFICATE",compileAllowed:false,actualWeld:"NOT RUN"});
});
for(const [label,reason,change] of [
 ["reservation beyond authorized footprint","RESERVATION",d=>{d.reservation.z0=-91000;}],
 ["old anchor changed","PRESERVATION",d=>{d.preserve.anchorsAfter[0].xyz[2]++;}],
 ["old region changed","PRESERVATION",d=>{d.preserve.regionsAfter[1]="fake";}],
 ["outside network changed","PRESERVATION",d=>{d.preserve.outsideAfter="d4".repeat(32);}],
 ["same winding","WELD_OPEN_OR_WINDING",d=>{d.boundaries[0].insertLoop.reverse();}],
 ["one-mm crack in seam","WELD_OPEN_OR_WINDING",d=>{d.boundaries[0].insertLoop[1][1]++;}],
 ["crossing self-intersection","EDGE_SELF_INTERSECTION",d=>{const a=d.boundaries[0].outsideLoop;[a[1],a[2]]=[a[2],a[1]];}],
 ["not actually on seam plane","EDGE_BOX",d=>{d.boundaries[0].insertLoop[0][2]++;}],
 ["6499mm residual rock","PROFILE_SEPARATOR_OR_FLOOR",d=>{d.profile[1].separator=6499;}],
 ["51mm floor divergence","PROFILE_SEPARATOR_OR_FLOOR",d=>{d.profile[1].observedFloor=-9751;}],
 ["steep 22.2% grade","PROFILE_GRADE",d=>{d.profile[1].floor=-9589;d.profile[1].observedFloor=-9589;}],
 ["sparsely sampled section","PROFILE_COVERAGE",d=>{d.profile.splice(1,1);}],
])test(label,()=>{const d=descriptor();change(d);assert.throws(()=>preflightDisposableWeld(d),new RegExp("M01_WELD_"+reason));});
