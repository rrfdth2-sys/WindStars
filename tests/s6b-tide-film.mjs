// Mobile-sized low tier. Genuine keyboard input and one continuous instance of
// the actual game's animate loop. No edit to position, image overlays or cuts.
import { withBrowser, manual, ready } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import {spawn} from "node:child_process";
import {once} from "node:events";
import assert from "node:assert/strict";
import {resolve} from "node:path";
const [input,output]=process.argv.slice(2);
if(!input||!output||process.argv.length!==4)throw Error("node tests/s6b-tide-film.mjs districts.json fresh.mp4");
const districts=JSON.parse(readFileSync(input));
const study=districts.find(d=>d.id==="windstars-underground-review");
assert(study?.caveStudy.tidalFinish?.profile==="tide-joint-laminated");
const file=resolve(output),receipt=file+".json";
assert(file.endsWith(".mp4")&&!existsSync(file)&&!existsSync(receipt));
const {migrate}=await loadForge("/src/core/save.ts");
const save=migrate({open:[0],found:[]});
save.position={region:"windstars.base.network.dry-descent",layer:"L-2",xyz:[.05,-16.242,-85.85],yaw:1.69};
Object.assign(save.clock,{flow:false,hour:10.5,mode:0});Object.assign(save.prefs,{quality:0,adaptive:false,shake:false});
const marker="visual-trial-must-not-alter-normal-slot",fps=15;
const encoder=spawn("ffmpeg",["-n","-hide_banner","-loglevel","warning","-f","image2pipe","-framerate",String(fps),"-c:v","mjpeg","-i","-","-c:v","libx264","-pix_fmt","yuv420p","-crf","20","-preset","fast","-movflags","+faststart",file],{stdio:["pipe","inherit","inherit"]});
const frames=[];
const onExit=once(encoder,"exit");
try {
 await withBrowser(async page=>{
  await manual(page);
  await page.addInitScript(({districts,id,start,save,marker})=>{
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start,hour:10.5,weather:0}));
   sessionStorage.setItem("windstars.save.2",JSON.stringify(save));
   localStorage.setItem("windstars.save.2",marker);
  },{districts,id:study.id,start:study.start,save,marker});
  await page.goto("/?studio=2");await ready(page);
  assert(await page.$eval("#quality",x=>x.selectedIndex===0),"must render actual low graphics");
  await page.evaluate(()=>{
   let time=performance.now()+16,previous=null;
   window.tideFrame=(buttons)=>{
    const {game,world,p,renderer}=debug;
    for(const button of ["KeyW","KeyS"]){
     if(Boolean(window["clip"+button])===buttons.includes(button))continue;
     const down=buttons.includes(button);window["clip"+button]=down;
     window.dispatchEvent(new KeyboardEvent(down?"keydown":"keyup",{code:button}));
    }
    tick(time);time+=1000/15;
    if(game.fly||game.swim||world.layer(p)!=="L-2"||(previous&&previous.distanceTo(p)>.55))
     throw Error("unexpected test motion "+p.toArray());
    previous=p.clone();
    const loc=world.locate(p,.62);
    renderer.getContext().finish();
    return {jpg:renderer.domElement.toDataURL("image/jpeg",.91),xyz:p.toArray(),loc,label:world.label(p),
      calls:renderer.info.render.calls};
   };
  });
  const take=async(buttons=[])=>{
   const {jpg,...event}=await page.evaluate(b=>tideFrame(b),buttons);
   const buff=Buffer.from(jpg.split(",")[1],"base64");
   assert(buff.length>3000&&event.xyz.every(Number.isFinite));
   if(!encoder.stdin.write(buff))await once(encoder.stdin,"drain");
   frames.push(event);return event;
  };
  let event;
  for(let i=0;i<12;i++)event=await take();
  const start=event.xyz;
  assert(Math.abs(start[0]+105.95)<.07);
  let went=0;
  while(went++<110&&event.xyz[0]<-92.6)event=await take(["KeyW"]);
  assert(event.xyz[0]>-92.6&&event.loc.layer==="L-2"&&event.loc.region.endsWith(".tide-hall"),
    JSON.stringify({went,event}));
  for(let i=0;i<14;i++)await take();
  let back=0;
  while(back++<110&&event.xyz[0]>-105.55)event=await take(["KeyS"]);
  assert(event.xyz[0]<-105.55&&event.loc.region.endsWith(".dry-descent"),JSON.stringify({back,event}));
  for(let i=0;i<11;i++)await take();
  assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),marker);
 },{viewport:{width:1024,height:512},deviceScaleFactor:1,isMobile:true,hasTouch:true});
}finally {
 encoder.stdin.end();const [code]=await onExit;assert.equal(code,0);
}
writeFileSync(receipt,JSON.stringify({fps,technical:"uncut keyboard-driven low-tier host engine; dry both directions; no global debug in packaged preview",frames},null,2)+"\n",{flag:"wx"});
console.log("PASS user viewpoint through real Tide Hall and back on low tier, no flight/swim or warp",frames.length, "actual frames",frames.length/fps,"s", [...new Set(frames.map(x=>x.loc.region))]);
