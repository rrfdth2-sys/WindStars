// Isolated proof: actual B24 entry, game loop, interaction command, render, and Rapier capsule.
// The application never loads these assets by default. The disposable context owns all its saves.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { withBrowser, manual, ready } from "./browser.mjs";

const cache=process.argv[2];
assert(cache, "pass prepared private cache directory");
const index=JSON.parse(readFileSync("studio/forge/rustic-probe.json"));
assert.deepEqual(index,JSON.parse(readFileSync(join(cache,"index.json"))));
const sha=b=>createHash("sha256").update(b).digest("hex");
const report={schema:"windstars.rustic.run/1",base:index.base,host:"B24 / real Chromium (software WebGL), fixture only",android:"NOT RUN",admission:"HOLD",homes:[]};

await withBrowser(async (page,context,url,browser)=>{
  await manual(page);
  await page.goto("/");
  await ready(page);
  report.chromium=browser.version();
  const frames=async (n,key,goal)=>{
    if(key)await page.keyboard.down(key);
    try{return await page.evaluate(([n,goal])=>window.lab.advance(n,goal),[n,goal]);}
    finally{if(key)await page.keyboard.up(key);}
  };
  const draw=async(name)=>{
    await page.evaluate(()=>window.tick(performance.now()));
    const b=await page.screenshot({path:"v03-shots/"+name+".png",timeout:90000});
    return sha(b);
  };
  for(const row of index.rows){
    const pick=kind=>readFileSync(join(cache,row.id+"_"+kind+".glb")).toString("base64");
    const setup=await page.evaluate(async ({id,lod,col,lot})=>{
      const {mountDwelling,fitDwelling,validatePortal}=await import("/studio/forge/rustic-probe.ts");
      const {plots}=await import("/src/core/protocol.ts");
      const {height}=await import("/src/land.ts");
      const {scene,world,phys,p,game}=debug;
      const parse=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
      const {x,z}=plots.get(lot), origin=p.clone().set(x,height(x,z),z);
      const make=(l,c)=>mountDwelling(scene,phys,id,origin,0,l,c,height);
      const negatives=[];
      const fail=async (name,match,task)=>{
        try{await task();}catch(e){if(!String(e.message).includes(match))throw e;negatives.push(name);return;}
        throw Error("should reject "+name);
      };
      const damaged=parse(lod);damaged[10]^=1;
      await fail("changed bytes","unreviewed",()=>make(damaged,parse(col)));
      const before=phys.world.colliders.len();
      const probe=await make(parse(lod),parse(col));
      const bars=structuredClone(probe.anchors);
      bars.door_anchors.push(bars.door_anchors[0]);
      await fail("repeated door","one front",()=>validatePortal(bars));
      const blocked=structuredClone(probe.anchors),d=blocked.door_anchors[0];
      blocked.collision_boxes.push({tag:"blocked",min:d.opening_bounds_min,max:d.opening_bounds_max});
      await fail("blocked doorway","obstructed",()=>validatePortal(blocked));
      await fail("foundation void","foundation",()=>fitDwelling(probe.anchors,origin,.2,()=>origin.y-2));
      await fail("oversize step","autostep",()=>fitDwelling(probe.anchors,origin,0,()=>origin.y-.18));
      const old={tick:world.tick,interact:world.interact,inside:world.inside};
      // Fixture hooks around existing methods, preserving their receiver and production behavior.
      world.tick=function(p){old.tick.call(this,p);probe.tick(p,1/60);};
      world.interact=function(p){return old.interact.call(this,p)??probe.interaction(p);};
      world.inside=function(p){return old.inside.call(this,p)||probe.inside(p);};
      const threshold=probe.entry;
      const start=probe.toWorld(threshold).add(p.clone().set(0,0,2.6));
      game.warp(start.x,height(start.x,start.z),start.z,0); // only initial setup for each independent lot
      const stats={steps:0,maxTranslationM:0,maxRotationRad:0,climb:0,air:0,airSteps:[],swim:0,fly:0,nonFinite:0};
      window.lab={
        advance(n,goal){
          const local=()=>probe.toLocal(p).sub(threshold);
          let k=0;
          for(;k<n;k++){
            debug.simulate(1/60);
            const s=probe.state();
            stats.steps++;stats.climb+=+game.climb;stats.air+=+game.air;stats.fly+=+game.fly;stats.swim+=+game.swim;
            if(game.air)stats.airSteps.push({step:stats.steps,y:+local().y.toFixed(4),z:+local().z.toFixed(4)});
            stats.maxTranslationM=Math.max(stats.maxTranslationM,s.posErrorM);
            stats.maxRotationRad=Math.max(stats.maxRotationRad,s.rotErrorRad);
            if(![...p.toArray(),s.posErrorM,s.rotErrorRad].every(Number.isFinite))stats.nonFinite++;
            if(goal && (local()[goal.axis]-goal.to)*goal.sign>=0)break;
          }
          return {p:local().toArray().map(n=>+n.toFixed(4)),grounded:phys.grounded,inside:probe.inside(p),
            prompt:world.interact(p)?.prompt??null,...probe.state()};
        },
        dispose(){
          const count=phys.world.colliders.len();
          Object.assign(world,old);probe.release();
          return {stats,before,count,removed:count-phys.world.colliders.len()};
        }
      };
      return {id,lot,origin:origin.toArray(),front:threshold.toArray(),fit:probe.fit,negatives};
    },{id:row.id,lod:pick("lod0"),col:pick("col"),lot:row.template==="cottage_single"?"windstars.base.quay.west":"windstars.base.ridge.east"});
    const log=async(label,data)=>{if(process.env.V01B_TRACE)console.error(row.template,label,JSON.stringify(data));return data;};
    const r={...setup,shots:{},sequence:[]};
    const trace=async(label,state)=>{const s=await state;r.sequence.push({action:label,p:s.p,grounded:s.grounded,inside:s.inside,phase:s.phase,guard:s.closedGuard});return log(label,s);};
    await trace("settle",frames(32));
    r.shots.entry=await draw(row.template+"-entry");
    const closed=await trace("closed",frames(46,"w"));
    const pause=await trace("still",frames(22));
    const use=async()=>{await page.keyboard.press("f");return frames(34);};
    await page.tap("#F");
    const open=await trace("touch open",frames(34));
    const here=await trace("threshold",frames(26,"w",{axis:"z",to:.05,sign:-1}));
    const guard=await trace("guard",use());
    const entered=await trace("enter",frames(80,"w",{axis:"z",to:-1.82,sign:-1}));
    const room=await trace("interior",frames(23));
    r.shots.room=await draw(row.template+"-interior");
    await frames(30,"s",{axis:"z",to:-1.9,sign:1});
    await trace("approach handle",frames(20));
    const close=await trace("close inside",use());
    const reverse=await trace("blocked exit",frames(40,"s"));
    await frames(16);
    const held=await trace("swing guard",use());
    await frames(30,"w",{axis:"z",to:-.93,sign:-1});
    await trace("step back",frames(22));
    const reopen=await trace("reopen",use());
    const left=await trace("leave",frames(60,"s",{axis:"z",to:1.8,sign:1}));
    const end=await trace("end",frames(24));
    await frames(35,"w",{axis:"z",to:1.06,sign:-1});
    const readyAgain=await trace("approach again",frames(20));
    assert.equal(readyAgain.prompt,"关门","approach exterior side");
    let cycles=0;
    for(let n=0;n<20;n++){
      const shut=await use(),opened=await use();
      assert(shut.phase===0&&opened.phase===1&&opened.toggles===readyAgain.toggles+2*(n+1),"20 repeat cycles");
      cycles++;
    }
    r.fullCycles=cycles;
    await page.keyboard.press("f");
    const partial=await trace("closing",frames(4,"w"));
    const enteredMoving=await trace("enter on close",frames(42,"w"));
    const afterGuard=await trace("settle after guard",frames(24));
    await frames(75,"s",{axis:"z",to:1.8,sign:1});
    const back=await trace("returned again",frames(22));
    r.detail=await page.evaluate(()=>window.lab.dispose());
    await log("detail",r.detail);
    assert(closed.p[2]>.25&&pause.p[2]>.25&&pause.p[2]<1.2,"closed from outside");
    assert.equal(open.phase,1,"hinge open");
    assert(here.p[2]<.16&&guard.closedGuard>0&&guard.phase===1,"doorway guard");
    assert(entered.inside&&room.inside&&room.grounded&&Math.abs(room.p[1])<.05,"inside floor");
    assert.equal(close.phase,0,"close from inside");
    assert(reverse.p[2]<-.25,"closed from inside");
    assert(held.phase===0&&held.openingBlocked>0,"inward sweep guard");
    assert.equal(reopen.phase,1,"reopened");
    assert(!left.inside&&!end.inside&&end.p[2]>1.5&&end.grounded,"returned outside");
    assert(partial.phase>0&&partial.phase<1&&partial.goal===0,"in motion");
    assert(enteredMoving.closedGuard>held.closedGuard&&afterGuard.inside&&afterGuard.phase===1&&afterGuard.grounded,"auto-reopen");
    assert(!back.inside&&back.grounded&&back.p[2]>1.5,"repeat exit");
    assert.equal(r.detail.removed,closed.colliders,"probe cleanup");
    const s=r.detail.stats;
    assert(s.maxTranslationM<.0001&&s.maxRotationRad<.0001,"visual vs collider");
    assert.equal(s.climb+s.fly+s.swim+s.nonFinite,0,"no alternate traversal");
    report.homes.push(r);
  }
});
console.log(JSON.stringify(report,null,2));
