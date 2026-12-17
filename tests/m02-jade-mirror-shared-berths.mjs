// L1 actual registered stations and V01-D projections, not a movement authority.
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const file=n=>"studio/examples/m02/"+n+".json",J=n=>JSON.parse(read(file(n)));
const plan=J("jade-mirror-intertie.candidate"),ring=read(process.argv[2]);
assert.equal(createHash("sha256").update(ring).digest("hex"),plan.sources.ring);
const app=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},
 appType:"custom",logLevel:"error",optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const load=n=>app.ssrLoadModule("/src/cartography/"+n+".ts");
 const {compileIntertieAlignment}=await app.ssrLoadModule("/studio/forge/m02-intertie-alignment.ts");
 const {compileM02ThroughService}=await load("m02-through-service");
 const {composeRailServiceAtlas,shareRegisteredBerths}=await load("rail-service-atlas");
 const {surveyRailRegion}=await load("rail-region"),{projectRailAtlas,railAtlasStops}=await load("rail-atlas");
 const lake=J("mirror-lake.route").map,north=J("north-ring.route").map,silver=J("silver-foothills.route").map;
 const trunk=await compileM02ThroughService([lake,north,silver],[silver.id,north.id,lake.id]);
 const shown=composeRailServiceAtlas(trunk.index,trunk.order).atlas;
 const j=J("jade-west-return.geometry"),w=j.map;
 const west={...w,runs:[{...w.runs[0],edges:w.runs[0].edges.slice().reverse().map(e=>({...e,points:e.points.slice().reverse()}))}],
   stops:w.stops.map(q=>({...q,sM:j.measurements.lengthM-q.sM})),
   ports:w.ports.map(p=>({...p,end:p.end==="start"?"end":"start"})),
   lines:[{id:"m02.jade-west-return.line",title:"栖月西岸接续",runs:[w.runs[0].id]}],devices:[],resources:[]};
 const anchor=await surveyRailRegion(west,"world");
 const route=compileIntertieAlignment(plan,lake,west,JSON.parse(ring).sections.map(run=>({owner:run.id,run})),plan.end.sectionId);
 const guest=await surveyRailRegion(route.spec,"world");
 assert.equal(guest.fingerprint,"350006c2ccf52e8cda2016ddd7a9a9149b205560fdeed1d25d53aebade3212c2");
 const donors=[...trunk.index.regions,anchor];
 const canonical=[...shown.stops,...anchor.atlas.stops];
 const saveIds=canonical.map(s=>s.id);
 const shared=shareRegisteredBerths(guest,donors,[shown]),views=[shown,shared.atlas];
 assert.deepEqual(views.flatMap(a=>railAtlasStops(a,"world")),canonical);
 assert.deepEqual(views.flatMap(a=>railAtlasStops(a,"preview")),[]);
 assert.equal(new Set(saveIds).size,5);
 assert.equal(shared.atlas.runs,guest.atlas.runs);
 assert.equal(shared.ownership.berths[0].services.length,2);
 assert.equal(shared.ownership.berths[1].services.length,1);
 assert(shared.ownership.berths.every(b=>!b.transferGranted));
 const samples=[];
 for(const circle of [false,true]){
   for(const layer of ["L0","L-1"]){
     const view={layer,scope:"world",circle,w:circle?280:510,h:circle?280:510,
        project:(x,z)=>[.6*(x-50),.6*(z-70)]};
     const result=views.flatMap(a=>projectRailAtlas(a,view).stops);
     assert.deepEqual(result.map(q=>q.id),layer==="L0"?saveIds:[]);
     samples.push({layer,circle,count:result.length});
   }
 }
 const wrong=(patch)=>({...guest,stopAnchors:guest.stopAnchors.map((p,i)=>i?p:{...p,...patch})});
 const negatives=[];
 for(const [cause,f] of [
   ["missing source",()=>shareRegisteredBerths(guest,[anchor],[shown])],
   ["ambiguous source",()=>shareRegisteredBerths(guest,donors.concat(anchor),[shown])],
   ["coincident but different ID",()=>shareRegisteredBerths(wrong({id:"m02.other"}),donors,[shown])],
   ["wrong level",()=>shareRegisteredBerths(wrong({layer:"L-1"}),donors,[shown])],
   ["wrong name",()=>shareRegisteredBerths(wrong({title:"another stop"}),donors,[shown])],
   ["vertical drift",()=>shareRegisteredBerths(wrong({position:guest.stopAnchors[0].position.map((x,i)=>x+(i===1?.002:0))}),donors,[shown])],
   ["duplicate publication",()=>shareRegisteredBerths(guest,donors,[shown,shown])],
   ["stale chart",()=>shareRegisteredBerths(guest,donors,[{...shown,stops:shown.stops.map(m=>({...m,x:m.x+.1}))}])],
 ]){
   assert.throws(f,/原站|原线|共站/);negatives.push(cause);
 }
 console.log(JSON.stringify({scope:"L1 source identities, projection only",owner:guest.fingerprint,saveIds,ownership:shared.ownership,samples,
    duplicateGuestMarkers:0,newStations:0,negatives,actualMapTouch:"NOT RUN",android:"NOT RUN"},null,2));
}finally{await app.close()}
