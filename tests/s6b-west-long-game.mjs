import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
const file=process.argv[2], data=JSON.parse(readFileSync(file));
const d=data.find(x=>x.caveStudy?.westBands);
const marker="original-player-record-not-loaded-by-west-trial";
const all=process.env.WS_WEST_LONG==="1";
assert(d);
await withBrowser(async page=>{
  await page.addInitScript(({d,data,marker})=>{
    localStorage.setItem("windstars.save.2",marker);
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id:d.id,districts:data,start:d.start,weather:0,hour:10.5}));
  },{d,data,marker});
  const {go,drive,state}=await pilot(page,{url:"/?studio=2",start:[d.start[0],d.start[2]]});
  await drive(35);
  const record=async()=>{
    return page.evaluate(()=>{
      const {world,p}=debug, loc=world.locate(p,.75), out=world.restore(loc);
      return {region:loc.region,layer:loc.layer,xyz:p.toArray(),delta:out?.distanceTo(p)??null};
    });
  };
  const check=async(n,wanted)=>{
    const p=await record();
    assert.equal(p.layer,wanted);
    assert(p.delta!==null&&p.delta<.12,JSON.stringify({n,...p}));
    console.log("PASS restorable",n,p.region,p.delta,p.xyz);
  };
  await page.evaluate(()=>{
    const {p,world,game:g,phys,waters}=debug;
    window.westSwim=(x,y,z)=>{
      let n=Math.ceil(78*Math.hypot(p.x-x,p.y-y,p.z-z)+340);
      while(n>0) {
        const dx=x-p.x-g.v.x*.24,dz=z-p.z-g.v.z*.24,dy=p.y+g.v.y*.16-y;
        const keys=[];
        if(Math.abs(dx)>.118)keys.push(dx>0?"KeyD":"KeyA");
        if(Math.abs(dz)>.118)keys.push(dz>0?"KeyS":"KeyW");
        if(dy>.024&&g.swim)keys.push("ShiftLeft");
        pilot.drive(3,keys);
        n-=3;
        if(g.swim && Math.hypot(p.x-x,p.z-z)<.35 && Math.abs(p.y-y)<.31 && Math.hypot(g.v.x,g.v.z)<1.64){
          const col=waters.sample(p), saved=world.restore(world.locate(p,.54));
          if(col?.body.id!=="night-pool"||!saved||saved.distanceTo(p)>.13||!phys.canStand(p,true))throw Error(JSON.stringify(pilot.state()));
          return {...pilot.state(),water:col.body.id,saved:saved.distanceTo(p)};
        }
      }
      throw Error("swim target "+[x,y,z]+" "+JSON.stringify(pilot.state()));
    };
  });
  const swim=async(...a)=>{
    const s=await page.evaluate(a=>westSwim(...a),a);
    console.log("PASS wet",JSON.stringify(s));
    return s;
  };
  await go(-144,-69,"L-1");
  await go(-144,-76.5,"L-1");
  await go(-142.8,-82.3,"L-1");
  await go(-140,-89.9,"L-1");
  await go(-142.7,-96.5,"L-1");
  await go(-144.25,-103.8,"L-1");
  await go(-144,-112,"L-1");
  await check("old L1", "L-1");
  await go(-144,-124.5,"L-1");
  await go(-144,-130.3,"L-2");
  await check("old L2","L-2");
  await go(-144,-142.5,"L-2");
  await go(-144,-148.0,"L-2");
  await go(-144,-155.5,"L-2");
  await swim(-144,-29.2,-164.25);
  await drive(120);
  const surface=await drive(130,"KeyW");
  assert(surface.swimming&&surface.xyz[2]>-166.82,JSON.stringify(surface));
  console.log("PASS original stone barrier at surface",JSON.stringify(surface));
  await swim(-144,-31.68,-165.7);
  await swim(-144,-31.68,-171.5);
  await swim(-144,-29.48,-177.2);
  if(all){
    await go(-144,-186,"L-2");
    await go(-144,-193,"L-2");
    await check("old abyss","L-2");
    await go(-144,-186,"L-2");
    await swim(-144,-29.48,-177.2);
  }
  await swim(-144,-31.68,-171.5);
  await swim(-144,-31.68,-165.7);
  await swim(-144,-29.0,-159.5);
  await go(-144,-148,"L-2");
  await go(-144,-130.3,"L-2");
  await go(-144,-124.5,"L-1");
  await go(-144,-112,"L-1");
  await go(-144.25,-103.8,"L-1");
  await go(-142.7,-96.5,"L-1");
  await go(-140,-89.9,"L-1");
  await go(-142.8,-82.3,"L-1");
  await go(-144,-76.5,"L-1");
  await go(-144,-65,"L-1");
  const at=await state(), saved=await record();
  assert(!at.swimming && at.frames>3000 && at.swimFrames>250);
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),marker);
  await page.reload();
  const {ready,steps}=await import("./browser.mjs");
  await ready(page);
  await steps(page,22);
  const after=await record();
  assert.equal(saved.layer,after.layer);assert.equal(saved.region,after.region);
  const gap=Math.hypot(...after.xyz.map((x,i)=>x-saved.xyz[i]));
  assert(gap<.06,JSON.stringify({saved,after,gap}));
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),marker);
  console.log("PASS actual West dry downhill, original hard stone surface and both underwater directions; dry return and old slot isolation",JSON.stringify({at,gap}));
},{viewport:{width:900,height:540}});
