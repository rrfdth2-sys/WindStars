// Real V01-E district + ordinary Forge rural-stage CLI. No formal map writes.
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from "node:fs";
import {join,resolve} from "node:path";
import assert from "node:assert/strict";
import {loadForge} from "../tools/forge-loader.mjs";
const read=p=>JSON.parse(readFileSync(p)),sha=b=>createHash("sha256").update(b).digest("hex");
const key=o=>sha(JSON.stringify(o));
const zip=resolve(process.argv[2]);
const region=read(process.argv[3]),layout=read(process.argv[4]),spec=read("studio/examples/rural-garden.json");
assert.equal(key(region),"2ef6898aa8b03c6259b0ee4a069b1fe9f5a9df4e039394588ba539a11d37f135");
assert.equal(key(layout),"75c01bfca52bea32f7a476100f40f88d2ecefb5ea17b3f03c02072b62da6a30f");
const {planGarden}=await loadForge("/studio/forge/rural-garden.ts");
const tmp=mkdtempSync(".rural-tests-");
try{
  function stage(job,input) {
    const path=join(tmp,job+".json");
    writeFileSync(path,JSON.stringify(input));
    const receipt=JSON.parse(execFileSync("npm",["run","--silent","forge","--","rural-stage",zip,path,job]));
    const raw=readFileSync(receipt.receipt);
    assert.equal(sha(raw),receipt.sha256);assert.equal(receipt.admitted,0);
    return {key:receipt.sha256,content:JSON.parse(raw),generated:receipt.generated};
  }
  const district=layout.district;
  const kit=stage("prototypes",{schema:"windstars.forge.rural-placements.1",district,
    placements:Object.entries(spec.recipes).map(([name,params])=>(
      {instanceId:district+"/"+name,position:[0,0,0],yawDeg:0,params}))});
  const plan=planGarden(spec,layout,region,kit.content);
  assert.deepEqual(plan,planGarden(spec,layout,region,kit.content));
  const negative=[];
  for(const [label,edit,err] of [
     ["wrong reserve",x=>x.reserve="cw-common",/reserve/],
     ["crop count",x=>x.berms[0].slots.pop(),/count/],
     ["stolen aisle",x=>x.berms[0].offset_m[1]=-.78,/aisle/],
     ["overlap",x=>x.berms[1].offset_m=x.berms[0].offset_m,/intersect/],
     ["encroaching path",(x,e,d)=>d.ways[0].points=[[310,19,114,"L0"],[310,19,116,"L0"]],/road/],
     ["unknown plant",x=>x.berms[0].slots[0]="gate",/plant/],
     ["stale field",(x,e,d)=>d.field.heights.fill(null),/terrain sample/],
     ["cliff foundation",(x,e,d)=>{
        const [x0,z0,x1]=d.field.bounds;
        d.field.heights[(115-z0)*(x1-x0+1)+(308-x0)]+=2;
      },/unsupported/],
     ["existing vegetation",(x,e,d)=>d.features.push({kind:"model",points:[[310,19,114,"L0"]]}),/occupied/]
  ]){
    const args=structuredClone([spec,layout,region,kit.content]);
    edit(...args);
    assert.throws(()=>planGarden(...args),err);negative.push(label);
  }
  const a=stage("garden",plan.input),b=stage("garden",plan.input);
  assert.equal(a.key,b.key);assert.equal(a.generated+b.generated,0);
  const staged=a.content;
  for(const pair of plan.sockets){
     const target=staged.instances.find(i=>i.instanceId===pair.child);
     const source=staged.instances.flatMap(i=>Object.entries(i.anchors)).find(([k])=>k===pair.mount);
     assert.equal(source[1].kind,"mount");
     assert.deepEqual(target.position,source[1].at);
  }
  const files=["studio/forge/rural-frame.ts","studio/forge/rural-garden.ts","studio/examples/rural-garden.json",
    "tests/v01g-garden.mjs","tools/forge-rural-contact.py","tools/forge-rural.py"];
  console.log(JSON.stringify({schema:"ws.v01g.garden-layout.1",sha256:a.key,kit:kit.key,
    files:Object.fromEntries(files.map(k=>[k,sha(readFileSync(k))])),district:key(region),layout:key(layout),
    reused:Object.keys(staged.models).length,placed:staged.instances.length,anchors:plan.sockets,
    negative,repeat:true,land:plan.supports,footprints:plan.footprints,margin_m:plan.margin_m,
    reserve:plan.reserve,yaw:plan.yawDeg,aisleWidth_m:plan.aisleWidth_m,
    admission:"HOLD",host:"NOT RUN",Android:"NOT RUN"},null,2));
}finally{
  rmSync(tmp,{recursive:true});
}
