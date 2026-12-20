import { withBrowser, manual, ready } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out=process.env.SHOTS || "v03-shots/c06-controls";
mkdirSync(out,{recursive:true});
const testHaptics=process.env.WS_HAPTIC_PROBE==="1";
await withBrowser(async (page,ctx)=>{
  await manual(page);
  if(testHaptics)await page.addInitScript(()=>{
    window.c06Vibrations=[];
    Object.defineProperty(navigator,"vibrate",{value:ms=>{window.c06Vibrations.push(ms);return true;}});
  });
  await page.goto("/",{timeout:120000});
  await ready(page);
  const client=await ctx.newCDPSession(page);
  const loc=await page.locator("#attack").boundingBox();
  assert(loc?.width);
  const tx=loc.x+loc.width/2,ty=loc.y+loc.height/2;
  const start=()=>client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:tx,y:ty,id:1}]});
  const release=(type="touchEnd")=>client.send("Input.dispatchTouchEvent",{type,touchPoints:[]});
  const press=()=>page.keyboard.press("KeyZ");
  const results=[];
  await page.evaluate(()=>{
    const {renderer,camera,scene}=debug;
    const file = window.localStorage.getItem("windstars.save.2");
    window.c06Original=file;
    document.getElementById("adaptive").checked=false;
    const q=document.getElementById("quality");
    if(q){q.selectedIndex=0;q.dispatchEvent(new Event("change"));}
    document.getElementById("flow").checked=false;
    const render=renderer.render.bind(renderer);
    renderer.render=(sc,cam)=>{
      if(sc===scene&&cam===camera&&window.c06Anchor){
        const {x,y,z}=window.c06Anchor;
        const drop=window.c06View==="drop";
        camera.position.set(x+(drop?3.85:3.03),y+(drop?2.35:1.48),z-(drop?4.15:3.25));
        camera.lookAt(x,y+(drop?2.05:1.65),z);
      }
      return render(sc,cam);
    };
    const impact=debug.game.impact.bind(debug.game);
    window.c06Impact=[];
    debug.game.impact=(...params)=>{
      window.c06Impact.push(debug.game.action);
      return impact(...params);
    };
    window.c06Clock=1e7;
  });
  const base=async(view="ground")=>{
    return page.evaluate(view=>{
      window.c06View=view;
      const {game,ground}=debug;
      game.warp(0,ground(0,115),115,0);
      for(let i=0;i<25;i++)debug.simulate(1/60);
      window.c06Impact.length=0;
      if(window.c06Vibrations)window.c06Vibrations.length=0;
      window.c06Anchor=game.p.clone();
      return game.p.y;
    },view);
  };
  const frame=async(name,i,capture=true)=>{
    capture=capture&&!testHaptics;
    const data=await page.evaluate(capture=>{
      tick(window.c06Clock+=1000/15);
      const {game,hero,renderer}=debug;
      const sword=hero.bone("blade"), left=hero.bone("foot-1"),right=hero.bone("foot1");
      const at=(b,y)=>b.localToWorld(game.p.clone().set(0,y,0)).toArray();
      return {state:game.anim,action:game.action,p:game.p.toArray(),vy:game.v.y,draw:game.motion.draw,charge:game.chargeProgress,
        root:at(sword,0),tip:at(sword,1.085),feet:[at(left,0),at(right,0)],
        impact:[...window.c06Impact],rayScale:sword.scale.y,
        chargeUI:document.getElementById("attack").classList.contains("sword-ready"),
        image:capture?renderer.domElement.toDataURL("image/jpeg",.92):null};
    },capture);
    if(capture){
      assert(data.image?.length>6000,`blank real canvas ${name} ${i}: ${await page.locator("body").getAttribute("data-ready")}`);
      writeFileSync(`${out}/${name}-${String(i).padStart(3,"0")}.jpg`,Buffer.from(data.image.split(",")[1],"base64"));
    }
    delete data.image;
    results.push([name,i,data]);
    return data;
  };
  await base();
  for(let i=0;i<46;i++){
    if([3,10,17,24].includes(i))await press();
    await frame("combo",i);
  }
  const combo=results.filter(([n])=>n==="combo").flatMap(([, ,d])=>d.state.startsWith("slash")?[d.state]:[]);
  assert.deepEqual([...new Set(combo)],["slash1","slash2","slash3","slash4"]);
  if(testHaptics)assert.deepEqual(await page.evaluate(()=>window.c06Vibrations),[14,14,14,14]);
  await base();
  for(let i=0;i<42;i++){
    if(i===3)await start();
    if(i===16)await release();
    await frame("charge",i);
  }
  assert(results.some(([n,,d])=>n==="charge"&&d.chargeUI&&d.state==="charge"));
  assert.deepEqual(results.filter(([n])=>n==="charge").at(-1)[2].impact,["heavy"]);
  if(testHaptics)assert.deepEqual(await page.evaluate(()=>window.c06Vibrations),[24,14]);
  await base("drop");
  for(let i=0;i<46;i++){
    if(i===3)await page.keyboard.press("Space");
    if(i===16){await start();await release();}
    await frame("drop",i);
  }
  writeFileSync(`${out}/observations.json`,JSON.stringify(results,null,2));
  const drop=results.filter(([n])=>n==="drop").map(([, ,d])=>d);
  assert.deepEqual([...new Set(drop.map(d=>d.state).filter(x=>x.startsWith("plunge")))],
    ["plungePrep","plunge","plungeLand"]);
  assert.deepEqual(drop.at(-1).impact,["plungeLand"]);
  assert(drop.some(d=>d.state==="plunge"&&d.tip[1]<d.root[1]-.24));
  if(testHaptics)assert.deepEqual(await page.evaluate(()=>window.c06Vibrations),[38]);
  await base();
  await start();
  for(let i=0;i<11;i++)await frame("cancel",i,false);
  await release("touchCancel");
  for(let i=11;i<22;i++)await frame("cancel",i,false);
  assert.deepEqual(results.at(-1)[2].impact,[]);
  if(testHaptics){
    assert.deepEqual(await page.evaluate(()=>window.c06Vibrations),[24],
      "after a full charge, cancellation emits no later hit pulse");
    await base();
    await page.evaluate(()=>document.getElementById("touch-haptic").checked=false);
    await press();
    for(let i=0;i<12;i++)await frame("off",i,false);
    assert.deepEqual(await page.evaluate(()=>window.c06Vibrations),[]);
    assert.deepEqual(results.at(-1)[2].impact,["slash1"]);
    console.log("PASS independent mobile haptic switch, normal hits unchanged; Web vibration calls audited, no physical Android motor assertion");
  }
  writeFileSync(`${out}/observations.json`,JSON.stringify(results,null,2));
  console.log("PASS actual Web keyboard four combo; actual touch intentional charge, plunge, pointer cancel; captured normal game canvas");
},{viewport:{width:760,height:420},isMobile:true,hasTouch:true});
