import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {withBrowser} from "./browser.mjs";

const out=process.argv[2];
assert(out,"usage: node tests/g07-m01-crossing-shell.mjs receipt-output-dir");
const source=JSON.parse(readFileSync("checks/g07-v23/m01-smooth.json"));
const archived=JSON.parse(readFileSync("docs/g07-v23-source/examples/02-studio-forge-constructible-project.json"));
const upperHeight=archived.studioAreaPatch.passages.find(f=>f.id==="m01-main-seam").height;
const lowerHeight=archived.studioAreaPatch.passages.find(f=>f.id==="m02-abandoned-branch").height;
assert.equal(lowerHeight,5);
const zline=z=>{
  const p=source.phases.find(p=>p.z0<=z&&z<=p.z1), d=p.z1-p.z0,t=(z-p.z0)/d;
  return p.floor0+d*(p.grade0*t+(p.grade1-p.grade0)*(t**3-.5*t**4));
};
const lower=([a,b])=>x=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
const xline=lower(source.M02Unchanged.slice(1,3));
const points=(coords)=>coords.map(([x,y,z])=>[x,y,z,"L-1"]);
const U={id:"g07-m01-section",title:"G07 隔离上穿",kind:"tunnel",width:6,height:upperHeight,
    points:points(Array.from({length:13},(_,i)=>-30+2*i).map(z=>[-134,zline(z),z]))};
const curved={...U,curve:.5};
const L={id:"g07-m02-section",title:"G07 隔离下穿",kind:"tunnel",width:4,height:lowerHeight,
    points:points([-146,-122].map(x=>[x,xline(x),-16]))};
const doc=(features)=>({world:"windstars",schema:1,features});
const quarter={...U,points:points([-20,-19.75,-19.5,-19.25,-19].map(z=>[-134,zline(z),z]))};
const integerTooNear={...U,points:points([-20,-19,-18].map(z=>[-134,zline(z),z]))};
const all=[];
await withBrowser(async(_page,ctx,url)=>{
 for(const [id,features] of [["upper",[U]],["lower",[L]],["upperThenLower",[U,L]],["lowerThenUpper",[L,U]],["curvedUpper",[curved]],["curvedThenLower",[curved,L]],["lowerThenCurved",[L,curved]]]){
  const page=await ctx.newPage();
  try{
    await page.addInitScript(data=>localStorage.setItem("windstars.studio.1",JSON.stringify(data)),doc(features));
    await page.goto(url+"/__blank?studio=1");
    const r=await page.evaluate(async({quarter,integerTooNear})=>{
      const {probe}=await import("/tests/g07-m01-shell-probe.fixture.ts");
      const a=await probe(quarter), b=await probe(integerTooNear);
      return {...a,integerTooNear:b.rejected};
    },{quarter:doc([quarter]),integerTooNear:doc([integerTooNear])});
    assert.match(r.rejected,/整米网格/);
    assert.match(r.integerTooNear,/相邻节点过近/);
    assert.deepEqual(r.inputIds,features.map(f=>f.id));
    assert.equal(r.shellColliderCount,1);
    for(const a of r.areas)for(const {visual,physics} of Object.values(a.hits)){
      if(visual===null||physics===null)assert.equal(visual,physics,JSON.stringify(a));
      else assert(Math.abs(visual-physics)<1e-4,JSON.stringify(a));
    }
    all.push({id,...r});
  }finally{await page.close();}
 }
});
const [u,l,ul,lu,cu,cul,lcu]=all;
assert(u.areas.every(a=>a.labels.upper===U.id&&a.labels.lower===null));
assert(l.areas.every(a=>a.labels.lower===L.id&&a.labels.upper===null));
assert(ul.areas.every(a=>a.owner===L.id&&a.labels.lower===L.id&&a.labels.upper===null));
assert(lu.areas.every(a=>a.owner===U.id&&a.labels.upper===U.id&&a.labels.lower===null));
assert(cu.areas.every(a=>a.labels.upper===U.id&&a.labels.lower===null));
assert([cul,lcu].every(row=>row.areas.every(a=>a.owner===L.id&&a.labels.lower===L.id&&a.labels.upper===null)));
const curvedUpperSampleError=Math.max(...cu.areas.map(a=>Math.abs(a.hits.upperFloor.physics-zline(a.z))));
const curvedMaxBoundaryStep=Math.max(...cu.boundaries.map(b=>Math.abs(b.after.physics-b.before.physics)));
const pairedMin=Math.min(...u.areas.map((a,i)=>a.hits.upperFloor.physics-l.areas[i].hits.lowerCeiling.physics));
const maxUpperError=Math.max(...u.areas.map(a=>Math.abs(a.hits.upperFloor.physics-zline(a.z))));
const maxLowerError=Math.max(...l.areas.map(a=>Math.abs(a.hits.lowerCeiling.physics-xline(a.x)-lowerHeight)));
const maxBoundaryStep=Math.max(...u.boundaries.map(b=>Math.abs(b.after.physics-b.before.physics)));
assert(pairedMin>6.5 && maxUpperError>.05 && maxLowerError<.0001 && maxBoundaryStep>.10,
  JSON.stringify({pairedMin,maxUpperError,maxLowerError,maxBoundaryStep}));
