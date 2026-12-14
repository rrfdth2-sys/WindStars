import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {withBrowser,manual,ready} from "./browser.mjs";
const [file,dir,mode,check,fixtureSha]=process.argv.slice(2);
assert(file&&dir&&["stock","candidate"].includes(mode));
mkdirSync(dir,{recursive:true});
const districts=JSON.parse(readFileSync(file));
const sha=createHash("sha256").update(JSON.stringify(districts)).digest("hex");
assert.equal(sha,fixtureSha??"928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080");
const density=districts.flatMap(a=>a.caveStudy?.fittings??[]).find(f=>f.id==="loop-straight-east-98")??null;
const exercised=structuredClone(districts);
if(check==="density-base"){
 assert(density);
 for(const a of exercised)if(a.caveStudy?.fittings)a.caveStudy.fittings=a.caveStudy.fittings.filter(f=>f.id!==density.id);
}
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(d=>{
  sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts:d,id:"windstars-underground-review",
   start:[-116.9,-9.7,-90.75,"L-1"],hour:21.45,weather:0}));
  localStorage.setItem("windstars.save.2","original-miners-loop-slot-untouched");
 },exercised);
 await page.goto("/?studio=2");await ready(page);
 const data=await page.evaluate(async ({check,density})=>{
  const {phys,world,scene,p,camera,renderer}=debug,V=p.constructor;
  const {studies}=await import("/src/cartography/active.ts");
  const {offsetAt}=await import("/src/cartography/geology.ts");
  const {cellAt}=await import("/src/cartography/cells.ts");
  const frame=scene.getObjectByName("network/miners-loop-frames-shoring");
  if(check==="bearings-only")return {bearing:frame?.userData.bearing??[],held:frame?.userData.held??[],
   colliderCount:phys.world.colliders.len(),savedSlot:localStorage.getItem("windstars.save.2")};
  const auth=studies[0].caveStudy,ids=["west-brace","east-brace","crosscut-west","crosscut-east"];
  if(auth.fittings.some(f=>f.id==="loop-straight-west-108"))ids.push("loop-straight-west-108");
  if(auth.fittings.some(f=>f.id==="loop-straight-east-102"))ids.push("loop-straight-east-102");
  if(auth.fittings.some(f=>f.id==="loop-straight-cross-97"))ids.push("loop-straight-cross-97");
  if(density)ids.push(density.id);
  if(check==="density-survey"){
   const {tunnels}=await import("/src/cartography/layout.ts");
   const route=tunnels?.find(t=>t.id==="miners-loop");
   const T=await import("/node_modules/.vite/deps/three.js");
   const stock=["network/rock","network/geology"].map(n=>scene.getObjectByName(n));
   const probes=[];
   for(const [a,b] of [[[-122,-91],[-122,-113]],[[-122,-113],[-92,-113]],[[-92,-113],[-92,-91]]]){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
    for(let d=4;d<=length-4;d++){
     const x=a[0]+dx*d,z=a[1]+dz*d;
     const ray=(q,n,max=4)=>new T.Raycaster(q,n,.005,max).intersectObjects(stock,false)[0]?.distance??null;
     const q=(s,w,h)=>new V(x+dx*s-dz*w,-9.7+h,z+dz*s+dx*w);
     const width=[],roof=[],feet=[];
     for(const s of [-.32,0,.32]){
      const left=ray(q(s,0,.7),new V(dz,0,-dx)),right=ray(q(s,0,.7),new V(-dz,0,dx));
      width.push(left!==null&&right!==null?left+right:null);
      for(const w of [-2,-1,0,1,2]){
       const cap=ray(q(s,w,2.4),new V(0,1,0));
       roof.push(cap===null?null:cap+2.4);
      }
      for(const w of [-2.9,2.9])feet.push(ray(q(s,w,.5),new V(0,-1,0),.8));
     }
     const fitting=auth.fittings.find(f=>f.kind==="brace"&&Math.hypot(f.at[0]-x,f.at[1]-z)<2.25);
     const junction=tunnels.filter(t=>t.id!=="miners-loop"&&t.points[0][3]==="L-1").some(t=>
      t.points.slice(1).some((p,i)=>{const o=t.points[i],u=p[0]-o[0],v=p[2]-o[2],l=u*u+v*v;if(l===0)return false;
       const n=Math.max(0,Math.min(1,((x-o[0])*u+(z-o[2])*v)/l));return Math.hypot(x-o[0]-u*n,z-o[2]-v*n)<4.5;}));
     const range=roof.some(v=>v===null)?null:Math.max(...roof)-Math.min(...roof);
     probes.push({x,z,width:width.some(v=>v===null)?null:Math.min(...width),minRoof:roof.some(v=>v===null)?null:Math.min(...roof),
      roofRange:range,feet:feet.every(v=>v!==null&&Math.abs(v-.5)<.035),junction,nearExisting:fitting?.id??null,
      cell:cellAt(x,z)?.id??null});
    }
   }
   return {route:route?.points??null,probes};
  }
  if(check==="cheeks-only"){
   const T=await import("/node_modules/.vite/deps/three.js");
   const targets=["network/rock","network/geology"].map(n=>scene.getObjectByName(n));
   const output=[];
   for(const id of ids.slice(0,2)){
    const f=auth.fittings.find(q=>q.id===id),floor=cellAt(...f.at).floor(...f.at);
    for(const side of [-1,1])for(const h of [.14,.27,.34,.65,1.0,1.24,1.60,1.92,2.10,2.29,2.30,2.40,2.55])
     for(const s of [-.40,-.30,-.245,-.23,0,.23,.245,.30,.40]){
      const hpos=a=>{const [x,z]=offsetAt(f,s,side*a);return new V(x,floor+h,z);};
      const start=hpos(f.span/2-.14),dir=hpos(1).sub(hpos(0)).normalize();
      const q=new T.Raycaster(start,dir,.004,1.60).intersectObjects(targets,false)[0];
      output.push({id,side,h,s,d:q?.distance??null,y:q?.face?.normal.y??null,nd:q?.face?.normal.dot(dir)??null,dyn:phys.ray(start,dir,1.60)});
     }
   }
   return output;
  }
  const round=a=>a.map(v=>+v.toFixed(5));
  const poses=[],pathSamples=[],walking=[],cameras=[];
  for(const id of ids){
   const f=auth.fittings.find(f=>f.id===id)??density;
   const floor=cellAt(...f.at).floor(...f.at);
   for(const s of [-2,-1.5,-1,-.5,-.25,0,.25,.5,1,1.5,2])
    for(let a=-2.95;a<=2.95;a+=.15){
     const [x,z]=offsetAt(f,s,a),q=new V(x,floor,z);phys.stream(q);
     const old=world.locate(q,.2),restore=world.restore(old);
     poses.push([id,s,+a.toFixed(2),phys.canStand(q),old.layer,old.region,restore?round(restore.toArray()):null]);
    }
   for(const a of [-1.35,0,1.35])for(const dir of [1,-1]){
    const [x,z]=offsetAt(f,-2.6*dir,a),q=new V(x,floor+.025,z);
    const [xx,zz]=offsetAt(f,-1.6*dir,a),v=new V((xx-x)*2.22,-1,(zz-z)*2.22);
    phys.warp(q);let air=0,wall=0;
    for(let i=0;i<125;i++){
      v.y=-1;phys.move(q,v,1/60*i);
      if(!phys.grounded)air++;
      if(phys.wall)wall++;
    }
    const advanced=(q.x-x)*(xx-x)+(q.z-z)*(zz-z);
    const loc=world.locate(q,.2);const final=[id,a,dir,round(q.toArray()),loc.layer,loc.region];
    pathSamples.push(final);walking.push({id,a,dir,air,wall,advanced});
   }
   const [cx,cz]=offsetAt(f,-4.85,0),[lx,lz]=offsetAt(f,.10,0);
   cameras.push({id,pos:[cx,floor+1.85,cz],look:[lx,floor+2.57,lz]});
  }
  phys.warp(p.clone());
  const hash=async a=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength)))].map(x=>x.toString(16).padStart(2,"0")).join("");
  const meshes={}; 
  for(const name of ["network/rock","network/geology","network/prism-anchored-fittings"]){
   const o=scene.getObjectByName(name);
   if(o) meshes[name]=await Promise.all([o.geometry.attributes.position.array,o.geometry.index.array].map(hash));
  }
  const instances=[];
  if(frame){
   const v=frame.geometry.attributes.position.array,idx=frame.geometry.index.array;
   phys.world.forEachCollider(c=>{
    const pts=c.shape?.vertices, faces=c.shape?.indices;
    if(pts?.length===v.length&&faces?.length===idx.length&&pts.every((x,i)=>v[i]===x)&&faces.every((x,i)=>idx[i]===x))
      instances.push({faces:faces.length/3});
   });
  }
  window.loopFrameCamera=({pos,look})=>{
   // Paired diagnostic camera: frame native floor/toes and rock roof in
   // one image. Do not show actor HUD while its pose remains untouched.
   renderer.domElement.style.position="fixed";
   renderer.domElement.style.inset="0";
   renderer.domElement.style.zIndex="9999";
   camera.fov=70;camera.updateProjectionMatrix();
   camera.position.set(...pos);camera.lookAt(...look);camera.updateMatrixWorld();
   renderer.info.reset();renderer.render(scene,camera);
   return {draws:renderer.info.render.calls,triangles:renderer.info.render.triangles};
  };
  return {poses,pathSamples,walking,meshes,cameras,geometryInstalled:!!frame,
   bearing:frame?.userData.bearing??null,held:frame?.userData.held??[],exactColliderInstances:instances,old:localStorage.getItem("windstars.save.2"),
   lines:phys.carriers.filter(c=>c.line).map(c=>[c.line.id,c.line.points]),marks:world.markers.map(m=>[m.id,m.layer,m.at.toArray()])};
 },{check:check??null,density});
 if(check==="bearings-only"||check==="cheeks-only"||check==="density-survey"){console.log(JSON.stringify(data));return;}
 assert.equal(data.geometryInstalled,mode==="candidate");
 assert.equal(data.old,"original-miners-loop-slot-untouched");
 const images=[];
 for(const spec of data.cameras){
  const drawn=await page.evaluate(spec=>loopFrameCamera(spec),spec);assert(drawn.draws>0);
  const f=dir+"/"+mode+"-"+spec.id+".png";await page.screenshot({path:f,timeout:90000});
  images.push({id:spec.id,sha:createHash("sha256").update(readFileSync(f)).digest("hex"),drawn});
 }
 writeFileSync(dir+"/"+mode+".json",JSON.stringify({mode,sha,...data,images},null,2)+"\n");
 const s={mode,poses:data.poses.length,walking:data.walking.length,bearing:data.bearing,held:data.held,colliders:data.exactColliderInstances,images};
 console.log(JSON.stringify(s));
 },{viewport:{width:1240,height:560},deviceScaleFactor:1});
