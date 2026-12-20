import { manual, ready, withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const out=process.env.SHOTS||"v03-shots/ambient";
mkdirSync(out,{recursive:true});
const result=await withBrowser(async page=>{
  await manual(page);
  await page.addInitScript(()=> {
    let seed=7901;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    sessionStorage.clear();
    localStorage.setItem("windstars.save.2",JSON.stringify({
      worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow"],
      stars:[],quests:[],visits:[],items:[],enabled:[],position:null,
      clock:{hour:23.42,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:false},
      prefs:{quality:0,adaptive:false,volume:0,fps:0,shake:false,blur:false,flash:false}
    }));
  });
  await page.goto("/");await ready(page);
  await page.evaluate(()=> {
    const {game,renderer,camera,scene}=debug;
    document.getElementById("flow").checked=false;
    document.getElementById("adaptive").checked=false;
    window.frameTime=performance.now();
    game.warp(25,26,9,0);game.fly=true;game.wing=1;
    const render=renderer.render.bind(renderer);
    window.fixedSkyCamera=true;
    renderer.render=(sc,cam)=>{
      if(sc===scene && cam===camera && window.fixedSkyCamera){
        camera.position.set(25,27,15);
        camera.lookAt(25,26,-4);
      }
      render(sc,cam);
    };
  });
  let stats=[];
  for(let i=0;i<4;i++){
    const row=await page.evaluate(()=>{
      const {camera,scene,renderer}=debug;
      tick((window.frameTime+=100));
      const petal=scene.getObjectByName("ambient-petals")||
        scene.children.find(x=>x.isInstancedMesh && x.count===115 && x.geometry.type==="SphereGeometry");
      const mote=scene.getObjectByName("ambient-motes")||
        scene.children.find(x=>x.isPoints && x.material.size===.156);
      const matrix=camera.matrix.clone(), p=camera.position.clone();
      const projected=(o, count, isPetal)=>{
        const points=[];
        for(let j=0;j<count;j++){
          if(isPetal){o.getMatrixAt(j,matrix);p.setFromMatrixPosition(matrix);}
          else p.fromBufferAttribute(o.geometry.attributes.position,j);
          p.project(camera);
          if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1)points.push([+p.x.toFixed(4),+p.y.toFixed(4)]);
        }
        return points;
      };
      return {mode:petal.name||"B23",label:document.getElementById("name").textContent,
        hour:document.getElementById("hour").textContent,
        petals:petal.count,motes:Math.min(mote.geometry.drawRange.count,mote.geometry.attributes.position.count),
        petalProjected:projected(petal,petal.count,true),
        moteProjected:projected(mote,Math.min(mote.geometry.drawRange.count,mote.geometry.attributes.position.count),false),
        drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
        webgl:!renderer.getContext().isContextLost()};
    });
    assert.equal(row.label,"浮空遗迹");
    assert.equal(row.hour,"23:25");
    assert.ok(row.webgl);
    stats.push(row);
    if(i===1)await page.screenshot({path:out+"/sky-night.png"});
  }
  const gates=await page.evaluate(()=>{
    const petal=debug.scene.getObjectByName("ambient-petals"),mote=debug.scene.getObjectByName("ambient-motes");
    if(!petal)return null;
    const w=document.getElementById("weather");
    w.selectedIndex=2;tick((window.frameTime+=16));
    const rain=(!petal.visible&&!mote.visible);
    w.selectedIndex=0;tick((window.frameTime+=16));
    const clear=petal.visible&&mote.visible;
    window.fixedSkyCamera=false;debug.game.warp(-113,-9.65,-90,0);
    tick((window.frameTime+=16));
    return {rain,clear,underground:!petal.visible&&!mote.visible};
  });
  if(gates){
    assert.deepEqual(gates,{rain:true,clear:true,underground:true});
    assert(stats.some(r=>r.petalProjected.length>=3&&r.moteProjected.length>=3),"keep visible natural accents, not empty space");
    assert(stats.every(r=>r.petals<115&&r.motes<400),"do not increase the outdoor particle budget");
    assert.notDeepEqual(stats[0].petalProjected,stats[3].petalProjected);
  }
  return {stats,gates,android:"NOT RUN"};
},{viewport:{width:1024,height:463},deviceScaleFactor:1});
writeFileSync(out+"/receipt.json",JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify(result.stats.map(({mode,petalProjected,moteProjected,petals,motes,drawCalls,triangles})=>({mode,petals,motes,visiblePetals:petalProjected.length,visibleMotes:moteProjected.length,drawCalls,triangles}))));
