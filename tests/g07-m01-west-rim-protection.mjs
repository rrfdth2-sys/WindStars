import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const [provenance,reservation="checks/g07-west/west-apron-reservation.json"]=process.argv.slice(2);
assert(provenance,"usage: node tests/g07-m01-west-rim-protection.mjs exact-rim-provenance.json [reservation.json]");
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const witness=read(provenance).witness;
const cap=read(reservation), source=p=>readFileSync(p,"utf8");
const face=witness.agreeingFaces.find(f=>f.triangleOrdinal===461);
assert.equal(witness.regeneration.sameOrderedSourceArrays,true);
assert.equal(witness.regeneration.sameMineXTransform,true);
assert.deepEqual(witness.lineage.colliderTranslation,[-144,0,0]);
assert.deepEqual(face.generatorPanel,{part:"trim-side",span:[74,79],localXSign:1});
const cave=source("src/world/caverns.ts"), spring=source("src/world/spring.ts"), geology=source("src/cartography/geology.ts");
assert(cave.includes("if (a === 79) streamBed(panel)")&&cave.includes("Keep the ENTIRE original lower panel"));
assert(cave.includes("edge(b,k+walkingBand)")&&cave.includes("phys.shell(pos, idx, mineX)"));
assert(spring.includes("Replace only the gallery's floor panel"));
const band=Number(geology.match(/export const walkingBand = ([0-9.]+);/)[1]);assert.equal(band,2.23);
const r=n=>+n.toFixed(6);
const a=74,b=79,w=3,v=10;
const plane=(d)=>[-144+w+(v-w)*(d-a)/(b-a),-d];
const points=[plane(a),plane(b)], len=Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1]);
const tangent=(points[1][1]-points[0][1])/len;
const measuredZ=witness.hitPoint[2],width=6.1, y=-9.7,h=3;
const ends=[measuredZ+tangent*width/2,measuredZ-tangent*width/2].map(z=>-z).sort((a,b)=>a-b);
assert(ends[0]>a&&ends[1]<b);
assert.equal(r(face.maxHeightM-face.minHeightM),band);
assert.equal(cap.separator6p5,"HOLD_UNPAIRED");
const result={mode:"same generated mesh limits, ownership positive, pair absent",
 source:"5a586d302bd9edaac7ea6c42bca6decbed990199",
 widthWithToleranceM:width,apertureXZWithinOneSpan:ends.map(r),
 span:[a,b],planSpanLengthM:r(len),nearStartKnotMarginM:r((ends[0]-a)*len/(b-a)),
 openingDesiredY:[y,r(y+h)],unchangedStockLowerWallY:[y,r(y+band)],
 openingHeightStillBlockedWithCurrentUpperOnlyTrimM:band,openingHeightAboveProtectedLowerPanelM:r(h-band),
 creekSeparateLayerPocket:false,
 creekReason:"same generated mine shell, streamBed floor replacement begins at depth 79; its 2D buffer does not represent an opposing solid thickness",
 knownCreekPlanBufferM:cap.protectedCreek.planEdgeLowerBoundM,
 exactCutOwnership:"old east panel known; no reconstructed outboard gallery solid/candidate seam, no bounded two-sided source split",
 actualRockPairAcrossExterior:"NOT RUN",
 nativeStableNewPocketRestore:"NOT RUN",actualCut:"NOT RUN",result:"HOLD",changedProduction:false};
console.log(JSON.stringify(result,null,2));
