import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {withBrowser} from './browser.mjs';
import {pilot} from './network-controls.mjs';
const dir=process.argv[2];
mkdirSync(dir,{recursive:true});
await withBrowser(async page=>{
 await pilot(page);
 const all=[];
 for(const [i,name] of ['stairs'].entries()){
  const q=await page.evaluate(async({name,i})=>{
   const {inspectCandidates}=await import('/tests/e10b-bridging-collision.fixture.ts');
   const {camera,renderer,scene,game,phys,p}=debug;
   // Independent elevated fixture in the real game; one candidate per empty bay.
   // No map object, content pack, save mutation or auto climb role is shipped.
   window.bridgeCleanup?.(); const x=4,z=120,y=13;
   game.warp(x,8,z+5,0);
   tick(performance.now()+150);
   const q=await inspectCandidates(name,{x,y,z});
   // Non-production landings: genuine solid boxes merge with the two ends,
   // not an invisible ramp replacing the steps.
   const dy=q.result.dimensions[2]/2;
   phys.box(x,y-.23,z+dy+1.48,2.6,.46,2.96);
   phys.box(x,y+.55,z-dy-1.48,2.6,.46,2.96);
   phys.world.updateSceneQueries();
   game.warp(x,y+.04,z+1.68,0);
   tick(performance.now()+150); pilot.drive(15);
   const follow=(button,target)=>{
    let reached=false,min=Infinity,max=-Infinity,run=0;
    const direction=Math.sign(target-p.z);
    for(;run<170;run++){
     pilot.drive(1,[button]); min=Math.min(min,p.y); max=Math.max(max,p.y);
     if((p.z-target)*direction>=0){reached=true;break;}
    }
    pilot.drive(15);
    return {button,reached,min,max,run,xyz:p.toArray(),landed:phys.grounded};
   };
   const up=follow('KeyW',z-1.56); const down=up.reached?follow('KeyS',z+1.56):null;
   window.bridgeCleanup=q.cleanup;
   camera.position.set(x+4.8,y+3.8,z+5.6);camera.lookAt(x,y+.7,z);
   camera.updateMatrixWorld();
   renderer.render(scene,camera);renderer.getContext().finish();
   return {...q.result,up,down,context:!renderer.getContext().isContextLost()};
  },{name,i});
  assert(q.context&&q.meshHit>0,JSON.stringify(q));
  await page.screenshot({path:join(dir,name+'-walk.png')});
  q.surfaceGate=q.exceeded===0; all.push(q); console.log(JSON.stringify(q));
 }
 writeFileSync(join(dir,'bridging-stair-walk-receipt.json'),JSON.stringify({all,kind:'isolated game evidence, not installable or runtime admission'},null,2)+'\n');
},{isMobile:false,hasTouch:false,viewport:{width:980,height:560}});
console.log('Completed isolated actual game renders and Rapier survey; see per-model hold');
