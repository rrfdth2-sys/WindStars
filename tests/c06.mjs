// Isolated lanes use the host GLB, Adventure and the unmodified Rapier world.
import { withBrowser } from "./browser.mjs";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  await page.exposeFunction("pass", (...s) => console.log("PASS", ...s));
  await page.evaluate(async () => {
    const { initPhysics, Physics } = await import("/src/physics.ts");
    const { Resources } = await import("/src/assets.ts");
    const { Adventure } = await import("/src/game.ts");
    const { Character } = await import("/src/character.ts");
    const { V } = await import("/src/art.ts");
    await initPhysics();
    const phys = new Physics(),
      file = await new Resources().gltf.loadAsync("/liora.glb");
    const scene = file.scene.clone(false),
      g = new Adventure(scene, phys, {}, () => {}),
      hero = new Character(scene, file, {});
    phys.box(0, 159.5, 0, 60, 1, 90);
    const zero = new V(),
      b = hero.bone("blade"),
      h = hero.bone("hand1");
    const pos = (node, x = 0, y = 0, z = 0) =>
      node.localToWorld(new V(x, y, z));
    const check = async (ok, k, data = "") => {
      if (!ok) throw Error(k + " " + JSON.stringify(data));
      await pass(k, JSON.stringify(data));
    };
    const run = (n, dir = zero, skip = 1, observe = () => {}) => {
      for (let i = 0; i < n; i++) {
        g.tick(dir, false, false, 0);
        if ((i + 1) % skip) continue;
        const p = g.p.clone();
        hero.root.position.copy(p);
        hero.root.rotation.y = g.yaw;
        hero.update(
          skip / 60,
          g.time,
          g.anim,
          g.motion.speed,
          phys,
          !g.air,
          g.traversalAnim,
          g.motion,
          1,
        );
        if (!p.equals(g.p)) throw Error("render moved player");
        const base = pos(b),
          tip = pos(b, 0, 1.085);
        if (!Number.isFinite(tip.length())) throw Error("invalid tip");
        if (
          g.motion.draw === 1 &&
          base.distanceTo(pos(h, 0.002, -0.046, -0.017)) > 1e-5
        )
          throw Error("grip");
        observe({ i, base, tip, state: hero.poseState });
      }
    };
    const reset = (x = 0, y = 160, z = 22) => {
      g.warp(x, y, z, 0);
      run(32);
    };
    const tap = () => {
      g.press("down");
      g.press("up");
    };
    reset();
    const hip = () => pos(hero.bone("pelvis"), 0.296, -0.002, -0.135);
    await check(
      b.parent === h && hip().distanceTo(pos(b)) < 1e-5,
      "stowed hip transform",
      b.parent.name,
    );
    tap();
    run(9);
    await check(
      g.motion.draw === 1 &&
        pos(b).distanceTo(pos(h)) < 0.055 &&
        b.scale.y > 0.99,
      "draw / palm binding",
      b.position.toArray(),
    );
    run(88);
    await check(
      g.motion.draw === 0 && hip().distanceTo(pos(b)) < 1e-5,
      "return to hip",
    );
    reset();
    const track=[],front=[],contacts=[];
    const impact=g.impact.bind(g);
    g.impact=(...args)=>{
      if(g.action.startsWith("slash"))contacts.push(g.combo);
      impact(...args);
    };
    let shift=0,turn=0,pivot=0,steps=0,twist=0;
    for(let t=0;t<168;t++){
      if([0,23,48,75].includes(t))for(let j=0;j<6;j++)tap();
      if(g.queue.filter(e=>e.code==="slash").length>1)throw Error("overflow");
      run(1,zero,1,({tip,base})=>{
       if(!g.anim.startsWith("slash"))return;
       if(track.at(-1)!==g.anim)track.push(g.anim);
       if(g.motion.draw===1){
        shift=Math.max(shift,Math.abs(hero.bone("pelvis").position.x));
        turn=Math.max(turn,Math.abs(hero.bone("chest").rotation.y));
        steps=Math.max(steps,Math.abs(pos(hero.bone("foot1")).z-pos(hero.bone("foot-1")).z));
        const v=pos(hero.bone("pelvis"),0,0,-1).sub(pos(hero.bone("pelvis")));
        if(v.z>.8)pivot++;
        twist=Math.max(twist,hero.bone("hand1").quaternion.angleTo(h.quaternion.clone().identity()));
        if(!front[g.combo-1]||tip.z-g.p.z<front[g.combo-1])front[g.combo-1]=tip.z-g.p.z;
       }
      });
    }
    await check(track.join()==="slash1,slash2,slash3,slash4"&&contacts.join()==="1,2,3,4","four beats / 24 taps / four resolves",{track,contacts});
    await check(front.length===4&&front.every(z=>z<-1.05),"forward arcs, per-stage min Z",front);
    await check(shift>.035&&turn>.3&&pivot>1&&steps>.16&&twist<1.08,"balance / shoulder / pivot / stance / bounded wrist",{shift,turn,pivot,steps,twist});
    reset();tap();run(3);tap();run(65);
    await check(g.combo===1&&!g.queue.length,"early inputs expire");
    reset();run(15);tap();run(36,zero,6);await check(g.combo===1&&g.motion.draw===1,"10 Hz sampling");
    reset();
    const strikes=[];
    const observed=g.impact.bind(g);
    g.impact=(...args)=>{ if(/^(heavy|plungeLand|slash1)$/.test(g.action)) strikes.push(g.action); observed(...args); };
    g.press("down"); run(32);
    await check(g.anim==="charge" && g.chargeProgress===1 && strikes.length===0, "hold draws and telegraphs without resolving");
    g.press("up"); run(55);
    await check(strikes.join()==="heavy", "intentional ground release resolves exactly once", strikes);
    strikes.length=0; reset();g.press("down");run(33);g.press("attackCancel");g.press("up");run(64);
    await check(strikes.length===0&&!g.queue.length&&g.hold<0,"cancelled hold never releases a strike");
    g.press("jump");run(11);tap();run(7);
    await check(!g.action.startsWith("plunge"), "rising attack does not force descent");
    while(g.v.y>=-1.1)run(1);
    tap();
    const phases=[]; let speed=0,tipBelow=0;
    run(88,zero,1,({tip,base})=>{
      if(!/^plunge/.test(g.anim))return;
      if(phases.at(-1)!==g.anim)phases.push(g.anim);
      speed=Math.max(speed,-g.v.y);
      if(g.anim==="plunge"&&g.motion.draw===1)tipBelow=Math.min(tipBelow,tip.y-base.y);
    });
    await check(phases.join()==="plungePrep,plunge,plungeLand"&&strikes.join()==="plungeLand"&& !g.air&&tipBelow<-.25&&speed>12,
      "descending tap, visible sword below grip, real capsule floor and one recovery strike",{phases,strikes,tipBelow,speed});
    reset();
    phys.box(80,109.5,22,14,1,14); g.warp(80,124,22,0);g.cd.R=0;g.press("R");run(10);
    await check(g.fly&&g.anim==="flight","powered flight fixture is active before input");
    g.press("down");
    await check(!g.fly&&!g.glide&&g.action==="plunge"&&g.v.y<=-15.5&&g.hold<0&&!g.queue.length,
      "flight press immediately exits flight and starts the shared sword plunge");
    g.press("up");run(95);
    await check(strikes.filter(x=>x==="plungeLand").length===2&&!g.air,
      "airborne wings use the same single landing resolution as a jumping plunge");
    reset();g.climb=true;tap();
    await check(g.queue.length===0&&g.hold<0,"wall climb gate rejects a sword tap");
    g.fly=g.air=true;tap();
    await check(g.fly&&g.action!=="plunge","climbing conflict prevents wing plunge");
    reset();g.swim=true;tap();
    await check(g.queue.length===0&&g.hold<0,"swim gate rejects a sword tap");
    g.fly=g.air=true;tap();
    await check(g.fly&&g.action!=="plunge","swimming conflict prevents wing plunge");
    reset();
    phys.carriers.push({aboard:()=>true,supported:()=>false});
    tap();
    await check(g.queue.length===0&&g.hold<0,"carrier occupancy rejects sword without touching support");
    g.fly=g.air=true;tap();
    await check(g.fly&&g.action!=="plunge","occupied carrier prevents wing plunge");
    phys.carriers.pop();
    phys.carriers.push({aboard:()=>false,supported:()=>true});
    tap();
    await check(g.fly&&g.action!=="plunge","supporting carrier prevents wing plunge");
    phys.carriers.pop();
    reset();
    reset();
    const foe=g.foes[0];
    foe.root.position.set(0,161,19.9);
    const health=foe.hp;
    phys.box(0,161,21,1,2,.2);
    phys.world.updateSceneQueries();
    g.impact(5,12,5,0xffffff,true,true);
    await check(foe.hp===health,"solid wall suppresses sword contact across rooms");
    foe.root.position.set(0,170,22);
    g.impact(5,12,5,0xffffff,false,true);
    await check(foe.hp===health,"different vertical floor is not hit");
    reset();g.press('down');g.press('down');run(5);g.press('up');run(4);g.warp(0,160,22,0);run(3);
    await check(!g.combo&&!g.motion.draw&&!g.queue.length&&g.hold<0,"warp clears action");
  });
});
