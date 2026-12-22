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
    const run = (n, dir = zero, skip = 1, observe = () => {}, camera = 0) => {
      for (let i = 0; i < n; i++) {
        g.tick(dir, false, false, camera);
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
    const powerCuts=new Set();
    let shift=0,turn=0,pivot=0,steps=0,twist=0;
    for(let t=0;t<168;t++){
      if([0,23,48,75].includes(t))for(let j=0;j<6;j++)tap();
      if(g.queue.filter(e=>e.code==="slash").length>1)throw Error("overflow");
      run(1,zero,1,({tip,base})=>{
       if(!g.anim.startsWith("slash"))return;
       if(track.at(-1)!==g.anim)track.push(g.anim);
       if(g.motion.draw===1){
        if((g.anim==="slash3"&&g.motion.age>.13&&g.motion.age<.34)||
            (g.anim==="slash4"&&g.motion.age>.17&&g.motion.age<.515)){
          const drift=pos(hero.bone("hand-1"),-.002,-.046,-.017).distanceTo(pos(b,0,-.088));
          if(!(drift<.004))throw Error(g.anim+" support hand drift "+drift);
          powerCuts.add(g.anim);
        }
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
    await check(powerCuts.size===2,"support hand on overhead cut and finisher");
    await check(track.join()==="slash1,slash2,slash3,slash4"&&contacts.join()==="1,2,3,4","four beats / 24 taps / four resolves",{track,contacts});
    await check(front.length===4&&front.every(z=>z<-1.05),"forward arcs, per-stage min Z",front);
    await check(shift>.035&&turn>.3&&pivot>1&&steps>.16&&twist<1.08,"balance / shoulder / pivot / stance / bounded wrist",{shift,turn,pivot,steps,twist});
    reset();tap();run(3);tap();run(65);
    await check(g.combo===1&&!g.queue.length,"early inputs expire");
    reset();run(15);tap();run(36,zero,6);await check(g.combo===1&&g.motion.draw===1,"10 Hz sampling");
    reset();
    const strikes=[];
    const observed=g.impact.bind(g);
    const recordStrike=g.impact=(...args)=>{ if(/^(heavy|plunge|plungeLand|slash1)$/.test(g.action)) strikes.push(g.action); observed(...args); };
    g.press("down"); run(32);
    await check(g.anim==="charge" && g.chargeProgress===1 && strikes.length===0, "hold draws and telegraphs without resolving");
    g.press("up"); run(55);
    await check(strikes.join()==="heavy", "intentional ground release resolves exactly once", strikes);
    // Each row traverses the actual hand skeleton, hit callback and sheath.
    for(const [ticks,level,damage] of [[26,1,57],[59,1,57],[60,2,82],[98,2,82],[99,3,126],[185,3,126]]){
      reset();
      const hits=[];
      let radial=0,drift=0,enter=0,exit=0,peak=0;
      const sheath=hero.bone("scabbard"),left=hero.bone("hand-1");
      const point=(p)=>sheath.worldToLocal(p.clone()).applyAxisAngle(new V(1,0,0),-1.83);
      g.impact=(...args)=>{ hits.push(args);observed(...args); };
      const measure=({base,tip})=>{
        const w=g.motion.draw;
        if(w>0&&w<=.64){
          const a=point(base),z=point(tip);
          if(z.y>.24&&z.y<1.08){
            if(g.anim==="charge")exit++;else enter++;
          }
          radial=Math.max(radial,Math.hypot(a.x,a.z),Math.hypot(z.x,z.z));
        }
        if(g.anim==="charge"&&g.chargeStage||g.anim==="heavy"&&g.motion.age<=[0,.52,.48,.78][level]){
          drift=Math.max(drift,pos(left,-.002,-.046,-.017).distanceTo(pos(b,0,-.088)));
          peak=Math.max(peak,...[left,h].map(j=>2*Math.acos(Math.min(1,Math.abs(j.quaternion.w)))));
        }
      };
      g.press("down");
      run(ticks,zero,1,measure);
      await check(!hits.length&&g.chargeStage===level,"held without auto-release "+ticks);
      g.press("up");g.press("up");
      run(145,zero,1,measure);
      const ok=hits.length===1&&hits[0][1]===damage&&hits[0][4]===(level!==3);
      await check(ok&&!g.motion.draw&&enter>3&&exit>2&&radial<1e-5&&drift<.004&&peak<.85,
        "two hands / clear tip / single hit "+ticks,{level,hits,enter,exit,radial,drift,peak});
    }
    g.impact=recordStrike;
    strikes.length=0;reset();g.press("down");run(118);g.press("attackCancel");g.press("up");run(90);
    await check(!g.motion.draw&&!strikes.length&&!g.queue.length,"full charge cancel and recovery");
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
    await check(strikes.join()==="plungeLand,plunge"&&!g.air,
      "high blade strikes before landing, one hit per drop");
    // Compare the actual arm, blade, feet and head in world coordinates.
    for(const [mode,meters,skip] of [
      ["flight",6,1],["glide",11,1],["glide",13,1],["flight",28,1],
      ["glide",32,4],["fall",35,6],["glide",96,1],
    ]){
      g.warp(80,110+meters,22,.74);
      g.cd.R=0;
      run(2);
      if(mode==="flight")g.press("R");
      if(mode==="glide")g.press("jump");
      run(7);
      if((mode==="glide"&&!g.glide)||(mode==="flight"&&!g.fly))throw Error("missing wing state");
      const count=strikes.length,high=meters>=12;
      tap();
      let inverted=0,turns=0,lead=5,low=5,contact=false,plantFrames=0,depth=0;
      for(let j=0;j<300;j+=skip){
        run(skip,zero,skip,({tip,base,state})=>{
          const d=g.motion.spiral;
          if(g.anim==="plungeLand"){
            contact=true;
            if(g.air||!phys.grounded||d.invert || d.planted!==high)throw Error("false contact");
          }
          if(g.anim!=="plunge")return;
          if(Math.abs(g.yaw-.74)>1e-5 || d.active!==high || d.turns<turns)throw Error("dive state");
          turns=d.turns;
          const head=pos(hero.bone("head"));
          if(d.planted){
            plantFrames++;
            if(!g.air||strikes.length!==count+1||Math.hypot(tip.x-d.point.x,tip.z-d.point.z)>.003 ||
              tip.y>110.003||base.y-tip.y<1.08||head.y<110.76)throw Error("grip drift or late hit");
            depth=Math.max(depth,110-tip.y);
            for(const side of [1,-1]){
              const toe=pos(hero.bone("foot"+side),0,-.164,-.158);
              if(toe.y<109.985)throw Error("plant toe "+toe.y);
            }
            return;
          }
          if(strikes.length!==count)throw Error("hit before blade contact");
          low=Math.min(low,head.y-110,tip.y-110);
          if(d.invert>.999){
            inverted++;
            lead=Math.min(lead,head.y-tip.y);
            if(state!=="swordSpiral" || tip.y>base.y-1 || Math.min(...[-1,1].map(s=>pos(hero.bone("foot"+s)).y))<head.y+.94)
              throw Error("sword not leading");
          }
        },2.35);
        if(j===12){tap();g.press("jump");}
        if(contact)break;
      }
      await check(contact && strikes.length===count+1 && strikes.at(-1)===(high?"plunge":"plungeLand") &&
        low>-.014 && (high ? plantFrames*skip>=9 && depth>.085 && inverted>0 && turns>.86 && lead>1.21 : !turns && !inverted),
        "descent "+mode+" "+meters+"m / "+60/skip+"Hz",{inverted,turns,lead:inverted?lead:null,low,plantFrames,depth});
    }
    g.warp(80,139,22,0);run(2);g.press("jump");run(4);tap();run(22);
    const spinning=g.motion.spiral.invert===1;
    g.warp(80,110,22,0);run(24);
    await check(spinning&&!g.motion.spiral.active&&!g.motion.spiral.turns&&hero.actor.rotation.y===0,"reset during inversion");
    // A raised ramp offers a solid blade site. At the rim the tip hangs
    // outside the support, so the original capsule impact must take over.
    for (const [label,x,plant] of [["slope",61,true],["lip",86.85,false]]){
      if(plant){
        const ramp=phys.box(61,109.5,22,8,1,8);
        ramp.setRotation({x:Math.sin(.085),y:0,z:0,w:Math.cos(.085)});
      }
      g.warp(x,132,22,0);run(2);g.press("jump");run(4);
      const count=strikes.length;tap();let planted=false;
      run(150,zero,1,()=>{planted ||= g.motion.spiral.planted});
      await check(planted===plant&&strikes.length===count+1&&!g.air&&g.anim==="idle","spiral / "+label,{planted});
    }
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
    reset(12); strikes.length=0;
    g.press("down");run(25);g.press("up");run(48);
    await check(strikes.join()==="slash1","25 ticks still a tap");
    reset(12);strikes.length=0;
    g.press("down");run(26);g.press("up");run(51);
    await check(strikes.join()==="heavy","26 ticks a single charged release");
    reset(12);strikes.length=0;
    tap();run(5);g.press("dodge");run(10);
    await check(g.action==="slash1"&&strikes.join()==="slash1","early dodge cannot skip contact");
    g.press("dodge");run(5);
    await check(g.action==="dodge"&&!g.combo&&!g.queue.length,"late dodge cancels recovery");
    reset(12);strikes.length=0;
    g.press("down");run(32);
    foe.root.position.copy(g.p);foe.root.position.z-=.9;foe.home.copy(foe.root.position);foe.delay=-1;g.inv=-1;
    run(1);g.press("up");
    await check(g.anim==="hit"&&g.feedback==="受击中断"&&g.hold<0,"damage interrupts the charge");
    foe.root.position.x=100;run(57);
    await check(!strikes.length&&g.anim==="idle","interruption recovers without queued hit");
    reset(12);strikes.length=0;
    g.press("jump");run(47);g.press("down");run(55);g.press("up");run(45);
    await check(!strikes.length&&g.hold<0&&!g.air,"air hold cannot leak into grounded slash");
    reset(12);g.press("jump");run(48);tap();run(2);strikes.length=0;
    for(let i=0;i<45;i++){tap();run(1);if(g.air&&strikes.length)throw Error("early impact");}
    await check(strikes.join()==="plungeLand"&&!g.air,"repeated air taps, one real landing",strikes);
    reset(12);g.press("jump");run(81);g.press("jump");run(7);
    await check(g.air&&g.v.y>0&&!g.glide,"jump buffered on actual landing",g.v.y);
    reset(12);phys.box(12,161,21.27,4,3,.3);phys.world.updateSceneQueries();
    tap();let near=Infinity;run(32,zero,1,({tip})=>{near=Math.min(near,tip.z)});
    await check(near>=21.42&&g.p.z>21.9,"wall tuck / capsule and centreline",near);
    // Fixed footwork fixtures away from the existing combat and wall lanes.
    // The only change in height under the player comes from the real floor.
    const ramp = phys.box(-14, 160.78, 8, 5, 0.4, 9);
    ramp.setRotation({ x: Math.sin(0.1), y: 0, z: 0, w: Math.cos(0.1) });
    phys.box(-6, 160.055, 6.67, 4, 0.11, 2);
    phys.world.updateSceneQueries();
    for (const [name, x, y, z] of [
      ["ramp", -14, 161, 8],
      ["step", -6, 160, 8],
      ["wall", 12, 160, 22],
    ]) {
      reset(x, y, z);
      const start = g.p.clone();
      const firstContact = contacts.length;
      let minToe = Infinity;
      let lowPose;
      let maxToe = -Infinity;
      let worstBend = 0;
      for (let i = 0; i < 150; i++) {
        if ([0, 23, 48, 75].includes(i)) tap();
        run(1, zero, 1, () => {
          for (const s of [-1, 1]) {
            const toe = pos(hero.bone("foot" + s), 0, -0.164, -0.158);
            const clearance = toe.y - phys.surface(toe.x, g.p.y, toe.z);
            if (clearance < minToe) {
              minToe = clearance;
              lowPose = [g.anim, g.motion.age, s, hero.bone("foot" + s).rotation.x];
            }
            maxToe = Math.max(maxToe, clearance);
            worstBend = Math.max(worstBend, -hero.bone("calf" + s).rotation.x);
          }
        });
      }
      const drift = Math.hypot(g.p.x - start.x, g.p.z - start.z);
      await check(
        contacts.slice(firstContact).join() === "1,2,3,4" &&
        !g.air && drift < 0.04 && worstBend <= 2.041 && minToe > -0.005 && maxToe < 0.35,
        "grounded chain / " + name, { drift, worstBend, minToe, maxToe, lowPose },
      );
    }
    // Sample the same simulation at different rendering cadences. Stopping
    // on any beat must allow the hand to release and the blade to stow.
    for (const [label, inputs, skip] of [
      ["stop at one", [0], 1],
      ["stop at two", [0, 22], 2],
      ["stop at three", [0, 22, 46], 1],
      ["queued links", [0, 16, 38, 62], 1],
      ["late links", [0, 32, 68, 106], 2],
      ["15 Hz", [0, 20, 44, 72], 4],
      ["10 Hz", [0, 24, 48, 78], 6],
    ]) {
      reset(-20);
      const start = contacts.length;
      const states = new Set();
      let wrist = 0;
      for (let t = 0; t < 222; t += skip) {
        if (inputs.includes(t)) tap();
        run(skip, zero, skip, () => {
          if (!g.anim.startsWith("slash")) return;
          states.add(g.anim);
          wrist = Math.max(wrist, 2 * Math.acos(Math.min(1, Math.abs(h.quaternion.w))));
        });
      }
      await check(
        contacts.slice(start).join() === inputs.map((_, i) => i + 1).join() &&
          states.size === inputs.length && wrist < 0.85 &&
          !g.motion.draw && !g.queue.length && hip().distanceTo(pos(b)) < 1e-5,
        "sword recovery / " + label, { states: [...states], wrist },
      );
    }

    // A complete camera orbit cannot redirect a stationary sword user.
    const orbit = n => {
      for (let i=0;i<n;i++) run(1,zero,1,undefined,Math.PI+i*.131);
    };
    const face = .65;
    const place = (x=-20) => {
      g.warp(x,160,22,face);
      g.cd.E=g.cd.Q=0;
      foe.practice=true;
      foe.hp=1000;
      foe.home.set(x-2*Math.sin(face),161,22-2*Math.cos(face));
      foe.root.position.copy(foe.home);
      foe.push.setScalar(0);
      foe.carry=foe.vertical=0;
      orbit(12);
    };
    place();
    for (let i=0;i<4;i++){
      tap(); orbit(28);
      await check(Math.abs(g.yaw-face)<1e-5 && foe.hp===1000-[19,43,72,106][i],
        "orbit / cut "+(i+1),{yaw:g.yaw,hp:foe.hp});
    }
    place();g.press("down");orbit(34);g.press("up");orbit(36);
    await check(g.yaw===face&&foe.hp===943,"orbit / charged cut");
    place();g.press("jump");orbit(49);tap();orbit(48);
    await check(g.yaw===face&&foe.hp===955,"orbit / plunge");
    place();tap();run(1,new V(1,0,0),1,undefined,Math.PI);
    await check(Math.abs(g.yaw+Math.PI/2)<.001,"explicit stick redirects attack");
    g.courtSkills=true;
    place();g.press("Q");orbit(35);
    await check(!g.air&&foe.hp===968&&g.cd.Q===0&&g.canThrust,"grounded Q lunges without spending aerial cooldown");
    for(const delay of [6,18,36,64]){
      place();g.press("E");orbit(delay);
      if (delay>=18 && g.motion.draw!==1) throw Error("stowed between cuts");
      for(let i=0;i<10;i++)g.press("Q");
      let height=0,enemy=0,wrist=0;
      for(let i=0;i<152;i++){
        orbit(1);
        height=Math.max(height,g.p.y-160);
        enemy=Math.max(enemy,foe.root.position.y-161);
        wrist=Math.max(wrist,2*Math.acos(Math.min(1,Math.abs(h.quaternion.w))));
      }
      await check(g.yaw===face && foe.hp===912 && !g.air && !g.queue.length &&
        Math.abs(g.p.y-160)<.05 && enemy>.8 && height<3.5 && wrist<.86,
        "E to Q / delay "+delay, {hp:foe.hp,height,enemy,wrist});
    }
    place();g.press("jump");orbit(15);g.press("Q");orbit(110);
    await check(!g.air&&foe.hp===946,"jump to Q");
    place();g.press("E");orbit(5);g.press("jump");orbit(96);
    await check(!g.air&&foe.hp===1000&&!g.strike,"interrupted launch has no delayed hit");
    place();g.press("R");orbit(22);
    const flightYaw=g.yaw;
    tap();orbit(32);
    await check(!g.fly&&g.yaw===flightYaw&&!g.air,"orbit / wing plunge");
    place();g.press("E");orbit(24);g.warp(-20,160,22,face);orbit(14);
    await check(!g.air&&!g.strike&&!g.motion.draw&&g.anim==="idle","reset mid-combo");
    for(const [label,taps,button,skip] of [
      ["rhythm",[22,41,60],"Q",1],
      ["repeat launcher",[19,37,55],"E",1],
      ["early",[5,24,41],"Q",1],
      ["15 Hz",[20,40,60],"Q",4],
      ["10 Hz",[18,36,54],"Q",6],
    ]){
      place();
      const initial=g.p.clone(), phases=new Set();
      let tipLow=100,soleLow=100,hipLow=10,reach=0,peak=0,wrist=0;
      g.press("E");
      for(let i=0;i<156;i+=skip){
        if(taps.includes(i))g.press(button);
        run(skip,zero,skip,({tip})=>{
          phases.add(g.anim);
          if(g.anim==="plungeLand"){
            if(g.air)throw Error("strike without landing");
            tipLow=Math.min(tipLow,tip.y-160);
            hipLow=Math.min(hipLow,hero.bone("pelvis").position.y);
            for(const side of [-1,1]){
              const toe=pos(hero.bone("foot"+side),0,-.164,-.158);
              soleLow=Math.min(soleLow,toe.y-160);
            }
          }
          peak=Math.max(peak,g.p.y-160);
          if(g.motion.draw===1)wrist=Math.max(wrist,2*Math.acos(Math.min(1,Math.abs(h.quaternion.w))));
        },Math.PI);
      }
      reach=g.p.distanceTo(initial);
      const expected=["riser","chase","returnCut","wheelCut","plungePrep","plunge","plungeLand"];
      await check(foe.hp===759&&reach>6.8&&reach<8&&peak<3.4&&g.yaw===face&&g.airIndex===0&&
        !g.air&&!g.cd.Q&&!g.cd.E&&wrist<.86&&hipLow<.68&&tipLow>-.015&&soleLow>-.014&&
        expected.every(a=>phases.has(a)), "five hits / "+label,
        {reach,peak,tipLow,soleLow,hipLow,wrist,hp:foe.hp,phases:[...phases]});
      g.press("E");orbit(22);
      await check(g.air&&g.action==="riser","immediate relaunch / "+label);
    }
    place();g.press("E");orbit(22);g.press("Q");orbit(18);tap();orbit(16);
    await check(/^plunge/.test(g.action),"manual finish from first chase",g.action);
    orbit(68);
    await check(!g.air&&!g.airIndex&&!g.queue.length,"clean early recovery");
    place();g.press("E");orbit(22);g.press("Q");orbit(20);
    g.warp(-20,160,22,face);orbit(10);
    await check(!g.airIndex&&!g.air&&!g.motion.draw,"reset in pursuit");
    place();phys.box(-20,163,21.14,6,7,.16);phys.world.updateSceneQueries();
    g.press("E");orbit(22);g.press("Q");orbit(95);
    await check(!g.air&&foe.hp===1000&&g.p.z>21.5,"wall blocks launch hit and chase");
  });
});
