// Real user clicks and touch stick only. Projection is inverted from the original map controls.
// The visible preview and original click handler are required for every request.
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const horizontal=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const station=[-90.02,-25.574,-198.24];
const point=async(label,l,x,z,steps=2)=>{
 await layer(l);
 const base=page.locator("#chartBase");
 if(await base.getAttribute("aria-pressed")!=="true")await click("#chartBase");
 assert(await base.getAttribute("aria-pressed")==="true");
 for(let i=0;i<steps;i++)await click("#chartIn");
 const zoom=3.65*1.5**steps,ox=-118,oz=l==="L-2"?-170:-96;
 const atlas=page.locator("#atlas"),go=page.locator("#ws-land");
 const box=await atlas.boundingBox();
 assert(box&&box.width>181&&await go.isDisabled());
 const pixelX=Math.round(box.x+box.width*(.5+(x-ox)*zoom/510)),pixelY=Math.round(box.y+box.height*(.5+(z-oz)*zoom/510));
 for(const [dx,dy]of [[0,0],[1,0],[0,1],[2,-1],[-1,2]]){
  const u=pixelX+dx,v=pixelY+dy;
  const isMap=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==="atlas",[u,v]);
  if(!isMap)continue;
  await page.touchscreen.tap(u,v);
  const preview=await go.innerText(),disabled=await go.isDisabled();
  const match=preview.match(/传送至 (L-\d) · X (-?[\d.]+) \/ Z (-?[\d.]+)/);
  record("preview",{label,l,target:[x,z],box,zoom,pixel:[u,v],preview,disabled});
  if(disabled)continue;
  assert(match&&match[1]===l);
  assert(Math.hypot(Number(match[2])-x,Number(match[3])-z)<.85);
  await click("#ws-land");
  await page.waitForFunction(()=>!document.querySelector("dialog[open]")||!!document.querySelector("#ws-travel-note")?.textContent,null,{timeout:65000,polling:260});
  const after=await snap();
  record("selected "+label,after);
  return after;
 }
 throw Error("No exposed blank-map hit for "+label);
};
const stepWest=async(name,start,unit,limit)=>{
 const rect=await page.locator("#stick").boundingBox();
 assert(rect&&rect.width>30);
 const cx=rect.x+rect.width/2,cy=rect.y+rect.height/2;
 assert(await page.evaluate(([x,y])=>document.querySelector("#stick").contains(document.elementFromPoint(x,y)),[cx,cy]));
 const send=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
 await send("touchStart",[{id:3,x:cx,y:cy}]);
 try{
  await send("touchMove",[{id:3,x:cx-rect.width*unit,y:cy}]);
  await page.waitForFunction(([x,z,goal,n])=>{
   const c=document.querySelector("#world"),p=c.c03ReadOnly.p;
   return Math.hypot(p[0]-x,p[2]-z)>=goal||c.__p0SealedRead().steps>=n;
  },[start.p[0],start.p[2],limit,start.n+40],{polling:120,timeout:65000});
 }finally{await send("touchEnd",[])}
 await tick(15);
 const after=await snap();
 record(name,{...after,unit,distance:horizontal(start.p,after.p),began:start.n});
 return after;
};
const checkTrusted=async()=>{
 for(const k of ["map","chartIn","atlas","ws-land","stick","board","exit"]){
  const events=k==="stick"?["pointerdown","pointermove","pointerup"]:["pointerdown","pointerup","click"];
  for(const event of events)assert(proof.touch.some(e=>e.doc===1&&e.event===event&&e.key===k&&e.trusted&&e.pointer==="touch"&&!e.off),k+" "+event);
 }
};
try{
 proof.version=ctx.browser()?.version();
 await page.goto(entry,{waitUntil:"domcontentloaded",timeout:170000});
 await ready();await tick(12);
 const birth=await snap();
 record("fresh",birth);
 assert(doc===1&&Math.hypot(birth.p[0],birth.p[2]-115)<.13&&birth.ground&&birth.prefix&&!birth.lockedOut&&!birth.busy);
 const request=await point("low","L-2",-90.1,-198.3);
 assert(!request.dialog);
 await tick(32);
 const low=await see("platform");
 assert(low.cap&&!low.busy&&low.ground&&low.phase==="walk"&&has(low,"board")&&!has(low,"exit")&&dist(low.p,station)<.75);
 await tick(22);
 const held=await see("platform stable");
 assert(held.ground&&!held.busy&&dist(held.p,low.p)<.13&&has(held,"board"));
 const walked=await stepWest("platform walk",held,.145,.19);
 assert(walked.ground&&!walked.busy&&horizontal(walked.p,held.p)>.11&&walked.p[0]<held.p[0]);
 const board=await see("after walk");
 assert(board.cap&&board.ground&&!board.busy&&has(board,"board")&&board.tide.body===low.tide.body);
 await click(rail("board"));await waitPhase("ride");await tick(8);
 const seated=await see("seated");
 assert(!seated.cap&&seated.busy&&seated.rider&&!has(seated,"board")&&has(seated,"exit")&&!has(seated,"lift")&&seated.tide.body===low.tide.body);
 assert(seated.pins?.[0]&&!seated.pins?.[1]&&seated.gate?.[0]&&!seated.gate?.[1]);
 const denial=await point("seated","L-2",-90.1,-198.3);
 assert(denial.dialog&&denial.busy&&denial.note.includes("下车")&&dist(seated.p,denial.p)<.06);
 await click("#close");await tick(6);
 const retained=await see("still seated");
 assert(retained.busy&&!retained.cap&&has(retained,"exit")&&dist(retained.p,seated.p)<.06&&retained.tide.body===low.tide.body);
 await click(rail("exit"));await waitPhase("walk");await tick(16);
 const back=await see("disembarked");
 assert(back.ground&&back.cap&&!back.busy&&back.release?.cap&&back.release.id==="m02.tide-ledge.b"&&has(back,"board")&&!has(back,"exit"));
 assert(back.tide.body===low.tide.body&&dist(back.p,station)<.2);
 await checkTrusted();
 record("low complete",{body:back.tide.body,walked:horizontal(walked.p,held.p),gap:dist(held.p,low.p),n:back.n});
 const invalid=await point("wrong","L-2",-70,-126,0);
 assert(invalid.dialog&&!invalid.busy&&invalid.note.includes("干地")&&dist(invalid.p,back.p)<.12);
 await click("#close");
 const requested=await point("upper","L-1",-144,-98);
 assert(!requested.dialog);await tick(28);
 const upper=await see("upper",false);
 assert(!upper.busy&&upper.ground&&dist(upper.p,[-144,-9.688,-98])<.8);
 const moved=await stepWest("upper walk",upper,.25,.65);
 const end=await see("upper stable",false);
 assert(moved.ground&&!moved.busy&&horizontal(moved.p,upper.p)>.45&&end.ground&&!end.busy&&Math.abs(end.p[1]+9.7)<.5);
 assert(doc===1&&proof.errors.length===0&&!proof.missing.length);
 record("complete",{n:end.n,entry:page.url()===entry,documents:doc,notEndToEnd:true,apk:false});
}catch(e){
 console.error("HOLD",diag(e.message));proof.hold=diag(e.message);
 try{record("hold snapshot",await snap())}catch{}
 process.exitCode=1;
}finally{flush();await ctx.close()}
