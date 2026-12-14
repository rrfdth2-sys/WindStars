import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {withBrowser,snap} from "./browser.mjs";
import {pilot} from "./network-controls.mjs";
import {loadForge} from "../tools/forge-loader.mjs";

const sha=(x)=>createHash("sha256").update(x).digest("hex");
const [file,dir,out]=process.argv.slice(2);
assert(file&&dir&&out,"usage: node tests/g07-west-interface-guard.mjs project.json cooked-districts.json output-directory");
const project=JSON.parse(readFileSync(file)), districts=JSON.parse(readFileSync(dir));
const digest=sha(JSON.stringify(districts));
assert.equal(digest,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d","exact B22 cooked input");
const id="windstars-underground-review";
const forge=await loadForge(), compile=forge.compiler();
assert.deepEqual(forge.assertReady(compile(project)),districts);
const candidate=structuredClone(project);
const part=candidate.areas.find(d=>d.id===id).caveStudy.production.find(a=>a.id==="underground-dry-survey");
part.bounds[3]=-79;
part.caveStudy.regional.cuts.push({target:"g07-m01-west-guard",box:[-138,-130,-93,-84],profile:"adit",relief:.5});
let reason=null;
try { forge.assertReady(compile(candidate)); } catch(e){ reason=e.message; }
assert.match(reason,/只能雕绘既有隧道或旧坡道/);
assert.deepEqual(forge.assertReady(compile(project)),districts,"negative must not touch the existing cooked shell");

mkdirSync(out,{recursive:true});
const origin=[-144,-9.7,-91,"L-1"], needle=[-134,-9.7,-91,"L-1"], sentinel="G07 dry west negative control; no production save";
await withBrowser(async(page)=>{
 await page.addInitScript(({id,districts,origin,sentinel})=>{
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id,districts,start:origin,hour:14,weather:0}));
   localStorage.setItem("windstars.save.2",sentinel);
 },{id,districts,origin,sentinel});
 const {go,state}=await pilot(page,{url:"/?studio=2",start:[origin[0],origin[2]]});
 const near=await go(-134,-91,"L-1");
 assert(near.ground&&!near.swimming);
 const westControl=await page.evaluate(()=>{
   let minZ=debug.p.z;
   for(let i=0;i<160;i++){ pilot.drive(1,["KeyW"]); minZ=Math.min(minZ,debug.p.z); }
   pilot.drive(8);
   return {minZ, finish:pilot.state()};
 });
 // In the unmodified west-side geometry, drifting west follows an OLD gallery.
 // This is NOT new connection evidence. Return to the old center before
 // entering the ore-line side clearly inside the measured boundary.
 assert(westControl.minZ < -100 && westControl.finish.xyz[0] < -134,JSON.stringify(westControl));
 await go(-135,-91,"L-1");
 await go(-132.8,-91,"L-1");
 const report=await page.evaluate(({needle,sentinel})=>{
   const {p,phys,waters,world,save,scene,game}=debug, V=p.constructor, n=(s)=>+s.toFixed(5);
   const site=new V(...needle.slice(0,3)), north=new V(0,0,-1), lower=new V(0,-1,0), up=new V(0,1,0);
   const grade=.14592592592592593;
   const samples=[];
   for(const dx of [-2.1,-1.05,0,1.05,2.1])for(const dy of [.25,1.0,1.7,2.25]){
     const start=site.clone().add(new V(dx,dy,0));
     const distance=phys.ray(start,north,8);
     samples.push({dx,dy,distance:n(distance),hit:distance<8});
   }
   const footprint=[];
   for(const z of [-91,-91.7,-92.4,-93.1,-93.8,-94.5,-95.2])for(const dx of [-1.45,0,1.45]){
     const q=new V(site.x+dx,site.y, z), proposedY=site.y+grade*(site.z-z);
     const ray=phys.ray(q.clone().add(new V(0,.62,0)),lower,1.3);
     const baseY=ray<1.3?q.y+.62-ray:null;
     if(baseY!==null)q.y=baseY;
     const head=phys.ray(q.clone().add(new V(0,.085,0)),up,12);
     const loc=world.locate(q,0), restored=world.restore(loc);
     footprint.push({z,dx,baseY:baseY===null?null:n(baseY),proposedY:n(proposedY),
       stand:baseY!==null&&phys.canStand(q),headroom:head===12?null:n(head+.085),
       dry:!waters.sample(q,1),region:loc.region, restoreError:restored?n(restored.distanceTo(q)):null});
   }
   const point=(x)=>{
    const q=new V(x,site.y,site.z), loc=world.locate(q,0), r=world.restore(loc);
    return {x,region:loc.region,layer:loc.layer,stand:phys.canStand(q),restoreError:r?n(r.distanceTo(q)):null};
   };
   const before=pilot.state();
   let extreme=p.z,maxFootY=p.y,climbFrames=0;
   for(let i=0;i<160;i++){
      pilot.drive(1,["KeyW"]);
      extreme=Math.min(extreme,p.z); maxFootY=Math.max(maxFootY,p.y); if(game.climb)climbFrames++;
   }
   pilot.drive(8);
   const blocked=pilot.state();
   save();
   const slot=JSON.parse(sessionStorage.getItem("windstars.save.2"));
   return {samples,footprint,oldBoundary:[point(-134.125),point(-134),point(-133.875)],before,blocked,
      extremeZ:n(extreme),maxFootY:n(maxFootY),climbFrames,stockRock:!!scene.getObjectByName("network/rock")?.userData.regionalShell?.cells,
      slotRegion:slot.position.region,saveUntouched:localStorage.getItem("windstars.save.2")===sentinel};
 },{needle,sentinel});
 assert(report.stockRock&&report.saveUntouched,JSON.stringify(report));
 assert(report.oldBoundary.every(p=>p.stand&&p.restoreError<.02&&p.layer==="L-1"));
 assert.equal(new Set(report.oldBoundary.map(p=>p.region)).size,2);
 assert(report.samples.filter(p=>p.dx===0).every(p=>p.hit&&p.distance>1.2&&p.distance<4.7),JSON.stringify(report.samples));
 assert(report.extremeZ > -94.2 && report.extremeZ < -92.3,JSON.stringify(report));
 assert(report.blocked.layer==="L-1"&&!report.blocked.swimming&&report.climbFrames>0&&report.maxFootY>needle[1]+1,JSON.stringify(report));
 await snap(page,"g07-west-interface-stop");
 const shotSource=resolve("v03-shots/g07-west-interface-stop.png"),shot=join(out,"g07-west-interface-stop.png");
 copyFileSync(shotSource,shot);
 await page.evaluate(()=>{pilot.drive(25,["KeyS"]);pilot.drive(120);});
 const re=await go(-144,-91,"L-1");
 assert(re.ground&&re.aboard===-1&&re.swimFrames===0);
 const last=await state();
 assert.deepEqual(last.layers,["L-1"]);
 const result={mode:"PHYSICAL NEGATIVE CONTROL",districtSha:digest,anchor:needle,forgeReject:reason,
   samples:report.samples,footprint:report.footprint,oldBoundary:report.oldBoundary,
   westOldGalleryControl:westControl,before:report.before,blocked:report.blocked,extremeZ:report.extremeZ,maxFootY:report.maxFootY,climbFrames:report.climbFrames,
   returnState:last,sessionSaveRegion:report.slotRegion,normalSaveUntouched:report.saveUntouched,
   screenshot:{name:"g07-west-interface-stop.png",sha256:sha(readFileSync(shot))},
   newConnection:"HOLD",newGeometryInstalled:false,androidTest:"NOT RUN"};
 writeFileSync(join(out,"negative.json"),JSON.stringify(result,null,2)+"\n");
 console.log(JSON.stringify({result:result.newConnection,forgeReject:reason,actualStop:report.extremeZ,returnFrames:last.frames,oldBoundary:report.oldBoundary}));
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
