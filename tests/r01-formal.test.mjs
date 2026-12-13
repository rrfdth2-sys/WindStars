import { test } from "node:test";
import assert from "node:assert/strict";
import { RELEASE } from "../android/r01/policy.mjs";
import { checkFormalPrevious, checkFormalSigned, digest, readFormalPin } from "../android/r01/formal-policy.mjs";
const C="a".repeat(64), H="b".repeat(64);
// Synthetic metadata only. No signed artifact, secret, appId selection or provisioning.
const plan=()=>({
  kind:"windstars.android-identity/1", applicationId:"example.testing.only",certificateSha256:C,
  purpose:"upgrade",ownerCustodyConfirmed:true,backupCertificateMatched:true,
  previous:{versionCode:11,apkSha256:H}, next:{versionCode:12,versionName:"0.4.1"},
});
function parse(x,pin) {const b=Buffer.from(JSON.stringify(x));return readFormalPin(b,pin??digest(b));}
test("identity is off by default and file edit fails a pinned SHA",()=>{
  assert.throws(()=>readFormalPin(Buffer.from("{}"),""),/指纹/);
  assert.throws(()=>parse(plan(),"f".repeat(64)),/指纹/);
  assert.throws(()=>parse({...plan(),ownerCustodyConfirmed:false}),/授权/);
  assert.throws(()=>parse({...plan(),backupCertificateMatched:false}),/授权/);
  assert.throws(()=>parse({...plan(),unexpectedField:"not allowed"}),/禁止/);
});
test("all ephemeral previews are rejected; historical ID cannot be rebound",()=>{
  for(const suffix of ["s2x","s2x.cablefix","v040"])assert.throws(()=>parse({...plan(),applicationId:"art.windstars.realm."+suffix}),/临时/);
  for(const certificateSha256 of [
    "1879f3fc3eac2ff09a4ebebeb1d96eecc464b05d0ed5003c0ba7d74ff17cde94",
    "49f17ee6442eae5e8d1ea2264333858e2f47a5a8f9732f1dd7d0867a0816d86e",
    "0630c3ffe11188eb27af226b22751111e21654856b93e4047f4dba27212aad68",
  ]) assert.throws(()=>parse({...plan(),certificateSha256}),/临时/);
  assert.throws(()=>parse({...plan(),applicationId:RELEASE.applicationId}),/原签名/);
  assert.throws(()=>parse({...plan(),applicationId:RELEASE.applicationId,certificateSha256:RELEASE.signer,purpose:"first-install",previous:null}),/原签名/);
  parse({...plan(),applicationId:RELEASE.applicationId,certificateSha256:RELEASE.signer});
});
test("signed next steps require exact previous release evidence and monotonic versions",()=>{
  const x=parse(plan()), p={applicationId:x.applicationId,cert:C,versionCode:11,sha256:H},
    n={applicationId:x.applicationId,cert:C,versionCode:12,versionName:"0.4.1",declaresNetwork:false};
  checkFormalPrevious(x,p);checkFormalSigned(x,n);
  for(const patch of [{sha256:"c".repeat(64)},{cert:"c".repeat(64)},{applicationId:"wrong.some.id"},{versionCode:10}])
    assert.throws(()=>checkFormalPrevious(x,{...p,...patch}),/不匹配/);
  for(const patch of [{cert:"c".repeat(64)},{applicationId:"other.some.id"},{versionCode:11},{declaresNetwork:true}])
    assert.throws(()=>checkFormalSigned(x,{...n,...patch}),/不符合/);
  assert.throws(()=>checkFormalPrevious(x,null),/不匹配/);
  assert.throws(()=>parse({...plan(),next:{versionCode:11,versionName:"0.4.1"}}),/增加/);
});
test("new first install is planned explicitly and never presented as in-place upgrade",()=>{
  const x=parse({...plan(),purpose:"first-install",previous:null});
  checkFormalPrevious(x,null);
  assert.throws(()=>checkFormalPrevious(x,{}),/首次正式安装/);
  assert.throws(()=>parse({...plan(),purpose:"first-install"}),/首次正式安装/);
});
