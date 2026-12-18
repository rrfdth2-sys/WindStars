import assert from 'node:assert/strict';
import {createServer} from 'vite';
const v=await createServer({configFile:false,appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {makeCoachRoom,coachCameraPoint,COACH_ROOM:c}=await v.ssrLoadModule('/src/cartography/m02-coach-room.ts');
 const r=makeCoachRoom();assert(!r.move(1,0,.015));
 r.begin();assert.equal(r.view(),'inside-first');assert.equal(r.state(),'aisle');assert(!r.toggleSeat());
 for(let i=0;i<44;i++)r.move(1,1,1/60);assert(r.target()[0]>1&&r.target()[0]<1.42);assert.equal(r.target()[2],c.aisleHalfM);
 assert(r.toggleSeat());assert.equal(r.state(),'seat');assert(!r.move(-1,1,.016));assert.deepEqual(r.target(),[1.38,c.floorY,.81]);
 let tested=0;
 for(const mode of ['inside-first','inside-third'])for(const x of [-2.26,0,2.26])for(const z of [-.81,0,.81])for(const back of [[-1,1,0],[1,1,0],[0,0,-1],[0,0,1],[0,-1,0]]){
   const p=coachCameraPoint(mode,[x,c.floorY,z],back,false);
   assert(Math.abs(p[0])<c.lengthM/2&&Math.abs(p[2])<c.widthM/2&&p[1]>c.floorY&&p[1]<c.ceilY);tested++;
 }
 assert.equal(r.cycleCamera(),'inside-third');assert.equal(r.windowSide(),1);
 const originalSeat=r.target();assert(r.toggleScenic());assert.equal(r.view(),'outside-third');
 assert.equal(r.cycleCamera(),'outside-third');assert.deepEqual(r.target(),originalSeat);
 assert(r.toggleScenic());assert.equal(r.view(),'inside-third');assert.equal(r.cycleCamera(),'outside-third');
 assert(Math.abs(coachCameraPoint(r.view(),r.target(),[0,0,0],true)[2])>c.widthM/2);
 assert(r.toggleSeat());assert.equal(r.state(),'rising');assert(!r.move(1,0,.016));r.settled();assert.equal(r.state(),'aisle');assert(r.move(1,0,.016));
 for(let i=0;i<180;i++)r.move(1,-1,.016);assert.equal(r.target()[0],c.walkEndM);
 r.leave();r.begin();assert.equal(r.windowSide(),null);assert(!r.toggleScenic());assert.equal(r.view(),'inside-first');assert.equal(r.state(),'aisle');assert.deepEqual(r.target(),[0,c.floorY,0]);
 console.log(JSON.stringify({status:'PASS',testedInteriorViews:tested,coach:[c.lengthM,c.widthM],walkSeatAndReset:true,externalExplicit:true}));
}finally{await v.close();}
