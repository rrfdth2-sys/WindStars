import {createServer} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:0},logLevel:'error',
define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
await server.listen();
const address=server.httpServer.address();assert(address&&typeof address!=='string');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??'/tmp/chromium',headless:true,
args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:730,height:435},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>console.error(e));
 const wide=process.env.M02_LIFT_PROFILE==='wide',rise=wide?19.73:20.58;
 await p.goto('http://127.0.0.1:'+address.port+'/tests/m02-loaded-lift-browser.html'+(wide?'?profile=wide':''));
 const wait=async(fn,ms=50000)=>p.waitForFunction(fn,null,{timeout:ms});
 const state=async()=>JSON.parse(await p.locator('body').getAttribute('data-sample'));
 await wait(()=>JSON.parse(document.body.dataset.sample??'{}').open==='low');
 await p.locator('#up').tap();
 await wait(()=>JSON.parse(document.body.dataset.sample??'{}').y>.18);
 let q=await state();assert.equal(q.phase,'transfer');assert.equal(q.open,null);
 assert.deepEqual(q.mechanics.gateClosed,[true,true]);assert(q.mechanics.chockLocked);
 await wait(()=>JSON.parse(document.body.dataset.sample??'{}').open==='high');
 const hi=await state();assert(Math.abs(hi.y-rise)<.003);assert.equal(hi.v,0);
 assert.deepEqual(hi.mechanics.berthLock,[false,true]);assert.equal(hi.gapM[1].length,2);assert(hi.gapM[1].every(d=>d>.009&&d<.012));
 await p.locator('#down').tap();
 await wait(()=>JSON.parse(document.body.dataset.sample??'{}').open==='low');
 const lo=await state();assert(Math.abs(lo.y)<.003&&lo.maxDelta<=.020001&&lo.maxFollow<=.00002);
 assert.equal(lo.gapM[0].length,2);assert(lo.gapM[0].every(d=>d>.009&&d<.012));
 assert(lo.assembly.contacts.every(x=>x.overlapM>=-.001));
 const trips=[[hi.y,lo.y]];
 for(let i=1;i<(wide?1:3);i++){
   await p.locator('#up').tap();
   await wait(()=>JSON.parse(document.body.dataset.sample??'{}').open==='high');
   const a=await state();assert(Math.abs(a.y-rise)<.003&&a.mechanics.berthLock[1]);
   await p.locator('#down').tap();
   await wait(()=>JSON.parse(document.body.dataset.sample??'{}').open==='low');
   const z=await state();assert(Math.abs(z.y)<.003&&z.mechanics.berthLock[0]);
   assert(z.maxFollow<=.00002&&z.maxDelta<=.020001);trips.push([a.y,z.y]);
 }
 if(process.env.M02_LIFT_SHOT)await p.screenshot({path:process.env.M02_LIFT_SHOT});

 await p.locator('#up').tap();
 await wait(()=>JSON.parse(document.body.dataset.sample??'{}').y>.2);
 await p.locator('#cut').tap();
 await wait(()=>JSON.parse(document.body.dataset.sample??'{}').phase==='fault');
 const f=await state();assert.equal(f.open,null);assert.equal(f.v,0);assert(f.y>0&&f.y<rise);
 assert.deepEqual(f.mechanics.gateClosed,[true,true]);assert(f.mechanics.chockLocked);
 console.log(JSON.stringify({scope:'isolated real Chromium/WebGL + native Physics/Rapier actuator and rider mock, NOT production game or certified landings',up:[hi.y,hi.tick],down:[lo.y,lo.tick],loadedCycles:trips,upperRailGapM:hi.gapM[1],lowerRailGapM:lo.gapM[0],maxDeltaM:lo.maxDelta,maxFollowM:lo.maxFollow,powerLossStopM:f.y},null,2));
}finally{await b.close();await server.close();}
