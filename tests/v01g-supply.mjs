// Run inside an isolated, pre-staged F04d checkout. No new S4 field or copied water solver.
import {withBrowser} from "./browser.mjs";
import {pilot} from "./network-controls.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
import {cfg,d,project,base,sha,save} from "./v01-f-bridge.mjs";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const hash=b=>createHash("sha256").update(b).digest("hex");
const source=Object.fromEntries(["src/cartography/water/field.ts","src/cartography/water/tributary.ts",
  "studio/forge/settlement-trial.ts","studio/forge/rural-section.ts","studio/forge/rural-supply.ts",
  "tests/v01g-supply.mjs","tests/v01-f-bridge.mjs","src/main.ts"]
  .map(p=>[p,hash(readFileSync(p))]));
const real=sha([d]);
assert.equal(real,"47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b");
const f02=JSON.parse(readFileSync(".studio-build/f/roads/paired/districts.json"));
assert.equal(sha(f02),"f236ca4a67662e64a5057cbcf65d262c5f536817cc6501b1ecb51dbb3f6b2cb0");
assert.deepEqual(f02[0].exterior.tributary,d.exterior.tributary);
const key=JSON.parse(readFileSync("checks/v01-f/lots/garden-layout.json")).sha256;
const raw=readFileSync(".studio-build/f04-private/"+key+".json");
assert.equal(hash(raw),key);
const garden=JSON.parse(raw);
const plots=garden.instances.filter(i=>garden.models[i.modelId].local.asset_type==="farm_plot").map(i=>{
  const id=i.instanceId+"/hydrology_inlet";return {id,at:i.anchors[id].at};
});
assert.equal(plots.length,2);
const start=project.areas[0].ways.find(w=>w.id==="cw-ring").nodes[0];
const receipt={schema:"ws.v01g.supply.1",source,host:"F04d 988a9197bea539612819978361481d5491110c4b",
  dry:sha(base),f02:sha(f02),paired:real,unchangedTributary:sha(d.exterior.tributary),key,
  scope:"static S4 + actual mounted trough. No W11 step, no flow credit or terrain writes.",
  admission:"HOLD",android:"NOT RUN",w11Integration:"NOT RUN"};
