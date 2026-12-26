// Compose two independently checked transforms against the same unmodified R8 entry.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {habitatPlugin} from "./m04-a/overlay.mjs";
import {dryMinePlugins} from "./m04b-plugin.mjs";
import {hash,json,digest} from "./m04-a/pins.mjs";

export function pairedPlugins(env){
  const mode=env.WS_M04_AB_MODE;
  const d=env.WS_M04_D==="1",tour=env.WS_M04_TOUR==="1";
  assert([undefined,"0","1"].includes(env.WS_M04_TOUR)&&(!tour||d),"Tour requires the full A+B+D preview");
  assert([undefined,"0","1"].includes(env.WS_M04_D)&&[undefined,"0","1"].includes(env.WS_M04_D_RIDGE));
  assert(d===(env.WS_M04_D_RIDGE==="1")&&(!d||mode==="ab"),"D requires both flags in the combined preview");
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
      const combined=header+a.replace(hook,()=>hook+line);
      return d?attachRidge(combined,tour):combined;
    },
    buildEnd(err){mine.buildEnd(err)},
    generateBundle(){surface.generateBundle()}
  }];
}

// D@683f1c6. One mountRidge owns both trails. No standalone builder or measurement hook.
function attachRidge(source,tour){
  assert(!source.includes("m04d.")&&!source.includes("mountRidge("));
  const after=(marker,snippet)=>{
    assert.equal(source.split(marker).length,2,"D hook drift "+marker);
    source=source.replace(marker,()=>marker+"\n"+snippet);
  };
  after("  const route = pilgrimage(world, book.data, p);",
    '  const m04d = (await import("./preview/m04-d/ridge")).mountRidge('+
    '{scene,collection:assets.scenery.scene,height,world,toast,\n'+
    '    clearance:(o,d,l)=>lod.clearance(o,d,phys.ray(o,d,l))},{"visual":true,"discovery":true},canvas.dataset);');
  after("    world.tick(p);",
    "    m04d.step(p, !transported && !rail?.busy() && phys.grounded && !game.air && !game.climb && !game.glide && !game.fly && !game.swim);");
  after("    lod(camera, quality, underground);",
    "    m04d.draw(camera,quality,underground,!paused&&!lens&&!rail?.busy(),dt);");
  if(tour){
    source='import {makeTour as makeM04Tour} from "./preview/m04-tour/guide";\n'+source;
    after('{"visual":true,"discovery":true},canvas.dataset);',
      '  const m04tour=makeM04Tour(()=>world.layer(p),canvas.dataset,{\n'+
      '    ridge:()=>m04d.visit?.snapshot().phase??"idle",star:()=>!!m04d.base.session?.snapshot().collected.length},toast);');
    after('    m04d.step(p, !transported && !rail?.busy() && phys.grounded && !game.air && !game.climb && !game.glide && !game.fly && !game.swim);',
      '    if(m04tour.active())m04tour.step(p,!transported&&!rail?.busy()&&phys.grounded&&!game.air&&!game.climb&&!game.glide&&!game.fly&&!game.swim,yaw,!!rail?.busy());');
    // The map can skip rendering entirely. Discard partial views across pauses.
    after('    dialog.classList.add("atlas-dialog");','    m04tour.pause();');
    after('  document.addEventListener("visibilitychange", () => {','    m04tour.pause();');
    after('    renderer.render(scene, camera);',
      '    if(m04tour.active())m04tour.observe(camera,dt,!paused&&!lens&&!rail?.busy()&&!document.hidden);');
    // The original clear, walk and tracking controls also dismiss our guide.
    after('        control("wayClear","清除导航",()=>{','          m04tour.clear();');
    after('          wayfinding.select(goal);','          m04tour.clear();');
    after('          follow:item=>{','            m04tour.clear();');
    assert.equal(source.split('}).disabled=!wayfinding.target;').length,2);
    source=source.replace('}).disabled=!wayfinding.target;','}).disabled=!wayfinding.target&&!m04tour.active();');
    after('        },id=>showMap("index",layer,id));',
      '        if(layer===current&&!rail?.busy())m04tour.menu(el("wayList"),p,()=>{stopTracking();wayfinding.select();dialog.close()});');
    after('      if(target&&!wet)routeHud.textContent=target;',
      '      if(!target&&!wet&&!lens&&!wayfinding.target&&m04tour.active()){\n'+
      '        const hint=m04tour.hint(p,yaw);if(hint)routeHud.textContent=hint;\n      }');
  }
  return source;
}
