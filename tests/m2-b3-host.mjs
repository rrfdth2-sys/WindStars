// Real game / Chromium entry point. Pass the private single regenerated COL, output directory.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
import {withBrowser,manual,ready} from "./browser.mjs";

const hash=b=>createHash("sha256").update(b).digest("hex");
const [file,out,mode='comparison']=process.argv.slice(2);
assert(['comparison','sequence','shunt','critical','guard-shunt','guard-critical','slide-shunt','slide-critical','steel-shunt','steel-critical','steel-watch','steel-strict'].includes(mode));
const col=readFileSync(file);
const steel=mode.startsWith("steel-");
const slide=steel||mode.startsWith("slide-"),guided=slide||mode.startsWith("guard-");
const proof=JSON.parse(readFileSync(slide?"checks/m2/b3-slide-geometry.json":guided?"checks/m2/b3-guard-geometry.json":"checks/m2/b3-private-geometry.json"));
if(slide){
 assert.equal(proof.bladeSeats.bladeJoinCorners,56);
 assert(proof.bladeSeats.sweptMinGapM>=.008);
 assert.equal(proof.negativeSeatCases.legacyEdge,"joint reaches seat shoulder");
}
if(guided){
 assert.equal(proof.branchGuide.facesChecked,22);
 assert.equal(proof.branchGuide.workingSectionM,.60);
 assert(proof.branchGuide.minRadialOpeningM>=.098-2e-6);
 assert(proof.branchGuide.runInOpeningsM.every(v=>Math.abs(v-.122)<2e-6));
}
assert.equal(hash(col),proof.sha256,"unreviewed COL");
assert.equal(proof.mechanicalNodes,6);assert.equal(proof.sensorIds,9);
mkdirSync(out,{recursive:true});
await withBrowser(async(page,context,url,browser)=>{
 await page.route("**/__m2_single.glb",r=>r.fulfill({contentType:"model/gltf-binary",body:col}));
 await manual(page);await page.goto("/");await ready(page);
 const record=await page.evaluate(async ({mode,steel})=>{
   const sequence=mode!=="comparison";
   const deps=await import("/tests/m01p-host-deps.ts");
   const {preflight}=await import("/tests/m2-b3-safety.mjs");
   const {runBench,runAlternating}=await import("/tests/m2-b3-roll.mjs");
   const {T,R,GLTFLoader}=deps;
   const {scene,camera,renderer,phys,p}=debug;
   const before=()=>JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length]);
   const initial=before();
   const models={steelRod:steel,single:(await new GLTFLoader().loadAsync("/__m2_single.glb")).scene};
   const render=(rig)=>{
      const X=rig.origin.X+rig.group.position.x,
            Y=rig.origin.Y+rig.group.position.y,Z=rig.origin.Z+rig.group.position.z;
      const s=camera.position.clone(),q=camera.quaternion.clone();
      camera.position.set(X+7.25,Y+4.8,Z+5.5);camera.lookAt(new T.Vector3(X+8.2,Y+.24,Z+.6));
      camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();
      camera.position.copy(s);camera.quaternion.copy(q);camera.updateMatrixWorld();
   };
   const r=preflight(deps,models,scene,render,sequence);
   const rolling=(sequence?runAlternating:runBench)(deps,models,scene,render,mode==="shunt",["critical","watch","strict"].includes(mode),mode==="strict"?"strict":mode==="watch");
   r.throughDrive="HOLD";r.rolling=rolling;
   if(sequence){
     const {reactionWitness}=await import("/tests/m2-b3-reaction.mjs");
     r.impulseWitness=reactionWitness(deps,models,scene);
   }
   return {hostUnchanged:initial===before(),three:T.REVISION,rapier:R.version(),...r};
 },{mode:guided?mode.slice(6):mode,steel});
 assert(record.hostUnchanged);
 record.chromium=browser.version();record.fixtureId=proof.asset;record.scenario=mode;
 const rows=record.rolling.trials.map(t=>{const data=t.rows;delete t.rows;
      return {route:t.route,filletM:t.filletM,targetMps:t.targetMps,data};});
 const trace=JSON.stringify(rows)+"\n";
 writeFileSync(join(out,"m2-b3-private-traces-v18.json"),trace);
 record.rolling.privateTraceSha256=hash(trace);
 record.privateCollisionSha256=hash(col);
 const img=join(out,"left-b3-rolling-v18.png");
 await page.screenshot({path:img,timeout:90000});
 record.imageSha256=hash(readFileSync(img));
 record.sourceSha256=Object.fromEntries(["m2-b3-safety.mjs","m2-b3-roll.mjs","m2-b3-assembly.mjs","m2-b3-host.mjs",
     "m2-b3-reaction.mjs","m2-b3-shape-bound.mjs","m2-b3-stock.mjs","m2-native-rig.mjs","m2-steel-head.mjs","m01m2-seat-interlock.mjs","m01m-lever-gate.mjs"]
     .map(k=>[k,hash(readFileSync("tests/"+k))]));
 writeFileSync(join(out,"m2-b3-rolling.json"),JSON.stringify(record,null,2)+"\n");
 console.log(JSON.stringify({host:record.hostUnchanged,branch:record.stroke.cycles[0].final,negative:record.negatives.length,
   rolling:record.rolling.trials.map(t=>[t.route,t.filletM,t.legs.map(l=>l.finished),t.lost?.s]),same:record.stroke.samePhysicalBodies,shot:record.imageSha256,ms:record.ms}));
},{viewport:{width:1136,height:540},deviceScaleFactor:1,isMobile:false,hasTouch:false});
