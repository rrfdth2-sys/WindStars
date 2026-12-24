// Called by the existing "npm run forge -- surface-habitat ..." path.
// Only the verified base supplies coordinates, scene geometry and obstacles.
import assert from "node:assert/strict";
import {mkdirSync,existsSync,writeFileSync as write,statSync} from "node:fs";
import {join} from "node:path";
import {loadForge} from "../forge-loader.mjs";
import {digest,json} from "./pins.mjs";
import {withHost} from "./native-host.mjs";
import {certify} from "./audit.mjs";
import {measured} from "./plan.mjs";
import {sites} from "./sites.mjs";

export async function surfaceHabitat(args){
  assert(args.length===5,"surface-habitat RECOVERY ATLAS BEFORE RECIPE NEW_DIR");
  const [recovery,atlas,before,file,out]=args;
  assert(!existsSync(out),"Keep prior proof and plans intact");
  assert(statSync(file).size<4096,"Unexpected recipe size");
  // Validate with the real Forge loader before booting the R8 private world.
  const {validateMeadow}=await loadForge("/studio/forge/m04-a-habitat.ts");
  const recipe=validateMeadow(json(file));
  for(const opt of recipe.sites)assert(existsSync(join(before,opt.site+"-before.json")));
  assert(existsSync(join(before,"walk-before.json")));
  await withHost(recovery,atlas,async base=>{
    const {meadowHabitats}=await base.studio("m04-a-habitat");
    const surveys=recipe.sites.map(p=>measured(base,sites.find(s=>s.id===p.site)));
    const proof=meadowHabitats(recipe,surveys);
    assert.deepEqual(meadowHabitats(recipe,surveys),proof,"Must generate identically on the measured host");
    base.phys.stream(base.game.p);
    mkdirSync(out,{mode:0o700});
    const result=await certify(base,proof,before,out,true);
    const summary={
      status:result.status,world:result.world,lane:result.lane,layer:result.layer,build:result.build,
      entry:"forge surface-habitat",recipe,recipeSHA256:digest(recipe),planSHA256:result.planSHA256,
      repeats:2,terrain:result.grid.map(g=>g.grid.physicalSHA256),route:result.route.sha256,
      sourceDeltaBytes:result.sourceDeltaBytes,added:result.added,
      generated:result.stamps.map(t=>({id:t.id,roots:t.support.roots,roles:t.batches.map(b=>b.id),
        bounds:t.staticAABB,renderTile:t.renderTile,transformsSHA256:t.sha256,lod:t.lod,
        collision:t.collisionOwner,support:t.support})),
    };
    write(join(out,"forge.json"),JSON.stringify(summary,null,2)+"\n",{flag:"wx",mode:0o600});
    console.log("Forge M04-A",summary.recipeSHA256,summary.planSHA256,summary.added);
  });
}
