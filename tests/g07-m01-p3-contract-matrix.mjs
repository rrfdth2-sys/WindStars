import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {withBrowser} from "./browser.mjs";

const hostIdentity=process.argv.includes("--identity");
const identityRaw=hostIdentity?readFileSync("tests/fixtures/g07-m01-source-identity.json","utf8"):undefined;
const PROFILE="77674263775af8a8e32e6a8af8f0a9d783aa8754";
const P3="af09f21390ad863c17a0de6d7d4c5118898ae80d";
const old=JSON.parse(execFileSync("git",["show",PROFILE+":checks/g07-v23/m01-smooth.json"]));
const {compileContinuousTrialColumns:compile}=await loadForge("/studio/forge/volume-continuous.ts");
const U="p3-generated-g07test-upper",L="p3-generated-g07test-lower";
const move={x:249,y:-10.4,z:171};
const upper=z=>{
  const p=old.phases.find(p=>p.z0<=z&&z<=p.z1),d=p.z1-p.z0,t=(z-p.z0)/d;
  return p.floor0+d*(p.grade0*t+(p.grade1-p.grade0)*(t**3-.5*t**4));
};
const [a,b]=old.M02Unchanged.slice(1,3);
const lower=x=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
const round2mm=v=>Math.round(v*500)*2;
const [x0,x1,z0,z1]=old.nominal.expandedFootprintXminXmaxZminZmax;
function input({translate=true, translateY=true, labLabel=true}={}){
  const t=translate?{...move,y:translateY?move.y:0}:{x:0,y:0,z:0};
  const cells=[], corners=new Map();
  for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++){
    const intervals=[];
    for(const {id,layer,field} of [{id:U,layer:"L-1",field:(_x,z)=>upper(z)},
                                     {id:L,layer:labLabel?"L-2":"L-1",field:(x,_z)=>lower(x)}]){
      const pp=[[x,z],[x,z+1],[x+1,z+1],[x+1,z]].map(([u,v])=>{
        const n=round2mm(field(u,v)+t.y);
        const corner={id,x:u+t.x,z:v+t.z,floor:n/1000,ceiling:(n+5000)/1000};
        corners.set(id+":"+corner.x+":"+corner.z,corner);
        return n;
      });
      const center=pp.reduce((s,c)=>s+c,0)/4;
      assert(Number.isInteger(center));
      intervals.push({id,layer,floor:center/1000,ceiling:(center+5000)/1000});
    }
    cells.push({x:x+t.x,z:z+t.z,intervals});
  }
  return [{schema:"windstars.lab.cave-columns.1",purpose:"isolated-dry-lab",cells},
          {schema:"windstars.lab.cave-corners.1",purpose:"isolated-dry-lab",corners:[...corners.values()]}];
}
const toJson=x=>x.map(q=>JSON.stringify(q));
const check=x=>compile(...toJson(x));
async function rejection(q,code){
  try{await check(q);}catch(e){assert.equal(e.message,code);return e.message;}
  throw Error("unexpected success; expected "+code);
}
const gates={
  actualXZLabels:await rejection(input({translate:false,labLabel:false}),"P3_AUTHORED_WORLD_BOX"),
  translatedActualLabels:await rejection(input({labLabel:false}),"P3_AUTHORED_REGION"),
  translatedXZOriginalElevation:await rejection(input({translateY:false}),"P3_AUTHORED_HEIGHT")};
