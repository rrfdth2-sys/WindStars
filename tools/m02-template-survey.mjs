// Known reviewed terrain source only. Produce detachable graded docks, dry
// steps, and an unchanged-water/old-bridge pin for each original sample.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createServer} from 'vite';
import {compileFixedRailLane} from '../src/cartography/rail-line.ts';
import {serializeProtectedFootprint as wire} from '../src/cartography/m02-template-protected.ts';

const [field,out]=process.argv.slice(2).map(p=>resolve(p));assert(field&&out,'<verified field districts.json> <new output directory>');
const layout='studio/examples/m02/terrain-reuse-layout.json', receipt='studio/examples/m02/terrain-reuse-results.json';
const sha=b=>createHash('sha256').update(b).digest('hex'), j=p=>JSON.parse(read(p));
const l=j(layout),geo=j(receipt), districts=j(field);assert.equal(sha(read(layout)),geo.sourceSha256);
assert.equal(sha(read(field)),l.inputs.terrain.districtsSha256);
const district=districts.find(x=>x.id==='creekwind');assert(district);
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:'creekwind',start:district.start})};
const server=await createServer({root:resolve('.'),configFile:false,logLevel:'error',appType:'custom',
  server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
  define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const {height,reserved,riverPass}=await server.ssrLoadModule('/src/land.ts');
 const {withinWorld}=await server.ssrLoadModule('/src/cartography/active.ts');
 const {waters}=await server.ssrLoadModule('/src/cartography/water/map.ts');
 const {applySlopeCut}=await server.ssrLoadModule('/studio/forge/m02-terrain-reuse.ts');
 const {applyBenchHeight}=await server.ssrLoadModule('/studio/forge/m02-earthwork.ts');
 const {forgeSurveyedSampleDocks}=await server.ssrLoadModule('/studio/forge/m02-terrain-docks.ts');
 const oldBridge=district.ways.find(x=>x.id==='cw-brook-span');assert(oldBridge&&riverPass);
 // A trait fingerprint for the actual old bridge geometry source and S4
 // columns around both proposed dry abutments; no changes are permitted.
 const protectedPoints=[];
 for(let x=332;x<=357;x+=.5)for(let z=56;z<=84;z+=.5)protectedPoints.push([x,z]);
 const sample=(surface)=>protectedPoints.map(([x,z])=>{
   const w=waters.surface(x,z,3.14);
   return [surface(x,z),w?[w.body?.id??w.id,w.surfaceY,w.bedY,w.depth]:null];
 });
 const old=sample(height),wetted=old.filter(p=>p[1]).length,bridge=sha(wire(oldBridge)),timber=sha(wire(riverPass.deck.points));
 const before=sha(wire(old)); assert(wetted>250);
 mkdirSync(out,{recursive:true});
 for(const draft of l.designs){
  const hill=draft.kind==='SIDE_SLOPE', key=hill?'hillside':'shore-span';
  const lane=compileFixedRailLane('main',draft.edges,draft.maxGrade,draft.minRadiusM,0);
  const ground=hill?applySlopeCut(geo.side.cut,height):height;
  const protect=(x,z)=>!withinWorld(x,z)||reserved(x,z)||!!waters.surface(x,z);
  const stations=forgeSurveyedSampleDocks(lane,[{id:draft.id+'.near',title:hill?'坡上试验站':'南岸试验站',nominalM:3.1,outward:-1},
    {id:draft.id+'.far',title:hill?'坡下试验站':'北岸试验站',nominalM:lane.lengthM-3.1,outward:1}],ground,protect);
  const actual=applyBenchHeight(ground,stations.benches);
  assert.equal(sha(wire(sample(actual))),before,'sample sites altered an old water/bridge footprint');
  const protectedOld={bridge,stableTimberPolyline:timber,hours:3.14,grid:[332,357,56,84,.5],wetSamples:wetted,totalSamples:old.length,waterAndBedSha256:before};
  const args={
    ...stations,map:{schema:'windstars.rail.region.v1',id:draft.id+'.preview',revision:1,world:'windstars',units:'m',north:'-Z',
     runs:[{id:draft.id,layer:'L0',gaugeM:draft.gaugeM,maxGrade:draft.maxGrade,minRadiusM:draft.minRadiusM,edges:draft.edges}],
     stops:stations.construction.stops.map(p=>({id:p.id,title:p.title,sM:p.sM,runId:draft.id})),
     lines:[{id:draft.id,title:hill?'贴坡工坊样段':'双岸跨溪工坊样段',runs:[draft.id]}],
     ports:[],devices:[],links:[],resources:[]},
    schema:'windstars.m02.template.ride.v1',case:key,seamsM:hill?lane.edges.slice(0,-1).map(e=>e.s1):geo.span.span,
    measuredLengthM:lane.lengthM, authored:{layout:sha(read(layout)),geometryEvidence:sha(read(receipt)),source:'fc02e59',terrain:l.inputs.terrain.districtsSha256},
    protectedOld};
  const fname=join(out,key+'.ride.json');write(fname,JSON.stringify(args)+'\n');
  console.log(JSON.stringify({key,rails:lane.lengthM,seams:args.seamsM,oldProtected:protectedOld,benches:stations.benches,
   stops:stations.construction.stops,access:stations.stairways.map(z=>({id:z.id,steps:z.steps.length,entry:z.entry,exit:z.exit})),
   accessWitness:stations.accessWitness,connects:stations.dryGroundLinks}));
 }
}finally{delete globalThis.location;delete globalThis.sessionStorage;await server.close();}
