import assert from "node:assert/strict";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {withBrowser,manual,ready} from "./browser.mjs";
const [cook,out]=process.argv.slice(2);
assert(cook&&out,"node tests/crystal-spring-watercourse.mjs <B23 cooked districts.json> <fresh-output>");
mkdirSync(out,{recursive:false});
const districts=JSON.parse(readFileSync(cook,"utf8"));
const d=districts.find(x=>x.caveStudy?.galleryFall);
assert(d);
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,id})=>{
  localStorage.setItem("windstars.save.2","retained-old-crystal-spring");
  sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id,districts,start:[-145.3,-9.7,-86,"L-1"],hour:10.5,weather:0}));
 },{districts,id:d.id});
 await page.goto("/?studio=2");await ready(page);
 const data=await page.evaluate(()=>{
  const {scene,phys,p,renderer,camera,waters,world}=debug;
  const candidate=scene.getObjectByName("s4/crystal-spring-watercourse");
  const stock=scene.getObjectByName("s4/crystal-spring-stock");
  if(!candidate||!stock||stock.visible)throw Error("Native roof/water guard not met: stock must remain fallback");
  const {lip,impact,roof,basinY,basinDepth}=candidate.userData.survey;
  const V=(x,y,z)=>p.clone().set(x,y,z);
  const bbox=candidate.parent.position;
  const worldSource=[bbox.x+lip[0],lip[1],lip[2]],worldImpact=[bbox.x+impact[0],impact[1],impact[2]];
  const sample=()=>{
    const water=[worldImpact,[worldImpact[0],basinY-.06,worldImpact[2]-1],[-149.3,-9.76,-91]].map(([x,y,z])=>{
      const a=waters.sample({x,y,z},3);
      return a&&{body:a.body.id,level:a.surfaceY,depth:a.depth};
    });
    const floors=[[-147,-91],[-145.3,-86],[-150,-85],[-149,-96]].map(([x,z])=>phys.ray(V(x,-8.85,z),V(0,-1,0),2));
    const roofs=[-.51,0,.51].map(u=>-7.3+phys.ray(V(worldSource[0]+u,-7.3,worldSource[2]),V(0,1,0),13));
    return {water,floors,roofs,colliders:phys.world.colliders.len(),standing:phys.canStand(p),
      marker:localStorage.getItem("windstars.save.2"),save:world.restore(world.locate(p,.618))?.toArray()};
  };
  candidate.visible=false;stock.visible=true;const before=sample();
  candidate.visible=true;stock.visible=false;const after=sample();
  window.crystalCamera=(key,revised)=>{
    const views={
      eye:[[-151.4,-7.66,-89.8],[-149.16,-4.42,-82.0]],
      source:[[-151.8,-5.65,-86.4],worldSource],
      landing:[[-151.45,-7.73,-88.0],worldImpact],
    };
    let [a,b]=views[key];
    if(key==="landing"){
      const options=[a,[-150.9,-7.8,-87.7],[-152.3,-7.85,-87.1],[-151.4,-7.66,-89.8],[-149.74,-7.75,-87.6]];
      const visible=options.find(eye=>{
        const from=V(...eye),dst=V(...b).add(V(0,.16,0)),distance=from.distanceTo(dst);
        return phys.ray(from,dst.sub(from).normalize(),distance+.8)>=distance-.08;
      });
      if(!visible)throw Error("No unobstructed real landing camera from surveyed candidates");
      a=visible;b=[b[0],b[1]+.16,b[2]];
    }
    camera.position.set(...a);camera.lookAt(...b);camera.updateMatrixWorld(true);
    candidate.visible=revised;stock.visible=!revised;
    renderer.render(scene,camera);renderer.getContext().finish();
    const direction=V(...b).sub(camera.position).normalize();
    return {eye:a,target:b,distance:camera.position.distanceTo(V(...b)),occlusionRay:phys.ray(camera.position,direction,22)};
  };
  return {worldSource,worldImpact,roof,basinY,basinDepth,before,after,triangles:candidate.children.map(m=>m.geometry.index.count/3)};
 });
 assert.deepEqual(data.before,data.after);
 assert.equal(data.after.marker,"retained-old-crystal-spring");
 assert.equal(data.after.standing,true);
 assert(data.roof.every((h,i)=>Math.abs(h-data.after.roofs[i])<.006));
 assert(data.after.water.slice(0,2).every(w=>w?.body==="crystal-creek"));
 assert.deepEqual(data.triangles,[156,10,8]);
 const cameras=[];
 for(const key of ["eye","source","landing"])for(const revised of [false,true]){
   const a=await page.evaluate(([k,r])=>window.crystalCamera(k,r),[key,revised]);
   if(key==="landing")assert(a.occlusionRay>=a.distance-.08,"landing camera physically occluded");
   await page.screenshot({path:join(out,(revised?"after-":"before-")+key+".png")});
   cameras.push({key,revised,...a});
 }
 writeFileSync(join(out,"crystal-spring.json"),JSON.stringify({data,cameras},null,2));
 console.log("PASS original roof contact, creek water, bridge/neighbor floors and synthetic save unchanged; art review independent");
},{viewport:{width:1012,height:582},deviceScaleFactor:1,isMobile:false,hasTouch:false});
