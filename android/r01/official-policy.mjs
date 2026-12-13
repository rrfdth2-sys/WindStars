import { win32 } from "node:path";
export const OFFICIAL = Object.freeze({
  applicationId:"art.windstars.realm.official",versionCode:12,versionName:"0.4.0",
  minSdk:26,targetSdk:35,label:"风与群星之境 · 正式",
  unsignedFile:"WindStars-0.4.0-B12-Official-INPUT-UNSIGNED.apk",
  unsignedSha:"b4019f3b1a4296628953e17913e5328d3ccd7421fff66e37876014a0454a6338",
  outputFile:"WindStars-0.4.0-B12-Official.apk",
  identityFile:"windstars-official-identity.json", receiptFile:"windstars-official-b12-issued.json",
});
const check=(v,m)=>{if(!v)throw Error(m)};
export function checkOfficialInput(m,sha) {
  check(sha===OFFICIAL.unsignedSha,"未签名 APK 字节与交付指纹不一致。");
  checkOfficialMeta(m);
}
export function checkOfficialMeta(m) {
  check(m.applicationId===OFFICIAL.applicationId && m.versionCode===OFFICIAL.versionCode &&
    m.versionName===OFFICIAL.versionName && m.minSdk===OFFICIAL.minSdk && m.targetSdk===OFFICIAL.targetSdk &&
    m.declaresNetwork===false,"包名、版本、SDK 或离线权限不符。");
}
export function checkFirstOfficial(x) {
  check(x.applicationId===OFFICIAL.applicationId && x.purpose==="first-install" && x.previous===null &&
    x.next.versionCode===OFFICIAL.versionCode && x.next.versionName===OFFICIAL.versionName,
    "仅用于批准的 Build 12 首次正式安装，不能改包名或重复发行。");
}
export function checkBackupMount(primary,backup) {
  const a=win32.parse(primary).root.toUpperCase(), b=win32.parse(backup).root.toUpperCase();
  check(/^[A-Z]:\\$/.test(a) && /^[A-Z]:\\$/.test(b) && a!==b,
    "请将签名库加密备份到所有者控制的另一 Windows 磁盘或挂载卷。");
}
export function readPrivateEntry(report) {
  check(/^Entry type: PrivateKeyEntry[ \t]*\r?$/m.test(report),"该条目不是含私钥的发布签名条目。");
  const leaf=/^[ \t]*SHA256:[ \t]*([0-9A-Fa-f]{2}(?::[0-9A-Fa-f]{2}){31})[ \t]*\r?$/m.exec(report);
  check(leaf,"未取得可验证的签名公证书。");
  return leaf[1].replaceAll(":","").toLowerCase();
}
export function checkSingleIssue(receiptExists) {
  check(!receiptExists,"Build 12 已签发；保留同一个正式身份，后续必须使用更高的 versionCode。");
}
