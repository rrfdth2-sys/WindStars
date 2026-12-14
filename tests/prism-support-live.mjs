import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";
const [base,next,out,variant]=process.argv.slice(2);
const roof=variant==='roof', grounded=roof||variant==='grounded';
assert(base&&next&&out);
mkdirSync(out,{recursive:true});
const run=async(label,file)=>withBrowser(async page=>{
 const data=JSON.parse(readFileSync(file,"utf8"));
 await manual(page);
 await page.addInitScript(d=>{
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts:d,id:"windstars-underground-review",
    start:[-116.9,-9.7,-90.75,"L-1"],hour:21.4667,weather:0}));
   localStorage.setItem("windstars.save.2","original-prism-slot-untouched");
 },data);
 await page.goto("/?studio=2");await ready(page);
 const scene=await page.evaluate(async()=>{
   const {phys,world,p,renderer,camera,scene,waters}=debug,V=p.constructor;
   const {cellAt}=await import("/src/cartography/cells.ts");
   const sample=(q,wet=false)=>{
      phys.stream(q);const old=world.locate(q,.39),rest=world.restore(old);
      return [phys.canStand(q,wet),old,rest?.toArray()];
   };
   const floor=[];
   for(let x=-121.6;x<=-104;x+=.60)for(let z=-98.5;z<=-83.2;z+=.61){
     const c=cellAt(x,z);if(c?.id!=="prism-atrium"||c.layer!=="L-1")continue;
     floor.push(sample(new V(x,c.floor(x,z),z)));
   }
   const high=[];
   for(const [a,b,c] of [[-116.65,-5.70,-96.14],[-111.16,-5.698,-96.14],[-108.123,-7.0955,-84.13],[-115.75,-6.275,-85.57],
      [-110.25,-6.275,-85.57],[-114.1,-7.119,-96.89],[-120.51,-6.255,-104.76]]){
     for(const x of [-.22,0,.22])for(const z of [-.22,0,.22])high.push(sample(new V(a+x,b,c+z)));
   }
   const piers=[];
   const pierRays=[];
   for(const x of [-119,-107]){
     for(let i=0;i<32;i++){
       const theta=i*Math.PI/16;
       for(const r of [.1,.45,.61,.87,.98,1.25])
         piers.push(sample(new V(x+r*Math.cos(theta),-9.7,-85+r*Math.sin(theta))));
     }
     for(const y of [-9.53,-8.1,-7.5]){
       const from=new V(x,y,-86.35), dz=new V(0,0,1);
       pierRays.push(phys.ray(from,dz,1.34));
     }
   }
   const wet=[[-84,-26,-163],[-84,-27,-168],[-84,-30,-178],[-75,-30,-175],[-142,-30,-172]].map(v=>{
     const q=new V(...v);return [waters.sample(q,1),sample(q,true)];
   });
   phys.stream(p);
   for(let i=0;i<12;i++)tick(performance.now()+i*17);
   const rocks=scene.getObjectByName("network/geology");
   const supports=scene.getObjectByName("network/prism-anchored-fittings");
   const terrain=scene.getObjectByName("network/rock");
   const hash=async a=>[... new Uint8Array(await crypto.subtle.digest("SHA-256",a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength)))].map(x=>x.toString(16).padStart(2,"0")).join("");
   const meshes=await Promise.all([rocks,terrain].map(o=>Promise.all([o.geometry.attributes.position.array,o.geometry.index.array].map(hash))));
   const colliders=phys.world.colliders.len();
   const snap=(pos,look)=>{
     camera.position.set(...pos);camera.lookAt(...look);camera.updateMatrixWorld();
     renderer.info.reset();
     renderer.render(scene,camera);
     return {draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,camera:camera.position.toArray(),pos:p.toArray()};
   };
   window.prismCamera=snap;
   const render=snap([-124,-7.7,-91],[-111,-7.1,-91]);
   let isolatedRenderDelta={draws:0,triangles:0};
   if(supports){
     supports.visible=false;
     const without=snap([-124,-7.7,-91],[-111,-7.1,-91]);
     supports.visible=true;
     snap([-124,-7.7,-91],[-111,-7.1,-91]);
     isolatedRenderDelta={draws:render.draws-without.draws,triangles:render.triangles-without.triangles};
   }
   return {floor,high,piers,pierRays,wet,meshes,colliders,render,isolatedRenderDelta,lights:scene.children.filter(o=>o.isPointLight).length,
     placements:supports?.userData.survey??[],foundations:supports?.userData.foundations??[],roofPads:supports?.userData.roofPads??[], faces:supports?.geometry.index.count/3||0,
     marks:world.markers.map(m=>[m.id,m.layer,m.at.toArray()]),
     fixedNav:scene.getObjectByName("wayfinding/boards")?.children.map(o=>[o.name,o.rotation.y,o.position.toArray()]),
     tracks:phys.carriers.filter(c=>c.line).map(c=>[c.line.id,c.line.points]),
     old:localStorage.getItem("windstars.save.2")};
 });
 const hash=(f)=>createHash("sha256").update(readFileSync(f)).digest("hex");
 const shots=[];
 for(const [tag,pos,look] of [
   ["atrium",[-124,-7.7,-91],[-111,-7.1,-91]],
   ["near-bay",[-118.5,-6.6,-91.4],[-114.75,-5.8,-97.4]],
   ["near-frame",[-118,-7.1,-92.6],[-113,-8.1,-85.23]],
   ["grounded-side",[-118.5,-8.3,-90],[-115.9,-8.1,-84.96]],
   ["grounded-far",[-112,-8.5,-91],[-107.5,-8.1,-85]],
   ...(roof?[["roof-head",[-118.5,-8.4,-92.5],[-113,-5.15,-85]],["roof-pack",[-116.2,-5.3,-88.9],[-113,-4.95,-84.76]]]:[])
 ]){
   await page.evaluate(({pos,look})=>prismCamera(pos,look),{pos,look});
   const f=out+"/"+label+"-"+tag+".png";
   await page.screenshot({path:f,timeout:90000});
   shots.push({tag,sha:hash(f)});
 }
 const flight=roof?await page.evaluate(()=>{
   const {phys,p}=debug,V=p.constructor;
   const sim=(pt,delta,steps)=>{
     const q=new V(...pt), vel=new V();
     phys.warp(q);
     for(let t=0;t<steps;t++) phys.move(q,vel,21.46,delta);
     return q.toArray();
   };
   const direct=sim([-113,-9.59,-84.66],{x:0,y:.17,z:0},28);
   const face=sim([-109.3,-7,-83.92],{x:0,y:0,z:-.122},10);
   const release=sim(face,{x:0,y:0,z:.14},5);
   const floor=sim([-113,-9.69,-87.7],{x:0,y:0,z:.13},32);
   const underside=phys.ray(new V(-113,-7.62,-84.66),new V(0,1,0),3)-7.62;
   const freeHeight=underside-(-9.7);
   return {direct,face,release,floor,underside,freeHeight};
 }) : null;
 return {...scene,shots,flight};
},{viewport:{width:1240,height:560},deviceScaleFactor:1});
const [prior,after]=await Promise.all([run(roof?"grounded-before-roof":"B19",base),run("prism",next)]);
if(grounded){
 assert.equal(prior.placements.length,roof?2:4);
 assert.deepEqual(prior.placements.slice(0,2),after.placements);
 if(roof){assert.deepEqual(prior.foundations,after.foundations); assert.equal(after.roofPads.length,3); assert(after.roofPads.every(p=>p.rockSamples.length===4&&p.rockSamples.every(r=>r.rayDelta<.014)));}
 assert.equal(after.foundations.length,2);
 assert(after.foundations.every(f=>f.rayDelta<.014&&f.minClearance>=2.25));
 assert(after.pierRays.every(t=>Math.abs(t-(1.35-.62))<.012),"both existing tower collisions still fixed, exact, and solid");
}else assert(!prior.placements.length&&after.placements.length===4);
assert(after.placements.every(p=>p.rayDelta<.014&&p.clearance>=2.25&&p.samples===7));
assert(after.isolatedRenderDelta.draws>=1 && after.isolatedRenderDelta.draws<=2 && after.isolatedRenderDelta.triangles<=(roof?300:grounded?228:190), JSON.stringify(after.isolatedRenderDelta));
for(const field of ["floor","high","piers","pierRays","wet","meshes","lights","marks","fixedNav","tracks","old"])
 assert.deepEqual(prior[field],after[field],field);
