// Live rendered proof; authored keyboard input and continuous physics, no edits to runtime or pixels.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {withBrowser,manual} from "./browser.mjs";
import {spawn} from "node:child_process";
import {once} from "node:events";
const [dist,out]=process.argv.slice(2);
assert(dist&&out?.endsWith(".mp4"));
const districts=JSON.parse(readFileSync(dist));
const d=districts.find(x=>x.id==="mountain-volume-lab"), id=d?.id; assert(id);
const path=JSON.parse(readFileSync("studio/examples/mountain-volume-lab-tour.json")).steps.filter(x=>x.go).map(x=>x.go);
const end=path.findLastIndex(([x,z])=>x===174&&z===196);
const selected=path.slice(1,end+1);
assert(selected.some(x=>x[2]==="L-2")&&selected[0][0]===149);
const fps=12;
const enc=spawn("ffmpeg",["-n","-hide_banner","-loglevel","warning","-threads","2","-f","image2pipe","-framerate",String(fps),"-c:v","mjpeg","-i","-","-vf","scale=trunc(iw/2)*2:trunc(ih/2)*2","-c:v","libx264","-threads","2","-pix_fmt","yuv420p","-crf","22","-preset","fast","-movflags","+faststart",out],{stdio:["pipe","inherit","inherit"]});
const done=once(enc,"exit");
let latest;
try{
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,id,path,delta})=>{
   const start=[138,8.067,196,"L0"];
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start,hour:10.5,weather:0}));
   localStorage.setItem("windstars.save.2","volume-original-slot");
   const q=new Set(); let target=0,t=0,last=null,n=0;
   function keys(next){
     for(const k of q)if(!next.includes(k)){window.dispatchEvent(new KeyboardEvent("keyup",{code:k}));q.delete(k);}
     for(const k of next)if(!q.has(k)){window.dispatchEvent(new KeyboardEvent("keydown",{code:k}));q.add(k);}
   }
   const layers=[];
   window.recordVolume=(move=true)=>{
     const {game,world,p,renderer}=debug, dirs=[];
     for(let sub=0;sub<30;sub++){
       dirs.length=0;
       if(move&&target<path.length){
         const [x,z]=path[target];
         if(Math.hypot(x-p.x,z-p.z)<.27&&Math.hypot(game.v.x,game.v.z)<1.85)target++;
       }
       if(move&&target<path.length){
         const [x,z]=path[target], dx=x-p.x-game.v.x*.08,dz=z-p.z-game.v.z*.08;
         if(Math.abs(dx)>.116)dirs.push(dx>0?"KeyD":"KeyA");
         if(Math.abs(dz)>.116)dirs.push(dz>0?"KeyS":"KeyW");
       }
       keys(dirs);
       debug.simulate(1/60);
       if(game.fly||game.swim||last&&p.distanceTo(last)>1.05)throw Error("unexpected motion "+p.toArray());
       last=p.clone();const l=world.layer(p);if(layers.at(-1)!==l)layers.push(l);
     }
     // One render per 30 continuous physical steps: explicitly a time-lapse.
     tick(t);n++;
     return {jpg:renderer.domElement.toDataURL("image/jpeg",.86),target,xyz:p.toArray(),layers,n};
   };
 },{districts,id,path:selected,delta:1000/fps});
 await page.goto("/?studio=2");
 await page.waitForFunction(()=>window.debug&&window.tick,null,{timeout:120000});
 await page.evaluate(()=>{let d=document.getElementById("quality");d.selectedIndex=0;d.dispatchEvent(new Event("change"));d=document.getElementById("adaptive");d.checked=false;d.dispatchEvent(new Event("change"));recordVolume(false);});
 const pipe=async motion=>{
   latest=await page.evaluate(m=>recordVolume(m),motion);
   const bytes=Buffer.from(latest.jpg.split(",")[1],"base64");
   assert(bytes.length>1800);
   if(!enc.stdin.write(bytes))await once(enc.stdin,"drain");
 };
 for(let i=0;i<8;i++)await pipe(false);
 let same=0, n0=-1;
 for(let i=0;i<1000;i++){
   await pipe(true);
   if(latest.target!==n0){n0=latest.target;same=0;console.log("film",latest.n,latest.target,latest.xyz.map(x=>x.toFixed(2)).join(","),latest.layers.at(-1));}
   else same++;
   assert(same<100,"clip stalled at waypoint "+n0);
   if(latest.target===selected.length)break;
 }
 assert.equal(latest.target,selected.length);
 assert.deepEqual(latest.layers,["L0","L-1","L-2","L-1","L0"]);
 for(let i=0;i<8;i++)await pipe(false);
 assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),"volume-original-slot");
 console.log("PASS video physical transitions",latest.n,latest.layers);
},{viewport:{width:400,height:228},deviceScaleFactor:1,isMobile:false,hasTouch:false});
}finally{enc.stdin.end();const [code]=await done;assert.equal(code,0);}
