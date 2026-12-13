import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser,manual,ready } from "./browser.mjs";
const data=JSON.parse(readFileSync(process.argv[2]));
const d=data.find(d=>d.caveStudy?.galleryFall);
const served=[];
for(const enabled of [false,true]){
  const active=structuredClone(data);
  if(!enabled)delete active.find(x=>x.id===d.id).caveStudy.galleryFall;
  await withBrowser(async page=>{
    await manual(page);
    await page.addInitScript(({d,active})=>{
      sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id:d.id,districts:active,start:[-96,-26,-160.05,"L-2"],hour:10.5,weather:0}));
      localStorage.setItem("windstars.save.2","untouched-old-save-seep");
    },{d,active});
    await page.goto("/?studio=2");
    await ready(page);
    const rec=await page.evaluate(()=>{
      const {cascades,scene,world,phys,waters,p,camera,renderer,simulate}=debug;
      const original=scene.getObjectByName("s4/gallery/legacy-plane"),
        effect=scene.getObjectByName("s4/gallery-seep-review"),
        sky=scene.getObjectByName("s4/star-fall");
      const movie=[];
      const el=id=>document.getElementById(id);
      el("adaptive").checked=false;
      el("adaptive").dispatchEvent(new Event("change"));
      el("flow").checked=false;
      const nearest=world.locate(p,.618),save=world.restore(nearest);
      const marker=localStorage.getItem("windstars.save.2");
      const controls=[[-80.7,-25.9,-160],[-84,-27,-178],[-84,-30,-176],[-68,-30,-175],[26,-1,8.5]];
      const sample=controls.map(([x,y,z])=>waters.sample({x,y,z},2));
      const cols=phys.world.colliders.len();
      let t=1e5;
      for(let q=0;q<3;q++){
        el("quality").selectedIndex=q;
        el("quality").dispatchEvent(new Event("change"));
        for(let i=0;i<7;i++){tick(t);t+=18;}
        renderer.getContext().finish();
        const draws=[],times=[];
        for(let i=0;i<7;i++){
          const began=performance.now();
          tick(t);renderer.getContext().finish();
          times.push(performance.now()-began);
          const w=renderer.info.render;
          draws.push([w.calls,w.triangles,w.points]);
          t+=18;
        }
        const med=a=>a.sort((a,b)=>a-b)[a.length>>1];
        const eye=camera.position.clone(), copy={...cascades.gallery};
        cascades.update(camera,p,q,t/1000);
        camera.position.set(50,-3,17);
        cascades.update(camera,p,q,t/1000);
        const outside={...cascades.gallery};
        camera.position.copy(eye);
        cascades.update(camera,p,q,t/1000);
        movie.push({q,gallery:copy,outside,softwareWallMs:med(times),drawcalls:med(draws.map(x=>x[0])),
          sceneTriangles:med(draws.map(x=>x[1])),scenePoints:med(draws.map(x=>x[2])),size:[renderer.domElement.width,renderer.domElement.height]});
      }
      const flat=(obj)=>obj?.geometry.index?.count/3||0;
      const mesh=effect?.getObjectByName("s4/fall/braided"),far=effect?.getObjectByName("s4/fall/distance");
      const baseline=original?.geometry.index.count/3??null;
      return {
        movie,oldSheet:!!original,newFx:!!effect,skyName:sky.name,
        skyNear:flat(sky.getObjectByName("s4/fall/braided")),skyFar:flat(sky.getObjectByName("s4/fall/distance")),
        skyMist:sky.getObjectByName("s4/fall/spray").geometry.attributes.position.count,
        registered:waters.falls.map(x=>x.id),head:waters.plan.bodies.find(b=>b.id==="star-fall").points,
        sample,cols,stand:phys.canStand(p),save:save?.toArray(),marker,
        near:flat(mesh),far:flat(far),baseline,
      };
    });
    assert.equal(rec.newFx,enabled);
    assert.equal(rec.oldSheet,!enabled);
    assert(rec.stand && rec.marker==="untouched-old-save-seep");
    assert.deepEqual(rec.registered,["star-fall"],"No new physical water body");
    assert.equal(rec.sample[0],null,"Local visual splash must not create a real pool");
    if(enabled){
      assert(rec.far>0 && rec.far<=128 && rec.near>rec.far && rec.near<=600);
      assert(rec.movie.every(v=>v.gallery.visible&&!v.outside.visible&&v.outside.draws===0));
      assert.equal(rec.movie[0].gallery.particles,0);
      assert.equal(rec.movie[2].gallery.particles,24);
      assert(rec.movie.every(v=>v.gallery.draws<=3));
    }
    served.push(rec);
  },{viewport:{width:720,height:450},deviceScaleFactor:1,isMobile:false,hasTouch:false});
}
const [before,after]=served;
assert.deepEqual([before.skyName,before.skyNear,before.skyFar,before.skyMist,before.registered,before.head,before.sample,before.cols,before.save],
  [after.skyName,after.skyNear,after.skyFar,after.skyMist,after.registered,after.head,after.sample,after.cols,after.save]);
console.log("PASS shared S4 visual (H/M/L), old plane removed not doubled, nearby/out-of-layer culling, no new water/forces/collider",JSON.stringify(served));
