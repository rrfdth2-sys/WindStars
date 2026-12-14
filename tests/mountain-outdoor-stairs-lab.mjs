import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {withBrowser,manual,ready} from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
const input=JSON.parse(readFileSync("studio/examples/mountain-volume-lab.json"));
const {compiler,assertReady}=await loadForge();
const districts=assertReady(compiler()(input)),d=districts[0];
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,id,start})=>{
   localStorage.setItem("windstars.save.2","outdoor-stair-original-slot-guard");
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start,hour:12,weather:0}));
 },{districts,id:d.id,start:d.start});
 await page.goto("/?studio=2");await ready(page);
 const report=await page.evaluate(async()=>{
   const {mesh,V}=await import("/src/art.ts");
   const {BoxGeometry}=await import("/node_modules/.vite/deps/three.js");
   const {p,game,phys,scene,camera,renderer,simulate}=debug;
   // Isolated neutral stone geometry, no asset admission and no engine patch.
   const x=120,begin=205,base=8,d=.42,rise=.16,n=8,width=2.8;
   const row=(y,z,depth,color)=>{
     const bottom=7.8,h=y-bottom;
     phys.box(x,bottom+h/2,z,width,h,depth);
     const stone=mesh(scene,new BoxGeometry(width,h,depth),color);
     stone.position.set(x,bottom+h/2,z);
   };
   for(let k=0;k<n;k++)row(base+rise*(k+1),begin-d*(k+.5),d,k%2?0x8e8480:0x9a908a);
   row(base+n*rise,begin-d*n-1,2,0x9a908a);
   phys.world.updateSceneQueries();
   const heights=[],coords=[];
   for(let k=0;k<n;k++)for(const w of [-1.05,0,1.05]){
    const z=begin-d*(k+.5),foot=base+rise*(k+1);
    const support=phys.surface(x+w,foot,z);
    heights.push({k,w,expected:foot,actual:support,stand:phys.canStand(new V(x+w,support+.025,z))});
   }
   game.warp(x,base+.068,begin+1.35,0);tick(performance.now()+125);
   const change=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?"keydown":"keyup",{code}));
   const travel=(code,target)=>{
    let frames=0, reached=false;
    const sign=Math.sign(target-p.z);
    change(code,true);
    try{
     for(;frames<220;frames++){
      const y=p.y; simulate(1/60);
      coords.push({code,y:p.y,z:p.z,step:p.y-y,fly:game.fly,swim:game.swim});
      if((p.z-target)*sign>=0){reached=true;break;}
     }
    }finally{change(code,false);}
    for(let i=0;i<85;i++)simulate(1/60);
    return {frames,reached,xyz:p.toArray(),ground:phys.grounded};
   };
   const up=travel("KeyW",begin-d*n-.35);
   const down=up.reached?travel("KeyS",begin+1.25):null;
   camera.position.set(x+4.4,base+3.55,begin+3.1);camera.lookAt(x,base+.55,begin-1.55);
   renderer.render(scene,camera);renderer.getContext().finish();
   const render=renderer.domElement.width>0;
   return {up,down,heights,render,largestPerFrameChange:Math.max(...coords.map(c=>Math.abs(c.step))),dryNoFlight:coords.every(c=>!c.fly&&!c.swim),
   oldSlotPreserved:localStorage.getItem("windstars.save.2")==="outdoor-stair-original-slot-guard"};
 });
 console.log(JSON.stringify({up:report.up,down:report.down,change:report.largestPerFrameChange}));
 assert(report.render && report.oldSlotPreserved && report.dryNoFlight);
 assert(report.heights.every(r=>r.stand&&Math.abs(r.expected-r.actual)<.02),JSON.stringify(report.heights));
 assert(report.up.reached && report.down?.reached && report.up.ground && report.down.ground,JSON.stringify({up:report.up,down:report.down}));
 assert(Math.abs(report.up.xyz[1]-9.28)<.12 && Math.abs(report.down.xyz[1]-8)<.12);
 assert(report.largestPerFrameChange<=.32);
 console.log(JSON.stringify(report,null,2));
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({scope:"outdoor neutral geometry on isolated runtime fixture, no Forge stair production interface or asset approval",...report},null,2)+"\n");
 if(process.argv[3])await page.screenshot({path:process.argv[3]});
},{viewport:{width:960,height:540},isMobile:false,hasTouch:false});
