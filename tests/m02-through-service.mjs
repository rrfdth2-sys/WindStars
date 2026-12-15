// L1 actual surveyed rail bytes + the established arc-length integrator.
// Query is a synthetic traffic gate; production Rapiers and touch are separate.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {createServer} from "vite";
const output=process.argv[2];assert(output,"call with new receipt path");
const root="studio/examples/m02/",old="creekwind-south.route.json",add="village-south-extension.route.json";
const sha=b=>createHash("sha256").update(b).digest("hex");
assert.equal(sha(read(root+old)),"01af9ed62078c029e11bfd8a07ad72c369e1d1c43675b3fe5d9fff90faa91c0f");
assert.equal(sha(read(root+add)),"38688031419c1266e03eb84ab7a70798e562a23efe082bebdae180f27cfdde1e");
const firstRaw=JSON.parse(read(root+old)), secondRaw=JSON.parse(read(root+add));
const first={...firstRaw.map,runs:firstRaw.map.runs.map(r=>({...r,direction:"both"})),
 lines:[{id:firstRaw.map.runs[0].id,title:"东草甸—溪风村",runs:[firstRaw.map.runs[0].id]}],devices:[],resources:[]};
const second=secondRaw.map, originals=JSON.stringify([first,second]);
const vite=await createServer({configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {compileM02ThroughService,createM02NamedStopControl}=await vite.ssrLoadModule("/src/cartography/m02-through-service.ts");
 const {createRailCart}=await vite.ssrLoadModule("/src/cartography/rail-cart.ts");
 const {createHoldDriver}=await vite.ssrLoadModule("/src/cartography/rail-hold.ts");
 const {surveyRailRegion,railPortPin,railBoundarySuccessors}=await vite.ssrLoadModule("/src/cartography/rail-region.ts");
 const service=await compileM02ThroughService([first,second]);
 assert.equal(JSON.stringify([first,second]),originals);
 assert.equal(service.index.regions.length,2);
 assert.deepEqual(service.berths.map(p=>p.id),["m02.east-meadow","m02.creekwind-sw","m02.village-south"]);
 const [home,center,far]=service.berths,joint=service.seams[0];
 assert.equal(center.sM,first.stops[1].sM);assert(Math.abs(joint.railM-72.336035891969)<1e-9);
 assert(joint.link.gapM<1e-8&&joint.link.tangentDot>.99999999);
 assert(Math.abs(service.line.routes.main.lengthM-91.380934379502)<1e-8);
 assert.deepEqual(service.line.routes.main.at(joint.railM).position,[305,20.42,121.15]);
 assert.deepEqual(railBoundarySuccessors(service.index,first.id,first.runs[0].id),[]);
 const gate={indexFingerprint:service.index.fingerprint,indexGeneration:service.index.generation,
   regionReady:id=>id===first.id, permitsBoundary:()=>true};
 assert.deepEqual(railBoundarySuccessors(service.index,first.id,first.runs[0].id,gate),[]);
 const wrong=structuredClone(second);wrong.links[0].from.fingerprint="00".repeat(32);
 await assert.rejects(compileM02ThroughService([first,wrong]),/版本不匹配/);
 const gap=structuredClone(second);
 for(const p of gap.runs[0].edges)for(const xyz of p.points)xyz[1]+=.012;
 const checked=await surveyRailRegion({...gap,links:[]},"world");
 gap.links[0].to=railPortPin(checked.ports.find(p=>p.end==="start"));
 await assert.rejects(compileM02ThroughService([first,gap]),/位置或切向不连续/);

 const results={schema:"windstars.m02.through-service.L1.v1",scope:"actual final surveyed port bytes; synthetic clearance and no game host, Android NOT RUN",
  rails:service.line.routes.main.lengthM,stops:service.berths,join:{sM:joint.railM,gapM:joint.link.gapM,dot:joint.link.tangentDot},
  operations:[],rejected:["no gate","unmounted neighbor","stale first pin","real geometric port gap even with fresh pin"]};
 const run=(block=false)=>{
  const stop=createM02NamedStopControl(service.berths);
  const c=createRailCart(service.line,(a,b)=>{
   const len=Math.abs(b-a);
   if(block&&Math.max(a,b)>joint.railM-1.7&&Math.min(a,b)<joint.railM+.1)
     return {freeM:Math.max(0,Math.min(len,joint.railM-1.7-a)),blockerId:"test.absent-support"};
   return {freeM:len,blockerId:null};
  },{fixedLane:"main",startM:home.sM,scopedStop:()=>stop.bounds().upper,
    localReverse:{minimum:()=>stop.bounds().lower??home.sM,maxMps:1.25},endContinuous:true});
  const d=createHoldDriver(c);
  const move=(sign=0)=>{
   const before=c.view();
   d.apply(stop.desired(before,sign),1/60);c.step(1/60);
   const after=c.view(),arrived=stop.atRest(after);if(arrived)d.park();
   assert(Math.abs(after.s-before.s)<=.052);
   return {...after,arrived:arrived?.id??null};
  };
  const choose=(p,mode="AUTO")=>{const tag=stop.choose(p.id,mode,c.view());assert.notEqual(tag,"REJECTED");d.park();return tag;};
  const expect=(id,sign=0)=>{
   let passes=0,maxNearMid=0,turns=0,prev=0;
   for(let t=0;t<18000;t++){
    const q=move(sign);
    if(Math.abs(q.s-center.sM)<1)maxNearMid=Math.max(maxNearMid,Math.abs(q.v));
    if(iCross(q.prev,q.s,center.sM))passes++;
    if(q.v*prev<0)turns++;
    prev=q.v;if(q.arrived===id)return {id,s:q.s,v:q.v,passes,maxNearMid,turns,ticks:t+1};
   }
   throw Error("No station "+id+" from "+JSON.stringify(c.view()));
  };
  return {stop,c,move,choose,expect};
 };
 const iCross=(a,b,q)=>(a<q&&b>=q)||(a>q&&b<=q);
 const a=run();assert.equal(a.choose(home),"HERE");
 a.choose(center);
 const s=a.expect(center.id);assert(Math.abs(s.s-center.sM)<=.04);results.operations.push(["old stop now a selectable intermediate",s]);
 a.choose(far);results.operations.push(["actual new stop selected",a.expect(far.id)]);
 a.choose(center);const back=a.expect(center.id);assert(Math.abs(back.s-center.sM)<=.04);results.operations.push(["same intermediate from reverse",back]);
 const b=run();b.choose(far);
 const direct=b.expect(far.id);assert(direct.passes===1&&direct.maxNearMid>1.0);
 results.operations.push(["skip unselected old intermediate",direct]);
 const c=run();c.choose(center,"MANUAL");
 for(let j=0;j<20;j++)c.move();assert.equal(c.c.view().s,home.sM);
 results.operations.push(["manual selected stop needs held drive",c.expect(center.id,1)]);
 const d=run();d.choose(far);
 for(let j=0;j<180;j++)d.move();
 assert(d.c.view().v>0);const at=d.c.view().s;
 d.choose(home);assert.equal(d.stop.view().phase,"settle");
 assert.equal(d.stop.bounds().upper,far.sM);
 assert.equal(d.stop.choose("absent","AUTO",d.c.view()),"REJECTED");assert.equal(d.stop.view().station.id,home.id);
 const renewed=d.expect(home.id);
 assert(Math.abs(renewed.s-home.sM)<=.04&&at>home.sM&&renewed.turns===0);
 results.operations.push(["moving retarget brakes to rest before reverse",renewed]);
 const e=run(true);e.choose(far);let blocked=null;
 for(let j=0;j<10000;j++){
  const w=e.move();
  if(w.v===0&&w.blockedBy){blocked=w;break;}
 }
 assert(blocked&&blocked.s<joint.railM-1.7);for(let j=0;j<120;j++)assert.equal(e.move().s,blocked.s);
 results.operations.push(["simulated unavailable seam never crossed",blocked.s]);
 results.result="PASS gated service L1 only; actual Rapier and touch NOT RUN here";
 write(output,JSON.stringify(results,null,2)+"\n");console.log(JSON.stringify(results));
}finally{await vite.close();}
