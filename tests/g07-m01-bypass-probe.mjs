import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
import {pilot} from "./network-controls.mjs";

const [cooked,output]=process.argv.slice(2);
assert(cooked&&output,"usage: node tests/g07-m01-bypass-probe.mjs exact-districts.json receipt.json");
const design=JSON.parse(readFileSync("checks/g07-west/bypass-comparison.json","utf8"));
const districts=JSON.parse(readFileSync(cooked,"utf8"));
const districtSha=createHash("sha256").update(JSON.stringify(districts)).digest("hex");
assert.equal(districtSha,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d");
const start=[-134,-9.7,-91,"L-1"];
const yAt=z=>{
  const ph=design.phases.find(q=>q.z0<=z&&z<=q.z1), len=ph.z1-ph.z0,t=(z-ph.z0)/len;
  return ph.floor0+len*(ph.grade0*t+(ph.grade1-ph.grade0)*(t**3-.5*t**4));
};
function row(section,a,b,z){
  const t=(z-a[1])/(b[1]-a[1]), dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz), x=a[0]+t*dx;
  // Elevation of the design cross-section is constant across the row.
  return {section,stationZ:z,centerX:x,y:yAt(z),nx:dz/len,nz:-dx/len};
}
const rows=[
  ...[-77.5,-76,-74,-72,-70.5].map(z=>row("west-foldback",...design.routes.west.slice(-2),z)),
  ...[-90,-88,-86,-83,-80,-78].map(z=>row("east-departure",...design.routes.east.slice(1,3),z)),
  row("common-rejoin",[-134,-71],[-134,-69],-70),
];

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
    for(const row of rows)for(const offset of [-3,-2.7,0,2.7,3]){
      const x=row.centerX+row.nx*offset,z=row.stationZ+row.nz*offset,y=row.y;
      const q=new V(x,y,z), down=ray(q.clone().add(new V(0,.12,0)),[0,-1,0],4.12);
      const floor=down&&down.m>0.001&&down.normal[1]>.5?r(y+.12-down.m):null;
      const roof=ray(q.clone().add(new V(0,.08,0)),[0,1,0],12);
      const walls=[];
      for(const h of [.35,1,1.7,2.6])for(const side of [-1,1])
        walls.push({h,side,hit:ray(q.clone().add(new V(0,h,0)),[side*row.nx,0,side*row.nz],3.25)});
      const standAtFloor=floor!==null&&phys.canStand(new V(x,floor,z));
      const floorRegion=floor!==null?world.locate(new V(x,floor,z),0).region:null;
      samples.push({section:row.section,stationZ:row.stationZ,offset,x:r(x),z:r(z),intendedY:r(y),down,floor,
        floorDelta:floor!==null?r(floor-y):null,roof,headroomFromDesign:roof?r(roof.m+.08):null,walls,
        standAtDesign:phys.canStand(q),standAtFloor,designRegion:world.locate(q,0).region,floorRegion,
        waterAtDesign:!!waters.sample(q,1)});
    }
    return {before,after:pilot.state(),samples,stock:!!scene.getObjectByName("network/rock")?.userData.regionalShell?.cells,
      normalStoreKeys:localStorage.length};
  },rows);
  assert(report.stock&&report.normalStoreKeys===0);
  assert.deepEqual(report.before,report.after,"probes must not move or simulate the character");
  assert.equal(report.samples.length,60);
  assert.equal(report.samples.filter(q=>q.x===-134&&q.z===-70).length,1);
  const result={mode:"B22 original terrain ray/contact samples only; no new geometry or character traversal",districtSha,
    designRef:"983a963ab4455a0ef64467968915d0e066e82256",
    notes:"Null ray means no hit in the configured window; zero ray, insufficient roof or absent support must not be called clear. Cross-section hit heights do not validate a continuous envelope.",
    ...report,physicalJoin:"HOLD",constructionAndNewSave:"NOT RUN"};
  writeFileSync(output,JSON.stringify(result,null,2)+"\n");
  console.log(JSON.stringify({count:report.samples.length,center:report.samples.filter(q=>q.offset===0).map(q=>
    [q.section,q.stationZ,q.floorDelta,q.headroomFromDesign,q.standAtDesign,q.standAtFloor])}));
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
