import assert from "node:assert/strict";
import {withBrowser} from "./browser.mjs";
await withBrowser(async page=>{
  await page.goto("/__blank");
  const out=await page.evaluate(async()=>{
    const {Physics,initPhysics,step}=await import("/src/physics.ts");
    const {Traversal,vec}=await import("/src/traversal/index.ts");
    const {V}=await import("/src/art.ts");
    const {traversalInput,legacyWater}=await import("/src/traversal/host.ts");
    await initPhysics();
    const check=(ok,name)=>{if(!ok)throw Error(name);return name};
    const passed=[];
    // Actual host Physics.move / Rapier capsule at high altitude, away from scenery.
    const phys=new Physics(),p=new V(0,180,0),v=new V(),t=new Traversal();
    phys.box(0,175,0,30,1,30);phys.box(0,180,-8,20,10,1);phys.box(0,184,0,20,1,20);
    phys.warp(p);
    const tick=(mode,dir,up=false,down=false)=>{
      if(t.mode==="ground")t.observe(v,phys.grounded);
      const c=t.step(step,traversalInput(dir,0,v,up,down,mode),{position:p,wind:vec(),water:null,groundDistance:20},mode);
      v.copy(c.velocity);const d=phys.move(p,v,0,c.displacement);t.commit(d,phys.grounded);v.copy(t.getVelocity());
    };
    for(let i=0;i<180;i++)tick("fly",vec(0,0,-1));
    passed.push(check(p.z>-7.5+0.27,"actual host wall collision"));
    for(let i=0;i<180;i++)tick("fly",vec(),true);
    passed.push(check(p.y<182.1,"actual host ceiling collision"));
    t.reset();phys.warp(p.set(0,181,0));v.set(0,-20,0);t.observe(v,false);
    for(let i=0;i<180;i++)tick("glide",vec(),false,true);
    passed.push(check(p.y>=175.45,"actual host glide floor collision"));
    t.reset();passed.push(check(t.mode==="ground"&&t.getVelocity().y===0,"warp reset"));
    passed.push(check(legacyWater(vec(0,-0.5,0),-2)?.surfaceY===0&&legacyWater(vec(0,-5,0),-2)===null,"legacy water excludes below terrain"));
    phys.world.free();return passed;
  }); console.log(out.map(x=>"PASS "+x).join("\n"));assert.equal(out.length,5);
});
