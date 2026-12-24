// Existing M04-A Windcomb loop (the optional branch to the second meadow is excluded).
// Source checks/m04-a/receipts/walk-before.json @ 68fba3883efae8b87afbae7d980cad8742a45209.
// Direction is fed only through Edge's trusted touch input at the original stick.
// Browser observations sample the live actor; they are not fixed-tick velocity proofs.
import {run} from "./29-edge.mjs";
import {createHash} from "node:crypto";
import {join} from "node:path";
import assert from "node:assert/strict";
const mode=process.argv[2]??"ordered-abd";
const path=[[0.25,118.5],[-5,117.8],[-10.5,119.5],[-15.6,122],[-19,123.5],[-22.6,124.45],[-25.25,124.18],[-27.42,124.02],[-29.58,124.55],[-32.5,124.64],[-34.8,122.8],[-34,119.6],[-31.7,117.45],[-28.1,116.97],[-24.3,118.75],[-21.8,122.4],[-19,123.5],[-15.6,122],[-10.5,119.5],[-5,117.8],[0.25,118.5],[0,115]];
await run("windcomb",[[mode,"meadow"]],async({page,ctx,row,mark,check,work})=>{
 const sha=b=>createHash("sha256").update(b).digest("hex");
 const read=()=>page.evaluate(()=>{
  const d=document.querySelector("#world").dataset,y=JSON.parse(d.m02UnifiedYard);
  return {p:y.dock.player,feet:y.dock.grounded,occupied:y.occupiedAvatar,grant:y.routeGrant,
    capsule:y.dock.seat.capsule,buffer:y.receiver.bufferSolid,receiver:y.receiver.closed,
    authority:y.receiver.authority,cart:y.mine.xyz,avatar:d.m02AvatarCollider};
 });
 const cdp=await ctx.newCDPSession(page);
 await page.waitForFunction(()=>JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard).dock.grounded,null,{timeout:35000});
 const zero=await read(),b=await page.locator("#stick").boundingBox();assert(b);
 const cx=b.x+b.width/2,cy=b.y+b.height/2;
 assert(await page.locator("#stick").evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),{x:cx,y:cy}));
 const dist=(p,[x,z])=>Math.hypot(x-p[0],z-p[2]);
 assert(dist(zero.p,[0,115])<.25);
 const start=Date.now(),trace=[zero.p],silent=[],sent=[];
 let last=zero,down=false,length=0,maxChord=0,furthest=0;
 row.legs=[];row.trail="windcomb";row.baselineBlob="a6517cec50f0e899593623df31f55f21c12bc9e9";
 mark("original-meadow",zero);
 const end=async()=>{if(down){await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});down=false}};
 const sample=async()=>{
  const q=await read();check();
  assert(q.buffer&&q.receiver&&!q.authority&&!q.grant&&!q.occupied&&q.capsule);
  assert.deepEqual(q.cart,zero.cart);
  const chord=Math.hypot(...q.p.map((x,i)=>x-last.p[i]));
  if(!q.feet)silent.push(trace.length);
  trace.push(q.p);maxChord=Math.max(maxChord,chord);length+=chord;
  furthest=Math.max(furthest,dist(q.p,[0,115]));last=q;
  assert(Date.now()-start<370000,"bounded full trail time");
 };
 const screenshot=async name=>sha(await page.screenshot({path:join(work,name+".png"),timeout:40000}));
 try{
  for(const [i,target] of path.entries()){
   const limit=i===path.length-1 ? .28 : .58;
   let best=Infinity,progress=Date.now(),lag=0;
   while(dist(last.p,target)>limit){
    const [x,z]=target,dx=x-last.p[0],dz=z-last.p[2],r=Math.hypot(dx,dz);
    if(r<best-.09){best=r;progress=Date.now()}
    if(Date.now()-progress>14500){mark("stalled",{i,target,last,best});throw Error("walk stalled at "+i)}
    // The saved heading is zero. Approaching each original turning point, ease off to avoid overshooting.
    const reach=b.width*.355*Math.min(.97,.20+.27*r);
    const pt={x:cx+reach*dx/r,y:cy+reach*dz/r,id:14};
    if(!down||!sent.length||Math.hypot(sent.at(-1).x-pt.x,sent.at(-1).y-pt.y)>1.1){
      await cdp.send("Input.dispatchTouchEvent",{type:down?"touchMove":"touchStart",touchPoints:[pt]});
      down=true;sent.push(pt);
    }
    await page.waitForTimeout(110);await sample();lag++;
   }
   row.legs.push({i,target,p:last.p,grounded:last.feet,r:dist(last.p,target),samples:lag});
   if(i===7||i===9||i===13||i===path.length-1){
    await end();await page.waitForTimeout(900);await sample();
    mark("turn-"+(i+1),{position:last.p,feet:last.feet,distance:length,screenshot:await screenshot("windcomb-"+i)});
   }
  }
 }finally{await end();await cdp.detach()}
 const residual=dist(last.p,[0,115]);
 row.walk={elapsedMs:Date.now()-start,sampledPathM:length,maxSampleChordM:maxChord,radialM:furthest,
  samples:trace.length,nonGrounded:silent,commands:sent.length,traceSHA256:sha(JSON.stringify(trace)),start:zero.p,end:last.p,returnM:residual};
 mark("walk-result",row.walk);
 assert(row.legs.length===22&&length>68&&furthest>33&&residual<.8&&last.feet);
 assert(row.legs.slice(5,10).every(e=>e.p[0]<-20&&e.p[2]>119));
 assert(await page.evaluate(()=>window.receivedInputs.some(([e])=>e==="pointerdown")));
});
