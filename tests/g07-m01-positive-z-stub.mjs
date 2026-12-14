import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
import {pilot} from "./network-controls.mjs";

const [cooked,output]=process.argv.slice(2);
assert(cooked&&output,"usage: node tests/g07-m01-positive-z-stub.mjs exact-districts.json receipt.json");
const districts=JSON.parse(readFileSync(cooked));
const districtSha=createHash("sha256").update(JSON.stringify(districts)).digest("hex");
assert.equal(districtSha,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d");
const start=[-134,-9.7,-91,"L-1"];
await withBrowser(async page=>{
  await page.addInitScript(({districts,start})=>sessionStorage.setItem("windstars.studio.trial.2",
    JSON.stringify({id:"windstars-underground-review",districts,start,hour:14,weather:0})),{districts,start});
  await pilot(page,{url:"/?studio=2",start:[start[0],start[2]]});
  const data=await page.evaluate(start=>{
    const {p,phys,waters,world,scene,game}=debug,V=p.constructor,r=v=>+v.toFixed(5);
    const before=pilot.state();
    const ray=(q,v,m)=>phys.ray(q,new V(...v),m), probes=[];
    for(const dx of [-2.5,-1.25,-.125,0,.125,1.25,2.5]){
      for(let i=0;i<=10;i++){
        const z=start[2]+i*.5,x=start[0]+dx;
        const d=ray(new V(x,-9.08,z),[0,-1,0],1.5);
        const foot=d<1.5?-9.08-d:null;
        const q=new V(x,foot??-9.7,z);
        const head=ray(q.clone().add(new V(0,.085,0)),[0,1,0],12);
        probes.push({dx,z,foot:foot===null?null:r(foot),head:head<12?r(head+.085):null,
          stand:foot!==null&&phys.canStand(q),wet:!!waters.sample(q,1),
          region:world.locate(q,0).region});
      }
    }
    const forwardRays=[-.125,0,.125,1.25].flatMap(dx=>[.25,1,1.7,2.25].map(dy=>(
      {dx,dy,distance:r(ray(new V(start[0]+dx,start[1]+dy,start[2]),[0,0,1],5))}
    )));
    let maxZ=p.z,minY=p.y, climbed=0, air=0, trail=[];
    for(let i=0;i<100&&p.z<-86.2;i++){
      if(p.y<-10.10||p.y>-9.30||Math.abs(p.x-start[0])>.40||game.swim||world.layer(p)!=="L-1"||air>=5)break;
      pilot.drive(1,["KeyS"]);minY=Math.min(minY,p.y);maxZ=Math.max(maxZ,p.z);
      if(game.climb)climbed++;
      if(!phys.grounded) air++;
      if(i%10===0) trail.push(p.toArray().map(r));
    }
    const turn=pilot.state();
    const returnFrames=(before,turn)=>Math.ceil(90*Math.abs(before.xyz[2]-turn.xyz[2])+60);
    for(let i=0;i<returnFrames(before,turn)&&p.z>before.xyz[2]+.10;i++)pilot.drive(1,["KeyW"]);
    pilot.drive(32);
    return {before,forwardRays,probes,maxZ:r(maxZ),minY:r(minY),climbed,air,trail,turn,retreat:pilot.state(),
      stockRock:!!scene.getObjectByName("network/rock")?.userData.regionalShell?.cells,
      nativeStorage:{localKeys:localStorage.length,saveInTrial:sessionStorage.getItem("windstars.save.2")!==null}};
  },start);
  assert(data.stockRock&&data.before.layer==="L-1"&&data.before.ground);
  assert(Math.abs(data.before.xyz[0]-start[0])<.011&&Math.abs(data.before.xyz[2]-start[2])<.011);
  assert.deepEqual(data.nativeStorage,{localKeys:0,saveInTrial:true});
  assert.equal(data.probes.length,77);
  assert(data.forwardRays.filter(s=>s.dx===0).every(s=>Math.abs(s.distance-3)<.002));
  assert(data.forwardRays.filter(s=>s.dx===-.125).every(s=>s.distance===5));
  assert(data.probes.filter(s=>s.dx===0&&s.z>=-88).every(s=>!s.stand));
  assert(data.maxZ>=-88.6&&data.maxZ< -88&&data.climbed>0&&data.air===5);
  assert(data.retreat.ground&&Math.abs(data.retreat.xyz[2]-start[2])<.30&&data.retreat.swimFrames===0&&data.retreat.aboard===-1);
  const result={mode:"B22 +Z original terrain only; unopened connector",districtSha,start,...data,
    newGeometryInstalled:false,newConnector:"HOLD",productionSaveAndAndroid:"NOT RUN"};
  writeFileSync(output,JSON.stringify(result,null,2)+"\n");
  console.log(JSON.stringify({maxZ:data.maxZ,climbed:data.climbed,air:data.air,turn:data.turn,retreat:data.retreat}));
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
