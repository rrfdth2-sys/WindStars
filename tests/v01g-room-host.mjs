import assert from "node:assert/strict";
import {join} from "node:path";
import {createHash} from "node:crypto";
import fs from "node:fs";
const sha=b=>createHash("sha256").update(b).digest("hex");
const shelves=process.env.V01G_SHELVES==="1",contacts=shelves?18:6;
const cache=process.env.V01G_CACHE, key=shelves?"2a63454e83cd8404aaee78b8354416c55bb81111a1a95464ded565bc66e08429":"670344a5f103b8400c23622dcd9c847fc602bd75fd5cddc5655377e25bb32e2b";
const raw=fs.readFileSync(join(cache,"batches/pantry/"+key+".json"));
assert.equal(sha(raw),key);
const batch=JSON.parse(raw),model=Object.values(batch.models)[0];
const files={};
for(const layer of [model.lods.lod0,model.lods.col]){
  for(const k of [layer.sha256,...layer.textures]){
    const path=k===layer.sha256?"objects/"+k+".glb":"textures/"+k+".png";
    const data=fs.readFileSync(join(cache,path));assert.equal(sha(data),k);
    files[k]=data.toString("base64");
  }
}
export async function prepareRoom(page,initial=false){
  const overlay=await page.evaluate(async({batch,files,initial})=>{
    const {mountPantries}=await import("/studio/forge/rural-pantry.ts");
    const {p,world,phys,scene}=debug;
    const {homes}=window.lots;
    const payload=Object.fromEntries(Object.entries(files).map(([k,b])=>[k,Uint8Array.from(atob(b),c=>c.charCodeAt(0))]));
    const mount=(b=batch,h=homes,pos=p)=>mountPantries(scene,phys,world,pos,h,b,payload);
    const negative=[];
    const count=()=>phys.world.colliders.len();
    const reject=async(needle,fn)=>{
      const before=count(),objects=scene.children.length;
      try{await fn();}catch(e){
        if(!e.message.includes(needle)||before!==count()||objects!==scene.children.length)throw e;
        negative.push(needle);return;
      }
      throw Error("accepted "+needle);
    };
    if(initial){
      if(batch.schema.endsWith(".3")){
        const duplicate=structuredClone(batch);
        duplicate.schema="windstars.forge.rural-candidate.1";
        await reject("unreviewed pantry",()=>mount(duplicate));
        const filled=structuredClone(batch);
        Object.values(filled.models)[0].local.collision_boxes[4].max[2]=.18;
        await reject("shelf or frame gap",()=>mount(filled));
      }
      const broken=structuredClone(batch);
      broken.instances[0].position[1]+=.25;
      await reject("expired furniture seat",()=>mount(broken));
      await reject("ambiguous homes",()=>mount(batch,[homes[0],homes[0]]));
      await reject("occupied save",()=>mount(batch,homes,p.clone().set(...batch.instances[0].position)));
      const detached=homes.map(h=>({...h,probe:{...h.probe,colliders:[]}}));
      await reject("detached floor",()=>mount(batch,detached));
    }
    const before=count(),start=performance.now(),pantry=await mount();
    const ms=performance.now()-start;
    if(initial)await reject("duplicate furniture overlay",()=>mount());
    const traces={steps:0,moving:0,maxErrorM:0,maxAngle:0};
    const saved=world.tick;
    world.tick=function(p){
      saved.call(this,p);traces.steps++;
      for(const {rig} of pantry.units.values()){
        const s=rig.state();
        traces.moving+=+(s.phase>0&&s.phase<1);
        traces.maxErrorM=Math.max(traces.maxErrorM,s.positionErrorM);
        traces.maxAngle=Math.max(traces.maxAngle,s.angleErrorRad);
      }
    };
    window.shelf={
      status(id){
        const {home,rig}=pantry.units.get(id);
        const local=rig.localOf(p);
        const ray=(x,y)=>phys.ray(rig.world(p.clone().set(x,y,.6)),
          p.clone().set(0,0,-1).applyQuaternion(rig.visual.quaternion),1.1);
        const front=ray(.1,.7);
        const frame=rig.fixed.length===7?
          [-.25,0,.25].flatMap(x=>[.3,.61,.88,1.14,1.4].map(y=>ray(x,y))):[];
        const state=rig.state();
        return {inside:home.probe.inside(p),phase:state.phase,prompt:world.interact(p)?.prompt??null,
          local:local.toArray().map(x=>+x.toFixed(4)),toggles:state.toggles,refused:state.refused,front,frame,
          other:[...pantry.units].filter(([key])=>key!==id).map(([,u])=>u.rig.state().phase),
          grounded:phys.grounded};
      },
      release(){
        const n=count();world.tick=saved;pantry.release();
        return {removed:n-count(),traces};
      }
    };
    return {negative,colliders:count()-before,buffers:pantry.buffers,ms,
      plans:[...pantry.units].map(([id,{plan,rig,home}])=>({
        id,plan,fit:rig.fit,stand:home.probe.toWorld(p.clone().set(...plan.stand)).toArray()
      }))};
  },{batch,files,initial});
  assert.equal(overlay.buffers,2);assert.equal(overlay.colliders,contacts);
  assert(overlay.plans.every(({fit})=>fit.n>36&&fit.min>=-.0005&&fit.max<=.0005));
  return {key,overlay,events:[],source:Object.fromEntries([
    "src/main.ts","src/physics.ts","studio/forge/rustic-lots.ts","studio/forge/rustic-probe.ts",
    "studio/forge/rural-pantry.ts","studio/forge/rural-room.ts","studio/forge/rural-contact.ts",
    "studio/forge/rural-frame.ts","tests/v01g-room-host.mjs","tests/v01g-pantry-joint.mjs"
  ].map(p=>[p,sha(fs.readFileSync(p))]))};
}

