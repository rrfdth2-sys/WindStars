// A scoped follow-up to tests/b25-valley-water-joint.mjs for the high contour.
// Do not use the replaced saddle or previous joint branch as the terrain input.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,lstatSync,readdirSync} from "node:fs";
import {join,resolve} from "node:path";
import {createServer} from "vite";
assert.equal(process.argv.length,6,"<water-only production source> <water-only production output> <joint production output> <receipt>");
const [reference,refBuild,jointBuild,out]=process.argv.slice(2).map(x=>resolve(x));
const here=resolve(".");
const origin="https://appassets.androidplatform.net", entry=origin+"/index.html";
const sha=b=>createHash("sha256").update(b).digest("hex"), hash=v=>sha(JSON.stringify(v));
const json=p=>JSON.parse(read(p)), same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const report={schema:"windstars.contour-water-overlap.1",status:"HOLD",release:"HOLD",android:"NOT RUN",
  inputs:{model:"game-grade S4, no extra hydrodynamic solver",terrain:"e7a520b4154dca07d9c08b79312e82e85c96860f",
    water:"faece9770a2a147d323e2eab7f171b2142aec54c",rangeM:[248,292],stepM:.25}};
const flush=()=>write(out,JSON.stringify(report,null,2)+"\n",{mode:0o600});
flush();
assert.equal(process.env.NODE_ENV,"production");
const meta=(dir)=>json(join(dir,"summary.json"));
const baseline=meta(refBuild), candidate=meta(jointBuild);
const refData=read(join(refBuild,"districts.json")), nextData=read(join(jointBuild,"districts.json"));
assert(refData.equals(nextData),"need to resurvey changed district source");
const data=JSON.parse(nextData), tributary=data.find(d=>d.id==="creekwind").exterior.tributary;
for(const m of [baseline,candidate]) {
  assert.deepEqual([m.dev,m.mode,m.origin,m.loads,m.admission],[false,"production",entry,1,"HOLD"]);
  assert.equal(m.embedded,hash(data));
  assert.equal(m.extension,"47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b");
}
assert.equal(baseline.web.sha256,"5ecd9ca50e3f6385c828ba690c4f0073f776c6f28097cc6d2cb6bf6dfdd864b9");
const inventory=dir=>{
  const root=join(dir,"web");
  return readdirSync(root,{recursive:true}).sort().flatMap(name=>{
    const path=join(root,name),st=lstatSync(path);
    if(st.isDirectory())return [];
    assert(st.isFile()&&!st.isSymbolicLink());
    const b=read(path);return [{name,bytes:b.length,sha256:sha(b)}];
  });
};
const ai=inventory(refBuild),bi=inventory(jointBuild);
assert.equal(hash(ai),baseline.web.sha256);assert.equal(hash(bi),candidate.web.sha256);
const staticFiles=items=>items.filter(q=>q.name!=="index.html"&&!/^assets\/(index|settlement-trial)-/.test(q.name));
assert.deepEqual(staticFiles(ai),staticFiles(bi),"resource or engine changed");
report.inputs.web=candidate.web;
report.inputs.districts=candidate.embedded;
report.inputs.stableFileCount=staticFiles(ai).length;
report.inputs.s4=[];
for(const name of ["active.ts","water/map.ts","water/field.ts","water/bed.ts","water/tributary.ts","water/network.json"]) {
  const a=read(join(reference,"src/cartography",name)),b=read(join(here,"src/cartography",name));
  assert(a.equals(b),name);report.inputs.s4.push([name,sha(b)]);
}
const col=q=>q&&[q.body.id,q.surfaceY,q.bedY,q.depth,q.current.x,q.current.y,q.current.z];
const inlet=tributary.points.at(-1);
const probes=[[-1,.03],[-.001,0],[0,0],[.001,0],[1,.138],[3,.412]].map(([x,z])=>[inlet[0]+x,inlet[2]+z]);
const bridge=[[350,72],[349,71.5],[351,72.5],[345,73],[355.5,71]];
const [left,right]=report.inputs.rangeM, inc=report.inputs.stepM;
const waterX=new Set();
let coords=[];
const channelZ=(x,river)=>{
  if(x<=inlet[0])return river(x);
  for(let k=1;k<tributary.points.length;k++){
    const [b,,z]=tributary.points[k-1],[a,,q]=tributary.points[k];
    if(a<=x&&x<=b)return q+(x-a)/(b-a)*(z-q);
  }
  throw Error("probe outside tributary");
};
async function profile(root,isNew) {
  const districtPath=join(root,"src/cartography/districts.json");
  const server=await createServer({root,configFile:false,mode:"production",appType:"custom",logLevel:"error",
    cacheDir:join(here,".studio-build",isNew?"contour-joint-vite":"contour-control-vite"),
    define:{__WS_PRIVATE_CREEK__:"true"},server:{middlewareMode:true,hmr:false,watch:null},
    optimizeDeps:{noDiscovery:true,include:[]},
    plugins:[{name:"exact-district-bytes",enforce:"pre",load(id){if(id===districtPath)return nextData.toString();}}]});
  globalThis.location={origin,pathname:"/index.html",search:"",hash:""};
  try{
    const active=await server.ssrLoadModule("/src/cartography/active.ts");
    const land=await server.ssrLoadModule("/src/land.ts");
    const {waters,pool,surveyedBed}=await server.ssrLoadModule("/src/cartography/water/map.ts");
    const {createField}=await server.ssrLoadModule("/src/cartography/water/field.ts");
    assert.equal(active.trial,false);
    assert.deepEqual(active.exteriorDistricts.map(d=>d.id),["creekwind"]);
    assert.equal(land.riverPass?.version,isNew?3:undefined);
    assert.deepEqual(waters.ports.map(q=>[q.body.id,q.target.id]),[["creekwind-brook","ravine"]]);
    assert.deepEqual(waters.exterior.map(q=>q.id),["creekwind-brook"]);
    assert.throws(()=>createField(waters.plan,surveyedBed,waters.ports.concat(waters.ports)),/Duplicate tributary binding/);
    if(!isNew){
      for(let x=left;x<=right+1e-9;x+=inc) {
        // Cover the high bank too: a ±14 m strip misses all altered dry pockets.
        const z=channelZ(x,land.river);
        for(let off=-30;off<=30+1e-9;off+=inc)coords.push([x,z+off]);
      }
    }
    function survey([x,z]){
      const o=waters.surface(x,z,3.14);
      const dive=o?{x,y:o.surfaceY-Math.min(o.depth/2,.35),z}:null;
      return {ground:land.height(x,z),surface:col(o),swim:dive?col(pool(dive,3.14)):null};
    }
    const result={strip:coords.map(survey),join:probes.map(survey),bridge:bridge.map(survey)};
    if(isNew){
      const {edges}=await server.ssrLoadModule("/src/cartography/paths.ts");
      const {timberBend}=await server.ssrLoadModule("/src/cartography/timber-bend.ts");
      const deck=land.riverPass.deck;
      const worldPoints=deck.points;
      const rails=edges(deck), indices=worldPoints.flatMap((p,i)=>p[0]>=left&&p[0]<=right?[i]:[]);
      const wood=timberBend(deck,land.height);
      const deckWet=indices.flatMap(i=>[worldPoints[i],...rails[i]]).filter(([x,y,z])=>waters.surface(x,z)?.surfaceY>=y-0.10);
      const footings=wood.feet.filter(p=>p.x>=left&&p.x<=right), wetFeet=footings.filter(p=>waters.surface(p.x,p.z));
      const vertical=indices.map(i=>{
        const [x,y]=worldPoints[i],q=waters.surface(x,channelZ(x,land.river));
        assert(q?.depth>.5,"dry section below boardwalk");
        return y-q.surfaceY;
      });
      result.wood={stations:indices.length,deckAndEdgeProbes:indices.length*3,footings:footings.length,
        wetDeck:deckWet.length,wetFeet:wetFeet.length,minMAboveChannel:Math.min(...vertical)};
    }
    return result;
  }finally{delete globalThis.location;await server.close();}
}
const a=await profile(reference,false),b=await profile(here,true);
let wetCount=0,dryCount=0,changedDry=0,wetGroundDrift=0,changedS4=0;
const diffs=[];
for(let i=0;i<coords.length;i++){
  const u=a.strip[i],v=b.strip[i];
  if(u.surface||v.surface){
    waterX.add(coords[i][0]);
    wetCount++;wetGroundDrift=Math.max(wetGroundDrift,Math.abs(u.ground-v.ground));
  } else {dryCount++;if(u.ground!==v.ground)changedDry++;}
  if(!same([u.surface,u.swim],[v.surface,v.swim])){changedS4++;if(diffs.length<8)diffs.push({xz:coords[i],before:u,after:v});}
}
report.seam={samples:coords.length,wetCount,dryCount,changedDry,wetGroundDriftM:wetGroundDrift,
  wetSections:waterX.size,s4Changed:changedS4,firstDifferences:diffs,portCount:1,
  negative:"duplicate S4 bind rejected",columnHash:hash(b.strip.map(q=>[q.surface,q.swim]))};
