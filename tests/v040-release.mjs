import assert from "node:assert/strict";
import { cpSync, readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { verifyDelivery } from "../tools/verify-delivery.mjs";
const folder = process.argv[2];
if (!folder) throw Error("Provide the verified core delivery");
const rc = await verifyDelivery(folder);
console.log("PASS release input", JSON.stringify(rc));
const test = mkdtempSync(join(tmpdir(), "windstars-rc-"));
cpSync(folder, test, { recursive: true });
const receipt = join(test, "delivery.json");
const data = JSON.parse(readFileSync(receipt));
for (const [reason, mutate] of Object.entries({
  "wrong ABI": (d) => (d.contentABI = "0.4.0"),
  "different runtime": (d) => (d.engine = "0".repeat(64)),
  "incomplete test coverage": (d) => (d.tests = []),
  "edited hash manifest": (d) => delete d.compiled.tree["sw.js"],
})) {
  const next = structuredClone(data);
  mutate(next);
  writeFileSync(receipt, JSON.stringify(next));
  await assert.rejects(() => verifyDelivery(test));
  console.log("PASS packaging refuses", reason);
}
writeFileSync(receipt, JSON.stringify(data));
writeFileSync(join(test, "web", "studio.html"), "development");
await assert.rejects(() => verifyDelivery(test), /开发资源/);
console.log("PASS unlisted editor blocked");
