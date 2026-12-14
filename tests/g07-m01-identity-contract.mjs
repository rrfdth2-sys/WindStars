import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {readM01IdentityLab} from "./g07-m01-identity.fixture.mjs";
const raw=readFileSync("tests/fixtures/g07-m01-source-identity.json","utf8");
const proof=JSON.parse(readFileSync("checks/g07-v23/m01-p3-matrix.json","utf8"));
assert.deepEqual(Object.values(proof.translation).map(x=>x*1000),JSON.parse(raw).translationMm);
const contract=readM01IdentityLab(raw);
const upper=contract.fromSource("M01-MAIN-SEAM","L-1"),lower=contract.fromSource("M02-ABANDONED-BRANCH","L-1");
assert.equal(contract.fromFixture(upper.fixtureRegionId,upper.fixtureLayer),upper);
assert.equal(contract.fromFixture(lower.fixtureRegionId,lower.fixtureLayer),lower);
assert.equal(upper.sourceLayer,lower.sourceLayer);
assert.notEqual(upper.fixtureLayer,lower.fixtureLayer);
assert.notEqual(upper.scratchKey,lower.scratchKey);
assert([upper,lower].every(x=>x.scratchKey.startsWith("windstars.test.")&&!x.scratchKey.startsWith("windstars.save")));
const reordered=JSON.parse(raw);reordered.fixtureBands.reverse();
const rc=readM01IdentityLab(JSON.stringify(reordered));
assert.deepEqual(rc.fromSource(upper.sourcePassageId,upper.sourceLayer),upper);
assert.deepEqual(rc.fromFixture(lower.fixtureRegionId,lower.fixtureLayer),lower);
const old=["windstars.base.selenite","windstars.base.network.ore-line","windstars.base.network.prism-atrium","windstars.base.network.vault-link"];
const failures=[];
const reject=(name,op,error)=>{
  assert.throws(op,{message:error});
  failures.push({name,error});
};
for(const id of old)reject("old-id:"+id,()=>contract.fromSource(id,"L-1"),"G07_TEST_SOURCE_NOT_PINNED");
const modify=f=>()=>{const q=JSON.parse(raw);f(q);return readM01IdentityLab(JSON.stringify(q));};
reject("one-mm-translation-tamper",modify(q=>q.translationMm[1]++),"G07_TEST_TRANSLATION");
reject("scale-injection",modify(q=>q.scale=2),"G07_TEST_SCOPE");
reject("wrong-purpose",modify(q=>q.purpose="production"),"G07_TEST_SCOPE");
reject("enlarge-box",modify(q=>q.sourceBoundsMm[0]-=1000),"G07_TEST_BOUNDS");
reject("duplicate-geometry-slot",modify(q=>q.fixtureBands[1].slot="upper"),"G07_TEST_DUPLICATE_BAND");
reject("duplicate-source-id",modify(q=>q.fixtureBands[1].sourcePassageId=q.fixtureBands[0].sourcePassageId),"G07_TEST_DUPLICATE_BAND");
reject("duplicate-fixture-id",modify(q=>q.fixtureBands[1].fixtureRegionId=q.fixtureBands[0].fixtureRegionId),"G07_TEST_DUPLICATE_BAND");
reject("rename-original-layer",modify(q=>q.fixtureBands[1].sourceLayer="L-2"),"G07_TEST_SOURCE_SLOT_PIN");
reject("legacy-save-alias",modify(q=>q.fixtureBands[1].fixtureRegionId=old[0]),"G07_TEST_LEGACY_REGION_ALIAS");
reject("native-save-key-as-fixture-id",modify(q=>q.fixtureBands[1].fixtureRegionId="windstars.save.2"),"G07_TEST_SOURCE_SLOT_PIN");
reject("actual-role-in-fixture-map",()=>contract.fromFixture(lower.fixtureRegionId,"L-1"),"G07_TEST_FIXTURE_NOT_PINNED");
reject("fixture-role-in-source-map",()=>contract.fromSource(lower.sourcePassageId,"L-2"),"G07_TEST_SOURCE_NOT_PINNED");
reject("source-point-outside-crossing",()=>contract.toFixture([-137001,0,-16000]),"G07_TEST_POINT_SCOPE");
reject("fixture-point-outside-box",()=>contract.toSource([112000,0,157001]),"G07_TEST_POINT_SCOPE");
reject("fractional-mm",()=>contract.toFixture([-136000,.01,-16000]),"G07_TEST_POINT_SCOPE");
const center=[-134000,-4321,-16000], mapped=[115000,-14721,155000];
assert.deepEqual(contract.toFixture(center),mapped);
assert.deepEqual(contract.toSource(mapped),center);
let count=0;
for(let x=-137000;x<=-131000;x+=125)for(let z=-18000;z<=-14000;z+=125)
  for(const y of [-9000,-8999,-7253,-6001,-1804,0,5028,9901,10999,11000]){
    const p=[x,y,z], q=contract.toFixture(p);
    assert.deepEqual(contract.toSource(q),p);
    assert.deepEqual(contract.toFixture(contract.toSource(q)),q);
    count++;
  }
assert.deepEqual(contract.toFixture([-137000,-9000,-18000]),[112000,-19400,153000]);
assert.deepEqual(contract.toFixture([-131000,11000,-14000]),[118000,600,157000]);
const result={scope:"PURE TEST-ONLY COORDINATE AND METADATA CONTRACT",testedRoundTrips:count,
  exactOldCenterExample:{source:center,fixture:mapped},identities:[upper,lower],failures,
  actualSavedataReadOrWritten:false,gameplayLayerMappingModified:false,physicalTrialNewContract:"NOT RUN",
  B22Restore:"NOT RUN",formalM01Connection:"HOLD"};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify({roundTrips:count,negativeTests:failures.length,physical:"NOT RUN"}));
