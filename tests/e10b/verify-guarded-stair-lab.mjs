// Dev-only mechanical admission verifier; never imported by Studio/runtime.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';

const base=new URL('../../',import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
const path='checks/e10b/bridging/grounded-fit-support-proof-eda1f54.json.gz';
const asset={"id":"facadegaikan:bridging:bridging-stairs","geometrySha256":"4836af82da36b0c9e1b15f4ecbe2c62759e6102da7973106af8dade440099d09","glbSha256":"e99f780b97992a388c79cedea7ab0371dfa47fa3cb7b71a489bf324f50940a08","triangles":320};
const evidence={"sourceCommit":"eda1f547282c34630c4e70d57dda9d4488acae83","rawSha256":"d22545407983f8a14f2137723c88acd2d1ba3570906f4fdbe1b26d937c6d45cc","path":"checks/e10b/bridging/grounded-fit-support-proof-eda1f54.json.gz"};
const roles={"steps":"original-indexed-stair-triangle-mesh","approaches":"visible-fixed-structural-support","footings":"visible-fixed-measured-embed","guard":"visible-solid-no-auto-climb-per-collider","controller":"unchanged"};
const limits={"maxApproachGrade":0.21,"minApproachGrade":0.02,"minBearingClearanceM":0.006,"maxBearingClearanceM":0.72,"terrainMinY":3.5,"terrainConcordanceM":0.095,"maxOuterShoulderDeltaM":0.25,"maxShoulderCrossfallM":0.125,"nominalFootingEmbedM":0.06,"maxPositiveSeatErrorM":0.035,"widthM":2.6,"coverOverlapM":0.012,"negativeGapM":0.3,"minNegativeMissingSamplesPerLine":15,"maxCenterOffsetM":0.62,"minDiagonalPressureFrames":12,"guideSections":6,"guideThicknessM":0.12,"footingSections":24,"steps":[0.26,0.52,0.78],"laneOffsets":[0,-0.62,0.62,-0.82,0.82],"expectedSampledSeamLines":10,"expectedSamplesPerLine":41,"expectedStraightRuns":10,"expectedDiagonalRuns":4};
const unsupportedEdge={"unguardedCandidate":false,"unmarkedAutoClimbGuide":false,"verifiedPath":"complete-measured-composite-only","highSideNegative":"structural-gap-and-world-void","lowSideNegative":"structural-gap-supported-by-existing-soil"};
const range=a=>[Math.min(...a),Math.max(...a)];
const close=(a,b,t=1e-8)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=t;
const pin=(o,k,v)=>assert.deepEqual(o[k],v,k);
const requireMap=(actual,expected,label)=>assert.deepEqual(actual,expected,label);
const small=(a,b)=>Number.isFinite(a)&&a<=b+1e-8;

function verify(manifest,gzip,approval,artifact){
 const raw=gunzipSync(gzip,{maxOutputLength:1024*1024});
 assert.equal(sha(raw),evidence.rawSha256,'immutable Chromium receipt');
 const r=JSON.parse(raw),t=r.terrain;
 assert.equal(r.glbSha,asset.glbSha256);
 if(artifact)assert.equal(sha(artifact),asset.glbSha256,'GLB bytes');
 assert.equal(approval.schema,'windstars.e10b.approved.1','production registry schema');
 assert(Array.isArray(approval.rows),'production registry rows');
 assert(!approval.rows.some(row=>row.id===asset.id||row.id===manifest.id),'lab resource must not exist in production registry');
 for(const flag of ['guarded','roleNoAutoClimb','terrainFixture','vectorFixture','context'])pin(r,flag,true);
 requireMap(r.checks,{drawing:true,supportedSeams:true,gapNegative:true,highSideVoid:true,playableLanes:true,guideShape:true,measuredTerrain:true},'raw fixture gates');
 for(const [key,value] of [['gapNegativeMeters',limits.negativeGapM],['joinedOverlapMeters',limits.coverOverlapM],['width',limits.widthM],['laneOffsets',limits.laneOffsets]])pin(r,key,value);
 assert(t.status==='FIT'&&t.x===r.origin.x&&t.z===r.origin.z&&t.datum===r.origin.y);
 assert(close(t.yaw,-Math.PI),'evidence must be the south-uphill fixture');
 assert(close(t.outer,t.run+2.65));
 const grade=[(t.northEdge-t.datum-.78)/t.run,(t.datum-t.southEdge)/t.run];
 assert(grade.every((g,i)=>close(g,t.grade[i])&&g>=limits.minApproachGrade&&g<=limits.maxApproachGrade));
 assert(t.samples.length===161&&t.samples.every(q=>Number.isFinite(q.height)&&q.height>=limits.terrainMinY&&close(q.deck-q.height,q.gap)));
 const interior=t.samples.filter(q=>Math.abs(q.dz)<=t.outer);
 assert(interior.every(q=>q.gap>=limits.minBearingClearanceM-1e-9&&small(q.gap,limits.maxBearingClearanceM)),'original footprint clearance');
 const edge=t.samples.filter(q=>Math.abs(q.dz)===t.outer);
 assert(edge.length===14&&edge.every(q=>small(q.gap,limits.maxShoulderCrossfallM)),'shoulder crossfall');
 assert(t.samples.filter(q=>Math.abs(q.dz)>t.outer).every(q=>small(Math.abs(q.height-(q.dz<0?t.northEdge:t.southEdge)),limits.maxOuterShoulderDeltaM)),'outer separation');
 assert(t.physicalProbes.some(q=>q.seed.x===t.x&&q.seed.z===t.z&&q.missing===0&&small(q.peakError,limits.terrainConcordanceM)&&!q.denied.length),'actual terrain rays agree');
 assert(r.footings.length===limits.footingSections);
 for(const f of r.footings){
  assert.equal(f.corners.length,4);
  for(const c of f.corners){
   const s=t.samples.find(q=>q.dx===c.dx&&q.dz===c.dz);
   assert(s&&close(s.height,c.ground)&&close(s.deck-.12,c.soffit),'measured footing soffit/soil datum');
  }
  assert(close(f.maxVisibleFill,Math.max(...f.corners.map(c=>c.soffit-c.ground))),'footing fill');
 }
 assert(r.guideSections.length===limits.guideSections&&r.guideSections.every(q=>q.thickness===limits.guideThicknessM));
 assert.equal(r.meshSurvey.meshHit,165);assert.equal(r.meshSurvey.exceeded,0);assert.equal(r.meshSurvey.tris,asset.triangles);
 function fixedLines(rows){
  assert.equal(rows.length,limits.expectedSampledSeamLines);
  const keys=rows.map(q=>q.offset+':'+q.side);
  assert.equal(new Set(keys).size,10);
  for(const lane of limits.laneOffsets)for(const side of [-1,1])assert(keys.includes(lane+':'+side));
  assert(rows.every(q=>q.samples.length===limits.expectedSamplesPerLine&&q.samples.every((v,i)=>v.step===i-20)));
 }
 fixedLines(r.joined);fixedLines(r.negative);
 assert(r.joined.every(q=>q.samples.every(s=>s.seatSupports&&s.physicalSupports)&&q.unsupported===0&&q.structuralUnsupported===0),'structural AND physical seat');
 for(const q of r.negative){
  const absent=q.samples.filter(s=>!s.seatSupports).length;
  const worldVoid=q.samples.filter(s=>!s.physicalSupports).length;
  const soilBridge=q.samples.filter(s=>!s.seatSupports&&s.physicalSupports&&s.soilSupports).length;
  assert(absent>=limits.minNegativeMissingSamplesPerLine&&absent===q.structuralUnsupported&&worldVoid===q.unsupported&&soilBridge===q.soilBridgedStructuralGap,'separate structures from earth');
  if(q.side<0)assert(worldVoid>=limits.minNegativeMissingSamplesPerLine,'upper actual void');
  else assert(worldVoid===0&&soilBridge>=limits.minNegativeMissingSamplesPerLine,'lower seat broken and supported by soil');
 }
 const walk=r.traversals;assert(walk.length===14);
 assert.equal(walk.reduce((n,w)=>n+w.frames,0),2224);
 assert.equal(walk.filter(w=>w.diagonal).length,limits.expectedDiagonalRuns);
 assert.equal(walk.filter(w=>!w.diagonal).length,limits.expectedStraightRuns);
 for(const w of walk){
  assert(w.started&&w.reached&&w.landed&&w.endOnGround&&w.airFrames===0&&w.climbFrames===0&&w.maxStairOffset<limits.maxCenterOffsetM);
  assert.deepEqual(w.treads,limits.steps);
  if(w.diagonal)assert(w.diagonalFrames>=limits.minDiagonalPressureFrames);
  for(const a of [w.startTerrainContact,w.endTerrainContact])
   assert(a.contact&&Number.isFinite(a.natural)&&small(Math.abs(a.actual-a.natural),limits.maxPositiveSeatErrorM)&&Math.abs(a.natural-.25)<.20);
 }
 const expected={schema:'windstars.dev.lab.stair-fit.1',id:'lab:bridging:guarded-stair-meadow-south-v1',admission:'vetted-lab-candidate',
  scope:'isolated-development-only',productionImport:false,asset,evidence,
  transform:{x:r.origin.x,y:r.origin.y,z:r.origin.z,yawRadians:t.yaw,bearing:'south-uphill',layer:'L0'},
  foundation:{profile:'surveyed-draped-solid',terrainSamples:t.samples.length,footingSections:r.footings.length,approachM:t.run,outerM:t.outer,
   widthM:r.width,riseM:.78,grade:t.grade,naturalHeightRangeM:range(t.samples.map(q=>q.height)),
   measuredBearingClearanceM:range(interior.map(q=>q.gap)),maxVisibleFillM:Math.max(...r.footings.map(f=>f.maxVisibleFill)),
   underlay:'measured-ground-with-embedded-masonry',earthCut:false},roles,limits,unsupportedEdge};
 requireMap(manifest,expected,'manifest differs from evidence-bound dev contract');
 return {site:manifest.transform,physicalLanes:walk.length,physicsFrames:2224,structuralSeverCount:r.negative.length,verifiedGlbBytes:!!artifact,
  scope:manifest.scope,productionImport:false};
}

function test(manifest,gzip,approval,artifact){
 const result=verify(manifest,gzip,approval,artifact);
 const mutations=[
  ['hash',m=>m.asset.glbSha256='0'.repeat(64)],
  ['bearing',m=>{m.transform.bearing='north-uphill';m.transform.yawRadians=0}],
  ['grade',m=>m.foundation.grade[0]=.22],
  ['underlay',m=>m.foundation.underlay='invisible-or-soil-only'],
  ['negative threshold',m=>m.limits.minNegativeMissingSamplesPerLine=1],
  ['clearance threshold',m=>m.limits.minBearingClearanceM=0],
  ['production scope',m=>{m.scope='production';m.productionImport=true}],
  ['unsupported edge masquerade',m=>m.unsupportedEdge.unguardedCandidate=true]
 ];
 for(const [label,mutate] of mutations){const m=structuredClone(manifest);mutate(m);assert.throws(()=>verify(m,gzip,approval,artifact),undefined,label);}
 const registered=structuredClone(approval);registered.rows.push({id:asset.id});
 assert.throws(()=>verify(manifest,gzip,registered,artifact),/must not exist/);
 const outOfChain=Buffer.from(gzip);outOfChain[outOfChain.length-1]^=0xff;
 assert.throws(()=>verify(manifest,outOfChain,approval,artifact),'receipt drift');
 return {...result,mutationCases:mutations.length+2};
}

const argv=process.argv.slice(2);
if(argv.length&&!(argv.length===2&&argv[0]==='--asset'))throw Error('Only the isolated verifier and optional --asset <GLB> are supported.');
const manifest=JSON.parse(readFileSync(new URL('checks/e10b/bridging/lab-guarded-stair-meadow-south-v1.json',base)));
const gzip=readFileSync(new URL(path,base));
const approval=JSON.parse(readFileSync(new URL('src/resources/e10b-approved.json',base)));
console.log(JSON.stringify(test(manifest,gzip,approval,argv.length?readFileSync(argv[1]):null)));
