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
const other="../M03-Exploration-Art/checks/m03-frame-matrices/private/host/checks/p0/work/p0-browser.lock";
assert(!fs.existsSync(other),"M03 test slot is busy");
const lease=resolve("evidence/map-p021/m02-browser.lock");
fs.writeFileSync(lease,String(process.pid),{flag:"wx"});
process.once("exit",()=>{if(fs.existsSync(lease)&&fs.readFileSync(lease,"utf8")===String(process.pid))fs.unlinkSync(lease)});
const work=fs.mkdtempSync(resolve("evidence/map-p021/guard-"));
const put=(name,code)=>{const p=join(work,name);fs.writeFileSync(p,code,{flag:"wx"});return pathToFileURL(p)};
const original=driver.split("const result=await run(")[0];
const common=original
 .replace("evidence/map-p014/edge-","evidence/map-p021/edge-")
 .replace('["ordered-abd","joint"]','["d19","e21"]')
 .replace('mode==="joint"?"Map-AB-16-R20":next','mode==="d19"?"Map-D19-R20":"Map-E21-R20"')
 .replace('"33-joint":"29-ordered-abd"','"39-d19":"42-e21"')
 .replace('mode==="joint"?"39-d19"','mode==="d19"?"39-d19"')
 .replace("feet:d.m02Feet","solver:c.__p0SolverRead?.()??null,dockGround:yard?.dock?.grounded,feet:d.m02Feet")
 .replace('report.status="PASS";flush();','report.capture="PASS";report.status=report.cases.some(c=>c.site==="meadow"&&(c.releaseGate!=="PASS"||c.landingStable!=="PASS"||!c.final.dockGround))?"HOLD":"PASS";flush();')
 .replace("async function paired(","export async function paired(")
 .replace('const joint=mode==="joint";','const joint=mode==="d19"||mode==="e21";');
assert(common.includes('"42-e21"')&&common.includes("Map-E21-R20")&&common.includes("export async function paired("));
const yard=route.replace('import {run} from "./29-edge.mjs";','')
 .replace('await run("yard-touch",[[mode,"yard"]],async(', 'export const yard=async(')
 .trimEnd().replace(/\}\);$/,"};\n");