assert.equal(after.colliders-prior.colliders,roof?1:0);
if (roof) {
 assert(after.flight.freeHeight>3.85&&after.flight.freeHeight<3.95,JSON.stringify(after.flight));
 assert(after.flight.direct[1]+1.72<=after.flight.underside+.025,JSON.stringify(after.flight));
 assert(prior.flight.direct[1]>after.flight.direct[1]+.65);
 assert(prior.flight.face[2]<-85.10&&after.flight.face[2]>-84.08&&after.flight.release[2]>after.flight.face[2]+.50,JSON.stringify(after.flight));
 assert(after.flight.floor[2]>-84.4,JSON.stringify(after.flight));
}
assert.equal(prior.old,"original-prism-slot-untouched");
const result={floor:prior.floor.length,legalFloor:prior.floor.filter(x=>x[0]&&x[2]).length,
 high:prior.high.length,legalHigh:prior.high.filter(x=>x[0]&&x[2]).length,wet:prior.wet.length,
 footingSamples:prior.piers.length,priorReachableFootingSamples:prior.piers.filter(x=>x[0]&&x[2]).length,
 pierRays:after.pierRays,foundations:after.foundations,roofPads:after.roofPads,flight:{prior:prior.flight,after:after.flight},virtualContacts:after.placements,colliders:after.colliders,lights:after.lights,markers:after.marks.length,savedSlotUntouched:true,
 tracks:after.tracks.length,geometry:after.meshes,faces:after.faces,render:{base:prior.render,candidate:after.render,isolatedDelta:after.isolatedRenderDelta},shots:{base:prior.shots,candidate:after.shots}};
writeFileSync(out+"/receipt.json",JSON.stringify(result,null,2)+"\n");console.log(JSON.stringify(result));
