import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
import {pilot} from "./network-controls.mjs";

const [cooked,output]=process.argv.slice(2);
assert(cooked&&output,"usage: node tests/g07-m01-west-normal-apron-probe.mjs exact-districts.json receipt.json");
const design=JSON.parse(readFileSync("checks/g07-west/west-apron-gate.json","utf8")).proposal;
const districts=JSON.parse(readFileSync(cooked,"utf8"));
const districtSha=createHash("sha256").update(JSON.stringify(districts)).digest("hex");
assert.equal(districtSha,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d");
const start=[-134,-9.7,-91,"L-1"];
const rows=design.apronRowsInwardM.map(d=>({section:"old-wall-normal-apron",stationZ:d,
 centerX:design.outerWallXZ[0]+d*design.inward[0],z:design.outerWallXZ[1]+d*design.inward[1],
 nx:design.tangent[0],nz:design.tangent[1],fx:-design.inward[0],fz:-design.inward[1],y:design.floorDatumM,
 offsets:design.crossOffsetsM}));

await withBrowser(async page=>{
  await page.addInitScript(({districts,start})=>sessionStorage.setItem("windstars.studio.trial.2",
    JSON.stringify({id:"windstars-underground-review",districts,start,hour:14,weather:0})),{districts,start});
  await pilot(page,{url:"/?studio=2",start:[start[0],start[2]]});
  const report=await page.evaluate(async rows=>{
    const R=(await import("/tests/g07-m01-rapier-ref.fixture.ts")).default;
    const {phys,world,waters,p,scene}=debug,V=p.constructor,r=v=>+v.toFixed(5);
    function ray(q,d,max){
      const hit=phys.world.castRayAndGetNormal(new R.Ray(q,new V(...d)),max,true,undefined,undefined,phys.capsule);
      if(!hit)return null;
      return {m:r(hit.timeOfImpact),normal:[hit.normal.x,hit.normal.y,hit.normal.z].map(r),shape:hit.collider.shape.type};
    }
    const before=pilot.state(), samples=[];
    for(const row of rows)for(const offset of row.offsets){
      const x=row.centerX+row.nx*offset,z=row.z+row.nz*offset,y=row.y;
      const q=new V(x,y,z), down=ray(q.clone().add(new V(0,.12,0)),[0,-1,0],4.12);
      const floor=down&&down.m>0.001&&down.normal[1]>.5?r(y+.12-down.m):null;
      const roof=ray(q.clone().add(new V(0,.08,0)),[0,1,0],12);
      const walls=[];
      for(const h of [.35,1,1.7,2.6])for(const side of [-1,1])
        walls.push({h,side,hit:ray(q.clone().add(new V(0,h,0)),[side*row.nx,0,side*row.nz],3.25)});
      const standAtFloor=floor!==null&&phys.canStand(new V(x,floor,z));
      const floorPoint=floor!==null?new V(x,floor,z):null;
      const floorLocation=floorPoint?world.locate(floorPoint,0):null, restored=floorLocation?world.restore(floorLocation):null;
      const floorRegion=floorLocation?.region??null;
      const wallNormal=[];
      for(const h of [.35,1.7,2.6,2.99]){
        const hit=ray(q.clone().add(new V(0,h,0)),[row.fx,0,row.fz],4);
        wallNormal.push({h,hit,remainingToDatum:hit?r(hit.m-row.stationZ):null});
      }
      samples.push({wallNormal,section:row.section,stationZ:row.stationZ,offset,x:r(x),z:r(z),intendedY:r(y),down,floor,
        floorDelta:floor!==null?r(floor-y):null,roof,headroomFromDesign:roof?r(roof.m+.08):null,walls,
        standAtDesign:phys.canStand(q),standAtFloor,designRegion:world.locate(q,0).region,floorRegion,
        floorRestoreErrorM:restored?r(restored.distanceTo(floorPoint)):null,
        waterAtFloor:floorPoint?!!waters.sample(floorPoint,1):null,
        waterAtDesign:!!waters.sample(q,1)});
    }
    return {before,after:pilot.state(),samples,stock:!!scene.getObjectByName("network/rock")?.userData.regionalShell?.cells,
      normalStoreKeys:localStorage.length};
  },rows);
  assert(report.stock&&report.normalStoreKeys===0);
  assert.deepEqual(report.before,report.after,"probes must not move or simulate the character");
  assert.equal(report.samples.length,45);
  assert.equal(new Set(report.samples.map(q=>q.section)).size,1);
  const rowsByDatum=Object.groupBy(report.samples,q=>q.stationZ);
  const rowsSummary=Object.entries(rowsByDatum).map(([station,points])=>({inwardM:Number(station),
    observedFloorSites:points.filter(q=>q.standAtFloor&&q.floorDelta!==null&&Math.abs(q.floorDelta)<=.05).length,
    restoreSites:points.filter(q=>q.floorRegion==="windstars.base.selenite"&&q.floorRestoreErrorM!==null&&q.floorRestoreErrorM<=.01).length,
    fullHeightSites:points.filter(q=>q.headroomFromDesign!==null&&q.headroomFromDesign>=3).length,
    drySupportedSites:points.filter(q=>q.standAtFloor&&q.waterAtFloor===false).length,
    centerStockWall:points.find(q=>q.offset===0).wallNormal}));
  const result={rowsSummary,mode:"B22 original terrain ray/contact samples only; no new geometry or character traversal",districtSha,
    designRef:"3eecdcdafddd0d59ad205a456bb2a44740b55208",
    notes:"Null ray means no hit in the configured window; zero ray, insufficient roof or absent support must not be called clear. Cross-section hit heights do not validate a continuous envelope.",
    ...report,physicalJoin:"HOLD",pairedRockSeparator6p5:"NOT RUN",constructionAndNewSave:"NOT RUN"};
  writeFileSync(output,JSON.stringify(result,null,2)+"\n");
  console.log(JSON.stringify({count:report.samples.length,center:report.samples.filter(q=>q.offset===0).map(q=>
    [q.section,q.stationZ,q.floorDelta,q.headroomFromDesign,q.standAtDesign,q.standAtFloor])}));
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
