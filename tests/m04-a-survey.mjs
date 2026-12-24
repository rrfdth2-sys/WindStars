import assert from "node:assert/strict";
import {resolve,join} from "node:path";
import {writeFileSync as write} from "node:fs";
import {withHost} from "../tools/m04-a/native-host.mjs";
import {sceneStamp} from "../tools/m04-a/survey.mjs";
import {sites} from "../tools/m04-a/sites.mjs";
const [rec,rail,out]=process.argv.slice(2);assert(rec&&rail&&out,"RECOVERY M02_ATLAS_DATA NEW_OR_EMPTY_DIRECTORY");
await withHost(rec,rail,async base=>{
  for(const zone of sites){
    const result=sceneStamp(base,zone);
    write(join(resolve(out),zone.id+"-before.json"),JSON.stringify(result,null,2)+"\n",{flag:"wx",mode:0o600});
    console.log(zone.id,result.grid,result.rail,result.cameras,result.sceneCounts);
  }
});
