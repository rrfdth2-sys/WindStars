// Fixed matching camera evidence and measured B23 stock parity. Walk/swim
// progression is a separate real input replay (tests/s4-dive.mjs).
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {withBrowser,manual,ready} from "./browser.mjs";
const [cooked,out,mode]=process.argv.slice(2);
assert(cooked&&out&&["before","after"].includes(mode));
const districts=JSON.parse(readFileSync(cooked,"utf8")), cave=districts.find(d=>d.caveStudy?.regional);
assert(cave);
mkdirSync(out,{recursive:true});
const marker="echo-b23-test-normal-storage-sentinel";
const account=(x)=>createHash("sha256").update(x).digest("hex");
assert.equal(account(JSON.stringify(districts)),"928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080");
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,id,marker})=>{
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({
    districts,id,start:[-77.8,-27.59,-175,"L-2"],hour:10.5,weather:0}));
   localStorage.setItem("windstars.save.2",marker);
 },{districts,id:cave.id,marker});
 await page.goto("/?studio=2");await ready(page);
 const report=await page.evaluate(async marker=>{
   const {p,scene,phys,waters,world,game}=debug,V=p.constructor;
   const rock=scene.getObjectByName("network/rock"),sheet=scene.getObjectByName("s4/echo-court");
   if(!rock?.geometry||!sheet?.geometry)throw Error("B23 missing real region");
   const bytes=async g=>{
     const vertex=g.attributes.position.array,index=g.index.array;
     const encode=async a=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",a))].map(v=>v.toString(16).padStart(2,"0")).join("");
     return [vertex.length/3,index.length/3,await encode(vertex),await encode(index)];
   };
   const geom={rock:await bytes(rock.geometry),water:await bytes(sheet.geometry)};
   const colliderMatches=[];
   phys.world.forEachCollider(c=>{
     const g=rock.geometry,s=c.shape, pos=g.attributes.position.array,ix=g.index.array;
     if(s.vertices?.length===pos.length&&s.indices?.length===ix.length&&
       s.vertices.every((x,i)=>x===pos[i])&&s.indices.every((x,i)=>x===ix[i]))colliderMatches.push(s.type);
   });
   phys.world.updateSceneQueries();
   const q=v=>v===null?null:+v.toFixed(7), samples=[];
   for(const x of [-79.5,-77.5,-75.5,-73.5,-71.5,-69.5,-67.5])
    for(const z of [-176.84,-176.25,-175,-173.75,-173.16])
      for(const y of [-31.2,-29,-27.56,-26.05]){
       const at=new V(x,y,z),c=waters.sample(at,2),loc=world.locate(at,0),back=world.restore(loc);
       const ray=(d)=>q(phys.ray(at,new V(...d),8));
       samples.push({x,y,z,wet:c?[c.body.id,q(c.surfaceY),q(c.depth),q(c.bedY),q(c.current.x),q(c.current.y),q(c.current.z)]:null,
        located:[loc.layer,loc.region],restore:back?q(back.distanceTo(at)):null,
        rays:[ray([0,1,0]),ray([0,-1,0]),ray([0,0,1]),ray([0,0,-1])],
        clear:phys.clearForFish(at)});
      }
   const plants=scene.getObjectByName("s4/kelp/east-colony")?.userData.echoFringe??[];
   const roots=plants.map(a=>{
     const [x,y,z]=a.at,c=waters.sample(new V(x,y+.14,z));
     return {at:a.at,water:c?.body.id,bedDistance:c?y-c.bedY:null,fromCenter:Math.abs(z+175),height:a.height};
   });
   // Match fixed deterministic state across both builds, not the active save.
   for(const id of ["adaptive","flow"])document.getElementById(id).checked=false;
   document.getElementById("adaptive").dispatchEvent(new Event("change"));
   const quality=document.getElementById("quality");quality.selectedIndex=2;quality.dispatchEvent(new Event("change"));
   return {geometry:geom,colliderMatches,samples,
    finish:rock.userData.echoFinish??null,roots,unmodifiedStorage:localStorage.getItem("windstars.save.2")===marker};
 },marker);
 assert.equal(report.unmodifiedStorage,true);
 assert.equal(report.colliderMatches.length,1);
 assert(report.samples.some(p=>p.wet?.[0]==="echo-run"));
 if(mode==="after"){
   assert(report.finish?.triangles>25&&report.finish.surfaceY===-27);
   assert(report.roots.length>=4&&report.roots.length<=8);
   assert(report.roots.every(r=>r.water==="echo-run"&&Math.abs(r.bedDistance)<.13&&r.fromCenter>1.4&&r.height<=.7));
 }else{
   assert.equal(report.finish,null);assert.equal(report.roots.length,0);
 }
 const old=mode==="after"?JSON.parse(readFileSync(join(out,"before.json"),"utf8")):null;
 if(old)for(const key of ["geometry","colliderMatches","samples"])assert.deepEqual(report[key],old[key],key+" B23 equality");
 let oldYaw=0,oldPitch=.115;
 const views=[
  ["above",[-79,-25.95,-175],[-69,-26.89,-175.8]],
  ["submerged",[-78.8,-30.37,-175],[-71,-30.12,-176.44]],
 ];
 const frames=[];
 for(const [name,cam,target] of views){
  const ns=await page.evaluate(({cam,target})=>{
    const {game,simulate,camera}=debug;
    game.warp(-78.4,-27.59,-175,0);
    for(let i=0;i<6;i++)simulate(1/60);
    camera.position.set(...cam);
    document.getElementById("photo").click();
    return {yaw:Math.atan2(target[0]-cam[0],cam[2]-target[2]),
      pitch:Math.atan2(cam[1]-target[1],Math.hypot(target[0]-cam[0],cam[2]-target[2]))};
  },{cam,target});
  const dx=(ns.yaw-oldYaw)/.005,dy=(ns.pitch-oldPitch)/.004,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/167));
  for(let i=0;i<n;i++){
   await page.mouse.move(560,282);await page.mouse.down({button:"right"});
   await page.mouse.move(560+dx/n,282+dy/n);await page.mouse.up({button:"right"});
  }
  oldYaw=ns.yaw;oldPitch=ns.pitch;
  const shot=await page.evaluate((i)=>{
    const {camera,renderer,waters}=debug;
    tick(1e7+i*100);renderer.getContext().finish();
    const src=renderer.domElement.toDataURL("image/png");
    const sight={camera:camera.position.toArray(),look:camera.quaternion.toArray(),which:waters.sample(camera.position,2)?.body.id??null};
    document.getElementById("back").click();
    return {src,sight};
  },frames.length);
  const data=Buffer.from(shot.src.split(",")[1],"base64");
  assert(data.length>40000);
  const frame={name,...shot.sight,sha256:account(data)};
  assert.deepEqual(frame.camera,cam);
  assert.equal(frame.which,name==="above"?null:"echo-run");
  if(old){
   const a=old.frames.find(f=>f.name===name);
   assert.deepEqual([frame.camera,frame.look,frame.which],[a.camera,a.look,a.which]);
   assert.notEqual(frame.sha256,a.sha256);
  }
  frames.push(frame);writeFileSync(join(out,mode+"-"+name+".png"),data);
 }
 writeFileSync(join(out,mode+".json"),JSON.stringify({stockDistrictsSHA256:account(JSON.stringify(districts)),...report,frames},null,2)+"\n");
 console.log(JSON.stringify({mode,samples:report.samples.length,finish:report.finish,roots:report.roots.length,frames,parity:!!old}));
},{viewport:{width:1216,height:684},deviceScaleFactor:1,isMobile:false,hasTouch:false});