await withBrowser(async(page,_context,_baseURL,browser)=>{
  const errors=[];
  page.on("pageerror",e=>errors.push(String(e)));
  await page.addInitScript(c=>{
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(c));
    localStorage.setItem("windstars.save.2","production-untouched");
  },{...cfg,start});
  const {drive}=await pilot(page,{url:"/?studio=2&creekTrial=1",start:[start[0],start[2]]});
  await drive(35);
  const result=await page.evaluate(async plots=>{
    const [{settlementOf},{inspectGravityFeed},{gravity},{exteriorDistricts}]=await Promise.all([
      import("/studio/forge/settlement-trial.ts"),import("/studio/forge/rural-supply.ts"),
      import("/src/cartography/water/field.ts"),import("/src/cartography/active.ts")]);
    const {world,phys,p,waters}=debug;
    const field=settlementOf(world).garden;
    const stream=exteriorDistricts[0].exterior.tributary;
    const [section]=field.info.channels;
    const rig=field.rigs.get(section.id.split("/reach")[0]);
    const stamp=()=>JSON.stringify([waters.plan,exteriorDistricts,phys.world.colliders.len(),p.toArray(),
      localStorage.getItem("windstars.save.2"),sessionStorage.getItem("windstars.save.2")]);
    const previous=stamp();
    const samples=[0,5.25,37.125].map(t=>inspectGravityFeed(stream,section,plots,waters.surface,gravity,t));
    const [x,y,z]=section.inlet.invert_m,[u,v,w]=section.outlet.invert_m;
    const checks=[];
    for(let i=1;i<32;i++){
      const f=i/32,xx=x+(u-x)*f,zz=z+(w-z)*f,yy=y+(v-y)*f;
      const hit=phys.world.castRay({origin:{x:xx,y:yy+.2,z:zz},dir:{x:0,y:-1,z:0}},.4,true);
      if(!hit||hit.collider!==rig.fixed[0])throw Error("missing live bed "+i);
      if(waters.surface(xx,zz,0)!==null)throw Error("wet test reach");
      checks.push(hit.timeOfImpact-.2);
    }
    return {samples,section,gravity,same:previous===stamp(),home:world.locate(p,0).region,
      bed:{dryPoints:checks.length,maxError_m:Math.max(...checks.map(Math.abs))},
      guard:localStorage.getItem("windstars.save.2")==="production-untouched"};
  },plots);
  assert.deepEqual(errors,[]);assert(result.same&&result.guard);
  assert.equal(result.home,"windstars.base.network.creekwind");
  assert(result.bed.maxError_m<.001&&result.bed.dryPoints===31);
  for(const s of result.samples){
    assert.equal(s.status,"HOLD");
    assert(s.deficits.freeSurface_m>3&&s.deficits.idealSampleHead_m>3);
    assert.equal(s.nodes.length,d.exterior.tributary.points.length);
    assert.deepEqual(s.reasons,["NO_FREE_SURFACE_HEAD","NO_SAMPLED_HEAD_EVEN_LOSSLESS","NO_DIRECT_INLET","DISTRIBUTOR_REQUIRED"]);
    assert(s.beds.every(b=>b.horizontalGap_m>1&&b.waterId===null));
  }
  Object.assign(receipt,{chromium:browser.version(),real:result});
});
const {inspectGravityFeed:inspect}=await loadForge("/studio/forge/rural-supply.ts");
const {section,gravity}=receipt.real;
const [x,y,z]=section.inlet.invert_m,baseY=y+.08;
const fake={version:1,id:"test",source:"spring",flowTo:"tail",points:[[x,baseY,z],[x+3,baseY,z]]};
const joined=[{id:plots[0].id,at:section.outlet.invert_m}];
const surface=()=>({body:{id:"test",layer:"L0"},surfaceY:baseY,bedY:baseY-.3,depth:.3,current:{x:0,y:0,z:0}});
const valid=inspect(fake,section,joined,surface,gravity);
assert.equal(valid.status,"ROUTE_PROOF_REQUIRED");
const negative=[];
function refused(label,fn,expected){assert.throws(fn,expected);negative.push(label);}
refused("uphill",()=>inspect({...fake,points:[[x,baseY,z],[x+3,baseY+.01,z]]},section,joined,surface,gravity),/bad creek/);
refused("corrupt grade",()=>inspect(fake,{...section,grade:.7},joined,surface,gravity),/invalid inspected/);
refused("port swap",()=>inspect(fake,{...section,inlet:section.outlet},joined,surface,gravity),/invalid inspected/);
refused("duplicate bed",()=>inspect(fake,section,[...joined,...joined],surface,gravity),/invalid plot/);
refused("world gravity",()=>inspect(fake,section,joined,surface,0),/field constants/);
refused("dry",()=>inspect(fake,section,joined,()=>null,gravity),/unrelated/);
refused("other body",()=>inspect(fake,section,joined,()=>({...surface(),body:{id:"mirror",layer:"L0"}}),gravity),/unrelated/);
refused("lower layer",()=>inspect(fake,section,joined,()=>({...surface(),body:{id:"test",layer:"L-2"}}),gravity),/unrelated/);
refused("level mismatch",()=>inspect(fake,section,joined,()=>({...surface(),surfaceY:baseY+.01}),gravity),/S4 reading/);
refused("NaN",()=>inspect(fake,section,joined,()=>({...surface(),current:{x:NaN,y:0,z:0}}),gravity),/S4 reading/);
const far=inspect(fake,section,plots,surface,gravity);
assert.deepEqual(far.reasons,["DISTRIBUTOR_REQUIRED"]);
receipt.synthetic={negative,positive:valid.status,disconnected:far.reasons};
save("rural-supply",receipt);
console.log(receipt.real.bed,receipt.real.samples[0].deficits,negative.length);
