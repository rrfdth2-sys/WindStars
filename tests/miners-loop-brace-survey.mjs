import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {manual,ready,withBrowser} from "./browser.mjs";
const [file,out]=process.argv.slice(2);
assert(file&&out,"usage: node tests/miners-loop-brace-survey.mjs cooked-districts.json output.json");
const districts=JSON.parse(readFileSync(file)), sha=createHash("sha256").update(JSON.stringify(districts)).digest("hex");
assert.equal(sha,"928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080");
const ids=["west-brace","east-brace","crosscut-west","crosscut-east"];
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(data=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({
  districts:data,id:"windstars-underground-review",start:[-116.9,-9.7,-90.75,"L-1"],hour:21.45,weather:0})),districts);
 await page.goto("/?studio=2");await ready(page);
 const receipt=await page.evaluate(async ids=>{
  const R=(await import("/tests/g07-m01-rapier-ref.fixture.ts")).default;
  const T=await import("/node_modules/.vite/deps/three.js");
  const {studies}=await import("/src/cartography/active.ts");
  const {offsetAt,walkingBand}=await import("/src/cartography/geology.ts");
  const {cellAt}=await import("/src/cartography/cells.ts");
  const {fitMine}=await import("/src/cartography/mine-kit.ts");
  const {phys,p,world,scene}=debug,V=p.constructor;
  const ownerByData=new Map();
  const locateOwner=c=>{
   if(ownerByData.has(c.handle))return ownerByData.get(c.handle);
   const vertices=c.shape?.vertices, indices=c.shape?.indices;
   const owners=[];
   if(vertices&&indices)scene.traverse(o=>{
    const a=o.geometry?.attributes?.position?.array,i=o.geometry?.index?.array;
    if(a?.length===vertices.length&&i?.length===indices.length&&a.every((x,k)=>x===vertices[k])&&i.every((x,k)=>x===indices[k]))owners.push(o.name||"(unnamed)");
   });
   ownerByData.set(c.handle,owners);
   return owners;
  };
  const surfaces=["network/rock","network/geology"].map(s=>scene.getObjectByName(s)).filter(Boolean);
  const r=(x)=>+x.toFixed(5);
  const ray=(x,y,z,d,max)=>{
   const a=new V(x,y,z),dir=new V(0,d,0);
   const hit=phys.world.castRayAndGetNormal(new R.Ray(a,dir),max,true,undefined,undefined,phys.capsule);
   const visual=new T.Raycaster(a,dir,.003,max).intersectObjects(surfaces,false)[0];
   return {shape:hit?.collider.shape?.type??null,owner:hit?locateOwner(hit.collider):[],normalY:hit?r(hit.normal.y):null,
    y:hit?r(y+d*hit.timeOfImpact):null,
    visual:visual?{y:r(visual.point.y),owner:visual.object.name,normalY:r(visual.face?.normal?.y??0)}:null};
  };
  const study=studies[0].caveStudy, frames=[];
  for(const id of ids){
   const f=study.fittings.find(o=>o.id===id),c=cellAt(...f.at),bed=study.beds.find(b=>b.target===c.id);
   if(f.kind!=="brace"||c.id!=="miners-loop"||f.support)throw Error("Unexpected fitting scope: "+id);
   const base=c.floor(...f.at), floor=base;
   const vertices=[];
   fitMine(f,base,bed,{face:p=>vertices.push(...p),glow(){},ore(){}},true);
   const low=Math.min(...vertices.map(p=>p[1])),high=Math.max(...vertices.map(p=>p[1]));
   const sides=[];
   for(const side of [-1,1]){
    const samples=[];
    for(const shift of [-.50,-.35,-.20,0,.25,.50,.75,1,1.25,1.5])
     for(const s of [-.23,0,.23]){
      const a=side*(f.span*.5+shift),[x,z]=offsetAt(f,s,a),q=new V(x,floor,z);phys.stream(q);
      const at=cellAt(x,z), old=world.locate(q,0);
      samples.push({shift,s,a:r(a),xz:[r(x),r(z)],cell:at?.id??null,dryCell:at?.layer==="L-1",
       foot:ray(x,floor+.80,z,-1,1.32),roof:ray(x,high+.07,z,1,7.25),
       headroom:ray(x,floor+.10,z,1,7.25),stand:phys.canStand(q),restore:world.restore(old)?.toArray().map(r)??null});
     }
    sides.push({side,samples});
   }
   const corridor=[];
   for(const s of [-2,-1.5,-1,-.5,0,.5,1,1.5,2])
    for(const a of [-1.65,-1.35,-1,-.65,0,.65,1,1.35,1.65]){
     const [x,z]=offsetAt(f,s,a),q=new V(x,floor,z);phys.stream(q);
     const old=world.locate(q,.2);
     corridor.push({s,a,world:q.toArray().map(r),stands:phys.canStand(q),restore:world.restore(old)?.toArray().map(r)??null,
      layer:old.layer,region:old.region});
    }
   frames.push({f,base,low,high,stockGap:r(low-base),walkingBand,sides,corridor});
  }
  return {frames,readOnlyProbe:true,officialSlotUntouched:localStorage.length===0,start:p.toArray()};
 },ids);
 assert.equal(receipt.frames.length,4);assert(receipt.officialSlotUntouched);
 assert(receipt.frames.every(o=>o.stockGap>2.39&&o.corridor.some(p=>p.stands&&p.restore)));
 const report={mode:"exact B23 loop bearing survey, no fitting edit",districtSha:sha,...receipt};
 writeFileSync(out,JSON.stringify(report,null,2)+"\n");
 console.log(JSON.stringify({frames:report.frames.map(f=>[f.f.id,f.stockGap,
  f.sides.map(s=>[s.side,...s.samples.filter(a=>a.s===0).map(x=>[x.shift,x.foot.y,x.roof.y,x.stand,!!x.restore])])])}));
});
