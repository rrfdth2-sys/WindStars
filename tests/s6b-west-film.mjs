// The real host renderer and continuous physics; encoding only, no cuts, HUD overlays or fiction.
import { withBrowser, manual } from "./browser.mjs";
import { readFileSync } from "node:fs";
import {spawn} from "node:child_process";
import {once} from "node:events";
import assert from "node:assert/strict";
import {resolve} from "node:path";
if(process.argv.length!==4)
  throw Error("node tests/s6b-west-film.mjs DISTRICTS.json OUTPUT.mp4");
const data=JSON.parse(readFileSync(process.argv[2]));
const west=data.find(d=>d.caveStudy?.west);
assert(west?.id==="selenite-west-study","expected the verified first dry study");
const file=resolve(process.argv[3]);
assert(file.endsWith(".mp4"));
const encoder=spawn("ffmpeg",["-n","-hide_banner","-loglevel","warning","-f","image2pipe","-framerate","20","-c:v","mjpeg","-i","-","-vf","scale=960:540","-c:v","libx264","-pix_fmt","yuv420p","-crf","20","-preset","fast","-movflags","+faststart",file],{stdio:["pipe","inherit","inherit"]});
let frames=0;
const pipe=async (state)=>{
  const b=Buffer.from(state.jpg.split(",")[1],"base64");
  assert(b.length>3500 && state.xyz.every(Number.isFinite));
  if(!encoder.stdin.write(b))await once(encoder.stdin,"drain");
  frames++;
};
const done=once(encoder,"exit");
try {
await withBrowser(async page=>{
  await manual(page);
  await page.addInitScript(({districts,id,start})=>{
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start,hour:10.5,weather:0}));
    localStorage.setItem("windstars.save.2","do-not-change-clip");
  },{districts:data,id:west.id,start:west.start});
  await page.goto("/?studio=2");
  await page.waitForFunction(()=>window.debug&&window.tick,null,{timeout:120000});
  await page.evaluate(()=>{
    const el=id=>document.getElementById(id);
    el("quality").selectedIndex=2;
    el("adaptive").checked=false;
    el("flow").checked=false;
    for(const id of ["quality","adaptive"])el(id).dispatchEvent(new Event("change"));
    let time=0;
    const path=[[-144,-76.5],[-144,-78.6],[-142.8,-82.3],[-140,-89.9],[-142.7,-96.5],[-145.1,-101.85],[-144,-105.4]];
    const held=new Set();
    function send(keys) {
      for(const x of held)if(!keys.includes(x)){
        window.dispatchEvent(new KeyboardEvent("keyup",{code:x}));
        held.delete(x);
      }
      for(const x of keys)if(!held.has(x)){
        window.dispatchEvent(new KeyboardEvent("keydown",{code:x}));
        held.add(x);
      }
    }
    let index=0,was=null;
    window.frameDry=(motion=true)=>{
      const {game,world,p,renderer}=debug;
      if(motion && index<path.length){
        const [x,z]=path[index];
        if(Math.hypot(x-p.x,z-p.z)<.29 && Math.hypot(game.v.x,game.v.z)<1.65)index++;
      }
      const keys=[];
      if(motion&&index<path.length){
        const [x,z]=path[index];
        const dx=x-p.x-game.v.x*.08,dz=z-p.z-game.v.z*.08;
        if(Math.abs(dx)>.115)keys.push(dx>0?"KeyD":"KeyA");
        if(Math.abs(dz)>.115)keys.push(dz>0?"KeyS":"KeyW");
      }
      send(keys);
      tick(time);
      time+=50;
      if(game.fly||game.swim||world.layer(p)!=="L-1")throw Error("unexpected motion "+p.toArray());
      if(was&&p.distanceTo(was)>.63)throw Error("unphysical clip "+p.toArray());
      was=p.clone();
      renderer.getContext().finish();
      return {jpg:renderer.domElement.toDataURL("image/jpeg",.90),xyz:p.toArray(),index,label:world.label(p)};
    };
    window.frameDry(false);
  });
  await page.waitForFunction(()=>document.body.dataset.ready==="1");
  for(let i=0;i<13;i++)await pipe(await page.evaluate(()=>frameDry(false)));
  // Look a little upwards to keep the safety band and sculpted wall in view.
  await page.mouse.move(490,300);
  await page.mouse.down({button:"right"});
  for(let i=0;i<10;i++) {
    await page.mouse.move(490,300-7*(i+1));
    await pipe(await page.evaluate(()=>frameDry(false)));
  }
  await page.mouse.up({button:"right"});
  let latest;
  for(let i=0;i<320;i++){
    latest=await page.evaluate(()=>frameDry());
    await pipe(latest);
    if(i%22===0)console.log("live",frames,latest.index,latest.label,latest.xyz.join(","));
    if(latest.index>=7)break;
  }
  assert(latest?.index===7,"recording didn't walk through both sites");
  await page.mouse.move(480,230);
  await page.mouse.down({button:"right"});
  for(let i=0;i<20;i++) {
    await page.mouse.move(480-13*(i+1),230+0.7*(i+1));
    await pipe(await page.evaluate(()=>frameDry(false)));
  }
  await page.mouse.up({button:"right"});
  for(let i=0;i<12;i++)await pipe(await page.evaluate(()=>frameDry(false)));
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"do-not-change-clip");
  console.log("PASS uninterrupted northward west dry walk",frames,"actual rendered frames, 20fps; no warp, no cuts, no flight, no swim");
},{viewport:{width:960,height:540},deviceScaleFactor:1,isMobile:false,hasTouch:false});
}finally {
  encoder.stdin.end();
  const [code]=await done;
  assert.equal(code,0);
}
