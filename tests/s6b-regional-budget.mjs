import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {withBrowser,manual,ready} from "./browser.mjs";
const data=JSON.parse(readFileSync(process.argv[2])),phase=JSON.parse(readFileSync(process.argv[3]));
const id=phase.area;
const start=phase.stage==="A"?[-93.6,-26,-199.65,"L-2"]:phase.start;
const out=[];
for(const active of [false,true]){
  await withBrowser(async page=>{
    await manual(page);
    await page.addInitScript(s=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(s)),{
      districts:data, id:active?id:data.find(d=>!d.caveStudy).id, start,hour:10.5,weather:0
    });
    await page.goto("/?studio=2");
    await ready(page);
    const record=await page.evaluate(()=>{
      const {renderer,scene,simulate}=debug;
      const el=id=>document.getElementById(id);
      el("adaptive").checked=false;
      el("adaptive").dispatchEvent(new Event("change"));
      el("quality").selectedIndex=1;
      el("quality").dispatchEvent(new Event("change"));
      let time=1e5;
      for(let i=0;i<8;i++){tick(time);time+=20}
      renderer.getContext().finish();
      const gpu=[],physics=[],details=[];
      for(let i=0;i<11;i++){
        const begin=performance.now();
        for(let j=0;j<30;j++)simulate(1/60);
        physics.push(performance.now()-begin);
        const draw=performance.now();
        tick(time);
        renderer.getContext().finish();
        gpu.push(performance.now()-draw);
        const {calls,triangles}=renderer.info.render;
        details.push([calls,triangles]);
        time+=20;
      }
      const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
      const mesh=scene.getObjectByName("network/rock");
      return {simMs:median(physics),drawMs:median(gpu),drawRaw:gpu,localTriangles:mesh.geometry.index.count/3,
        calls:median(details.map(x=>x[0])),frameTriangles:median(details.map(x=>x[1])),
        width:renderer.domElement.width,height:renderer.domElement.height,
        profile:!!mesh.userData.regionalShell};
    });
    assert.equal(record.profile,active);
    out.push(record);
  },{viewport:{width:640,height:360},deviceScaleFactor:1,isMobile:false,hasTouch:false});
}
assert.equal(out[0].calls,out[1].calls,"upper profiles add no render mesh/draw calls");
assert(out[1].localTriangles-out[0].localTriangles<7000,"upper mesh budget");
console.log("PASS same creek-free room, quality & backend. Draw wall time includes SwiftShader; not mobile FPS.", JSON.stringify(out));