report.inlet={x:inlet[0],before:a.join,after:b.join};
report.bridge={samples:bridge.length,under:b.bridge[0],fullyUnchanged:same(a.bridge,b.bridge)};
report.wood=b.wood;
flush();
assert.equal(wetGroundDrift,0);assert.equal(changedS4,0);assert(changedDry>0);
assert.equal(waterX.size,1+(right-left)/inc);
assert.deepEqual(a.join,b.join);
assert.deepEqual(b.join.map(p=>p.surface?.[0]),["ravine","ravine","ravine","creekwind-brook","creekwind-brook","creekwind-brook"]);
assert(b.join.every(p=>p.surface?.[3]>1&&p.surface[4]<0&&p.swim));
assert(b.wood.stations>=40&&b.wood.footings>=20);
assert.equal(b.wood.wetDeck,0);assert.equal(b.wood.wetFeet,0);assert(b.wood.minMAboveChannel>0);
assert.deepEqual(a.bridge,b.bridge);
assert(Math.abs(report.bridge.under.surface[3]-1.43333333333333)<1e-8);
report.status="PASS scoped production S4 overlap";
report.browser="NOT RUN on contour v2. Reused prior real production bridge/swim evidence only for the byte-identical S4 controls and out-of-bounds bridge; no new browser transport or whole-valley claim.";
report.bridge.reuseEvidence="faece9770a2a147d323e2eab7f171b2142aec54c:checks/v01-f/field-fix/bridge-production-browser.json";
flush();console.log(JSON.stringify({status:report.status,seam:report.seam,wood:report.wood,bridge:report.bridge,web:report.inputs.web},null,2));
