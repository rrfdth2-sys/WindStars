// Keep the original timed assertion. Defer reporting its failure until BOTH
// final synthetic-save checks finish. Never fold a later landing into this gate.
import fs from "node:fs";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const driver=fs.readFileSync("tests/p0-ray-web.mjs","utf8");
assert.equal(createHash("sha256").update(driver).digest("hex"),"6cb8c8b8526216fccdc7968de3b24a7e85f302f94bb70395294b7ed644a706cd");
const gate="assert(final.grounded&&!final.occupied&&!final.authorized);";
const source=driver.replace('const summary=route.slice','let summary=route.slice').replace('const routeProbe=async',
  'const gate='+JSON.stringify(gate)+';\nassert.equal(summary.split(gate).length,2);\n'+
  'summary=summary.replace(gate, "try{"+gate+"row.releaseGate=\\"PASS\\"}catch{row.releaseGate=\\"HOLD\\"}");\nconst routeProbe=async')
  .replace('}finally{','  for(const c of result.cases)assert.equal(c.releaseGate,"PASS",c.mode+" original release gate");\n}finally{');
assert(!source.includes("finally{await page.keyboard.up"));
assert.equal(source.split("original release gate").length,2);
const file="checks/p0/work/21-pair-driver.mjs";
fs.writeFileSync(file,source,{flag:"wx"});
const x=spawnSync(process.execPath,[file,"compare","d19","local"],{stdio:"inherit",windowsHide:true});
process.exitCode=x.status??1;
