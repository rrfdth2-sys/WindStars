// Pure guard for a future single official Android installation.
// No app id or signer is selected here. Values must be attested and pinned by the owner.
import { createHash } from "node:crypto";
import { RELEASE } from "./policy.mjs";
const OLD_PREVIEWS = new Set(["art.windstars.realm.s2x", "art.windstars.realm.s2x.cablefix", "art.windstars.realm.v040"]);
const TEMP_CERTS = new Set([
  "1879f3fc3eac2ff09a4ebebeb1d96eecc464b05d0ed5003c0ba7d74ff17cde94",
  "49f17ee6442eae5e8d1ea2264333858e2f47a5a8f9732f1dd7d0867a0816d86e",
  "0630c3ffe11188eb27af226b22751111e21654856b93e4047f4dba27212aad68",
]);
export const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const validSha = v => typeof v === "string" && /^[a-f0-9]{64}$/.test(v) && !/^0+$/.test(v);
const validCode = v => Number.isSafeInteger(v) && v >= 1 && v <= 2100000000;
function check(value, message) {
  if (!value) throw Error(message);
}
function exact(o,names) {
  return o && !Array.isArray(o) && typeof o === "object" &&
    Object.keys(o).length === names.length && names.every(k=>Object.hasOwn(o,k));
}
export function readFormalPin(bytes,pin) {
  check(Buffer.isBuffer(bytes) && bytes.length <= 8192 && validSha(pin) && digest(bytes) === pin,
    "批准的身份配置指纹缺失或不吻合。拒绝发布。");
  const x=JSON.parse(bytes.toString("utf8"));
  check(exact(x,["kind","applicationId","certificateSha256","purpose","ownerCustodyConfirmed","backupCertificateMatched","previous","next"]),
    "正式身份配置字段不合规。这里只允许公开元数据，禁止填入密钥、路径或密码。");
  check(x.kind==="windstars.android-identity/1", "不是支持的正式身份记录。");
  check(typeof x.applicationId==="string" && x.applicationId.length<=127 &&
    /^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*){2,}$/.test(x.applicationId), "未指定有效的正式包名。");
  check(validSha(x.certificateSha256) && !TEMP_CERTS.has(x.certificateSha256) && !OLD_PREVIEWS.has(x.applicationId),
    "临时体验版的签名或包名不能作为正式发布。");
  check(x.ownerCustodyConfirmed===true && x.backupCertificateMatched===true,
    "请由所有者先确认持钥授权，并在安全环境中验证备份可恢复至同证书。");
  if(x.applicationId===RELEASE.applicationId)
    check(x.certificateSha256===RELEASE.signer && x.purpose==="upgrade", "原包名只能沿原签名及旧版基线升级。");
  check(exact(x.next,["versionCode","versionName"]) && validCode(x.next.versionCode) &&
    typeof x.next.versionName==="string" && /^[0-9]+(?:\.[0-9]+){1,3}$/.test(x.next.versionName) &&
    x.next.versionName.length<=32, "未指定有效的下一个版本。");
  if(x.purpose==="first-install") check(x.previous===null, "首次正式安装不是旧应用的原位升级。");
  else {
    check(x.purpose==="upgrade" && exact(x.previous,["versionCode","apkSha256"]) &&
      validCode(x.previous.versionCode) && validSha(x.previous.apkSha256), "必须指定上一正式 APK 的确切指纹和版本。");
    check(x.next.versionCode>x.previous.versionCode, "版本码必须严格增加。");
  }
  return x;
}
export function checkFormalPrevious(x, apk) {
  if(x.purpose==="first-install") return check(apk===null, "首次正式安装不得被标记为覆盖现有发布。");
  check(apk && apk.applicationId===x.applicationId && apk.cert===x.certificateSha256 &&
    apk.versionCode===x.previous.versionCode && apk.sha256===x.previous.apkSha256,
    "历史 APK 的包名、证书、哈希或版本码不匹配。不要覆盖。");
}
export function checkFormalSigned(x, apk) {
  check(apk && apk.applicationId===x.applicationId && apk.cert===x.certificateSha256 &&
    apk.versionCode===x.next.versionCode && apk.versionName===x.next.versionName && apk.declaresNetwork===false,
    "待发布 APK 身份、证书、版本或离线权限不符合批准值。");
}
