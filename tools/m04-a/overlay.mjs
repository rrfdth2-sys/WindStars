// Build-time integration. No query/URL, pack, save, environment field or editor action at runtime.
import {readFileSync as read} from "node:fs";
import {dirname,join,resolve} from "node:path";
import assert from "node:assert/strict";
import {pins,hash,json,digest,buildEnv} from "./pins.mjs";
export function habitatPlugin(env){
  const mode=env.WS_M04_A_MODE,file=env.WS_M04_A_PLAN;
  if(!mode&&!file)return [];
  assert((mode==="on"||mode==="compare")&&file&&env.WS_M02_UNIFIED==="1"&&!env.WS_ANDROID_RAIL_PREVIEW&&
    !env.WS_ANDROID_RAIL_PREVIEW_MINI&&!env.WS_M03_RIVER_LOOKOUT_RECEIPT,"Private R8 Web only");
  for(const [key,v] of Object.entries(buildEnv))assert.equal(env[key],v,key);
  assert.equal(env.WS_M02_DISTRICT_SHA256,pins.field);assert.equal(env.WS_U01_FLORA_SHA256,pins.surface);
  const data=json(file),receipt=json(join(dirname(file),"native.json"));
  assert(receipt.lane==="M04-A"&&receipt.layer==="L0"&&receipt.world==="windstars"&&receipt.status==="PASS_NATIVE_R8");
  assert.equal(receipt.build.sha256,pins.r8);
  assert.equal(receipt.planSHA256,digest(data),"Only a reviewed plan may be installed");
  assert.equal(receipt.route.sameAsOriginal,true);
  for(const key of ["src/cartography/m04-a-surface.ts","studio/forge/m04-a-habitat.ts","src/land.ts",
     "src/world/plots.json","src/world/scenery.ts","src/world/bloom.ts","src/physics.ts","src/render.ts",
     "src/resources/registry.ts","src/cartography/layout.ts","src/resources/e09-data.json","src/resources/e10b-approved.json","studio/forge/scatter.ts"])
    assert.equal(hash(read(key)),receipt.source[key],"Source drift "+key);
  const once=(src,needle,insertion)=>{
    assert.equal(src.split(needle).length,2,"Host drift");
    return src.replace(needle,()=>needle+"\n  "+insertion);
  };
  const paint="const rockQuality=paintWorld(scene, assets.paint, assets.scenery.scene, quality);";
  const tick="lod(camera, quality, underground);";
  let used=false;
  return [{
    enforce:"pre",name:"m04-a-surface-only",
    transform(code,id){
      if(id!==resolve("src/main.ts"))return null;
      assert.equal(hash(code),"173f581c41e59ff63540a9fa376f3b7df232fb09056382a9ff31cb9a9f8fc835");
      used=true;
      let src='import {mountHabitat} from "./cartography/m04-a-surface";\n'+code;
      src=once(src,paint,"const meadow04=mountHabitat(scene, assets.scenery.scene, "+JSON.stringify(data)+");");
      src=once(src,tick,"meadow04.update(camera, quality, underground);");
      if(mode==="compare"){
        const marker="const details: { node: T.Object3D; pos: T.Vector3; range: number }[] = [];";
        src='import {frameProbe} from "./cartography/m04-a-probe";\n'+src;
        src=once(src,marker,"const witness04=frameProbe(canvas,camera,renderer,meadow04,"+JSON.stringify(receipt.planSHA256)+");");
        src=once(src,"let dt = clamp((now - last) / 1000, 0, 0.1);","if(witness04.holdStill())dt=0;");
        src=once(src,"follow(dt);","witness04.place();");
        src=once(src,"frameMeter!.end(now);","witness04.afterPasses(ms,t,hour,quality,resolution);");
      }
      return src;
    },
    generateBundle(){assert(used,"No Web entry for M04-A");}
  }];
}
