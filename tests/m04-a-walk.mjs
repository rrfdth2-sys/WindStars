import {withHost} from "../tools/m04-a/native-host.mjs";
import {walk} from "../tools/m04-a/walk.mjs";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const [root,atlas,out]=process.argv.slice(2);
assert(root&&atlas&&out);
await withHost(root,atlas,base=>{
  const result=walk(base);
  const record={lane:"M04-A",world:"windstars",build:base.build,layer:"L0",test:"unmodified R8",...result};
  writeFileSync(out,JSON.stringify(record,null,2)+"\n",{flag:"wx",mode:0o600});
  console.log({...record,passed:record.passed.length});
});
