// Real Android-style touch dispatch to desktop Edge's original private Web entry.
// Synthetic v2 fixture only. No calls into game APIs, no clocks, actor or vehicle edits.
import {run} from "./29-edge.mjs";
import {createHash} from "node:crypto";
import {join} from "node:path";
import assert from "node:assert/strict";
const sha=x=>createHash("sha256").update(x).digest("hex");
const mode=process.argv[2]??"ordered-abd";
await run("yard-touch",[[mode,"yard"]],async({page,ctx,row,mark,check,boot,verifySave,work})=>{
 const cdp=await ctx.newCDPSession(page);
 const peek=()=>page.evaluate(()=>{
  const d=document.querySelector("#world").dataset,y=JSON.parse(d.m02UnifiedYard),m=JSON.parse(d.m02YardPresentation||"null");
  return {id:y.mine.id,berth:y.mine.berth,moving:y.mine.moving,pos:y.mine.xyz,passenger:y.passenger,status:y.status,v:y.v,s:y.s,
   platform:y.grounded,occupied:y.occupiedAvatar,grant:y.routeGrant,receiver:y.receiver,serial:y.dock.serial,
   open:y.dock.open,plate:y.dock.physicalPlate,fixed:y.dock.bodyFixed,foot:y.dock.cabinFooting,player:y.dock.player,
   grounded:y.dock.grounded,seat:y.dock.seat,blocks:y.dock.blockedRetraction,edge:y.dock.edge,sill:y.dock.sill,
   bench:y.dock.bench?.benchSupported,parked:!!localStorage.getItem("windstars.m02-unified-yard.park.v1"),
   gauge:m?.gaugeM,wheels:m?.wheels,hiddenShell:m?.collisionShellVisible===false};
 });
 const button=id=>page.locator('#m02-unified-yard-controls [data-yard="'+id+'"]');
 const send=async(type,points=[])=>{
  let id;try{await Promise.race([cdp.send("Input.dispatchTouchEvent",{type,touchPoints:points}),
   new Promise((_,reject)=>{id=setTimeout(()=>reject(Error("Edge input stalled at "+type)),80000)})])}finally{clearTimeout(id)}
 };
 const tap=async id=>{
  const b=button(id);assert(await b.isVisible()&&await b.isEnabled(),id);
  assert(await b.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),id+" hit");
  const box=await b.boundingBox();assert(box&&box.height>=44);
  const x=box.x+box.width/2,y=box.y+box.height/2;
  mark("tap-"+id,{x,y,w:box.width,h:box.height});
  const before=await page.evaluate(()=>window.receivedInputs.length);
  await send("touchStart",[{x,y,id:1}]);await send("touchEnd");
  const events=await page.evaluate(n=>window.receivedInputs.slice(n),before);
  mark("input-"+id,events);
  assert(events.some(e=>e[0]==="pointerdown"&&e[1]===id),"trusted input "+id);
 };
 const first=await peek(),closed={closed:true,donorMounted:false,bufferEnabled:true,bufferSolid:true,authority:false};
 const guard=o=>{assert.equal(o.id,first.id);assert.deepEqual(o.passenger,first.passenger);assert(!o.grant);assert.deepEqual(o.receiver,closed);
  if(o.occupied)assert(!o.seat.capsule);if(o.open)assert(o.plate&&o.fixed&&o.v===0&&!o.moving)};
 const wait=async (name,predicate,limit=155000)=>{
  const start=Date.now();let o;
  while(Date.now()-start<limit){
   o=await peek();check();guard(o);assert.equal(o.serial,first.serial);
   if(predicate(o)){mark(name,o);return o}
   await page.waitForTimeout(160);
  }
  mark("timeout-"+name,o);throw Error("timeout "+name)
 };
 const base=await wait("original-deck",o=>o.platform&&o.grounded&&!o.moving&&o.v===0&&!o.occupied&&!o.parked,30000);
 assert.equal(base.wheels,4);assert.equal(base.gauge,1.06);assert(base.hiddenShell);
 await tap("call");const approaching=await wait("finite-approach",o=>o.moving&&o.v>0&&o.s>base.s+.08);
 const arrival=await wait("stopped-at-platform",o=>o.status==="rider-confirmation"&&!o.moving&&o.v===0);
 assert(approaching.s<arrival.s&&arrival.s-base.s>10);
 await tap("deploy");
 const open=await wait("supported-plate",o=>o.open&&o.bench,30000);assert(await button("park").isDisabled());
 const dx=open.sill[0]-open.edge[0],dz=open.sill[2]-open.edge[2],len=Math.hypot(dx,dz);
 const dir=[dx/len,dz/len],offset=p=>(p[0]-open.edge[0])*dir[0]+(p[2]-open.edge[2])*dir[1];

 const walk=async(sign,name,predicate)=>{
  const b=await page.locator("#stick").boundingBox();assert(b);
  const x=b.x+b.width/2+dir[0]*sign*b.width*.105,y=b.y+b.height/2+dir[1]*sign*b.height*.105;
  assert(await page.locator("#stick").evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),{x,y}));
  await send("touchStart",[{x,y,id:12}]);
  try{return await wait(name,o=>o.open&&o.grounded&&predicate(o),70000)}
  finally{await send("touchEnd")}
 };
 const inner=await walk(1,"walked-into-car",o=>o.foot&&offset(o.player)>len+.22&&Math.abs(o.player[1]-open.sill[1])<.08);
 await tap("retract");
 await wait("blocked-close",o=>o.open&&o.foot&&o.blocks>inner.blocks,20000);
 await tap("sit");
 const seated=await wait("seated",o=>o.occupied&&o.seat.phase==="seated"&&!o.seat.capsule,25000);
 assert.equal(seated.seat.revision,1);assert.deepEqual(seated.pos,arrival.pos);assert(await button("retract").isDisabled());
 const vista=button("vista");assert(!await vista.isVisible(),"Open minecart must not offer a coach window");
 const view=async label=>sha(await page.screenshot({path:join(work,label+".png"),timeout:35000}));
 const before=await view("before-drag");
 const canvasPoint=await page.evaluate(()=>{for(const y of [270,310,320,230,366])for(const x of [650,560,465,790]){
  if(document.elementFromPoint(x,y)?.id==="world")return {x,y,id:13}
 }});
 assert(canvasPoint);await send("touchStart",[canvasPoint]);
 try{await send("touchMove",[{...canvasPoint,x:canvasPoint.x+115,y:canvasPoint.y-25}]);await page.waitForTimeout(1100)}
 finally{await send("touchEnd")}
 const after=await view("after-drag"),look=await peek();guard(look);
 assert.notEqual(before,after);assert(look.occupied&&look.seat.revision===1);assert.deepEqual(look.pos,seated.pos);
 assert.deepEqual(look.player,seated.player);
 mark("cabin-look",{before,after,deltaPixels:[115,-25],positionFixed:true,revision:look.seat.revision});
 await send("touchStart",[canvasPoint]);
 try{await send("touchMove",[{...canvasPoint,x:canvasPoint.x-115,y:canvasPoint.y+25}])}finally{await send("touchEnd")}
 await tap("stand");
 const stood=await wait("same-floor",o=>o.seat.phase==="walk"&&o.seat.capsule&&!o.occupied&&o.foot,30000);assert.equal(stood.seat.revision,2);
 const outer=await walk(-1,"walked-out",o=>o.platform&&!o.foot&&offset(o.player)<-.68&&Math.abs(o.player[1]-open.edge[1])<.08);
 assert.deepEqual(outer.pos,arrival.pos);
 await tap("retract");await wait("secured",o=>!o.open&&!o.fixed&&!o.plate&&!o.occupied&&o.v===0,20000);
 await tap("park");const parked=await wait("parked",o=>o.berth===base.berth&&o.v===0&&!o.moving&&o.parked);
 assert.deepEqual(parked.pos,base.pos);assert.deepEqual(parked.passenger,base.passenger);
 const parking=()=>page.evaluate(()=>localStorage.getItem("windstars.m02-unified-yard.park.v1"));
 const saved=await parking();assert(saved);row.preReload=await verifySave();
 row.inputsBeforeReload=await page.evaluate(()=>window.receivedInputs);
 assert(row.inputsBeforeReload.some(([e,t])=>e==="pointerdown"&&t==="world"));
 await boot(true);
 const reloaded=await peek();guard(reloaded);assert(!reloaded.open&&!reloaded.fixed&&!reloaded.occupied&&reloaded.parked);
 assert.deepEqual(reloaded.pos,parked.pos);assert.equal(await parking(),saved);
 mark("reload-parked",{unchangedKeys:(await verifySave()).unchanged,parking:sha(saved),mine:reloaded.id,xyz:reloaded.pos,
  summonMetres:arrival.s-base.s,serialBeforeReload:seated.serial,receiver:reloaded.receiver});
 await cdp.detach();
});
