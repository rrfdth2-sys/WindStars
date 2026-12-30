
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
let firstRegion,footXYZ;
const see=async name=>{
 const v=await page.evaluate(()=>{
  const $=s=>document.querySelector(s),c=$("#world"),d=c.dataset,j=k=>JSON.parse(d[k]??'null'),a=c.__p0SealedRead(),s=c.__p0SolverRead(),h=c.c03ReadOnly,g=c.__p0Guard53(),
    t=j("m02TideCall"),l=j("m02LiftRide"),m=j("m02DualTrains"),y=j("m02UnifiedYard"),q=j("m02TideSwitch"),p=j("m02TideShaft");
  const buttons=[...document.querySelectorAll("#m02-rail-controls:not([hidden]) button")].filter(b=>b.getClientRects().length).map(b=>[b.dataset.m02,b.disabled,b.textContent.slice(0,38)]);
  const keys=Object.keys(localStorage),key=keys.find(k=>k.startsWith("windstars.mirror-perf.127k.")&&k.endsWith(".windstars.save.2"));
  const data=key?JSON.parse(localStorage.getItem(key)):null,save=data?.position;
  const drop=j("m02ShaftDismount");
  return {saved:save?{layer:save.layer,region:save.region,xyz:save.xyz}:null,foreign:keys.filter(k=>!k.startsWith("windstars.mirror-perf.127k.")).length,
    release:drop&&{id:drop.id,p:drop.xyz,cap:drop.capsuleEnabled},rev:d.m02RideRevision,
    n:a.steps,p:h.p,busy:h.busy,ground:h.grounded,station:d.m02Station,active:d.m02DualActive,phase:d.m02RidePhase,stock:m[2],tide:t&&{id:t.id,body:t.body,live:t.live,calling:t.calling,section:t.block,arm:t.arm,fault:t.fault,dir:t.direction},buttons,
   pins:l?.pins,gate:l?.gate,rider:l?.rider,side:l?.side,lift:l?.phase,grant:l?.emptyGrant,turn:q?.real?.locked,buffers:a.buffers,guard:[g.vehicles,g.lifts],
   receiver:y&&[y.receiver.closed,y.receiver.bufferEnabled,y.receiver.bufferSolid,!y.receiver.authority,!y.routeGrant,!y.receiver.donorMounted],sealed:p?.noPublicRouting,
   fallback:!!(a.fallback||g.fallbacks),solve:s.steps,restore:s.restored,bypass:s.bypass,cap:d.m02AvatarCollider==="true",high:$("#quality").selectedIndex===2&&!$("#adaptive").checked,dialog:!!$("dialog[open]")};
 });
 if(v.saved){
   firstRegion??=v.saved.region;footXYZ??=v.saved.xyz;
   v.saved.sameRegion=firstRegion===v.saved.region;
   v.saved.delta=v.saved.xyz.map((x,i)=>+(x-footXYZ[i]).toFixed(6));
   delete v.saved.region;delete v.saved.xyz;
 }
 record(name,v);
 assert(!v.dialog&&v.high&&!v.fallback&&v.solve===v.n&&v.solve===v.restore&&!v.bypass&&v.sealed&&v.receiver.every(Boolean)&&v.buffers.length===2&&v.buffers.every(Boolean));
 assert(v.active==="m02.ridge-tide"&&v.station==="m02.tide-ledge.b"&&v.tide?.live&&!v.tide.calling&&v.tide.arm==="brake"&&!v.tide.fault);
 assert(v.foreign===0&&v.saved?.layer==="L-2"&&v.saved.sameRegion);
 assert(Math.abs(v.stock[1]-1.8)<.001&&v.stock[2]===0);
 return v;
};
const confirm='#previewPack button[data-action="confirm"]';
const waitPhase=async phase=>await page.waitForFunction(phase=>{
 const c=document.querySelector("#world"),d=c.dataset,h=c.c03ReadOnly;
 if(d.m02DualActive!=="m02.ridge-tide"||d.m02RidePhase!==phase||d.m02Station!=="m02.tide-ledge.b")return false;
 if(phase==="ride")return h?.busy&&d.m02AvatarCollider==="false"&&JSON.parse(d.m02LiftRide||"null")?.rider===true;
 return !h?.busy&&h?.grounded&&d.m02AvatarCollider==="true"&&d.m02CanBoard==="true";
},phase,{polling:300,timeout:145000});
const has=(v,key)=>v.buttons.some(b=>b[0]===key&&!b[1]);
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
 await waitPhase("walk");await tick(14);
 const foot=await see("foot");
 assert(foot.cap&&!foot.busy&&foot.ground&&has(foot,"board")&&!has(foot,"exit"));
 assert(Math.hypot(...foot.p.map((x,i)=>x-initial.position[i]))<.2);
 await click(rail("board"));await waitPhase("ride");await tick(6);
 const ride=await see("seated");
 assert(!ride.cap&&ride.busy&&ride.rider===true&&!has(ride,"board")&&has(ride,"exit")&&!has(ride,"lift"));
 assert(ride.tide.body===foot.tide.body&&Math.hypot(...ride.saved.delta)<.15);
 await click(rail("exit"));await waitPhase("walk");await tick(14);
 const out=await see("back");
 assert(out.release?.cap&&out.release?.id==="m02.tide-ledge.b"&&out.tide.body===foot.tide.body);
 assert(out.cap&&!out.busy&&out.ground&&has(out,"board")&&!has(out,"exit")&&!has(out,"lift"));
 const rel=out.release.p.map((x,i)=>x-foot.p[i]);
 const diff=Math.hypot(...rel.map((x,i)=>x-out.saved.delta[i]));
 record("position",{offset:rel,error:diff,saveMoved:Math.hypot(...out.saved.delta),rawRider:out.rider,phase:out.phase});
 assert(diff<.16&&Math.hypot(...out.saved.delta)>.12);
 for(const k of ["board","exit"])for(const event of ["pointerdown","pointerup","click"])
  assert(proof.touch.some(e=>e.doc===2&&e.event===event&&e.key===k&&e.trusted&&e.pointer==="touch"&&!e.off));
 record("railComplete",{body:out.tide.body,standN:out.n,originalN:foot.n,restored:true});
 // Leave after a successful on-foot transition through the legitimate map; the CPU recall uses no such shortcut.
 await click("#map");await page.locator("#wayFast").waitFor({state:"visible",timeout:65000});
 if(await page.locator("#wayFast").getAttribute("aria-pressed")!=="true")await click("#wayFast");
 const tab='button[data-layer="L-2"]';
 if(await page.locator(tab).getAttribute("aria-pressed")!=="true")await click(tab);
 await click('#destinations [id="windstars.base.network.tide"]');
 await page.waitForFunction(()=>!document.querySelector("dialog[open]")||!!document.querySelector("#ws-travel-note"),null,{timeout:90000});
 const result=await snap();record("menu result",result);assert(!result.dialog);
 await tick(36);const after=await snap();record("after",after);
 assert(Math.hypot(after.p[0]+97,after.p[1]+26,after.p[2]+201)<.30&&!after.busy&&after.ground);
 assert(doc===2&&proof.errors.length===0);
 record("end",{scope:"Web low-station button, storage and post-exit menu only",notEndToEnd:true});
}catch(e){
 console.error("HOLD",diag(e.message));proof.hold=diag(e.message);
 try{record("hold snapshot",await snap())}catch{}
 process.exitCode=1;
}finally{flush();await ctx.close()}
