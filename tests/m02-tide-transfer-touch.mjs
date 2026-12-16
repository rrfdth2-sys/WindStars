import assert from "node:assert/strict";
export async function walkTideTransfer({state,walk,page,capture,log,report,flush,boot,hold,
  pos,dist,candidateSlot,saveKey,fixture,walkHistory,vWest,west,outboundRamp,waitState,by,earth}){
 const c=JSON.parse(await page.locator("#world").getAttribute("data-m02-tide-walking-transfer"));
 assert.equal(c.id,"m02.tide-west.foot-transfer");
 assert.equal(c.layer,"L-2");assert.equal(c.railState,"SEALED");assert.equal(c.railSuccessors,0);
 assert.equal(c.port.portId,"m02.tide-ledge.run.start");
 assert.equal(c.stop.id,vWest.id);assert.equal(c.addedColliders,0);
 assert.equal(c.destination.anchorId,"windstars.base.strata.vault");
 assert.equal(c.walkMeters,45);
 const start=await state();
 assert(start.ground&&start.collider&&start.phase==="walk"&&!start.board);
 assert(dist(pos(start.p),pos(earth.dryGroundLinks[0].endXYZ))<.15);
 const points=c.walkNodes.map(n=>[n.id,n.position]),events=[];
 async function lead(from,to){
  const n=Math.max(1,Math.ceil(Math.hypot(to[1][0]-from[1][0],to[1][2]-from[1][2])/5));
  for(let i=1;i<=n;i++){
   const xyz=from[1].map((v,j)=>v+(to[1][j]-v)*i/n),q=await walk(pos(xyz),.31,95000);
   assert(q.phase==="walk"&&q.ground&&q.collider&&q.sceneOwners.every(([,x,v,selected])=>v===0&&selected===0));
   assert(Math.abs(q.p[1]-xyz[1])<=.05,"nominal old floor contact farther than 50 mm");
   events.push({leg:[from[0],to[0]],goal:xyz,actual:q.p,constructionGradeM:Math.abs(q.p[1]-xyz[1])});
  }
 }
 for(let i=1;i<points.length;i++){
  await lead(points[i-1],points[i]);log("actual old walking anchor "+points[i][0],await state());
  if(i===1)await capture("tide-transfer-at-junction");
  if(i===2)await capture("tide-transfer-old-vault-seam");
 }
 await capture("tide-transfer-old-vault");
 const vault=await state();
 const snapshot=async()=>page.evaluate(({candidateSlot,saveKey})=>({
    official:localStorage.getItem(saveKey),base:sessionStorage.getItem(saveKey),
    through:sessionStorage.getItem("windstars.m02-through."+saveKey),
    jade:sessionStorage.getItem("windstars.m02-jade."+saveKey),position:JSON.parse(sessionStorage.getItem(candidateSlot))?.position,
  }),{candidateSlot,saveKey});
 const t=Date.now();let saved;
 do{saved=await snapshot();if(saved.position?.region==="windstars.base.abyss"&&saved.position?.layer==="L-2")break;
  assert(Date.now()-t<90000,"old vault storage identity: "+JSON.stringify(saved));await hold(250);
 }while(true);
 await boot();
 const reload=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,60000,"cold re-entry at old vault");
 const reloadErrorM=Math.hypot(...vault.p.map((v,i)=>v-reload.p[i]));
 assert(reloadErrorM<.05);
 assert.equal((await snapshot()).position.region,"windstars.base.abyss");
 log("native old vault v2 identity cold-loaded",{position:saved.position,actual:reload.p,reloadErrorM});
 const back=[...points].reverse();
 for(let i=1;i<back.length;i++)await lead(back[i-1],back[i]);
 const axis=earth.dryGroundLinks[0].walk[0];
 for(const goal of [pos(axis),...outboundRamp(west).reverse(),pos(vWest.platform.center)])await walk(goal,.33,85000);
 const reached=await waitState(x=>x.board&&x.station===vWest.id,45000,"preserved same western rail stop");
 assert(reached.ground&&reached.collider);
 await by("board").tap();
 const seat=await waitState(x=>x.phase==="ride"&&x.active,35000,"existing car still boards");
 assert.equal(seat.s,vWest.sM);
 assert.equal(await page.locator('[data-m02-destination*="vault"]:visible').count(),0);
 await by("exit").tap();
 await waitState(x=>x.phase==="walk"&&x.ground&&x.collider,45000,"existing car still alights");
 const after=await snapshot();
 for(const [k,v] of [["official","unmodified"],["base","frozen-preview"],["through","prior-through"],["jade","prior-jade"]])
  assert.equal(after[k],JSON.stringify({...fixture,visits:["windstars.test."+v]}));
 assert.deepEqual(report.faults,[]);
 report.result="PASS existing dry walk to Star Spring Vault and original tide station; rail port stays SEALED";
 report.stage="tide hall pedestrian boundary, no rail edges";
 report.saveIsolation="PASS old vault L-2 identity and original slots, no raw player saves";
 report.transfer={id:c.id,railState:c.railState,newTrackM:0,railSuccessors:0,sourceStation:c.stop.id,
   roundTripWalkM:c.walkMeters*2,existingPermanentWaypoints:c.walkNodes,
   ferryOrTeleport:false,walkTouchSamples:walkHistory.length,completedLegSamples:events,
   maximumReachedVerticalErrorM:Math.max(...events.map(p=>p.constructionGradeM)),reloadErrorM,oldSaveRegion:saved.position.region};
 flush();
}
