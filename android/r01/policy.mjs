// R01 app upgrade policy. The Android signer is never distributed with this file.
export const RELEASE = Object.freeze({
  applicationId: "art.windstars.realm",
  versionCode: 11,
  versionName: "0.4.0",
  minSdk: 26,
  targetSdk: 35,
  signer: "36c3ec34b38cf914c2e72d6e225f891f07bd79417240436cfcc165fd0b356b51",
  unsignedSha: "22d387866666f1c057064beb9881c5b86ce0c848dec59cfad87b12ffd00ec61d",
  unsignedName: "WindStars-0.4.0-B11-aligned-unsigned.apk",
  upgradeName: "WindStars-0.4.0-B11-Original-Upgrade.apk",
  g6: "455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c",
});
function check(condition, message) {
  if (!condition) throw new Error(message);
}
export function readBadging(dump) {
  const rows = Array.from(
    dump.matchAll(/^package: name='([a-z][a-z0-9_.]+)' versionCode='(\d{1,10})' versionName='([a-zA-Z0-9_.+-]{1,32})'(?: [^\r\n]+)?\r?$/gm),
  );
  check(rows.length === 1, "APK 包信息缺失或不唯一。");
  const [, applicationId, code, versionName] = rows[0];
  const versionCode = Number(code);
  check(Number.isSafeInteger(versionCode) && versionCode >= 1, "Android 版本码无效。");
  const minSdk = Number(/^minSdkVersion:'(\d+)'\r?$/m.exec(dump)?.[1] ?? /^sdkVersion:'(\d+)'\r?$/m.exec(dump)?.[1]);
  const targetSdk = Number(/^targetSdkVersion:'(\d+)'\r?$/m.exec(dump)?.[1]);
  const declaresNetwork = /^uses-permission(?:-sdk-\d+)?:[^\r\n]+name='android\.permission\.INTERNET'/m.test(dump);
  return { applicationId, versionName, versionCode, minSdk, targetSdk, declaresNetwork };
}
export function readSignedCert(dump, requireV3 = false) {
  const certs = Array.from(dump.matchAll(/^Signer #\d+ certificate SHA-256 digest: ([0-9a-f]{64})[ \t]*\r?$/gim));
  check(certs.length === 1 && /^Number of signers: 1\r?$/m.test(dump), "必须恰好有一张有效签名者证书。");
  check(/^Verified using v2 scheme \(APK Signature Scheme v2\): true\r?$/m.test(dump), "APK 未验证为 v2 签名。");
  if (requireV3)
    check(/^Verified using v3 scheme \(APK Signature Scheme v3\): true\r?$/m.test(dump), "新版 APK 未验证为 v3 签名。");
  return certs[0][1].toLowerCase();
}
export function checkRelease(meta) {
  check(meta.applicationId === RELEASE.applicationId &&
    meta.versionCode === RELEASE.versionCode &&
    meta.versionName === RELEASE.versionName &&
    meta.minSdk === RELEASE.minSdk &&
    meta.targetSdk === RELEASE.targetSdk &&
    !meta.declaresNetwork, "候选包的身份、版本、SDK 或离线权限不符合交付记录。");
}
export function checkOld(meta, cert) {
  check(meta.applicationId === RELEASE.applicationId, "旧 APK 不是原应用包名，不能原位升级。");
  check(meta.versionCode < RELEASE.versionCode, "旧版本码不低于本升级包，拒绝重装或降级。");
  check(cert === RELEASE.signer, "旧 APK 的签名不是已核验的原版证书。停止，不要卸载旧应用。");
}
export function checkOwner(cert) {
  check(cert === RELEASE.signer, "本机证书不匹配原应用。未签发任何升级包。");
}
export function checkInput(sha) {
  check(sha === RELEASE.unsignedSha, "未签名输入校验不符；请重新取得同一 R01 工具包。");
}

