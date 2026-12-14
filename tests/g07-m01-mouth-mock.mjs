import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";

const [output]=process.argv.slice(2);
assert(output,"usage: node tests/g07-m01-mouth-mock.mjs receipt.json");
await withBrowser(async page=>{
  await page.goto("/__blank");
  const denied=await page.evaluate(async()=>{
    try{await (await import("/tests/g07-m01-mouth-mock.fixture.ts")).isolatedMouth();}
    catch(e){return e.message;}
    return null;
  });
  assert.equal(denied,"G07_MOUTH_REQUIRES_DISPOSABLE_PAGE");
  await page.goto("/__blank?g07MouthMock=1");
  const report=await page.evaluate(async()=>(await import("/tests/g07-m01-mouth-mock.fixture.ts")).isolatedMouth());
  assert(report.pass.foot[2]>=-86&&report.retreat.foot[2]<=-91);
  for(const walk of [report.pass,report.retreat]){
    assert.equal(walk.lostSupport,0);
    assert.equal(walk.wallTicks,0);
    assert(Math.max(walk.rise,walk.sink)<.05);
  }
  for(const walk of [report.solidForward,report.blockedShoulder]){
    assert(walk.foot[2]<-88.15&&walk.foot[2]>-88.55&&walk.wallTicks>0);
  }
  assert.deepEqual(report.sealedAfter,report.solidForward);
  assert.deepEqual(report.rays,{sealed:2.85,open:5,shoulder:2.85,lintel:2.85});
  assert.equal(report.localKeys+report.sessionKeys,0);
  writeFileSync(output,JSON.stringify({...report,denied,actualB22Connector:"HOLD",android:"NOT RUN"},null,2)+"\n");
  console.log(JSON.stringify({forward:report.pass,return:report.retreat,sealed:report.solidForward,shoulder:report.blockedShoulder}));
});
