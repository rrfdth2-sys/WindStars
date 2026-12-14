// DEV-only: actual E tile, imported models, old KCC, touch interaction and renderer.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
export async function testGarden({page,report,payload,cache,sha,step,draw,batch}){
  const raw=readFileSync(join(cache,"../../checks/v01g/garden-layout.json"));
  const layout=JSON.parse(raw);
  assert.equal(report.snapshot,layout.sha256);
  assert.equal(layout.district,report.overlay.district);
  assert.equal(report.overlay.reserve.id,layout.reserve);
  const files={};let bytes=0;
  for(const m of Object.values(batch.models)){
    for(const k of m.local.asset_type.startsWith("crop_")?["lod0","col","lod1"]:["lod0","col"]){
      const {sha256:h,textures,mode}=m.lods[k];
      if(!h){assert(k==="col"&&mode==="none");continue;}
      files[h]??=payload(h);
      for(const t of textures)files[t]??=payload(t,true);
    }
  }
  for(const f of Object.values(files))bytes+=Buffer.from(f,"base64").length;
  for(const p of ["studio/forge/rural-cultivation.ts","studio/forge/rural-section.ts",
       "tests/v01g-garden-host.mjs","tests/v01g-textures.mjs","src/cartography/active.ts","src/nature.ts","src/eco.ts","src/scatter-trial.ts"])report.overlay.files[p]=sha(readFileSync(p));
  report.overlay.cartography="b74e0f4b1d5adee65c5fe48718587892db5e1fae";
  report.overlay.layout=sha(raw);
  report.setup="one setup warp outside closed gate; unopened -> real KCC walk blocked -> touch -> walk between both planted beds -> return -> touch -> close";
  report.host="V01-E earth-v1 + V01-B door classification / Chromium software WebGL / DEV combined field";
  const gate=batch.instances.find(r=>batch.models[r.modelId].local.asset_type==="fence_gate");
  const heading=Math.round(-gate.yawDeg*Math.PI/180/.005);
  await page.mouse.move(370,166);await page.mouse.down({button:"right"});
  await page.mouse.move(370+heading,166,{steps:12});await page.mouse.up({button:"right"});
  const preview=await page.evaluate(async({batch,sockets,files,gate})=>{
    const {mountGarden}=await import("/studio/forge/rural-cultivation.ts");
    const {height}=await import("/src/land.ts");
    const {scene,phys,p,world,game,camera,renderer}=debug;
    const buf=Object.fromEntries(Object.entries(files).map(([k,b])=>[k,Uint8Array.from(atob(b),c=>c.charCodeAt(0))]));
    const origin=p.clone().set(...gate.position),yaw=gate.yawDeg*Math.PI/180;
    const at=(x,y,z)=>p.clone().set(x,y,z).applyAxisAngle(p.clone().set(0,1,0),yaw).add(origin);
    const pos=at(0,0,2.3);
    game.warp(pos.x,height(pos.x,pos.z),pos.z,yaw);
    const {meadow,reserveMeadow}=await import("/src/nature.ts");
    // Verify clipping with existing seed and quality-prefix semantics. No copy
    // of the generator or hand-authored vegetation in this isolated check.
    const {undergrowth}=await import("/src/eco.ts");
    const grassTest=()=>{
      const grassScene=new scene.constructor(),grass=meadow(grassScene),shrubs=undergrowth(grassScene);
      const update=(x,z,q)=>{grass(x,z,q);shrubs(x,z,q);};
      const [x,,z]=gate.position;
      const refresh=()=>update(x,z,0);
      const capture=()=>grassScene.children.map(({geometry:g})=>{
        const n=g.attributes.position.count,indices=g.index?.array??null;
        if(indices&&(indices.length%3||indices.some(j=>j>=n)))throw Error("broken undergrowth index");
        const streams=indices?["position","shade","softness"]:["position","tint","sway"];
        return {streams:streams.map(k=>g.attributes[k].array),indices,prefix:Math.min(g.drawRange.count,n)};
      });
      const subset=(a,b,visible)=>{
        const capA=visible?a.prefix:a.streams[2].length,capB=visible?b.prefix:b.streams[2].length;
        let k=0;
        for(let i=0;i<capA&&k<capB;i++){
          if(a.streams[0][3*i]!==b.streams[0][3*k])continue;
          let same=true;
          for(let j=0;j<3;j++){
            const width=j===2?1:3;
            for(let m=0;m<width;m++)if(a.streams[j][i*width+m]!==b.streams[j][k*width+m])same=false;
          }
          if(same)k++;
        }
        return k===capB;
      };
      const compare=(a,b,strict=false)=>{
        const pool=[...a];
        for(const t of b){
          const j=pool.findIndex(s=>!!s.indices===!!t.indices&&(!strict||s.prefix===t.prefix&&
            s.streams[2].length===t.streams[2].length&&(!s.indices||s.indices.length===t.indices.length&&
            s.indices.every((v,k)=>v===t.indices[k])))
            &&subset(s,t,false)&&subset(s,t,true));
          if(j<0)throw Error("unrelated vegetation or quality prefix changed");
          pool.splice(j,1);
        }
        if(pool.length)throw Error("missing tile");
      };
      refresh();const prior=capture();
      const bounds=[x-3,z-3,x+3,z+3];
      let rejected=0;
      for(const mask of [{bounds:[x,z,x,z],contains:()=>true},
        {bounds,contains(){throw Error("bad patch");}}]){
        try{reserveMeadow(grassScene,mask);}catch(e){
          if(!/invalid meadow bounds|bad patch/.test(e.message))throw e;
          rejected++;
        }
        compare(prior,capture(),true);
      }
      const one=reserveMeadow(grassScene,{bounds,contains:(a)=>a<=x});
      refresh();const left=capture();
      const two=reserveMeadow(grassScene,{bounds,contains:(a)=>a>=x});
      refresh();const both=capture(),checks=two.inspect();
      compare(prior,left);compare(left,both);
      two.release();compare(left,capture(),true);
      // Evict masked tiles, then reload the same seed while a patch is active.
      update(x+45,z,0);refresh();compare(left,capture(),true);
      one.release();one.release();compare(prior,capture(),true);
      grassScene.children.forEach(m=>m.geometry.dispose());
      for(const mat of new Set(grassScene.children.map(m=>m.material)))mat.dispose();
      if(rejected!==2||!["meadow","undergrowth"].every(tag=>checks.some(t=>t.layer===tag&&t.removed>0)))throw Error("unexercised mask");
      return {tiles:prior.length,rejected,checks,prefix:"retained ordered subset",reload:"stable",release:"exact"};
    };
    const clip=grassTest();
    window.tick(performance.now());
    const count=()=>phys.world.colliders.len(),before=count(),children=scene.children.length;
    const negative=[];
    async function reject(needle,mutate){
      let data=structuredClone({batch,sockets});mutate(data);
      try{await mountGarden(scene,phys,data.batch,data.sockets,buf,height);}
      catch(e){
        if(!e.message.includes(needle)||count()!==before||scene.children.length!==children)throw e;
        negative.push(needle);return;
      }
      throw Error("unexpected pass "+needle);
    }
    await reject("duplicate crop slot",data=>data.sockets[0].mount=data.sockets[1].mount);
    await reject("bad model binding",data=>data.batch.models[gate.modelId].approved=true);
    await reject("not seated",data=>data.batch.instances.find(r=>r.instanceId===data.sockets[0].child).position[1]+=.25);
    let issued=0,trianglesIssued=0;
    const render=(far,groups=[])=>{
      issued=0;trianglesIssued=0;
      const c=camera.clone();
      c.position.copy(far?at(-4.7,6.4,8.9):at(-.2,3.45,1.2));
      c.lookAt(at(0,.27,-1.42));
      renderer.info.reset();const t=performance.now();renderer.render(scene,c);
      const {calls,triangles}=renderer.info.render,{textures,geometries}=renderer.info.memory;
      return {calls,triangles,textures,geometries,fieldDraws:issued,fieldTriangles:trianglesIssued,cpuSubmitMs:performance.now()-t,
        levels:groups.map(g=>g.getCurrentLevel()),colliders:count()};
    };
    render(false);render(true);
    const baseline=[render(false),render(true)];
    const {auditFieldTextures}=await import("/tests/v01g-textures.mjs");
    const {garden,retired,proof}=await auditFieldTextures({scene,phys,batch,sockets,buf,height,mountGarden});
    const probe=garden.gate,groups=garden.groups;
    // Count only what Three.js actually submits for this group. Other host LODs
    // depend on camera history, so subtracting scene totals is not reliable.
    for(const root of [...groups,...[...garden.rigs.values()].map(r=>r.visual)])root.traverse(node=>{
      if(!node.isMesh)return;
      node.onAfterRender=(_renderer,_scene,_camera,geometry,_material,group)=>{
        issued++;trianglesIssued+=(group?group.count:geometry.index.count)/3;
      };
    });
    const samples=[render(false,groups),render(true,groups),render(false,groups)];
    const old={tick:world.tick,interact:world.interact};
    const stats={steps:0,motionSteps:0,peakErrorM:0,peakAngleRad:0,climb:0,air:0,fly:0,swim:0,peakLateralM:0,contactMs:0,peakContactMs:0};
    const local=()=>probe.localOf(p);
    world.tick=function(p){
      old.tick.call(this,p);const t=performance.now(),phase=probe.state().phase;
      probe.tick(p,1/60);const dt=performance.now()-t,s=probe.state();
      stats.steps++;stats.motionSteps+=+(s.phase!==phase);
      stats.peakErrorM=Math.max(stats.peakErrorM,s.positionErrorM);
      stats.peakAngleRad=Math.max(stats.peakAngleRad,s.angleErrorRad);
      stats.contactMs+=dt;stats.peakContactMs=Math.max(stats.peakContactMs,dt);
      stats.peakLateralM=Math.max(stats.peakLateralM,Math.abs(local().x));
      stats.climb+=+game.climb;stats.air+=+(stats.steps>30&&game.air);
      stats.fly+=+game.fly;stats.swim+=+game.swim;
      if(![...p.toArray(),stats.peakErrorM,stats.peakAngleRad].every(Number.isFinite))throw Error("nonfinite");
    };
    world.interact=function(p){return old.interact.call(this,p)??probe.interaction(p);};
    window.fieldTest={
      details(){
        const c=camera.clone();
        if(local().z<-3){
          c.position.copy(at(-1.85,1.35,-4.65));c.lookAt(at(-.42,.18,-1.73));
        }else{
          c.position.copy(at(3.65,3.05,1.9));c.lookAt(at(0,.32,-1.4));
        }
        renderer.info.reset();renderer.render(scene,c);
      },
      run(n,goal){
        for(let i=0;i<n;i++){
          debug.simulate(1/60);
          if(goal&&(local().z-goal.to)*goal.sign>=0)break;
        }
        const q=local(),s=probe.state();
        return {at:q.toArray().map(v=>+v.toFixed(4)),phase:s.phase,toggles:s.toggles,
          prompt:world.interact(p)?.prompt??null,grounded:phys.grounded};
      },
      cover(){return garden.cover.inspect();},
      locate(){
        const pose=world.locate(p,yaw),restored=world.restore(pose);
        return {region:pose.region,errorMm:restored?+(restored.distanceTo(p)*1000).toFixed(4):null};
      },
      release(){
        Object.assign(world,old);garden.remove();
        return {stats,retired:retired(),delta:count()-before,children:scene.children.length-children,after:render(false)};
      }
    };
    return {textures:proof,info:garden.info,baseline,samples,negative,clip,actualMask:garden.cover.inspect()};
  },{batch,sockets:layout.anchors,files,gate});
  report.garden={...preview,uniqueBytes:bytes,objects:Object.keys(files).length,sequence:[],shots:{},roundtrips:[]};
  const g=report.garden,trace=async(label,promise)=>{
    const status=await promise;
    console.error(label,JSON.stringify(status));g.sequence.push({label,...status});return status;
  };
  const capture=async()=>{
    const pose=await page.evaluate(()=>window.fieldTest.locate());
    g.roundtrips.push(pose);
    assert.equal(pose.region,"windstars.base.network.creekwind");
    assert(pose.errorMm!==null&&pose.errorMm<=50,"field pose roundtrip");
  };
  console.error("resources",JSON.stringify({counts:g.info.counters,atlas:g.info.atlas,renders:g.samples}));
  assert(g.actualMask.some(t=>t.removed>0));
  assert(g.actualMask.every(t=>t.generated===t.removed+t.kept&&t.after<=t.before&&t.after>0));
  assert.equal(g.info.structures,6);
  assert.equal(g.info.roots.length,8);
  assert.equal(g.info.counters.contactless,3);
  assert.equal(g.info.cropBoxes,5);
  assert(g.info.staticError<.0001&&g.info.counters.farTriangles<g.info.counters.nearTriangles);
  const {before,after,alias,broken}=g.textures;
  assert.equal(before.refs,after.refs);assert(before.refs>0);
  assert.equal(before.closure,after.closure);
  assert.equal(before.observedPng,before.atlas.decoded);
  assert.equal(after.observedPng,after.atlas.decoded);
  assert(after.atlas.shared&&!before.atlas.shared);
  assert.equal(before.atlas.requests,after.atlas.requests);
  assert.equal(before.atlas.bound,after.atlas.bound);
  assert.equal(after.atlas.bound,after.atlas.decoded);
  assert(after.rgbaBytes<before.rgbaBytes&&after.observedPng<before.observedPng);
  assert(alias.independentSampler&&alias.sameImage&&broken.length===2);
  for(const [i,s] of g.samples.entries()){
    assert.equal(s.levels.length,8);
    assert(s.levels.every(k=>k===i%2),"actual LOD switch");
    assert.equal(s.colliders,g.samples[0].colliders);
    assert(s.fieldDraws>0&&s.fieldTriangles>0);
  }
  assert.equal(g.samples[0].fieldTriangles-g.samples[1].fieldTriangles,
    g.info.counters.nearTriangles-g.info.counters.farTriangles);
  await trace("settle",step(36));
  const stopped=await trace("closed gate",step(54,"w"));
  assert(stopped.at[2]>.25&&stopped.at[2]<.5&&stopped.grounded);
  await trace("retreat",step(18,"s",{to:.53,sign:1}));
  assert.equal((await trace("ready",step(16))).prompt,"开启");
  g.shots.front=await draw("cw-garden-control");
  await page.tap("#F");assert.equal((await trace("open",step(30))).phase,1);
  g.shots.open=await draw("cw-garden-open");
  const beyond=await trace("through both beds",step(160,"w",{to:-5,sign:-1}));
  assert(beyond.at[2]<=-5&&beyond.grounded);
  await trace("pause",step(15));await capture();
  g.shots.beds=await draw("cw-garden-beds");
  g.onsiteMask=await page.evaluate(()=>window.fieldTest.cover());
  assert(g.onsiteMask.filter(t=>t.layer==="meadow"&&t.removed>0).length>=2,"entry refresh over field seam");
  const back=await trace("return",step(190,"s",{to:.53,sign:1}));
  assert(back.at[2]>=.53&&back.grounded);
  await trace("ready to close",step(15));await page.tap("#F");
  const shut=await trace("close",step(30));assert(shut.phase===0&&shut.toggles===2);
  await capture();
  g.result=await page.evaluate(()=>window.fieldTest.release());
  console.error("release",JSON.stringify(g.result));
  const {stats:v,delta,children}=g.result;
  assert(v.peakErrorM<.0001&&v.peakAngleRad<.0001&&v.climb+v.air+v.fly+v.swim===0,"field contact");
  assert(v.peakLateralM<.16&&v.motionSteps>0);
  assert.equal(g.result.retired,after.observedPng);
  assert.equal(delta,0);assert.equal(children,0);
}
