// Real game / Chromium entry point. Pass the private single regenerated COL, output directory.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
import {withBrowser,manual,ready} from "./browser.mjs";

const hash=b=>createHash("sha256").update(b).digest("hex");
const [file,out]=process.argv.slice(2);
const col=readFileSync(file);
const proof=JSON.parse(readFileSync("checks/m2/b3-private-geometry.json"));
assert.equal(hash(col),proof.sha256,"unreviewed COL");
assert.equal(proof.mechanicalNodes,6);assert.equal(proof.sensorIds,9);
mkdirSync(out,{recursive:true});
await withBrowser(async(page,context,url,browser)=>{
 await page.route("**/__m2_single.glb",r=>r.fulfill({contentType:"model/gltf-binary",body:col}));
 await manual(page);await page.goto("/");await ready(page);
 const record=await page.evaluate(async()=>{
   const deps=await import("/tests/m01p-host-deps.ts");
   const {preflight}=await import("/tests/m2-b3-safety.mjs");
   const {T,R,GLTFLoader}=deps;
   const {scene,camera,renderer,phys,p}=debug;
   const before=()=>JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length]);
   const initial=before();
   const models={single:(await new GLTFLoader().loadAsync("/__m2_single.glb")).scene};
   const render=(rig)=>{
      const {X,Y,Z}=rig.origin;
      const s=camera.position.clone(),q=camera.quaternion.clone();
      camera.position.set(X+6.8,Y+5.6,Z+4.7);camera.lookAt(new T.Vector3(X+7.4,Y+.25,Z+.36));
      camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();
      camera.position.copy(s);camera.quaternion.copy(q);camera.updateMatrixWorld();
   };
   const r=preflight(deps,models,scene,render);
   return {hostUnchanged:initial===before(),three:T.REVISION,rapier:R.version(),...r};
 });
 assert(record.hostUnchanged);
 record.chromium=browser.version();
 record.privateCollisionSha256=hash(col);
 const img=join(out,"left-b3-host.png");
 await page.screenshot({path:img,timeout:90000});
 record.imageSha256=hash(readFileSync(img));
 record.sourceSha256=Object.fromEntries(["m2-b3-safety.mjs","m2-b3-assembly.mjs","m2-b3-host.mjs",
     "m2-native-rig.mjs","m2-steel-head.mjs","m01m2-seat-interlock.mjs","m01m-lever-gate.mjs"]
     .map(k=>[k,hash(readFileSync("tests/"+k))]));
 writeFileSync(join(out,"m2-b3-host.json"),JSON.stringify(record,null,2)+"\n");
 console.log(JSON.stringify({host:record.hostUnchanged,branch:record.stroke.cycles[0].final,negative:record.negatives.length,
   same:record.stroke.samePhysicalBodies,shot:record.imageSha256,ms:record.ms}));
},{viewport:{width:1136,height:540},deviceScaleFactor:1,isMobile:false,hasTouch:false});