export async function usePantry(page,result,id,align,drive,shot,orient){
  const {stand}=result.overlay.plans.find(r=>r.id===id);
  const around=await page.evaluate(id=>{
    const r=lots.select(id).probe;
    const unit=r.toWorld(debug.p.clone().set(0,0,0));
    return r.toWorld(debug.p.clone().set(1,0,0)).sub(unit).toArray();
  },id);
  const visit=async(label,touch=false)=>{
    await page.evaluate(()=>window.tick(performance.now()));
    if(touch){await page.tap("#F");await drive(31);}
    const snap=await page.evaluate(id=>shelf.status(id),id);
    result.events.push({id,label,...snap});console.log(id,label,JSON.stringify(snap));
    assert(snap.grounded&&snap.inside&&snap.other.every(x=>x===0));
    return snap;
  };
  const shift=async d=>align(stand[0]+d*around[0],stand[2]+d*around[2]);
  await shift(-.43);
  const block=await visit("occupied arc");
  assert.equal(block.prompt,"开启");
  const rejected=await visit("blocked by player",true);assert(rejected.refused===1&&rejected.phase===0);
  await shift(0);
  const closed=await visit("case seated");
  assert.equal(closed.prompt,"开启");
  const opened=await visit("touch cupboard",true);
  assert.equal(opened.phase,1);
  if(shelves){
    assert.equal(opened.frame.length,15);
    assert(Math.abs(opened.front-closed.front-.425)<.001);
    assert(closed.frame.every(d=>Math.abs(d-.375)<.001));
    assert(opened.frame.every((d,i)=>Math.abs(d-([1,3].includes(i%5) ? .433 : .8))<.001));
    await orient(.20);
  } else assert(Math.abs(opened.front-closed.front-.04)<.001);
  await shot(id+"-cupboard");
  if(shelves)await orient(0);
  const shut=await visit("close cupboard",true);assert.equal(shut.phase,0);
  assert.equal(shut.toggles,2);
  assert(Math.abs(shut.front-closed.front)<.001);
  assert(shut.frame.every((d,i)=>Math.abs(d-closed.frame[i])<.001));
  await shift(-.43);
}
export async function releaseRoom(page,r){
  r.unload=await page.evaluate(()=>window.shelf.release());
  assert.equal(r.unload.removed,contacts);
  const t=r.unload.traces;assert(t.steps>0&&t.maxErrorM<.0001&&t.maxAngle<.00001);
}
