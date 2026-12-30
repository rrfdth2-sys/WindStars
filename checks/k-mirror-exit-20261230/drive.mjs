// Single-page, live-clock production Web test. Only the DOM, displayed prompts,
// public readouts and passive capture listeners inform the touch controller.
const station="m02.mirror-lake.north-bank",route="m02.silver-foothills";
const track=path.join(out,"frames.jsonl");
const send=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
const horizontal=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
let last,frameCount=0;
page.on("console",m=>{
 if(!m.text().startsWith("routeFrame:"))return;
 const row=JSON.parse(m.text().slice(11));
 if(last&&row.n===last.n)return;
 fs.appendFileSync(track,JSON.stringify(row)+"\n");last=row;
 if(++frameCount%55===0)console.log("frame",row.n,row.car,row.phase,row.out);
});
const observe=()=>page.evaluate(()=>{
 let prior=-1;
 const watch=()=>{
  const $=s=>document.querySelector(s),c=$("#world"),d=c.dataset,a=c.__p0SealedRead(),n=a.steps;
  if(n!==prior){
   prior=n;
   const s=c.__p0SolverRead(),h=c.c03ReadOnly,g=c.__p0Guard53(),m=JSON.parse(d.m02DualTrains),y=JSON.parse(d.m02UnifiedYard);
   const panel=$("#m02-rail-controls:not([hidden])"),out=panel?.querySelector("output"),r=out?.getBoundingClientRect();
   const b=panel?.querySelector('[data-m02="call"]'),ctrl=panel?.querySelector('label[data-m02-speed-panel]:not([hidden])');
   const buttons=[...(panel?.querySelectorAll('button:not([hidden])')??[])].filter(e=>!e.disabled&&e.getClientRects().length).map(e=>e.dataset.m02).filter(Boolean);
   console.log("routeFrame:"+JSON.stringify({n,p:h.p,ground:h.grounded,cap:d.m02AvatarCollider==="true",busy:h.busy,active:d.m02DualActive,phase:d.m02RidePhase,
    car:m[0],peers:[m.slice(1),y.mine,y.passenger],refused:d.m02Blocker||"",station:d.m02Station,target:d.m02Target||"",rev:+d.m02RideRevision,
    rail:d.m02Cart,motion:b?.dataset.motion?JSON.parse(b.dataset.motion):null,drive:ctrl?.dataset.command,gear:ctrl?.dataset.gear,buttons,
    out:out?.textContent??"",readable:!!r&&r.width>10&&r.height>10&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&out.scrollWidth<=out.clientWidth+1&&out.scrollHeight<=out.clientHeight+1,
    high:$("#quality").selectedIndex===2&&!$("#adaptive").checked,dialog:!!$("dialog[open]"),guard:[g.owned,g.vehicles,g.lifts,g.fallbacks,a.active,...a.buffers],
    closed:[y.receiver.closed,y.receiver.bufferEnabled,y.receiver.bufferSolid,!y.receiver.authority,!y.routeGrant,!y.receiver.donorMounted],
    solve:[s.steps,s.restored,s.bypass],fallback:a.fallback}));
  }
  requestAnimationFrame(watch)
 };requestAnimationFrame(watch)
});
const state=async name=>{
 const v=await page.evaluate(()=>{
  const c=document.querySelector("#world"),d=c.dataset,h=c.c03ReadOnly,a=c.__p0SealedRead(),s=c.__p0SolverRead();
  const panel=document.querySelector('#m02-rail-controls:not([hidden])');
  return {n:a.steps,p:h.p,g:h.grounded,busy:h.busy,cap:d.m02AvatarCollider==="true",phase:d.m02RidePhase,station:d.m02Station,active:d.m02DualActive,
    car:JSON.parse(d.m02DualTrains)[0],out:panel?.querySelector('output')?.textContent,board:d.m02CanBoard==="true",solve:[s.steps,s.restored,s.bypass],
    buffers:a.buffers,fallback:a.fallback,oldKeys:Object.keys(localStorage).filter(k=>!k.startsWith("windstars.mirror-perf.127k.")).length};
 });
 record(name,v);
 assert(v.n===v.solve[0]&&v.n===v.solve[1]&&!v.solve[2]&&!v.fallback&&!v.oldKeys&&v.buffers.length===2&&v.buffers.every(Boolean));
 return v;
};
const wait=async(mode,limit,timeout=110000)=>page.waitForFunction(([mode,limit])=>{
 const c=document.querySelector("#world"),d=c.dataset,m=JSON.parse(d.m02DualTrains)[0],h=c.c03ReadOnly;
 const b=k=>document.querySelector('#m02-rail-controls:not([hidden]) [data-m02="'+k+'"]:not([hidden]):not(:disabled)');
 const text=document.querySelector("#m02-rail-controls:not([hidden]) output")?.textContent||"";
 if(c.__p0SealedRead().steps>=limit)return true;
 if(mode==="receive")return !!b("board")&&d.m02Station==="m02.mirror-lake.north-bank";
 if(mode==="ride")return !!b("exit")&&d.m02RidePhase==="ride"&&h.busy&&d.m02AvatarCollider==="false";
 if(mode==="exit")return !!b("board")&&d.m02RidePhase==="walk"&&h.grounded&&!h.busy&&d.m02AvatarCollider==="true";
 if(mode==="move")return m[2]<-1.06;
 if(mode==="brake")return m[1]<=80.89||(m[1]<=81.32&&text.includes("建议制动"));
 return m[2]===0;
},[mode,limit],{polling:110,timeout});
const hit=async k=>{
 const q=await page.evaluate(sel=>{
  const b=document.querySelector(sel);if(!b||b.disabled)return null;
  const r=b.getBoundingClientRect(),x=Math.round(r.x+r.width*.5),y=Math.round(r.y+r.height*.5);
  return b.contains(document.elementFromPoint(x,y))?{x,y,w:r.width,h:r.height,label:b.textContent,n:document.querySelector("#world").__p0SealedRead().steps}:null;
 },rail(k));
 assert(q&&q.w>=43&&q.h>=43,k+" not accessible");
 record("hit "+k,q);return q;
};
const tap=async k=>{const q=await hit(k);await page.touchscreen.tap(q.x,q.y)};
const reverse=async(mode,limit)=>{
 const q=await hit("back");
 await send("touchStart",[{id:6,x:q.x,y:q.y}]);
 try{await wait(mode,limit,180000)}finally{await send("touchEnd",[])}
};
const setNorth=async()=>{
 await layer("L0");
 const base=page.locator("#chartBase");
 if(await base.getAttribute("aria-pressed")!=="true")await click("#chartBase");
 for(let i=0;i<3;i++)await click("#chartIn");
 const box=await page.locator("#atlas").boundingBox(),go=page.locator("#ws-land"),zoom=1.5**3;
 assert(box&&box.width>181&&await go.isDisabled());
 const x=39.83602114307482,z=-62.48054025437974;
 const u=Math.round(box.x+box.width*(.5+x*zoom/510)),v=Math.round(box.y+box.height*(.5+z*zoom/510));
 const pick=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==="atlas",[u,v]);assert(pick);
 await page.touchscreen.tap(u,v);
 const preview=await go.innerText(),disabled=await go.isDisabled();
 record("L0 choice",{target:[x,z],box,zoom,pixel:[u,v],preview,disabled});
 const m=preview.match(/传送至 L0 · X (-?[\d.]+) \/ Z (-?[\d.]+)/);
 assert(!disabled&&m&&Math.hypot(Number(m[1])-x,Number(m[2])-z)<.67);
 await click("#ws-land");
 await page.waitForFunction(()=>!document.querySelector("dialog[open]")||!!document.querySelector("#ws-travel-note")?.textContent,null,{timeout:65000,polling:260});
 const landed=await snap();record("L0 confirm",landed);assert(!landed.dialog);
};
// A short outward diagonal using the normal stick. Reverse direction only by
// lifting and re-pressing. No camera, save or position writes.
const walk=async (name,from,to,goal)=>{
 const rect=await page.locator("#stick").boundingBox();assert(rect&&rect.width>30);
 const cx=rect.x+rect.width/2,cy=rect.y+rect.height/2,L=horizontal(from.p,to);
 assert(L>.25);
 assert(await page.evaluate(([x,y])=>document.querySelector("#stick").contains(document.elementFromPoint(x,y)),[cx,cy]));
 const size=rect.width*(L>1?.235:.16)/L;
 await send("touchStart",[{id:3,x:cx,y:cy}]);
 try{
  await send("touchMove",[{id:3,x:cx+(to[0]-from.p[0])*size,y:cy+(to[2]-from.p[2])*size}]);
  await page.waitForFunction(([x,z,goal,n])=>{
    const c=document.querySelector("#world"),p=c.c03ReadOnly.p;
    return Math.hypot(p[0]-x,p[2]-z)<=goal||c.__p0SealedRead().steps>=n;
  },[to[0],to[2],goal,from.n+128],{polling:90,timeout:95000});
 }finally{await send("touchEnd",[])}
 await tick(13);
 const r=await state(name);assert(r.g&&r.cap&&!r.busy);return r;
};
try{
 proof.version=ctx.browser()?.version();
 await page.goto(entry,{waitUntil:"domcontentloaded",timeout:170000});
 await ready();await tick(12);
 const birth=await snap();record("fresh",birth);
 assert(doc===1&&Math.hypot(birth.p[0],birth.p[2]-115)<.13&&birth.ground&&birth.prefix&&!birth.lockedOut&&!birth.busy);
 await setNorth();await observe();await tick(23);
 const a=await state("platform");
 assert(a.active===route&&a.out.includes("请求召车")&&a.cap&&a.g&&!a.busy&&a.car[1]===3.6&&a.car[2]===0);
 await tap("call");await tick(14);
 const b=await state("dispatched");assert(b.car[2]>0&&!b.busy&&b.g&&b.cap&&!b.board);
 await wait("receive",b.n+2050,900000);
 const c=await state("arrived");
 assert(c.active===route&&c.station===station&&c.board&&c.car[2]===0&&!c.busy&&c.g&&c.cap);
 await tap("board");await wait("ride",c.n+152);
 const ride=await state("aboard");assert(ride.phase==="ride"&&!ride.cap&&ride.busy);
 await reverse("move",ride.n+210);
 await tap("exit");await tick(6);
 const hold=await state("refusal");
 assert(hold.phase==="ride"&&!hold.cap&&hold.busy&&hold.out.includes("停稳再下车"));
 await wait("stopped",hold.n+126);await tick(8);
 const once=await state("held");
 assert(once.car[2]===0&&once.car[1]>82&&once.phase==="ride"&&once.busy&&!once.cap);
 await reverse("brake",once.n+430);await tap("brake");await wait("stopped",once.n+570);await tick(12);
 const safe=await state("braked");
 assert(safe.phase==="ride"&&safe.busy&&!safe.cap&&!safe.station&&safe.car[2]===0&&safe.car[1]>=78.32&&safe.car[1]<=81.04);
 await tap("exit");await wait("exit",safe.n+159);await tick(9);
 const foot=await state("on foot");
 assert(foot.g&&foot.cap&&!foot.busy&&foot.board&&!foot.station);
 const away=await walk("explore",foot,[foot.p[0]+1.88,foot.p[1],foot.p[2]-.22],.44);
 assert(!away.board&&horizontal(away.p,foot.p)>.7);
 let at=await walk("return",away,foot.p,.33);
 if(!at.board&&horizontal(at.p,foot.p)>.25&&horizontal(at.p,foot.p)<1.8)at=await walk("align",at,foot.p,.2);
 assert(at.board&&at.g&&at.cap&&!at.busy&&at.car[1]===safe.car[1]&&at.car[2]===0);
 for(const k of ["map","chartIn","atlas","ws-land","call","board","back","exit","brake","stick"]){
  const expected=k==="stick"?["pointerdown","pointermove","pointerup"]:k==="back"?["pointerdown","pointerup"]:["pointerdown","pointerup","click"];
  for(const event of expected)assert(proof.touch.some(e=>e.doc===1&&e.event===event&&e.key===k&&e.trusted&&e.pointer==="touch"&&!e.off),k+" "+event);
 }
 assert(doc===1&&proof.errors.length===0&&!proof.missing.length);
 record("complete",{n:at.n,entry:page.url()===entry,documents:doc,walk:horizontal(away.p,foot.p),gap:horizontal(at.p,foot.p),framesSoFar:frameCount,android:false});
}catch(e){
 console.error("HOLD",diag(e.message));proof.hold=diag(e.message);
 try{record("hold snapshot",await snap())}catch{}
 process.exitCode=1;
}finally{flush();await ctx.close()}
