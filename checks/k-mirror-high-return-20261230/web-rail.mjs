
// Read-only observation. No save, input or train changes via page scripts.
const station=path.join(process.argv[6],"platform.local.json");
const initial=JSON.parse(fs.readFileSync(path.join(process.argv[6],"platform-summary.json")));
assert.equal(sha(fs.readFileSync(station)),initial.sha);
const entry=origin+"/index.html";
let doc=0;
proof.touch=[];proof.platformHash=initial.sha;
page.on("framenavigated",f=>{if(f===page.mainFrame()){doc++;record("page",{doc,entry:f.url()===entry})}});
page.on("console",m=>{if(m.text().startsWith("highInput:")){
 const e=JSON.parse(m.text().slice("highInput:".length));proof.touch.push({doc,...e});flush();
}});
const ready=async()=>{
 await page.waitForFunction(()=>document.body?.dataset.ready==="1"||document.querySelector("#loading")?.textContent?.includes("失败"),null,{polling:500,timeout:430000});
 const info=await page.evaluate(()=>{
  const c=document.querySelector("#world"),quality=document.querySelector("#quality"),auto=document.querySelector("#adaptive");
  return {ready:document.body.dataset.ready,loading:document.querySelector("#loading")?.textContent?.slice(0,85),
   q:quality?.selectedIndex,auto:auto?.checked,coarse:matchMedia("(pointer: coarse)").matches,multi:navigator.maxTouchPoints,
   size:[innerWidth,innerHeight,c.width,c.height],offline:!navigator.onLine,glLost:c.getContext("webgl2")?.isContextLost()};
 });
 record("ready",info);
 assert(info.ready==="1"&&info.q===2&&!info.auto&&info.coarse&&info.multi>=1&&!info.glLost&&page.url()===entry);
 await page.evaluate(()=>{
  for(const k of ["pointerdown","pointerup","click","change"])document.addEventListener(k,e=>{
    const target=e.target?.closest?.("button,input,summary")||e.target;
    console.log("highInput:"+JSON.stringify({event:k,key:target?.dataset?.m02||target?.dataset?.action||target?.id||target?.tagName,
     trusted:e.isTrusted,pointer:e.pointerType,off:target?.disabled,x:e.clientX,y:e.clientY,n:document.querySelector("#world")?.__p0SealedRead?.().steps}));
  },{capture:true,passive:true});
 });
};
const rail=k=>'#m02-rail-controls:not([hidden]) [data-m02="'+k+'"]:not([hidden])';
const see=async name=>{
 const v=await page.evaluate(()=>{
  const $=s=>document.querySelector(s),c=$("#world"),d=c.dataset,j=k=>JSON.parse(d[k]??'null'),a=c.__p0SealedRead(),s=c.__p0SolverRead(),h=c.c03ReadOnly,g=c.__p0Guard53(),
    t=j("m02TideCall"),l=j("m02LiftRide"),m=j("m02DualTrains"),y=j("m02UnifiedYard"),q=j("m02TideSwitch"),p=j("m02TideShaft");
  const buttons=[...document.querySelectorAll("#m02-rail-controls:not([hidden]) button")].filter(b=>b.getClientRects().length).map(b=>[b.dataset.m02,b.disabled,b.textContent.slice(0,38)]);
  return {n:a.steps,p:h.p,busy:h.busy,ground:h.grounded,station:d.m02Station,active:d.m02DualActive,phase:d.m02RidePhase,stock:m[2],tide:t&&{id:t.id,body:t.body,live:t.live,calling:t.calling,section:t.block,arm:t.arm,fault:t.fault,dir:t.direction},buttons,
   pins:l?.pins,gate:l?.gate,rider:l?.rider,side:l?.side,lift:l?.phase,grant:l?.emptyGrant,turn:q?.real?.locked,buffers:a.buffers,guard:[g.vehicles,g.lifts],
   receiver:y&&[y.receiver.closed,y.receiver.bufferEnabled,y.receiver.bufferSolid,!y.receiver.authority,!y.routeGrant,!y.receiver.donorMounted],sealed:p?.noPublicRouting,
   fallback:!!(a.fallback||g.fallbacks),solve:s.steps,restore:s.restored,bypass:s.bypass,cap:d.m02AvatarCollider==="true",high:$("#quality").selectedIndex===2&&!$("#adaptive").checked,dialog:!!$("dialog[open]")};
 });
 record(name,v);
 assert(!v.dialog&&v.high&&!v.fallback&&v.solve===v.n&&v.solve===v.restore&&!v.bypass&&v.sealed&&v.receiver.every(Boolean)&&v.buffers.length===2&&v.buffers.every(Boolean));
 assert(v.active==="m02.ridge-tide"&&v.cap&&!v.busy&&v.ground&&!v.rider&&v.phase==="walk");
 assert(Math.hypot(...v.p.map((x,i)=>x-initial.position[i]))<.3);
 return v;
};
const confirm='#previewPack button[data-action="confirm"]';
const waitFor=async what=>await page.waitForFunction(what=>{
 const c=document.querySelector("#world"),j=k=>JSON.parse(c.dataset[k]??"null"),t=j("m02TideCall"),v=j("m02DualTrains")?.[2],a=c.c03ReadOnly;
 if(what==="ready")return c.dataset.m02DualActive==="m02.ridge-tide"&&a?.grounded&&!a?.busy&&v[2]===0;
 if(what==="moving")return t?.calling&&v[1]>1.81&&v[2]>0;
 return !t?.calling&&t?.fault==="user-stop"&&v[2]===0;
},what,{polling:380,timeout:125000});
try{
 proof.version=ctx.browser()?.version();
 await page.goto(entry,{waitUntil:"domcontentloaded",timeout:170000});await ready();
 await tick(8);const birth=await snap();record("fresh",birth);
 assert(doc===1&&Math.hypot(birth.p[0],birth.p[2]-115)<.1&&birth.prefix&&!birth.lockedOut&&birth.ground);
 await click("#settings");
 if(!await page.locator("#content[open]").count())await click("#content > summary");
 const choose=page.waitForEvent("filechooser",{timeout:80000});
 await click("#importSave");const picker=await choose;
 assert.equal(await picker.element().getAttribute("id"),"saveFile");
 await picker.setFiles(station);
 await page.locator(confirm).waitFor({state:"visible",timeout:75000});
 const preview=await page.locator("#previewPack").innerText();
 record("preview",{preview});assert(preview.includes("1 个观景点")&&preview.includes("0 枚星光")&&preview.includes("恢复并重启"));
 const reload=page.waitForEvent("framenavigated",{predicate:f=>f===page.mainFrame(),timeout:110000});
 await click(confirm);await reload;await ready();assert.equal(doc,2);
 await waitFor("ready");await tick(18);
 const first=await see("waiting");
 assert(first.tide.live&&!first.tide.calling&&Math.abs(first.stock[1]-1.8)<.001&&first.stock[2]===0&&first.buttons.some(([k,off])=>k==="call"&&!off));
 await click(rail("call"));
 await waitFor("moving");
 const moving=await see("moving");
 assert(moving.grant&&moving.tide.body===first.tide.body&&moving.buttons.some(([k,off])=>k==="stop-tide"&&!off)&&!moving.buttons.some(([k,off])=>k==="board"&&!off));
 await click(rail("stop-tide"));await waitFor("stop");
 const stop=await see("braked");await tick(24);const hold=await see("held");
 assert(stop.stock[1]===hold.stock[1]&&!hold.stock[2]&&hold.tide.body===first.tide.body&&hold.tide.arm==="brake"&&!hold.tide.calling&&hold.tide.fault==="user-stop");
 for(const k of ["call","stop-tide"])assert(proof.touch.some(e=>e.doc===2&&e.key===k&&e.event==="pointerdown"&&e.pointer==="touch"&&e.trusted&&!e.off)&&proof.touch.some(e=>e.doc===2&&e.key===k&&e.event==="click"&&e.trusted&&!e.off));
 assert(doc===2&&proof.errors.length===0);
 record("end",{scope:"Web high-station touch call, emergency stop only",sameBody:true,stationarySteps:hold.n-stop.n});
}catch(e){
 console.error("HOLD",diag(e.message));proof.hold=diag(e.message);
 try{record("hold snapshot",await snap())}catch{}
 process.exitCode=1;
}finally{flush();await ctx.close()}
