import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {join,resolve} from "node:path";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
export const sourceWorld="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4";
export const preservedEast="6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c";
const trackRoots={
 "creekwind-south":"608833946ec505734f42bc4bec630bf36076318c0095e8411c67459154be0c6f",
 "village-south-extension":"71a327b36555d3aeaa1c454c524d175e66b63a0b9398a961216e738c8d71f1b2",
 "jade-south":"43150d9fe463c9d71f8a05d5b0ef62fc655a1ddd002aa56d54c7ecd50b81b4d3"
};
export async function makeSurfaceFlora(fieldRoot,recipePath,prefix,config={verify:true}) {
  const sourceBytes=read(join(fieldRoot,"districts.json"));
  assert.equal(sha(sourceBytes),sourceWorld,"not the reviewed simultaneous dual-service field");
  const frozen=JSON.parse(sourceBytes), original=frozen.find(d=>d.id==="creekwind");
  assert(original?.exterior?.tributary);
  const previous=config.previous?read(config.previous):null;
  const preserved=previous?JSON.parse(previous):[];
  if(previous) {
    assert.equal(sha(previous),preservedEast,"wrong original east scene stage");
    assert.equal(preserved.length,33);
    assert.deepEqual(config.regional?.map(x=>x.name),
      ["silver-ridge","tide-ledge","mirror-lake","north-ring","silver-foothills","jade-west-return"],
      "additional batches must know every active G worksite");
  }
  // Candidate records are included only in authoring occupancy and culling.
  // The district sent to the browser has never been modified.
  const base=frozen.map(a=>a===original?{...a,features:[...a.features,...preserved]}:a);
  const d=base.find(d=>d.id==="creekwind");
  const draft=json(recipePath), plots=json("studio/examples/creekwind-layout.json");
  const sites=[
    ...plots.plots.map(p=>({id:p.id,center:p.center,
      radius:Math.hypot(plots.envelopes[p.model].visibleX,plots.envelopes[p.model].visibleZ)+.95})),
    ...plots.reserves
  ];
  const rail=[];
  // Reuse the actual sealed stripping and bridge parts as geographic
  // exclusions. Geometry-only sites (Jade West) do not have earthwork files.
  const guarded=config.regional??[];
  const guards={...trackRoots,...Object.fromEntries(guarded.map(p=>[p.name,p.works??p.geometry]))};
  for(const [key,pin] of Object.entries(guards)){
    const geometry=guarded.find(p=>p.name===key)?.geometry;
    const b=read("studio/examples/m02/"+key+(geometry?".geometry.json":".earthwork.json"));
    assert.equal(sha(b),pin,"movable work must supply current rail guard");
    const data=JSON.parse(b),earth=geometry?data.construction:data;
    for(const s of earth.strips)rail.push(s.rows);
    if(geometry){
      assert.equal(key,"jade-west-return");
      for(const stop of earth.stops)rail.push(stop.approach.rows);
      for(const part of earth.parts){
        const r=Math.hypot(part.widthM,part.depthM)*.5;
        rail.push([part.from,part.to].map(([x,y,z])=>({left:[x-r,y,z],right:[x+r,y,z]})));
      }
    }
  }
  const glb=read(join(fieldRoot,"web/scenery.glb"));
  assert.equal(glb.toString("ascii",0,4),"glTF");
  const g=JSON.parse(glb.toString("utf8",20,20+glb.readUInt32LE(12)));
  function mounted(name){
    const found=g.nodes.filter(n=>n.name===name);
    assert.equal(found.length,1,"actual scenery model missing or ambiguous: "+name);
    const output=[];
    const visit=n=>{
      if(n.mesh!==undefined)output.push(...g.meshes[n.mesh].primitives);
      for(const i of n.children??[])visit(g.nodes[i]);
    };
    visit(found[0]);assert(output.length);
    const materials=[...new Set(output.map(p=>p.material))];
    const textureIndices=materials.flatMap(i=>{
      const m=g.materials[i],p=m.pbrMetallicRoughness??{};
      return [p.baseColorTexture?.index,p.metallicRoughnessTexture?.index,m.normalTexture?.index,m.emissiveTexture?.index,m.occlusionTexture?.index].filter(Number.isInteger);
    });
    const imageIndices=[...new Set(textureIndices.map(i=>g.textures[i].source))];
    assert(imageIndices.every(i=>Number.isInteger(i)&&g.images[i]?.bufferView!==undefined),"expected bundled own textures");
    return {name,geometryMaterialPrimitives:output.length,materials:materials.map(i=>g.materials[i].name),
      imageIds:imageIndices,existingEmbeddedImageBytes:imageIndices.reduce((n,i)=>n+g.bufferViews[g.images[i].bufferView].byteLength,0),
      triangles:output.reduce((n,p)=>n+g.accessors[p.indices??p.attributes.POSITION].count/3,0)};
  }
  const observed=Object.fromEntries([...new Set(draft.groups.flatMap(q=>q.models))].map(q=>[q,mounted(q)]));
  const beforeNodeEnv=process.env.NODE_ENV;
 const server=await createServer({root:resolve("."),configFile:false,appType:"custom",logLevel:"error",
    server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
    define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
  globalThis.location={search:"?studio=2",hash:"",origin:"http://forge-local",pathname:"/"};
  globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:base,id:"creekwind",start:d.start})};
  try{
    const {deploySurfaceFlora}=await server.ssrLoadModule("/studio/forge/surface-flora-batch.ts");
    const before=JSON.stringify(base);
    const res=deploySurfaceFlora(base,draft,sites,rail);
    assert.equal(JSON.stringify(base),before,"base must remain read-only");
    const stripped=res.districts.map(a=>a.id===d.id?{...a,features:a.features.slice(0,d.features.length)}:a);
    assert.deepEqual(stripped,base,"old terrain, roads, water, regions and structures are immutable");
    assert.deepEqual(res.districts.map(a=>a.id===d.id?{...a,features:a.features.slice(0,original.features.length)}:a),
      frozen,"original world and first batch must not move");
    if(previous) {
      const before=JSON.stringify(res.districts.find(a=>a.id===d.id).features.slice(original.features.length,d.features.length))+"\n";
      assert.equal(sha(before),preservedEast,"existing 33 locations or material keys changed");
    }
    const issued=JSON.stringify(res.districts)+"\n";
    const deterministic=JSON.stringify(deploySurfaceFlora(base,draft,sites,rail).districts)+"\n";
    assert.equal(issued,deterministic);
    const budgetRecords=Object.values(observed);
    const byID=Object.fromEntries(res.features.map(q=>[q.id,q.model]));
    const measured=Object.values(byID).reduce((n,m)=>n+observed[m].triangles,0);
    assert.equal(measured,res.report.triangles,"catalog versus actual embedded geometry differs");
    const negatives=[];
    if(config.verify){
      const cases=[
        ["duplicate group",q=>q.groups[1].id=q.groups[0].id,/duplicate/],
        ["unsupported wet pocket",q=>Object.assign(q,{minimumOnGround:1,groups:[{...q.groups[0],center:[338.8,66.7],radius:.65}]}),/minimum/],
        ["forego existing role/hash",q=>q.groups[0].models=["Grass_Wispy_Short"],/未审核|already mounted/],
        ["too little triangle budget",q=>q.budget.triangles=1,/minimum/],
        ["looser rail keepout",q=>q.clearance.railM=1.4,/loosened/]
      ];
      for(const [name,change,want] of cases){
        const bad=structuredClone(draft);change(bad);
        assert.throws(()=>deploySurfaceFlora(base,bad,sites,rail),want,name);negatives.push(name);
      }
    }
    const instances=JSON.stringify([...preserved,...res.features])+"\n";
    const report={schema:"windstars.u01.surface-flora.receipt/1",sourceWorld,recipeSha256:sha(read(recipePath)),
      worldOverlaySha256:sha(issued),instancePayloadSha256:sha(instances),sameInputRepeat:true,
      ...(previous?{preservedPayload:{sha256:preservedEast,count:33},combinedInstances:33+res.features.length}:{}),
      protectedFieldsByteSemantics:"unchanged after removing exactly the additions",
      scenes:{stockSceneryGlbSha256:sha(glb),textureObjectsAdded:0,actualNewInstanceTriangles:measured,
        sourceUnits:budgetRecords,
        maximumAffectedBatchDraws:res.report.nativeCells.reduce((n,s)=>n+observed[s.split("/")[0]].geometryMaterialPrimitives,0),
        existingImageUnique:[...new Set(budgetRecords.flatMap(v=>v.imageIds))].sort((a,b)=>a-b),
        book:"Asset totals are instance costs, not new package binaries. Actual before/after render counts in touch receipt."},
      activeRailGeometry:guards,negativeCases:negatives,...res.report,
      changes:res.features,release:"NOT RUN; no automatic admission",android:"NOT RUN"};
    write(prefix+".districts.json",issued,{flag:"wx",mode:0o600}); // audited counterfactual, never the runtime field
    write(prefix+".instances.json",instances,{flag:"wx",mode:0o600});
    write(prefix+".scenery.json",JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600});
    console.log("U01 scene batch",report.id,report.groups,report.instances,report.triangles,report.worldOverlaySha256);
    return {path:prefix+".instances.json",fingerprint:report.instancePayloadSha256};
  }finally{
    delete globalThis.location;delete globalThis.sessionStorage;
    await server.close();
    if(beforeNodeEnv===undefined)delete process.env.NODE_ENV;
    else process.env.NODE_ENV=beforeNodeEnv;
  }
}
