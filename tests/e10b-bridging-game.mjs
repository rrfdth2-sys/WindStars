import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {withBrowser,manual,ready} from './browser.mjs';
const dir=process.argv[2];
mkdirSync(dir,{recursive:true});
await withBrowser(async page=>{
 await manual(page);
 await page.goto('/');
 await ready(page);
 const all=[];
 for(const [i,name] of ['bridge','ladder','pier','stairs','woodbridge'].entries()){
  const q=await page.evaluate(async({name,i})=>{
   const {inspectCandidates}=await import('/tests/e10b-bridging-collision.fixture.ts');
   const {camera,renderer,scene,game,phys,p}=debug;
   // Independent elevated fixture in the real game; one candidate per empty bay.
   // No map object, content pack, save mutation or auto climb role is shipped.
   window.bridgeCleanup?.(); const x=4,z=120,y=13;
   game.warp(x,8,z+5,0);
   tick(performance.now()+150);
   const q=await inspectCandidates(name,{x,y,z});
   window.bridgeCleanup=q.cleanup;
   camera.position.set(x+4.8,y+3.8,z+5.6);camera.lookAt(x,y+.7,z);
   camera.updateMatrixWorld();
   renderer.render(scene,camera);renderer.getContext().finish();
   return {...q.result,context:!renderer.getContext().isContextLost()};
  },{name,i});
  assert(q.context&&q.meshHit>0,JSON.stringify(q));
  await page.screenshot({path:join(dir,name+'-game.png')});
  q.surfaceGate=q.exceeded===0; all.push(q); console.log(JSON.stringify(q));
 }
 writeFileSync(join(dir,'bridging-game-receipt.json'),JSON.stringify({all,kind:'isolated game evidence, not installable or runtime admission'},null,2)+'\n');
},{isMobile:false,hasTouch:false,viewport:{width:980,height:560}});
console.log('Completed isolated actual game renders and Rapier survey; see per-model hold');
