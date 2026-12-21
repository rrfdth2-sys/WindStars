import assert from "node:assert/strict";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";
const out=process.argv[2]||".studio-build/c06-flight-plunge";
mkdirSync(out,{recursive:true});
await withBrowser(async(page,ctx)=>{
 await manual(page);await page.goto("/",{timeout:120000});await ready(page);
 const client=await ctx.newCDPSession(page);
 const down=async(id)=>{
  const b=await page.locator("#"+id).boundingBox();assert(b?.width);
  await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
 };
 const up=()=>client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 const tap=async(id)=>{await down(id);await up();};
 await page.evaluate(()=>{
   const {game,renderer,camera,scene}=debug;
   const normal=game.impact.bind(game);
   localStorage.setItem("windstars.backup.import","c06-private-synthetic-backup");
   window.flightProof={time:1e7,hits:[],cameraEnabled:false};
   game.impact=(...a)=>{window.flightProof.hits.push(game.action);return normal(...a);};
   document.getElementById("adaptive").checked=false;
   const quality=document.getElementById("quality");quality.selectedIndex=0;quality.dispatchEvent(new Event("change"));
   document.getElementById("flow").checked=false;
   const render=renderer.render.bind(renderer);
   renderer.render=(sc,cam)=>{
    if(sc===scene&&cam===camera&&window.flightProof.cameraEnabled){
     const {x,y,z}=game.p;
     camera.position.set(x+4.0,y+2.20,z-4.25);camera.lookAt(x,y+1.20,z);
    }
    return render(sc,cam);
   };
 });
 const prepare=async(yAbove)=>page.evaluate(y=>{
   const {game,ground}=debug;
   game.cd.R=0;
   game.warp(0,ground(0,115)+y,115,0);
   debug.simulate(1/60);
   window.flightProof.hits.length=0;
   window.flightProof.cameraEnabled=true;
 },yAbove);
 const physics=n=>page.evaluate(n=>{for(let i=0;i<n;i++)debug.simulate(1/60);},n);
 const snapshot=()=>page.evaluate(()=>{
   const {game,phys}=debug;
   return {a:game.action,anim:game.anim,fly:game.fly,glide:game.glide,swim:game.swim,air:game.air,y:game.p.y,
     vx:game.v.x,vy:game.v.y,vz:game.v.z,mode:game.traversal.mode,lift:game.lift,liftGlide:game.liftGlide,cdR:game.cd.R,ground:phys.grounded,hold:game.hold,queued:game.queue.length,
     hits:[...window.flightProof.hits]};
 });
 const draw=async(name)=>{
   const data=await page.evaluate(()=>{
    tick(window.flightProof.time+=1000/30);
    const {hero,game,renderer}=debug;
    const blade=hero.bone("blade"),at=y=>blade.localToWorld(game.p.clone().set(0,y,0)).toArray();
    return {a:game.anim,root:at(0),tip:at(1.085),draw:game.motion.draw,image:renderer.domElement.toDataURL("image/png")};
   });
   assert(data.image.length>10000,"nonempty real WebGL capture");
   const p=join(out,name+".png");writeFileSync(p,Buffer.from(data.image.split(",")[1],"base64"));
   delete data.image;return {...data,pngSha256:createHash("sha256").update(readFileSync(p)).digest("hex")};
 };
 const run=async(mode,height,limit,capture=false)=>{
   await prepare(height);
   if(mode==="powered"){await tap("R");await physics(4);}
   else{await page.keyboard.press("Space");await physics(8);}
   const before=await snapshot();
   assert(mode==="powered"?before.fly&&before.vy>0:before.glide&&before.air,"actual wing state");
   if(capture)await draw("powered-before");
   await down("attack");const pressed=await snapshot();
   assert(pressed.a==="plunge"&&!pressed.fly&&!pressed.glide&&pressed.vy<=-15.5&&pressed.air&&pressed.hold<0&&!pressed.queued,"pointer DOWN arms immediate dive, no duplicate release");
   if(capture)assert(pressed.cdR>=3.9);
   await up();
   if(capture){
    var blade;
    for(let i=0;i<5;i++){
     blade=await draw("powered-sword-first");
     if(blade.a==="plunge"&&blade.draw===1&&blade.tip[1]<blade.root[1]-.25)break;
    }
    assert(blade.a==="plunge"&&blade.draw===1&&blade.tip[1]<blade.root[1]-.25,JSON.stringify(blade));
    await tap("attack");await page.keyboard.press("Space");
    assert((await snapshot()).a==="plunge","repeated attack/jump cannot retrigger gliding once in dive");
   }
   const land=await page.evaluate(limit=>{
    const {game}=debug, rows=[];
    for(let i=0;i<limit;i++){
     debug.simulate(1/60);
     rows.push({i,a:game.action,air:game.air,vy:game.v.y,y:game.p.y,
       hits:[...window.flightProof.hits],ground:debug.phys.grounded});
     if(game.action==="plungeLand")break;
    }
    return rows;
   },limit);
   const impact=land.at(-1);
   assert(impact.a==="plungeLand"&&impact.ground&&!impact.air,"existing recovery only on contact");
   const first=land.find(r=>r.hits.length);
   assert(first?.air&&!first.ground&&first.i<impact.i,"sword impact precedes footfall");
   assert.deepEqual(impact.hits,["plunge"]);
   const recovery=capture?await draw("powered-landing-recovery"):null;
   if(recovery)assert.equal(recovery.a,"plungeLand");
   await physics(50);
   const settled=await snapshot();
   assert.deepEqual(settled.hits,["plunge"]);
   return {before,pressed,blade,first,impact,recovery,settled,dropSeconds:land.length/60};
 };
 const powered=await run("powered",15,155,true);
 const glide=await run("glide",13,155);
 const high=await run("powered",96,340);
 assert(high.dropSeconds>2.25,"keeps sword-first approach above the ordinary jump timeout");
 await prepare(.15);await tap("R");await physics(1);
 const lowBefore=await snapshot();
 assert(lowBefore.fly);
 await tap("attack");
 const lowAfter=await snapshot();
 assert(lowAfter.fly&&!lowAfter.a.startsWith("plunge")&&!lowAfter.queued&&lowAfter.hold<0&&!lowAfter.hits.length,"short floor clearance leaves flight intact");
 await page.evaluate(()=>{
  const {game}=debug;
  game.cd.R=0;game.warp(30,37,7,0);debug.simulate(1/60);
  window.flightProof.hits.length=0;
 });
 await tap("R");await physics(4);
 const draftBefore=await snapshot();
 assert(draftBefore.fly&&draftBefore.lift,"active game updraft while flying");
 await tap("attack");await physics(12);
 const draftAfter=await snapshot();
 assert(draftAfter.lift&&draftAfter.a==="plunge"&&draftAfter.y<draftBefore.y-2&&draftAfter.vy<-15&&draftAfter.mode==="ground"&&!draftAfter.fly&&!draftAfter.glide&&!draftAfter.liftGlide,
  "environmental updraft remains active but cannot override the plunge");
 await page.evaluate(()=>{
  const {game}=debug;
  game.cd.R=0;game.warp(6,10,43,0);debug.simulate(1/60);
  window.flightProof.hits.length=0;
 });
 await tap("R");await physics(4);const lakeBefore=await snapshot();
 assert(lakeBefore.fly);
 await tap("attack");assert.equal((await snapshot()).a,"plunge");
 await physics(70);
 const lakeAfter=await snapshot();
 assert(lakeAfter.swim&&!lakeAfter.a.startsWith("plunge")&&!lakeAfter.hits.length,"water entry uses swim, no sword impact or ground recovery");
 const save=await page.evaluate(()=>{
   const current=JSON.parse(localStorage.getItem("windstars.save.2"));
   return {version:current.saveSchemaVersion,backupIntact:localStorage.getItem("windstars.backup.import")==="c06-private-synthetic-backup",
    noFlightActionSaved:!["fly","glide","wingPlunge"].some(k=>Object.hasOwn(current,k))};
 });
 assert.deepEqual(save,{version:2,backupIntact:true,noFlightActionSaved:true});
 writeFileSync(join(out,"observations.json"),JSON.stringify({dt:1/60,powered,glide,high,lowBefore,lowAfter,draftBefore,draftAfter,lakeBefore,lakeAfter,save,android:"NOT RUN"},null,2)+"\n");
 console.log("PASS native game touchscreen flight/glide, immediate sword-down, high flight timers, single solid blade impact and close-ground guard");
},{viewport:{width:880,height:495},isMobile:true,hasTouch:true});
