// Re-run from the B24 source root and from this branch. No V01-B registrations in either run.
import { withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const data={schema:"windstars.rustic.legacy/1",engine:"Rapier; same timber-inn fixture as F01-01, not a game session"};
await withBrowser(async page=>{
  await page.goto("/__blank");
  const trace=await page.evaluate(async()=>{
    const { Physics, initPhysics }=await import("/src/physics.ts");
    const { timberHouse }=await import("/src/world/timber.ts");
    const { group, V }=await import("/src/art.ts");
    await initPhysics();
    const probe=(x,open)=>{
      const scene=group({add(){}},0,0,0),phys=new Physics();
      const origin=new V(17,5.3,90),p=origin.clone().add(new V(x,0,9));
      const house=timberHouse(scene,phys,origin,"jade","云岭驿站");
      phys.warp(p);
      if(open&&!house.toggleDoor(p)) throw Error("fixture door toggle failed");
      const rows=[];
      for(let i=0;i<180;i++){
        house.tick(p,1/60); phys.move(p,new V(0,-.21,i<60?0:-3),i/60);
        rows.push([...p.clone().sub(origin).toArray(),phys.wall,phys.grounded]);
      }
      phys.world.free();
      return rows;
    };
    return { wall:probe(3.71,false), closed:probe(0,false), open:probe(0,true) };
  });
  for(const [key,rows] of Object.entries(trace)){
    const last=rows.at(-1),wallFrames=rows.filter(r=>r[3]).length;
    if(process.env.V01B_TRACE)console.error(key,last,wallFrames);
    assert.equal(rows.length,180);
    assert(rows.every(r=>r.slice(0,3).every(Number.isFinite)));
    if(key==="open")assert(!wallFrames&&last[2]<4&&last[4]);
    else assert(wallFrames>=10&&last[2]>5.5&&last[4]);
    data[key]={steps:rows.length,wallFrames,last,traceSha256:createHash("sha256").update(JSON.stringify(rows)).digest("hex")};
  }
});
console.log(JSON.stringify(data,null,2));
