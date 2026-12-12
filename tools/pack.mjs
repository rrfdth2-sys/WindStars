import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const payload = JSON.parse(readFileSync(process.argv[2], "utf8"));
const sha256 = createHash("sha256")
  .update(JSON.stringify(payload))
  .digest("hex");
writeFileSync(
  process.argv[3],
  JSON.stringify({ payload, sha256 }, null, 2) + "\n",
);