assert(yard.includes("export const yard="));
const {yard:exercise}=await import(put("exercise.mjs",yard));
// Capture the very same WebGL framebuffer used for the original RGB digest.
// Preserve PNGs locally only. Decode once to confirm that PNGs match raw WebGL bytes.
const snapshots=common.replace("const stamp={fixed:s.steps", 'window.framePNG=c.toDataURL("image/png");const stamp={fixed:s.steps');
assert(snapshots!==common);
assert(snapshots.includes('report.capture="PASS"'));
const {run,paired}=await import(put("witness.mjs",snapshots));
const cases=process.argv[2]==="yard"?[["e21","yard"]]:[["d19","meadow"],["e21","meadow"],["e21","yard"]];
const r=await run("d19-vs-e21-rail",cases,async args=>{
 const {mode,site,page,mark,work,row,start,state}=args;
 const guard=v=>{
  const w=v.cells,k=v.local;
  assert(w&&w.total===52211&&!w.fallback&&w.buffers.length===2&&w.buffers.every(Boolean));
  assert(k);assert(v.solver);if(v.solver)assert.equal(v.solver.restored+v.solver.bypass,v.solver.steps);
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
 await paired(args);
 assert(row.perf.frames.every(f=>f.fixed===6&&f.cameraMoves===0));
 // No elapsed-time guess: release each trusted key from a measured crossing, then check settling.
 {
  const position=async()=>page.evaluate(()=>{const d=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard);
    return {xyz:d.dock.player,grounded:d.dock.grounded,authorized:d.routeGrant,occupied:d.occupiedAvatar,receiver:d.receiver,mine:d.mine.xyz};});
  const a=await position();assert(Math.abs(a.xyz[0])<.35&&a.grounded);
  // Collect native presentation intervals on the same measured out-and-back, independent of the 10s standing meter.
  await page.evaluate(()=>{
   const canvas=document.querySelector("#world"),rows=[],events=[];
   const key=e=>{if(e.isTrusted&&["KeyD","KeyA"].includes(e.code))events.push([e.type,e.code,rows.length])};
   addEventListener("keydown",key,true);addEventListener("keyup",key,true);
   let raf;
   const sample=t=>{
    const y=JSON.parse(canvas.dataset.m02UnifiedYard),s=canvas.__p0SealedRead(),k=canvas.__p0SolverRead?.();
    rows.push([t,s.steps,...y.dock.player,y.dock.grounded,y.routeGrant,y.occupiedAvatar,y.receiver.bufferSolid,k?.steps,k?.restored,k?.bypass,s.fullIndexes,canvas.__p0LocalRead().age]);
    if(rows.length<750)raf=requestAnimationFrame(sample);
   };raf=requestAnimationFrame(sample);
   window.finishLeg=()=>{cancelAnimationFrame(raf);removeEventListener("keydown",key,true);removeEventListener("keyup",key,true);return {rows,events}};
  });
  const leg=async(key,dir,target)=>{
   await page.keyboard.down(key);
   try{await page.waitForFunction(([k,x])=>k*JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard).dock.player[0]>x,[dir,target],{timeout:22000})}
   finally{await page.keyboard.up(key)}
   const v=await position(),st=await state();guard(st);assert(v.xyz[0]*dir>.75&&Math.abs(v.xyz[0])<6);
   assert(!v.authorized&&!v.occupied&&v.receiver.bufferSolid&&v.receiver.closed&&!v.receiver.authority);
   assert.deepEqual(v.mine,a.mine);return {...v,step:st.cells.steps};
  };
  const east=await leg("KeyD",1,2.1),west=await leg("KeyA",-1,.85);
  await page.waitForFunction(k=>document.querySelector("#world").__p0SealedRead().steps>=k,west.step+24,{timeout:20000});
  const final=await position(),end=await state();guard(end);
  // Keep the original +24 gate, even on a later recovery. Retain every frame until at least +120.
  row.releaseGate="HOLD";
  try{assert(final.grounded&&!final.occupied&&!final.authorized);row.releaseGate="PASS"}catch(e){if(e.code!=="ERR_ASSERTION")throw e}
  await page.waitForFunction(k=>document.querySelector("#world").__p0SealedRead().steps>=k,west.step+126,{timeout:30000});
  const {rows,events}=await page.evaluate(()=>window.finishLeg());row.trace={rows,events};
  const late=await position(),lateState=await state();guard(lateState);
  const tail=rows.filter(v=>v[1]>=west.step+24);
  assert(tail.length>0&&tail.at(-1)[1]>=west.step+120&&rows.length<750);
  const sample=k=>tail.find(v=>v[1]>=west.step+k);
  const points=[24,60,120].map(k=>({offset:k,actual:sample(k)[1]-west.step,grounded:sample(k)[5],xyz:sample(k).slice(2,5)}));
  const air=tail.filter(v=>!v[5]).map(v=>v[1]-west.step);
  assert(!late.occupied&&!late.authorized&&late.receiver.closed&&late.receiver.bufferSolid);assert.deepEqual(a.mine,late.mine);
  row.landingStable=row.releaseGate==="PASS"&&!air.length&&late.grounded?"PASS":"HOLD";
  mark("landing-witness",{releaseGate:row.releaseGate,releaseStep:west.step,immediate:final,points,tailFrames:tail.length,air,late,lateStep:lateState.cells.steps,stable:row.landingStable});
  row.reread=await args.verifySave();assert.deepEqual(row.reread.hashes,row.before.hashes);
  mark("cross-and-return",{a,east,west,final,solver:end.solver});
  assert(!final.occupied&&!final.authorized);
  assert.deepEqual(events.map(x=>x.slice(0,2)),[["keydown","KeyD"],["keyup","KeyD"],["keydown","KeyA"],["keyup","KeyA"]]);
  assert(rows.every(v=>!v[6]&&!v[7]&&v[8]&&(v[9]===v[10]+v[11]&&v[1]===v[9])));
  // Use measured threshold to threshold. Include turn and control latency, exclude post-stop dwell.
  const startIndex=rows.findIndex(v=>v[2]>.03),turn=rows.findIndex(v=>v[2]>=2.1),stop=rows.findIndex((v,i)=>i>turn&&v[2]<=-.85);
  assert(startIndex>=0&&turn>startIndex&&stop>turn);
  const dt=rows.slice(startIndex+1,stop+1).map((v,i)=>v[0]-rows[startIndex+i][0]).sort((a,b)=>a-b);
  assert(dt.length>2&&dt[0]>0);
  const n=dt.length,elapsed=rows[stop][0]-rows[startIndex][0];
  mark("route-intervals",{n,startIndex,turn,stop,elapsed,meanMs:elapsed/n,fps:n*1000/elapsed,p50:dt[Math.ceil(.5*n)-1],p95:dt[Math.ceil(.95*n)-1],
    minX:Math.min(...rows.map(v=>v[2])),maxX:Math.max(...rows.map(v=>v[2])),airborne:rows.filter(v=>!v[5]).length});
 }

});
if(r.cases.length===3){
 const [a,b]=r.cases;assert.equal(a.seed,b.seed);assert.deepEqual(a.events[1].data.frame,b.events[1].data.frame);
 assert.equal(a.events[1].data.pngSHA256,b.events[1].data.pngSHA256);
 console.log("fixed-step pair",a.events[1].data.frame.fixed,a.events[1].data.decoded);
}

// Exit nonzero only after all independent contexts, including the old-key and train checks.
for(const c of r.cases.filter(c=>c.site==="meadow")){
 assert.equal(c.releaseGate,"PASS",c.mode+" original +24 release gate");
 assert.equal(c.landingStable,"PASS",c.mode+" +24..120 follow-up");
 assert(c.final.dockGround,c.mode+" final reread");
}
