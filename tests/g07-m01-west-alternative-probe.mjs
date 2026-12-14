import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
import {pilot} from "./network-controls.mjs";

const [cooked,output]=process.argv.slice(2);
assert(cooked&&output,"usage: node tests/g07-m01-west-alternative-probe.mjs exact-districts.json receipt.json");
const design=JSON.parse(readFileSync("tests/fixtures/g07-m01-west-realcopy-alternatives.json","utf8"));
const districts=JSON.parse(readFileSync(cooked,"utf8"));
const districtSha=createHash("sha256").update(JSON.stringify(districts)).digest("hex");
assert.equal(districtSha,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d");
const start=[-134,-9.7,-91,"L-1"];
function profile(q,label){
 const [aX,aY,aZ]=q.begin,[bX,bY,bZ]=q.end;
 const points=[[aX,aZ],...(q.via?[q.via]:[]),[bX,bZ]], parts=[];
 let total=0;
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,len=Math.hypot(dx,dz);
  parts.push({x,z,dx,dz,len,start:total});total+=len;
 }
 const peak=(bY-aY)/(total-2);assert(peak<=.22);
 // 2m grade easing at each end. Plan is still a polyline discovery survey.
 return [.25,.125*total,.25*total,.375*total,.55*total,.725*total,.85*total,total-.25].map(s=>{
  const g=parts.find(p=>s<=p.start+p.len), t=(s-g.start)/g.len;
  const rise=s<2?peak*s*s/4:s>total-2?(bY-aY)-peak*(total-s)**2/4:peak*(s-1);
  return {section:label,stationZ:s,centerX:g.x+g.dx*t,z:g.z+g.dz*t,y:aY+rise,nx:g.dz/g.len,nz:-g.dx/g.len};
 });
}
const rows=[...profile(design.candidateA,"early-divergence"),...profile(design.candidateB,"longer-side-loop")];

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
      samples.push({section:row.section,stationZ:row.stationZ,offset,x:r(x),z:r(z),intendedY:r(y),down,floor,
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
  assert.equal(report.samples.length,80);
  assert.equal(new Set(report.samples.map(q=>q.section)).size,2);
  const result={mode:"B22 original terrain ray/contact samples only; no new geometry or character traversal",districtSha,
    designRef:"4e6c819ff278144510e81063ab4a06b31c621197",
    notes:"Null ray means no hit in the configured window; zero ray, insufficient roof or absent support must not be called clear. Cross-section hit heights do not validate a continuous envelope.",
    ...report,physicalJoin:"HOLD",constructionAndNewSave:"NOT RUN"};
  writeFileSync(output,JSON.stringify(result,null,2)+"\n");
  console.log(JSON.stringify({count:report.samples.length,center:report.samples.filter(q=>q.offset===0).map(q=>
    [q.section,q.stationZ,q.floorDelta,q.headroomFromDesign,q.standAtDesign,q.standAtFloor])}));
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
