import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {withBrowser,manual,ready} from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
const {compiler,assertReady}=await loadForge();
const districts=assertReady(compiler()(JSON.parse(readFileSync("studio/examples/mountain-volume-lab.json")))),d=districts[0];
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(districts=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id:districts[0].id,start:districts[0].start,hour:12,weather:0})),districts);
 await page.goto("/?studio=2");await ready(page);
 const receipt=await page.evaluate(async()=>{
   const {mesh,V}=await import("/src/art.ts");
   const {BoxGeometry, Quaternion}=await import("/node_modules/.vite/deps/three.js");
   const {p,game,phys,scene,camera,renderer,simulate}=debug;
   const x=125,z=207,top=9.90;
   const box=(x,y,z,w,h,d,color)=>{
     const art=mesh(scene,new BoxGeometry(w,h,d),color);art.position.set(x,y,z);return phys.box(x,y,z,w,h,d);
   };
   // Independent raised wall mock-up; one supported side, no underneath piers.
   box(x+1.66,9.62,z,.72,3.76,7,0x736660);
   box(x,top-.14,z,2.66,.28,5.9,0x895e40);
   box(x,top-.225,z+4.3,2.66,.45,2.7,0x8e8580);
   box(x,top-.225,z-4.3,2.66,.45,2.7,0x8e8580);
   box(x-1.26,top+.44,z,.14,.88,5.92,0x785336);
   const braces=[z-2,z,z+2].map(q=>{
     const a=new V(x-.94,top-.18,q), b=new V(x+1.41,8.43,q);
     const g=new BoxGeometry(.22,a.distanceTo(b),.27);
     const mid=a.clone().lerp(b,.5),quat=new Quaternion().setFromUnitVectors(new V(0,1,0),a.clone().sub(b).normalize());
     const joist=mesh(scene,g,0x644230);joist.position.copy(mid);joist.quaternion.copy(quat);
     const geom=joist.geometry, vv=geom.getAttribute("position"), pos=[], idx=[];
     for(let i=0;i<vv.count;i++){
      const v=new V().fromBufferAttribute(vv,i).applyQuaternion(quat).add(mid);
      pos.push(v.x,v.y,v.z);
     }
     for(let i=0;i<geom.index.count;i++)idx.push(geom.index.getX(i));
     phys.shell(pos,idx,0);
     return {a:a.toArray(),b:b.toArray()};
   });
   phys.world.updateSceneQueries();
   const support=[];
   for(const dz of [-2.8,-1.4,0,1.4,2.8])for(const dx of [-1.02,-.8,0,.8,1.02]){
     const foot=phys.surface(x+dx,top,z+dz);
     support.push({dx,dz,foot,stand:phys.canStand(new V(x+dx,foot+.022,z+dz))});
   }
   const jointRays=braces.map(({b})=>{
    // Through the embedded end in the wall body, away from the diagonal mesh.
    const probe=new V(x+1.14,b[1]-.2,b[2]);
    return phys.ray(probe,new V(1,0,0),1.4);
   });
   const trajectory=[];
   game.warp(x,top+.012,z+3.85,0);tick(performance.now()+100);
   const go=(code,target)=>{
    const sign=Math.sign(target-p.z);let frames=0,reached=false;
    const key=(down)=>window.dispatchEvent(new KeyboardEvent(down?"keydown":"keyup",{code}));
    key(true);
    try{
     for(;frames<240;frames++){
      simulate(1/60);trajectory.push({y:p.y,z:p.z,water:game.swim,flight:game.fly});
      if(sign*(p.z-target)>=0){reached=true;break;}
     }
    }finally{key(false);}
    for(let i=0;i<60;i++)simulate(1/60);
    return {reached,frames,xyz:p.toArray(),ground:phys.grounded};
   };
   const forward=go("KeyW",z-3.8),backward=forward.reached?go("KeyS",z+3.8):null;
   camera.position.set(x-5.8,top+1,z+3.8);camera.lookAt(x+.6,top-.5,z-1);
   renderer.render(scene,camera);renderer.getContext().finish();
   return {support,jointRays,forward,backward,braces,dryNoFlight:trajectory.every(t=>!t.water&&!t.flight),minimum:Math.min(...trajectory.map(t=>t.y))};
 });
 assert(receipt.forward.reached&&receipt.backward?.reached&&receipt.forward.ground&&receipt.backward.ground,JSON.stringify(receipt));
 assert(receipt.dryNoFlight&&receipt.minimum>9.78,JSON.stringify(receipt));
 assert(receipt.support.every(s=>s.stand===(Math.abs(s.dx)<1)&&Math.abs(s.foot-9.9)<.018),JSON.stringify(receipt.support));
 assert(receipt.jointRays.every(t=>Math.abs(t-.16)<.018),JSON.stringify(receipt.jointRays));
 const proof={scope:"actual existing runtime; neutral temporary clip bracket-and-wall, not natural rock installation, Forge route integration or formal world",...receipt};
 console.log(JSON.stringify(proof,null,2));
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(proof,null,2)+"\n");
 if(process.argv[3])await page.screenshot({path:process.argv[3]});
},{viewport:{width:960,height:540},isMobile:false,hasTouch:false});
