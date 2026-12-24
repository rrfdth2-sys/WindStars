// Compose two independently checked transforms against the same unmodified R8 entry.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {habitatPlugin} from "./m04-a/overlay.mjs";
import {dryMinePlugins} from "./m04b-plugin.mjs";
import {hash,json,digest} from "./m04-a/pins.mjs";

export function pairedPlugins(env){
  const mode=env.WS_M04_AB_MODE;
  if(!mode){
    assert(!(env.WS_M04_A_MODE&&env.WS_M04_B),"Use the explicit ab candidate for both lanes");
    return [...habitatPlugin(env),...dryMinePlugins(env.WS_M02_DISTRICTS)];
  }
  assert.equal(mode,"ab");
  assert.equal(env.WS_M04_A_MODE,"on");
  assert.equal(env.WS_M04_B,"paired");
  assert(!env.WS_M04_B_CAPTURE);
  const manifest=json("checks/m04-ab/manifest.json");
  for(const [key,expected] of Object.entries({...manifest.host,...manifest.modules}))
    assert.equal(hash(readFileSync(key)),expected,"Drift "+key);
  const [surface]=habitatPlugin(env),[mine]=dryMinePlugins(env.WS_M02_DISTRICTS);
  const hook="  const rockQuality=paintWorld(scene, assets.paint, assets.scenery.scene, quality);";
  const header='import {mountRelief as mountM04B} from "./cartography/m04b-lamina.local";\n';
  return [{
    enforce:"pre",name:"m04-ab-private",apply:"build",
    async transform(source,id){
      if(id!==resolve("src/main.ts"))return null;
      const a=surface.transform(source,id),b=await mine.transform(source,id);
      const start=b.indexOf(hook)+hook.length;
      const line=b.slice(start,b.indexOf("\n",start+1));
      const prefix="\n  const m04b = mountM04B(scene,";
      assert(line.startsWith(prefix)&&line.endsWith(");"));
      const sites=JSON.parse(line.slice(prefix.length,-2));
      assert.equal(digest(sites),manifest.sitesSHA256,"Forge plan drift");
      assert.equal(b,header+source.replace(hook,()=>hook+line),"Unexpected mine transform");
      assert.equal(a.split(hook).length,2);
      return header+a.replace(hook,()=>hook+line);
    },
    buildEnd(err){mine.buildEnd(err)},
    generateBundle(){surface.generateBundle()}
  }];
}
