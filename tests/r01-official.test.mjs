import assert from "node:assert/strict";
import { test } from "node:test";
import { OFFICIAL, checkOfficialMeta, checkOfficialInput, checkFirstOfficial, checkBackupMount, readPrivateEntry, checkSingleIssue } from "../android/r01/official-policy.mjs";
const metadata={...OFFICIAL,declaresNetwork:false};
const cfg={applicationId:OFFICIAL.applicationId,purpose:"first-install",previous:null,next:{versionCode:12,versionName:"0.4.0"}};
test("Build 12 official unsigned metadata and exact byte seal",()=>{
  checkOfficialInput(metadata,OFFICIAL.unsignedSha);
  assert.throws(()=>checkOfficialInput(metadata,"9".repeat(64)),/指纹/);
  for(const edits of [{applicationId:"art.windstars.realm"},{applicationId:"art.windstars.realm.v040"},{versionCode:11},{declaresNetwork:true}])
    assert.throws(()=>checkOfficialMeta({...metadata,...edits}),/包名/);
});
test("first kit can issue only Build 12 once, not an upgrade, reissue or alternate app",()=>{
  checkFirstOfficial(cfg); checkSingleIssue(false);
  assert.throws(()=>checkSingleIssue(true),/已签发/);
  assert.throws(()=>checkFirstOfficial({...cfg,purpose:"upgrade"}),/首次正式安装/);
  assert.throws(()=>checkFirstOfficial({...cfg,applicationId:"org.sample.alternate"}),/首次正式安装/);
});
test("Windows mounted backup must be across drive letters; same disk or UNC are not accepted",()=>{
  checkBackupMount("C:\\Owner\\primary.p12","E:\\Backup\\copy.p12");
  assert.throws(()=>checkBackupMount("c:\\Owner\\primary.p12","C:\\other\\copy.p12"),/另一/);
  assert.throws(()=>checkBackupMount("C:\\Owner\\primary.p12","\\\\server\\shared\\copy.p12"),/另一/);
});
test("a certificate-only keytool entry cannot satisfy recovery verification",()=>{
  const leaf=Array.from({length:32},()=>"AB").join(":");
  const synthetic="Entry type: PrivateKeyEntry\r\nCertificate[1]:\r\nCertificate fingerprints:\r\n\t SHA256: "+leaf+"\r\n";
  assert.equal(readPrivateEntry(synthetic),"ab".repeat(32));
  assert.throws(()=>readPrivateEntry(synthetic.replace("PrivateKeyEntry","trustedCertEntry")),/私钥/);
  assert.throws(()=>readPrivateEntry("Entry type: PrivateKeyEntry\n"),/证书/);
});
