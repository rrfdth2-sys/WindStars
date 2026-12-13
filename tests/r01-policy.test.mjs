import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RELEASE, checkRelease, checkOld, checkOwner, checkInput, readBadging, readSignedCert } from "../android/r01/policy.mjs";
const badging = ({ id = RELEASE.applicationId, code = 11, name = "0.4.0", tail = "" } = {}) =>
  ["package: name='" + id + "' versionCode='" + code + "' versionName='" + name + "'", "minSdkVersion:'26'", "targetSdkVersion:'35'", tail].join("\n");
const good = readBadging(badging());
// The historical file is an excerpt. Append the CLI field for the policy unit
// fixture, without treating the log as if it were a current APK verification.
const realHistoricalLog = readFileSync("checks/connected/b7/cert.txt", "utf8") + "\nNumber of signers: 1\n";
test("historical Build 6/7 have acceptable known identity, lower versions and signer", () => {
  const cert = readSignedCert(realHistoricalLog);
  for (const code of [6, 7]) checkOld(readBadging(badging({ code, name: "0.3.2" })), cert);
  checkOwner(cert);
});
test("an old preview, a different certificate, or same/newer version is refused", () => {
  assert.throws(() => checkOld(readBadging(badging({ id: RELEASE.applicationId + ".v040", code: 7 })), RELEASE.signer), /包名/);
  for (const code of [11, 12]) assert.throws(() => checkOld(readBadging(badging({ code })), RELEASE.signer), /版本码/);
  assert.throws(() => checkOld(readBadging(badging({ code: 7 })), "a".repeat(64)), /签名/);
  assert.throws(() => checkOwner("b".repeat(64)), /不匹配/);
});
test("the build target refuses changed package name/version/SDK or network capability", () => {
  checkRelease(good);
  assert.throws(() => checkRelease({ ...good, minSdk: 25 }), /离线权限/);
  assert.throws(() => checkRelease(readBadging(badging({ tail: "uses-permission: name='android.permission.INTERNET'" }))), /离线权限/);
  assert.throws(() => checkRelease(readBadging(badging({ name: "0.4.1" }))), /版本/);
});
test("multiple signer records, missing v2/v3, and different unsigned bytes fail closed", () => {
  assert.throws(() => readSignedCert(realHistoricalLog + "\nSigner #2 certificate SHA-256 digest: " + RELEASE.signer + "\n"), /一张/);
  assert.throws(() => readSignedCert(realHistoricalLog.replace("Number of signers: 1", "Number of signers: 2")), /一张/);
  assert.throws(() => readSignedCert(realHistoricalLog.replace("Scheme v2): true", "Scheme v2): false")), /v2/);
  assert.throws(() => readSignedCert(realHistoricalLog.replace("Scheme v3): true", "Scheme v3): false"), true), /v3/);
  checkInput(RELEASE.unsignedSha);
  assert.throws(() => checkInput("0".repeat(64)), /校验不符/);
});
