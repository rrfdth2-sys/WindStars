// Overlap check only: the habitat worker's screenshots/ground checks already
// cover the new pockets. Reuse the fixed navigation and four-lane browser root.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {resolve,join} from "node:path";
import {createServer} from "vite";
assert.equal(process.argc??process.argv.length,6,"<preflight source> <preflight build> <habitat build> <receipt>");
assert.equal(process.env.NODE_ENV,"production");
const [base,oldBuild,newBuild,output]=process.argv.slice(2).map(x=>resolve(x)), here=resolve(".");
const origin="https://appassets.androidplatform.net",pact={origin,pathname:"/index.html",search:"",hash:""};
const sha=b=>createHash("sha256").update(b).digest("hex"),hash=v=>sha(JSON.stringify(v));
const json=p=>JSON.parse(read(p));
const source="725b7f89b0d6362763ba1568e8f13852fb8ecf6e", control="72514da516a2b92d0fb7fa59ebc5057832eb2b63169ef7eb8f64154075436c1c";
const ref=json(join(oldBuild,"summary.json")), next=json(join(newBuild,"summary.json"));
const report={schema:"windstars.field-habitat-seam.1",status:"HOLD",release:"HOLD",android:"NOT RUN",source,control};
const flush=()=>write(output,JSON.stringify(report,null,2)+"\n",{mode:0o600});flush();
assert.equal(ref.web.sha256,control);
assert.deepEqual([next.type,next.mode,next.dev,next.admission,next.contract,next.frontFiles,next.e10b],
  [ref.type,ref.mode,ref.dev,ref.admission,ref.contract,ref.frontFiles,ref.e10b]);
assert.deepEqual([next.embedded,next.baseline,next.extension,next.tracked],[ref.embedded,ref.baseline,ref.extension,ref.tracked]);
const districts=read(join(oldBuild,"districts.json"));assert(districts.equals(read(join(newBuild,"districts.json"))));
const data=JSON.parse(districts);assert.equal(hash(data),next.embedded);
const files=d=>{
  const m=json(join(d,"inventory.json"));assert.equal(hash(m),json(join(d,"summary.json")).web.sha256);
  return m.filter(q=>q.name!=="index.html"&&!/^assets\/(index|settlement-trial|rustic-fronts)-/.test(q.name));
};
const aFiles=files(oldBuild), bFiles=files(newBuild);assert.deepEqual(aFiles,bFiles);
for(const p of ["cartography/water/map.ts","cartography/water/field.ts","water/interaction.ts","map.ts","main.ts",
   "cartography/atlas-host.ts","cartography/active.ts","core/save.ts","core/installed-build.ts"])
  assert(read(join(base,"src",p)).equals(read(join(here,"src",p))),p);
for(const p of ["studio/forge/rustic-fronts.ts","studio/forge/rural-court.json","studio/forge/rural-court.ts"])
  assert(read(join(base,p)).equals(read(join(here,p))),p);
const creek=data.find(q=>q.id==="creekwind");
const points=creek.exterior.tributary.points;
const x0=points.at(-1)[0], z0=points.at(-1)[2];
const zOf=(x,river)=>{
  if(x<=x0)return river(x);
  for(let k=1;k<points.length;k++){
    const [b,,z]=points[k-1],[a,,q]=points[k];
    if(a<=x&&x<=b)return q+(x-a)/(b-a)*(z-q);
  }
  throw Error("section outside range");
};
async function collect(root,isNew){
  const r=await createServer({root,configFile:false,mode:"production",appType:"custom",logLevel:"error",
    cacheDir:join(here,".studio-build",isNew?"habitat-after-vite":"habitat-before-vite"),define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},
    server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
    plugins:[{name:"immutable-districts",enforce:"pre",load(id){if(id===join(root,"src/cartography/districts.json"))return districts.toString();}}]});
  globalThis.location=pact;
  try{
    const active=await r.ssrLoadModule("/src/cartography/active.ts");
    const land=await r.ssrLoadModule("/src/land.ts");
    const {waters,pool}=await r.ssrLoadModule("/src/cartography/water/map.ts");
    const {timberBend}=await r.ssrLoadModule("/src/cartography/timber-bend.ts");
    assert(!active.trial);assert.deepEqual(active.exteriorDistricts.map(d=>d.id),["creekwind"]);
    assert.equal(land.riverPass.version,3);
    assert.deepEqual(waters.ports.map(p=>[p.body.id,p.target.id]),[["creekwind-brook","ravine"]]);
    const {deck}=land.riverPass, wood=timberBend(deck,land.height), measured=[];
    const col=q=>q?[q.body.id,q.bedY,q.surfaceY,q.depth,q.current.x,q.current.z]:null;
    const probe=(x,z)=>{
      const q=waters.surface(x,z,3.14);
      return [land.height(x,z),col(q),q?col(pool({x,y:q.surfaceY-Math.min(.2,q.depth/2),z},3.14)):null];
    };
    for(let x=248;x<=292;x+=.25)for(let z=-12;z<=12;z+=.5)measured.push(probe(x,zOf(x,land.river)+z));
    const inlet=[x0-.001,x0,x0+.001].map(x=>probe(x,z0));
    const bridge=[[350,72],[349,71.5],[351,72.5],[345,73],[355.5,71]].map(([x,z])=>probe(x,z));
    const court=json(join(here,"studio/forge/rural-court.json"));
    const yard=[court.center,[340.4,106.5],[341.5,105]].map(([x,z])=>probe(x,z));
    const shoulders=[];
    for(let x=248;x<=292;x++)for(let d=16;d<=29;d++)shoulders.push(probe(x,zOf(x,land.river)+d));
    return {measured,shoulders,inlet,bridge,yard,walkSha:hash([deck,wood.positions,wood.indices,wood.feet]),feet:wood.feet.length};
  }finally{delete globalThis.location;await r.close();}
}
const a=await collect(base,false), b=await collect(here,true);
report.overlap={sampleCount:a.measured.length,wetCount:a.measured.filter(q=>q[1]!==null).length,
  sameColumns:hash(a.measured.map(q=>q.slice(1)))===hash(b.measured.map(q=>q.slice(1))),
  wetBedDeltas:a.measured.filter((q,i)=>q[1]&&q[0]!==b.measured[i][0]).length,
  dryShoulderChanges:a.shoulders.filter((q,i)=>q[1]===null&&b.shoulders[i][1]===null&&q[0]!==b.shoulders[i][0]).length,
  sameInlet:hash(a.inlet)===hash(b.inlet),sameBridge:hash(a.bridge)===hash(b.bridge),sameCourt:hash(a.yard)===hash(b.yard),
  sameDeckAndCollider: a.walkSha===b.walkSha, deckFootings:a.feet,s4Ports:1};
report.web=next.web;report.stableObjectsAndChunks=aFiles.length;
flush();
const o=report.overlap;
assert(o.sameColumns&&!o.wetBedDeltas&&o.sameInlet&&o.sameBridge&&o.sameCourt&&o.sameDeckAndCollider);
assert(o.wetCount>0&&o.dryShoulderChanges>0);
report.browser="NOT RUN on this additive composition. Base production browser and separately verified shoulder render evidence are retained.";
report.status="PASS scoped habitat overlap (production modules)";
flush();
console.log(JSON.stringify(report,null,2));
