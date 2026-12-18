import assert from "node:assert/strict";
import {createServer} from "vite";
const vite=await createServer({configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {planBearingPocket}=await vite.ssrLoadModule("/studio/forge/m03-bearing-pocket.ts");
 const config={start:[11,4,18],end:[12.4,4,19.1],widthM:1.12,bearing:()=>({y:2.72,upDot:.95}),wet:()=>false};
 let n=0;
 const q=planBearingPocket({...config,bearing:p=>{n++;assert(p[1]<4&&p[1]>3.7);return config.bearing();}});
 assert.equal(n,4);assert.equal(q.anchors.length,4);assert.equal(q.parts.length,8);
 assert(q.anchors.every(p=>Math.abs(p[1]-2.65)<1e-7));
 assert(Math.abs(q.areaM2-1.12*Math.hypot(1.4,1.1))<1e-7);
 assert.equal(q.parts.filter(p=>p.id==="side-guard").length,2);
 for(const a of [{wet:()=>true},{bearing:()=>null},{bearing:()=>({y:3.41,upDot:.70})},{bearing:()=>({y:NaN,upDot:.95})},{bearing:()=>({y:1.9,upDot:.95})},{widthM:.8},{end:[12,3,18]}])
  assert.throws(()=>planBearingPocket({...config,...a}));
 console.log(JSON.stringify({status:"PASS",anchors:n,guardedParts:q.parts.length,negativeCases:7,scope:"reusable geometry recipe; requires actual foot and train clearance in scene"}));
}finally{await vite.close();}
