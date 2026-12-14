// Run from G with a disposable B05 reference, not against an installed game.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from "node:fs";
import {join,resolve} from "node:path";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {loadForge} from "../tools/forge-loader.mjs";
const [zip,root]=process.argv.slice(2),read=n=>JSON.parse(readFileSync(n));
const sha=b=>createHash("sha256").update(b).digest("hex");
const {planCabinet}=await loadForge("/studio/forge/rural-room.ts");
const modelJob="5039b37ef23de32e004dff745b95c94b02ef7c1e402bcfec520b20cc2cbd9f7e";
const original=readFileSync(".studio-build/v01g/batches/mechanics/"+modelJob+".json");
assert.equal(sha(original),modelJob);
const model=Object.values(JSON.parse(original).models).find(m=>m.local.asset_type==="cupboard");
const source=n=>read(join(root,n)),layout=source("checks/v01-f/e/layout.json"),district="creekwind";
const index=source("studio/forge/rustic-probe.json");
assert.equal(index.zipSha256,"63432d37b06271fdc75ab0b853c33f352e9b4617a61e0e901729f32f82161a4e");
const seats=[],negative=[];
for(const row of index.rows){
  assert(!row.approved);
  const get=(k)=>{
    const b=readFileSync(join(root,".studio-build/v01b-private",row.id+"_"+k+".glb"));
    assert.equal(sha(b),row[k+"Sha"]);
    return JSON.parse(b.subarray(20,20+b.readUInt32LE(12))).scenes[0].extras.windstars_v01b;
  };
  const shell=get("lod0");
  assert.deepEqual(shell,get("col"));
  const plot=layout.plots.find(p=>p.model===shell.template);
  const make=(s=shell,m=model)=>planCabinet(district,plot,s,m);
  const out=make();seats.push(out);
  const test=(label,change,match)=>{
    const s=structuredClone(shell),m=structuredClone(model);
    change(s,m);assert.throws(()=>make(s,m),match);negative.push([plot.id,label]);
  };
  test("rear wall removed",s=>s.collision_boxes=s.collision_boxes.filter(b=>b.tag!=="wall_back"),/unobstructed/);
  test("duplicate level",s=>s.walkable_zones.push(s.walkable_zones.find(z=>z.level==="ground")),/ambiguous floor/);
  test("blocked footprint",s=>s.collision_boxes.push({tag:"bed",min:[-3,s.floor_y,-2.4],max:[3,1.4,-1.5]}),/unobstructed/);
  test("wrong opening",(_,m)=>m.local.mechanical_pivots[0].metadata.swing_angle_deg=90,/dimensions/);
  test("reach",(_,m)=>m.local.interaction_anchors[0].radius=.2,/unsafe/);
}
const dir=mkdtempSync(".rural-tests-");
try{
  function run(placements){
    const p=join(dir,"cabinet.json");
    writeFileSync(p,JSON.stringify({schema:"windstars.forge.rural-placements.1",district,placements}));
    const ret=JSON.parse(execFileSync("npm",["run","--silent","forge","--","rural-stage",resolve(zip),p,"pantry"]));
    const raw=readFileSync(ret.receipt);
    assert.equal(sha(raw),ret.sha256);assert.equal(ret.admitted,0);
    const d=JSON.parse(raw);
    assert.deepEqual(Object.keys(d.models),[model.id]);
    for(const inst of d.instances){
      assert.equal(inst.modelId,model.id);
      for(const key of Object.keys(inst.anchors))assert(key.startsWith(inst.instanceId+"/"));
    }
    return {sha256:ret.sha256,generated:ret.generated,models:Object.keys(d.models).length};
  }
  const rows=seats.map(s=>s.placement);
  const a=run(rows),b=run(rows.reverse());
  assert.equal(a.sha256,b.sha256);assert.equal(b.generated,0);
  console.log(JSON.stringify({schema:"ws.v01g.pantry.1",host:"b3a7c9adb187d4b1cd7f41d30805ea7a9176c2c5",
    shellZip:index.zipSha256,modelJob,uniqueModels:a.models,modelId:model.id,
    hash:sha(readFileSync("studio/forge/rural-room.ts")),layout:layout.source.districts,
    seats,negative,first:a,reversed:b,status:"HOLD",game:"NOT RUN",Android:"NOT RUN"},null,2));
}finally{rmSync(dir,{recursive:true});}
