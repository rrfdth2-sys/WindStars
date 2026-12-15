// Validate the *incremental* habitat change against e7a520b (withHabitat=false).
// Not a second host; terrain + Rapier use the real root runtime.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { Vector3 as V } from "three";
import { createServer } from "vite";

const id = process.argv[2];
assert(/^[a-z0-9][a-z0-9_-]{1,48}$/.test(id));
const data = fs.readFileSync(".studio-build/f/production/"+id+"/districts.json");
const d = JSON.parse(data).find(q=>q.id==="creekwind");
const sha = b=>createHash("sha256").update(b).digest("hex");
const server=await createServer({
  configFile:false, logLevel:"error", appType:"custom",
  ssr:{noExternal:["@dimforge/rapier3d-compat"]},
  server:{middlewareMode:true, hmr:false, watch:null},
  optimizeDeps:{noDiscovery:true,include:[]},
  define:{__WS_PRIVATE_CREEK__:"false"},
});
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:[d],id:d.id,start:d.start})};
try {
  const {riverPass:pass, priorSurvey, river, height, reserved}=
    await server.ssrLoadModule("/src/land.ts");
  const {ravineTransition,hillsideClusters}=await server.ssrLoadModule("/src/cartography/valley-pass.ts");
  const {habitatPlants,sampleFoot,slope}=await server.ssrLoadModule("/src/cartography/ravine-habitat.ts");
  const {timberBend}=await server.ssrLoadModule("/src/cartography/timber-bend.ts");
  const {onSpan}=await server.ssrLoadModule("/src/cartography/paths.ts");
  const {plotsClear}=await server.ssrLoadModule("/src/world/strata.ts");
  const {initPhysics,Physics}=await server.ssrLoadModule("/src/physics.ts");
  const {blockers}=await server.ssrLoadModule("/src/nature.ts");
  const raw=JSON.parse(fs.readFileSync("src/world/plots.json","utf8"));
  const before=ravineTransition(d,river,priorSurvey,false);
  assert.deepEqual(pass.deck,before.deck);
  assert.deepEqual(pass.approaches,before.approaches);
  const wood=timberBend(pass.deck,height);
  assert.deepEqual(wood,timberBend(before.deck,before.height));
  const strips=[...pass.approaches,pass.deck.points].flatMap(a=>a.slice(1).map((p,i)=>[a[i],p]));
  const tributary=d.exterior.tributary.points;
  let changed=0, maximum=0, cutSum=0, gentleBefore=0, gentleAfter=0, tinted=0, steep=0, unchangedCliff=0;
  for(let x=104;x<=308;x++)for(let z=-34;z<=80;z++){
    const a=before.height(x,z), b=height(x,z), sh=pass.habitatAt(x,z);
    const g0=slope(before.height,x,z,1), g1=slope(height,x,z,1);
    if(g0>1.3){steep++; if(a===b)unchangedCliff++;}
    if(sh?.soil>.27){
      tinted++;
      assert(sh.grade<.87 && b>2);
    }
    if(pass.habitatSites.some(q=>Math.hypot(q.x-x,q.z-z)<q.radius*.72)&&pass.habitatSafe(x,z,.35)){
      if(g0<.58)gentleBefore++;
      if(g1<.58)gentleAfter++;
    }
    if (a===b) continue;
    changed++;
    assert(a>b && a-b<=.881 && b>2);
    assert(x>=144 && x<273 && z>=-25 && z<60);
    assert(!((x>=213&&x<=223)&&(z>=35&&z<=55)));
    assert(!strips.some(([p,q])=>onSpan(x,z,p,q).d<6.95));
    maximum=Math.max(maximum,a-b);
    cutSum+=a-b;
  }
  assert(changed>100&&changed<460&&gentleAfter>gentleBefore);
  assert(unchangedCliff/steep>.991 && tinted>=300 && tinted<=900);
  let exactProtected=0;
  for(let x=112;x<303;x+=.4)for(let z=-30;z<78;z+=.4){
    const wet=x<256?Math.abs(z-river(x))<=12:
      tributary.slice(1).some((q,i)=>onSpan(x,z,tributary[i],q).d<=12);
    if(!wet && !strips.some(([p,q])=>onSpan(x,z,p,q).d<6))continue;
    assert.equal(height(x,z),before.height(x,z));
    assert(!pass.habitatAt(x,z));
    exactProtected++;
  }
  function seedOld(pass) {
    return raw.plants.filter(([x,z,s])=>!plotsClear(x,z)&&!pass.clear(x,z,2.4*s)&&!pass.cliff(x,z))
      .map(([x,z,s])=>[x,z,0.34*s,pass.height(x,z),pass.height(x,z)+5*s]);
  }
  const original=seedOld(pass);
  for(const row of seedOld(before))if(strips.some(([p,q])=>onSpan(row[0],row[1],p,q).d<6)){
    assert(original.some(q=>q.every((v,i)=>v===row[i])));
  }
  const existing=hillsideClusters(pass,reserved,original);
  assert.deepEqual(existing,hillsideClusters(before,reserved,seedOld(before)));
  const occupied=[
    ...original, ...raw.stones.map(([a,b,s])=>[a,b,.55*s]),
    ...existing.trees.map(t=>[t.x,t.z,1.42]),
  ];
  const canGrow=(x,z,pad)=>pass.habitatSafe(x,z,pad)&&!reserved(x,z,pad);
  const fresh=()=>habitatPlants(pass.habitatSites,pass.habitatGround,canGrow,pass.habitatAt,occupied);
  const {trees,bushes}=fresh();
  assert.deepEqual({trees,bushes},fresh(), "fixed habitat seed changed");
  assert(trees.length>=5 && trees.length<=10 && bushes.length>=25 && bushes.length<=36);
  const bare=()=>1;
  const sterile=habitatPlants(pass.habitatSites,(x,z)=>x*1.7+z*0.5,bare,
    ()=>({soil:1,sun:.4}),[]);
  assert.deepEqual(sterile,{trees:[],bushes:[]});
  const wet=habitatPlants(pass.habitatSites,height,()=>false,pass.habitatAt,[]);
  assert.deepEqual(wet,{trees:[],bushes:[]});
  await initPhysics();
  const ground=new Physics();
  let rootGap=0, rootGrade=0;
  const measurements=[];
  for(const t of [...trees,...bushes]){
    const span=t.kind==="tree"?.48:t.kind==="bush"?.29:.19;
    const foot=sampleFoot(pass.habitatGround,t.x,t.z,span);
    const allowance=t.kind==="tree"?.59:t.kind==="bush"?.66:.8;
    const embed=foot.y-t.root;
    assert(foot.grade<=allowance&&embed>.05&&embed<=.171&&canGrow(t.x,t.z,0.8));
    let gap=0;
    for(const [x,z] of [[t.x,t.z],[t.x+span,t.z],[t.x-span,t.z],[t.x,t.z+span],[t.x,t.z-span]]){
      const y=pass.habitatGround(x,z);
      ground.stream(new V(x,y,z));ground.world.step();
      const hit=ground.ray(new V(x,y+1,z),new V(0,-1,0),2.4);
      gap=Math.max(gap,Math.abs(1-hit));
    }
    assert(gap<.032, JSON.stringify({kind:t.kind,x:t.x,z:t.z,gap}));
    rootGap=Math.max(rootGap,gap);
    rootGrade=Math.max(rootGrade,foot.grade);
    measurements.push({kind:t.kind, model:t.model, xyz:[t.x,t.root,t.z], grade:foot.grade, embed, rapierRootGap:gap});
  }
  // Spot-check the protected views/old travel and an actual new trunk after
  // installing the same 0.30s × 4s streamed cylinder as world/scenery.
  for(const t of [...existing.trees,...trees])blockers.push([t.x,t.z,.30*t.scale,t.root,t.root+4*t.scale]);
  const phys=new Physics();
  phys.shell(wood.positions,wood.indices,0,true);
  phys.stream(new V(161.29,9.67,river(161.29)+9));phys.world.step();
  const poses=[
    [144,height(144,-8),-8],
    [161.29,4.3+23*.233,river(161.29)+9],
    [251,height(251,45),45],
    [296,height(296,66),66],
  ];
  for(const v of poses){
    phys.stream(new V(...v));phys.world.step();
    assert(phys.canStand(new V(v[0],v[1]+.02,v[2])));
  }
  for(const o of trees){
    phys.stream(new V(o.x,o.root,o.z));phys.world.step();
    assert(!phys.canStand(new V(o.x,height(o.x,o.z)+.02,o.z)));
  }
  console.log(JSON.stringify({
    schema:"windstars.ravine.habitat-qa.1", old:"e7a520b/1c5ade0", districtSHA:sha(data),
    status:"PASS scoped SSR and real Rapier terrain only", android:"NOT RUN", admission:"HOLD",
    habitatSites:pass.habitatSites.length, changedMetreVertices:changed, maximumCutMetres:maximum, fill:0, cutSum,
    originalSteep:steep,unchangedSteep:unchangedCliff,tintedVertices:tinted, gentleBefore,gentleAfter,
    exactProtected:exactProtected, sameTimber:sha(JSON.stringify(wood)), oldFootingProbes:poses,
    newTrees:trees.length,newBushes:bushes.filter(t=>t.kind==="bush").length,newCreviceFerns:bushes.filter(t=>t.kind==="crevice").length,
    roots:measurements, rootGrade, rootGap, terrainRays:measurements.length*5,
    controls:["Artificial sheer slope rejected all instances", "Excluded wet ground rejected all instances", "5-sample root gap and installed trunk negative checks"]
  },null,2));
} finally {await server.close();}