// Public receipt retains all crossing center values and the witnessed
// upper-only stair risers; other boundary paths are not needed for replay.
for(const row of all)if(!["upper","curvedUpper"].includes(row.id))delete row.boundaries;
const evidence={mode:"ISOLATED PHYSICAL REJECTION (NOT A TRAVERSAL TEST)",renderedMeshRaycasts:true,
   nominalSource:"77674263775af8a8e32e6a8af8f0a9d783aa8754",
   overlapPhysicalTwoVoidCells:0,overlapSampleCells:24,upperHeight,lowerHeight,
   minimumSeparateControlGapAtMeterCellCentersM:pairedMin,
   maximumTwoMeterApproximationUpperFloorErrorAtMeterCellCentersM:maxUpperError,
   maximumLowerCeilingErrorAtMeterCellCentersM:maxLowerError,
   largestMeasuredUpperFloorBoundaryChangeM:maxBoundaryStep,
   rayBoundarySampleSeparationM:.004,nominalGradeUpperBoundAcrossBoundaryM:.22*.004,
   upperFloorToleranceM:.05,coarseUpperProfileGate:"HOLD",
   curvedUpperSampleErrorM:curvedUpperSampleError,curvedMaximumBoundaryChangeM:curvedMaxBoundaryStep,
   curvedPairedGate:"HOLD: per-X/Z occupancy still removes upper void in either insertion order",
   physicalConnection:"HOLD",formalWorldTouched:false,actualPlayerOrSaveTraversal:"NOT RUN",
   note:"Separate controls cannot be subtracted to assert a physically present rock layer; paired orders erase opposite voids.",
   dataColumns:{
     areas:["x","z","owner","upperLabel","lowerLabel","upperFloorPhysics","upperFloorRender","upperCeilingPhysics",
       "upperCeilingRender","lowerFloorPhysics","lowerFloorRender","lowerCeilingPhysics","lowerCeilingRender"],
     boundaries:["z","beforeZ","beforePhysics","beforeRender","afterZ","afterPhysics","afterRender"]},
   all:all.map(({areas,boundaries,...q})=>({...q,
     areas:areas.map(a=>[a.x,a.z,a.owner,a.labels.upper,a.labels.lower,...Object.values(a.hits).flatMap(h=>[h.physics,h.visual])]),
     ...(boundaries?{boundaries:boundaries.map(b=>[b.z,b.before.z,b.before.physics,b.before.visual,b.after.z,b.after.physics,b.after.visual])}:{})}))};
mkdirSync(out,{recursive:true});
writeFileSync(join(out,"m01-shell-negative.json"),JSON.stringify(evidence)+"\n");
console.log(JSON.stringify({pairedMin,maxUpperError,maxLowerError,maxBoundaryStep,curvedUpperSampleError,curvedMaxBoundaryStep,pairedHolds:24}));
