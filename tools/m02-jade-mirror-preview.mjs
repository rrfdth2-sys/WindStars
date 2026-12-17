// Node 24 / matching WindStars field snapshot and approved first-loop weld only.
// Usage: node tools/m02-jade-mirror-preview.mjs FIELD_DIR RETURN_CLOSED_JSON NEW_OUTPUT_DIR
import {readFileSync,existsSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const [root,source,out]=process.argv.slice(2);
assert(root&&source&&out&&!existsSync(out)&&!existsSync(out+".intertie.json"));
const hash=p=>createHash("sha256").update(readFileSync(p)).digest("hex");
const plan="studio/examples/m02/jade-mirror-intertie.candidate.json";
assert.equal(hash(plan),"544056fb0767adc753d92d34fe915a85215e173e0de1b62a01eb1ec010d94322");
const sources=JSON.parse(readFileSync(plan)).sources;
assert.equal(hash(source),sources.ring);assert.equal(hash(resolve(root,"districts.json")),sources.field);
assert(!Object.keys(process.env).some(k=>/^(?:VITE_)?WS_(U01|M02)_/.test(k)),"No mixed candidate flags");
Object.assign(process.env,{
 WS_M02_DUAL:"1",WS_M02_THROUGH:"1",WS_U01_JOINT:"1",WS_U01_G:"1",WS_U01_REGIONAL:"1",
 WS_U01_NORTH:"1",WS_U01_SIGHT:"1",WS_U01_V2_COPY:"1",WS_U01_G_MANUAL_LIFT:"1",WS_U01_G_S43:"1",
 WS_U01_RETURN_MOUTH_PILOT:"lap",WS_U01_RETURN_COLD_DATA:resolve(source),VITE_WS_M02_JADE_MIRROR:"1"
});
process.argv=[process.argv[0],process.argv[1],root,out,"studio/examples/creekwind-dry-verges.json"];
await import("./m02-world-preview.mjs");
writeFileSync(out+".intertie.json",JSON.stringify({
 scope:"PRIVATE_INTERTIE_ONLY",plan:hash(plan),sources,
 slot:"windstars.u01-g-jade-mirror-copy-v2.",priorManifest:hash(out+".receipt.json"),
 routeGrant:false,android:"NOT RUN",webTouch:"NOT RUN"
},null,2)+"\n",{flag:"wx"});
