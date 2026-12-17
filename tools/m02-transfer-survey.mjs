import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as bytes} from "node:fs";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import * as T from "three";
const [field]=process.argv.slice(2);
const files={recipe:"studio/examples/m02/ridge-transfer.candidate.json", donor:"studio/examples/m02/ridge-tide-link.candidate.json",
 stock:"studio/examples/m02/silver-ridge.route.json", proof:"checks/m02/ridge-tide-link.connected.json",
 source:"studio/forge/m02-transfer-site.ts", verifier:"tools/m02-transfer-survey.mjs"};
const json=p=>JSON.parse(bytes(p)),sha=p=>createHash("sha256").update(bytes(p)).digest("hex"),h=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const r=json(files.recipe),pair=json(files.donor),stock=json(files.stock),proof=json(files.proof);
assert.equal(sha(field),r.source.terrain,"unrecognised field bytes");
assert.equal(proof.src.terrain,r.source.terrain);
assert.deepEqual(pair.contacts,proof.contacts);
assert.equal(pair.contacts.upperPort.portId,stock.map.ports[0].id);
const topology=h({site:sha(files.recipe),donor:sha(files.donor),field:sha(field)});
const districts=json(field),creek=districts.find(d=>d.id==="creekwind");
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:creek.id,start:creek.start})};
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,mode:"development",logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
const siteSupportMax=p=>p.wallTarget.maxSupportRiseM;
const V=a=>new T.Vector3(...a), A=v=>v.toArray();
const q=v=>+v.toFixed(6),N=p=>p.map(q);
try{
 const mod=p=>vite.ssrLoadModule(p);
 const {buildTransferSite}=await mod("/studio/forge/m02-transfer-site.ts");
 const {compileFixedRailLane}=await mod("/src/cartography/rail-line.ts");
 const {offset}=await mod("/studio/forge/m02-earthwork.ts");
 const {height,path,reserved}=await mod("/src/land.ts");
 const {cellAt,cablePlaza}=await mod("/src/cartography/cells.ts");
 const {withinWorld}=await mod("/src/cartography/active.ts");
 const {waters}=await mod("/src/cartography/water/map.ts");
 const {surveyRailRegion}=await mod("/src/cartography/rail-region.ts");
 const donor=pair.map.runs.find(d=>d.id===r.source.mineLead);
 const plan=buildTransferSite(r,donor,topology), index=await surveyRailRegion(plan.map,"world");
 assert.equal(index.stopAnchors.length,1);
 assert.equal(index.stopAnchors[0].title,r.title);
 assert.equal(plan.map.links.length,0);
 assert(Math.abs(plan.deck.deckY-plan.deck.rail.position[1]-.766)<1e-8);
 assert.throws(()=>buildTransferSite({...r,platform:{...r.platform,runM:9}},donor,topology));
 assert.throws(()=>buildTransferSite({...r,storage:{...r.storage,passenger:{...r.storage.passenger,straightM:9}}},donor,topology));
 assert.throws(()=>buildTransferSite({...r,storage:{...r.storage,passenger:{...r.storage.passenger,radiusM:6}}},donor,topology));
 assert.throws(()=>buildTransferSite({...r,takeoffM:2},donor,topology));
 assert.throws(()=>buildTransferSite(r,{...donor,gaugeM:1.435},topology));
 const measured=[];
 for(const [id,o] of Object.entries(plan.lanes)){
    const v=id==="lead"||id==="mineStore"?r.vehicles.mine:r.vehicles.passenger;
    const m=o.lane.lengthM,n=Math.ceil(m/.25),line=[];
    for(let i=0;i<=n;i++)line.push(o.lane.at(i/n*m));
    const minG={clean:0,oldSideMarginM:Infinity,maxCutM:0,maxFillM:0,deepRoofM:Infinity,sections:line.map(p=>N(p.position))};
    for(const [j,pr] of line.entries())for(const side of [-1.53,-v.halfWidthM,0,v.halfWidthM,1.53]){
      const p=offset(pr.position,pr.tangent,0,side);
      assert(withinWorld(p[0],p[2])&&!waters.surface(p[0],p[2],10.35)&&!reserved(p[0],p[2],.15)&&
         !cablePlaza(p[0],p[2],.25)&&path(p[0],p[2])>3.2,"wet or protected "+id+" "+j);
      const H=height(p[0],p[2]),room=cellAt(p[0],p[2]); 
      if(room){
        assert(!room.open&&!room.shaft&&!room.exit);
        if(typeof room.ceiling==="function")minG.deepRoofM=Math.min(minG.deepRoofM,p[1]-room.ceiling(p[0],p[2]));
      }
      minG.maxCutM=Math.max(minG.maxCutM,H-p[1]);
      minG.maxFillM=Math.max(minG.maxFillM,p[1]-H);
      minG.clean++;
    }
    // Station throat is feathered around generous public clearance. At the outer
    // elevated approach, the requested cross-section margin includes ground
    // outside the wider true piers; actual structural span is independently
    // admitted from all attached foundations, not from the rough envelope.
    assert(minG.maxCutM<1.8&&minG.maxFillM<(id==="surface"?siteSupportMax(plan)+.12:3.40),"earthwork budget "+id+" "+minG.maxFillM);
    measured.push({id,lengthM:q(m),...minG});
 }
 const deck={floatGapM:0,cutM:0,samples:0};
 for(let a=-plan.deck.lengthM/2;a<=plan.deck.lengthM/2+.005;a+=.20)for(let b=-plan.deck.widthM/2;b<=plan.deck.widthM/2+.005;b+=.20){
   const p=offset(plan.deck.center,plan.deck.rail.tangent,a,b);assert(withinWorld(p[0],p[2])&&!waters.surface(p[0],p[2],10.35)
    &&!reserved(p[0],p[2],.15)&&!cablePlaza(p[0],p[2],.25)&&path(p[0],p[2])>3.2,"protected platform");
   const H=height(p[0],p[2]);
   deck.floatGapM=Math.max(deck.floatGapM,p[1]-H);deck.cutM=Math.max(deck.cutM,H-p[1]);deck.samples++;
 }
 assert(deck.cutM<.35&&deck.floatGapM<=1.5,"platform foundation");
 const old=[compileFixedRailLane("main",donor.edges,.16,6,0),compileFixedRailLane("main",stock.map.runs[0].edges,.16,6,0)];
 const orig=stock.construction.stops[0];
 assert.equal(orig.id,r.source.originalStop);assert.equal(orig.platform.lengthM,5.9);
 const originalPlatform={id:orig.id,center:N(orig.platform.center),railLengthM:orig.platform.lengthM};
 const broad=[];
 for(const [i,l] of old.entries())for(let s=.12;s<l.lengthM;s+=.25)broad.push({i,s,pose:l.at(s)});
 const separated={tests:0,minPlanarM:Infinity,minGapAfterConsistM:Infinity};
 for(const [tag,l] of Object.entries(plan.lanes))for(let s=.25;s<l.lane.lengthM;s+=.25){
   const p=l.lane.at(s).position,v=tag==="lead"||tag==="mineStore"?r.vehicles.mine:r.vehicles.passenger;
   for(const o of broad){
      if(tag==="lead"&&s<10.2&&o.i===0&&Math.abs(o.s-r.takeoffM)<8.5)continue;
      if(Math.abs(o.pose.position[1]-p[1])>=3.3)continue;
      const dist=Math.hypot(o.pose.position[0]-p[0],o.pose.position[2]-p[2]),clear=dist-(v.halfWidthM+1.45);
      separated.minPlanarM=Math.min(separated.minPlanarM,dist);
      separated.minGapAfterConsistM=Math.min(separated.minGapAfterConsistM,clear);
      separated.tests++;
      assert(clear>.07,"installed stock side profile "+tag+" "+s.toFixed(2)+" "+o.i+" "+o.s.toFixed(2)+" gap "+clear.toFixed(3));
   }
 }
 console.log(JSON.stringify({schema:"windstars.forge.transfer-site-survey.v1",scope:"surveyed fixed geometry; not mounted on formal map",
   sources:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[k,sha(p)])),field:sha(field),ref:r.source.ref,topology},
   gaugeM:1.06,originalPlatform,toe:{sM:r.takeoffM,position:N(plan.toe.position),tangent:N(plan.toe.tangent)},
   shaft:pair.plan.id,shaftDeckM:pair.plan.deckLengthM,shaftRiseM:pair.plan.riseM,
   berth:plan.contract,station:{id:index.stopAnchors[0].id,center:N(plan.deck.center),deckY:q(plan.deck.deckY),trackY:q(plan.deck.rail.position[1]),
   A:N(plan.junctions.west.position),B:N(plan.junctions.east.position),lengthM:plan.deck.lengthM,samples:deck},measured,separated,
   mountedInterlock:"NOT RUN",realGame:"NOT RUN",Android:"NOT RUN"},null,2));
}finally{await vite.close();}
