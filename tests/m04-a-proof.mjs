import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {withHost} from "../tools/m04-a/native-host.mjs";
import {prototype} from "../tools/m04-a/plan.mjs";
import {certify} from "../tools/m04-a/audit.mjs";
const [rec,rail,baseline,out]=process.argv.slice(2);
assert(rec&&rail&&baseline&&out,"RECOVERY M02_ATLAS_DATA BEFORE_ROOT NEW_DIR");
mkdirSync(out,{mode:0o700});
await withHost(rec,rail,async base=>{
  const record=await certify(base,await prototype(base),baseline,out);
  console.log(record.status,record.planSHA256,record.stamps.map(t=>t.staticAABB));
});
