// Reuse exact, pinned Edge and minecart scripts in a disposable test directory.
// No modifications to game input, physics, frame timing, or compiled files.
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
const d="checks/m02/local-m02-train-ux-20261224/";
const sha=b=>createHash("sha256").update(b).digest("hex");
const pin=(s,hash)=>{const b=fs.readFileSync(d+s);assert.equal(sha(b),hash);return b.toString()};
const driver=pin("34-pair.mjs","c34df5d41f26a73c454e1812b259fbc1264227cd52ed57500255392528c3c37e");
const route=pin("30-yard.mjs","675ac7e5a75c36a0326a65af20d22e6f83c718057127e1e731dbadcd2f19aebf");
const work=fs.mkdtempSync(resolve("evidence/map-p014/guard-"));
const put=(name,code)=>{const p=join(work,name);fs.writeFileSync(p,code,{flag:"wx"});return pathToFileURL(p)};
const common=driver.split("async function paired(")[0];
assert(common.endsWith("return report;\n}\n"));
const yard=route.replace('import {run} from "./29-edge.mjs";','')
 .replace('await run("yard-touch",[[mode,"yard"]],async(', 'export const yard=async(')
 .trimEnd().replace(/\}\);$/,"};\n");
assert(yard.includes("export const yard="));
const {yard:exercise}=await import(put("exercise.mjs",yard));
// Capture the very same WebGL framebuffer used for the original RGB digest.
// Preserve PNGs locally only. Decode once to confirm that PNGs match raw WebGL bytes.
const snapshots=common.replace("const stamp={fixed:s.steps", 'window.framePNG=c.toDataURL("image/png");const stamp={fixed:s.steps');
assert(snapshots!==common);
const {run}=await import(put("witness.mjs",snapshots));
const cases=process.argv[2]==="yard"?[["joint","yard"]]:[["ordered-abd","meadow"],["joint","meadow"],["joint","yard"]];
const r=await run("frame-and-rail",cases,async args=>{
 const {mode,site,page,mark,work,row,start,state}=args;
 const guard=v=>{
  const w=v.cells,k=v.local;
  assert(w&&w.total===52211&&!w.fallback&&w.buffers.length===2&&w.buffers.every(Boolean));
  assert.equal(!!k,mode==="joint");
  if(k){assert.equal(k.steps,w.steps);assert.equal(k.stepBuilds+k.deferred,k.steps);assert.equal(1+k.stepBuilds+k.explicit,w.fullIndexes)}
 };
 guard(start);
 if(site==="yard"){
  await exercise(args);
  const reload=await state();guard(reload);
  mark("reloaded-index",{local:reload.local,cells:reload.cells});return;
 }
 await page.waitForFunction(()=>!!window.mapShot,null,{timeout:50000});
 const {png,frame,decoded}=await page.evaluate(async()=>{
  const blob=await (await fetch(window.framePNG)).blob(),bm=await createImageBitmap(blob);
  const w=bm.width,h=bm.height,ctx=new OffscreenCanvas(w,h).getContext("2d");
  ctx.drawImage(bm,0,0);bm.close();
  const a=ctx.getImageData(0,0,w,h).data,b=new Uint8Array(w*h*3);
  for(let y=h-1,k=0;y>=0;y--)for(let x=0;x<w;x++){
   let i=(y*w+x)*4;b[k++]=a[i++];b[k++]=a[i++];b[k++]=a[i];
  }
  const raw=await crypto.subtle.digest("SHA-256",b);
  const decoded=Array.from(new Uint8Array(raw),n=>n.toString(16).padStart(2,"0")).join("");
  return {png:window.framePNG.split(",")[1],frame:window.mapShot,decoded};
 });
 const b=Buffer.from(png,"base64");
 assert.equal(b.readUInt32BE(16),1280);assert.equal(b.readUInt32BE(20),720);
 assert.equal(frame.rgb,decoded);assert(frame.error===0&&frame.nonempty);
 fs.writeFileSync(join(work,mode+".png"),b,{flag:"wx"});
 mark("primary-canvas",{frame,decoded,bytes:b.length,pngSHA256:sha(b)});
 guard(await state());
});
if(r.cases.length===3){
 const [a,b]=r.cases;assert.equal(a.seed,b.seed);assert.deepEqual(a.events[1].data.frame,b.events[1].data.frame);
 console.log("fixed-step pair",a.events[1].data.frame.fixed,a.events[1].data.decoded);
}
