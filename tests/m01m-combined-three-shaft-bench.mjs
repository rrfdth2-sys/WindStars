import assert from "node:assert/strict";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";


const out=process.argv[2]||".studio-build/m01m-signed-roundtrip";
mkdirSync(out,{recursive:true});
const calibration=process.env.M01M_LATERAL==="supported-1s-50N";
const g07SHA="8775ef576ee05289e048b2911ca29ae877f0bdf86809c35fe24d15a4aae145cf";
const gateBytes=readFileSync(process.env.M01M_G07_GATE);
assert.equal(createHash("sha256").update(gateBytes).digest("hex"),g07SHA);
const {stagePartnerA}=await import("./m01m-stage-signed-return.mjs");
const auth=await stagePartnerA(process.env.M01M_BASE_DIR,process.env.M01P_A_ZIP,process.env.M01M_A_RETURN_PATCH,process.env.M01M_A_RETURN_CONFIG);
await withBrowser(async page=>{
 await page.route("**/__m01m_A__.mjs",r=>r.fulfill({contentType:"application/javascript",body:auth.module}));
 await page.route("**/__m01m_g07__.mjs",r=>r.fulfill({contentType:"application/javascript",body:gateBytes}));
 await manual(page);await page.goto("/");await ready(page);
 const result=await page.evaluate(async({cfg,calibration})=>{
  const {createSim}=await import("/__m01m_A__.mjs");
  const {createLeverGate}=await import("/__m01m_g07__.mjs");
  const {R,T,Physics,step}=await import("/tests/m01p-host-deps.ts");
  const {scene,camera,renderer,phys,p}=debug;
  const old=JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length]);
  const {makeStraightBench}=await import("/tests/m01m-three-shaft-fixture.mjs");
  function trial(jam,visible){
   const {a,advance,readShafts,geometry:{X,Y,Z}}=makeStraightBench({
     R,T,Physics,step,scene,createSim,createLeverGate,cfg,calibration,jam,visible,scripted:true
   });
   const rows=[];
   for(let tick=0;tick<1100;tick++){
    const row=advance(); rows.push(row);
    if(row.phase==="returned"||jam&&row.emergency&&row.dwell>=12)break;
   }
   if(visible){
    readShafts();
    camera.position.set(X+2.1,Y+2.25,Z+4.2);camera.lookAt(X+4.47,Y+.57,Z+.62);camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();
   }
   const final=a.sample();a.w.free();return {jam,rows,final,unintended:rows.at(-1).unintended};
  }
  const nominal=trial(false,true),jammed=trial(true,false);
  return {dt:step,calibration,nominal,jammed,hostUnchanged:JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length])===old};
 },{cfg:auth.config,calibration});
 result.g07SHA=g07SHA;result.controllerPin=auth.provenance;
 const img=join(out,"m01m-three-shaft-roundtrip-webgl.png");await page.screenshot({path:img,timeout:90000});
 result.imageSHA=createHash("sha256").update(readFileSync(img)).digest("hex");
 writeFileSync(join(out,"m01m-three-shaft-roundtrip.json"),JSON.stringify(result)+"\n");
 assert(result.hostUnchanged);
}, {viewport:{width:1136,height:540},deviceScaleFactor:1,isMobile:false,hasTouch:false});
