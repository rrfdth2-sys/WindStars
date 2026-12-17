import assert from "node:assert/strict";
/** Playwright-compatible private-world harness; execute only after the actual
 * app supplies observation attributes from the Physics/driver registration.
 * Buttons and stick coordinates are the actual touch targets, not RPCs. */
export async function verifyPrivateTransferTouch({page,context,performWalk,read,expected}){
 if(typeof performWalk!=="function"||typeof read!=="function")throw Error("live touch route and actual readbacks required");
 const before=await read(page);
 assert.equal(before.topology,expected.topology);assert.deepEqual(before.ids,expected.ids);
 assert.equal(before.activeDriver,null);assert.equal(before.nativeParts,3);
 const client=await context.newCDPSession(page);
 async function tap(selector){
   const target=page.locator(selector),b=await target.boundingBox();assert(b&&await target.isEnabled());
   await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
   await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 }
 async function expectState(predicate){
   for(let i=0;i<80;i++){const t=await read(page);if(predicate(t))return t;await page.waitForTimeout(50);}
   throw Error("real transfer state not observed");
 }
 const legs=[];
 for(const id of [expected.ids[0],expected.ids[1],expected.ids[0]]){
   const start=await read(page);
   // Use the original stick/player capsule. Operator supplies the observed
   // screen route; never set player transforms or grant authority in the test.
   await performWalk({page,client,vehicle:id});
   const at=await read(page);
   assert.equal(at.boardable,id);assert.equal(at.grounded,true);assert(at.playerTravelM>start.playerTravelM);
   await tap("[data-m02-transfer='board']");
   const ride=await expectState(t=>t.playerSeat===id&&t.activeDriver===id&&t.capsuleEnabled===false);
   await tap("[data-m02-transfer='exit']");
   const exit=await expectState(t=>t.playerSeat===null&&t.activeDriver===null&&t.capsuleEnabled&&t.grounded);
   assert.equal(exit.station,expected.station);assert.deepEqual(exit.ids,expected.ids);
   legs.push({driver:id,approach:at.playerWorld,seat:ride.playerWorld,exit:exit.playerWorld});
 }
 const settled=await read(page);assert(settled.parked&&settled.saved);
 await page.reload();
 const cold=await expectState(t=>t.topology===expected.topology&&t.nativeParts===3&&t.parked);
 assert.deepEqual(cold.ids,expected.ids);assert.deepEqual(cold.parked,settled.parked);assert.equal(cold.activeDriver,null);
 assert.deepEqual(cold.legacySaveHashes,before.legacySaveHashes);
 return {result:"PASS",legs,cold: cold.parked};
}