const p=input(),q=await check(p);
const flipped=structuredClone(p); flipped[0].cells.reverse().forEach(x=>x.intervals.reverse());flipped[1].corners.reverse();
const r=await check(flipped);
assert.deepEqual(q.positions,r.positions);assert.deepEqual(q.indices,r.indices);
assert.equal(q.columnCount,24);
assert.equal(q.cornerCount,70);
const shared=p[1].corners.filter(c=>c.id===U).map(c=>{
   const other=p[1].corners.find(o=>o.id===L&&o.x===c.x&&o.z===c.z);
   return c.floor-other.ceiling;
});
const minRock=Math.min(...shared);
let maxError=0, sampleMaxGrade=0, both=0;
const count=10;
for(let ix=0;ix<(x1-x0)*count;ix++)for(let iz=0;iz<(z1-z0)*count;iz++){
  const x=x0+(ix+.5)/count,z=z0+(iz+.5)/count;
  const upperQ=q.lookup(x+move.x,-4,z+move.z), lowerQ=q.lookup(x+move.x,-15,z+move.z);
  assert.equal(upperQ.id,U);assert.equal(lowerQ.id,L);both++;
  maxError=Math.max(maxError,Math.abs(upperQ.floor-move.y-upper(z)),Math.abs(lowerQ.floor-move.y-lower(x)));
}
const corners=p[1].corners;
for(const c of corners)for(const [dx,dz] of [[1,0],[0,1]]){
  const d=corners.find(t=>t.id===c.id&&t.x===c.x+dx&&t.z===c.z+dz);
  if(d)sampleMaxGrade=Math.max(sampleMaxGrade,Math.abs(d.floor-c.floor));
}
assert(minRock>=6.5&&maxError<=.05&&sampleMaxGrade<=.22);
const noRock=structuredClone(p);
for(const c of noRock[1].corners)if(c.id===U){c.floor-=.30;c.ceiling-=.30;}
for(const c of noRock[0].cells)for(const r of c.intervals)if(r.id===U){r.floor-=.30;r.ceiling-=.30;}
gates.thinnerRock=await rejection(noRock,"CONTINUOUS_ROCK_SEPARATOR");
const overgrade=structuredClone(p);
const mm=v=>Math.round(v*1000)/1000;
for(const c of overgrade[1].corners)if(c.id===U){
  const dy=(c.z-153)*.01;c.floor=mm(c.floor+dy);c.ceiling=mm(c.ceiling+dy);
}
for(const c of overgrade[0].cells)for(const r of c.intervals)if(r.id===U){
  const dy=(c.z-152.5)*.01;r.floor=mm(r.floor+dy);r.ceiling=mm(r.ceiling+dy);
}
gates.excessGrade=await rejection(overgrade,"CONTINUOUS_GRADE");
const result={scope:"TRANSLATED AND EXPERIMENT-RELABELLED CROSSING ONLY",profile:PROFILE,compilerBase:P3,
  originalLabels:{M01:"L-1",M02:"L-1"},surrogateLabels:{M01:"L-1",M02:"L-2"},translation:move,gates,
  originalFootprint:[x0,x1,z0,z1],exactMeshMinRockM:minRock,pairedCells:24,
  maxFloorDiscretizationErrorM:maxError,columnIntervalSamples:both,
  maxAxisGrade:sampleMaxGrade,physicalM01Connection:"HOLD",
  formalWorldTouched:false,oldSaveOrRouteTraversal:"NOT RUN"};
await withBrowser(async(page,_ctx,url)=>{
  await page.goto(url+"/__blank");
  const replay=await page.evaluate(async args=>{
    const {replay}=await import("/tests/g07-m01-p3-shell.fixture.ts");
    return replay(...args);
  },[...toJson(p),identityRaw]);
  assert.equal(replay.shellColliderCount,1);
  assert(replay.rayGaps.every(a=>[a.upper,a.lower].every(h=>h.mesh!==null&&h.physics!==null&&Math.abs(h.mesh-h.physics)<.0001)));
  const minRayGap=Math.min(...replay.rayGaps.map(a=>a.upper.physics-a.lower.physics));
  assert(minRayGap>=6.5);
  assert(replay.walks.every(a=>a.ticks<180&&a.ground&&a.escaped===0),JSON.stringify(replay.walks));
  const {rayGaps,identity,...r}=replay;
  if(hostIdentity){
    assert.equal(identity.ids.length,98);
    assert.equal(identity.ids.filter(x=>x.slot==="upper").length,49);
    assert.equal(identity.ids.filter(x=>x.slot==="lower").length,49);
    assert.deepEqual([...new Set(identity.ids.map(x=>x.sourceLayer))],["L-1"]);
    assert.equal(new Set(identity.ids.map(x=>x.sourceId)).size,2);
    assert.equal(new Set(identity.ids.map(x=>x.scratchKey)).size,2);
    assert.equal(new Set(identity.ids.map(x=>x.fixtureId)).size,2);
    assert.deepEqual(identity.browserRefusals,["G07_TEST_SOURCE_NOT_PINNED","G07_TEST_SOURCE_NOT_PINNED",
       "G07_TEST_SOURCE_NOT_PINNED","G07_TEST_FIXTURE_NOT_PINNED"]);
    result.semanticIdentityHost=identity;
  }

  result.surrogatePhysical={...r,sampledRayCount:rayGaps.length,minRayGapM:minRayGap,
    evidence:rayGaps.map(a=>[a.x,a.z,a.upper.physics,a.lower.physics,a.upper.mesh,a.lower.mesh])};
},{viewport:{width:760,height:420},isMobile:false,hasTouch:false});
const outfile=process.argv.slice(2).find(a=>a!=="--identity");
if(outfile)writeFileSync(outfile,JSON.stringify(result,null,hostIdentity?0:2)+"\n");
console.log(JSON.stringify({...result,semanticIdentityHost:result.semanticIdentityHost&&{
  samples:result.semanticIdentityHost.ids.length,browserRefusals:result.semanticIdentityHost.browserRefusals},
surrogatePhysical:{...result.surrogatePhysical,evidence:undefined}}));
