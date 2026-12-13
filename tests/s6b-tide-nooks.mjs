// Run the same isolated B14-based host with and without the two approved
// decorative rows. Both tests use synthetic copies; no normal save is touched.
import assert from "node:assert/strict";
import { readFileSync,mkdirSync,writeFileSync } from "node:fs";
import { resolve,join } from "node:path";
import { withBrowser,manual,ready } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest } from "../tools/forge.mjs";
import { approvedForDistricts } from "../tools/e10b-build.mjs";
const [base,inc,media]=process.argv.slice(2);
assert(base&&inc&&media&&process.argv.length===5,"node tests/s6b-tide-nooks.mjs TIDE_ONLY_DIR NICHES_DIR FRESH_SHOTS");
const id="windstars-underground-review", read=p=>JSON.parse(readFileSync(p,"utf8"));
const a=read(join(base,"districts.json")), b=read(join(inc,"districts.json")), project=read(join(inc,"project.json"));
const d=b.find(x=>x.id===id), asBefore=structuredClone(b), nooks=d.caveStudy.dryNooks;
delete asBefore.find(x=>x.id===id).caveStudy.dryNooks;
assert.deepEqual(a,asBefore);
const {migrate}=await loadForge("/src/core/save.ts"), f=await loadForge();
assert.equal(digest(f.assertReady(f.compiler()(project))),digest(b));
const reject=fn=>{const next=structuredClone(project);fn(next.areas.find(a=>a.id===id));return ()=>f.assertReady(f.compiler()(next));};
assert.throws(reject(a=>a.dryNooks[0].at[3]="L-2"),/L-1/);
assert.throws(reject(a=>a.dryNooks[0].at[1]=-9.70),/净空/);
assert.throws(reject(a=>a.dryNooks[0].asset="kaykit:dungeon:wall_scaffold"),/审定/);
assert.throws(reject(a=>a.dryNooks[0].target="ore-line"),/边龛/);
assert.throws(reject(a=>a.dryNooks=[a.dryNooks[0],structuredClone(a.dryNooks[0])]),/重复/);
const first=approvedForDistricts(a), second=approvedForDistricts(b);
const chain=second.objects.filter(x=>!first.objects.some(y=>y.path===x.path));
assert.equal(first.objects.length,3);
assert.equal(second.objects.length,nooks.length===2?8:6);
assert.equal(chain.reduce((sum,x)=>sum+x.bytes,0),nooks.length===2?45407:36100); // fixed approved immutable dependencies
assert.deepEqual(second.rows.map(x=>x.id).sort(),[d.caveStudy.westDress.asset,...nooks.map(x=>x.asset)].sort());
const core={};
for(const item of d.features.filter(x=>x.kind==="model"))core[item.model]=(core[item.model]??0)+1;
const marker="normal-original-save-unchanged";
const seeded=migrate({open:[0],found:[]});
Object.assign(seeded.clock,{flow:false,hour:10.5,mode:0});Object.assign(seeded.prefs,{quality:0,adaptive:false,shake:false});
const sites=[
 {name:"prism",a:[-109.6,-9.7,-88.05],o:[-116,-9.7,-91],yaw:2.9,pitch:-16},
 {name:"loop",a:[-122.0,-9.7,-109.45],o:[-122,-9.7,-91],yaw:2.86,pitch:-62}
];
const cases=nooks.map(n=>{
 const v=sites[n.target==="prism-atrium"?0:1];
 return {...v,nook:n,save:{...seeded,position:{region:"windstars.base.network."+n.target,layer:"L-1",xyz:v.a.map((x,i)=>x-v.o[i]),yaw:v.yaw}}};
});
mkdirSync(media,{recursive:false});
const options={viewport:{width:1024,height:512},deviceScaleFactor:1,isMobile:true,hasTouch:true};
const rows=[];
async function artRoute(page,used){
 await page.route("**/e10b-assets/objects/*",r=>{
   const file=new URL(r.request().url()).pathname.split("/").at(-1);
   assert(second.objects.some(x=>x.path===file),"unreviewed render object");
   used.add(file);
   return r.fulfill({status:200,path:resolve("studio/approved-west/objects",file)});
 });
}
for(const [which,districts] of [["before",a],["after",b]]) {
 const used=new Set();
 await withBrowser(async page=>{
 await artRoute(page,used); await manual(page);
 await page.addInitScript(({districts,id,cases,marker})=>{
    const n=Number(new URL(location.href).searchParams.get("photo"));
    const c=cases[n];
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id,districts,start:[...c.a,"L-1"],hour:10.5,weather:0}));
    sessionStorage.setItem("windstars.save.2",JSON.stringify(c.save));
    localStorage.setItem("windstars.save.2",marker);
 },{districts,id,cases,marker});
 for(const [i,c] of cases.entries()){
   await page.goto("/?studio=2&photo="+i);
   await page.waitForFunction(()=>window.debug||document.querySelector("#loading")?.textContent.includes("加载失败"),null,{timeout:120000});
   if(!await page.evaluate(()=>!!window.debug))throw Error(await page.locator("#loading").textContent());
   await ready(page);
   await page.mouse.move(640,223);await page.mouse.down({button:"right"});
   await page.mouse.move(640,223+c.pitch,{steps:4});
   await page.mouse.up({button:"right"});
   await page.evaluate(()=>{
     const t=performance.now();
     for(let i=0;i<16;i++)tick(t+i*16.67);
   });
   await page.screenshot({path:join(media,which+"-"+c.name+"-low.png")});
   const rec=await page.evaluate(({id,at,size})=>{
     const {world,phys,p,scene,camera,waters,renderer}=debug,[x,y,z]=at;
     const node=scene.getObjectByName("network/approved-nook/"+id);
     const lamp=scene.getObjectByName("west/approved/kaykit:dungeon:torch_mounted");
     const col=phys.world.colliders.len(), lights=[];
     scene.traverse(n=>{if(n.isLight)lights.push([n.type,n.position.toArray(),n.intensity]);});
     const XYZ=p.clone(), tests=[], neg=[];
     for(const dx of [-.60,-.4,-.2,0,.2,.4,.60])for(const dz of [-.60,-.4,-.2,0,.2,.4,.60]){
        XYZ.set(x+dx,-9.7,z+dz);
        const w=world.locate(XYZ,.38), q=world.restore(w);
        tests.push([phys.canStand(XYZ),w.region,w.layer,q?.toArray(),phys.surface(XYZ.x,XYZ.y,XYZ.z)]);
     }
     const rx=size[0]*.5+.008,rz=size[2]*.5+.008;
     for(const dx of [-rx,0,rx])for(const dz of [-rz,0,rz])neg.push(phys.canStand(XYZ.set(x+dx,y,z+dz)));
     const old={pos:p.toArray(),camera:camera.position.toArray(),col,lightCount:lights.length,tests,neg,
       markers:world.markers.map(m=>[m.id,m.name,m.layer,m.at.toArray()]),
       transit:phys.carriers.filter(c=>!!c.line).map(c=>[c.line.id,c.line.points,c.station]),
       save:localStorage.getItem("windstars.save.2"),quality:document.querySelector("#quality").selectedIndex};
     if(!node)return {old};
     const leaf=o=>{let found;o.traverse(n=>{if(n.isMesh)found=n;});return found;};
     const m=leaf(node),lam=leaf(lamp), pos=node.getWorldPosition(XYZ), test=camera.clone(), proj=pos.clone().project(camera);
     const levels=[40.8,41.2,40.8].map(offset=>{
       test.position.copy(pos).add(p.clone().set(offset,0,0)); test.updateMatrixWorld(true);
       world.cavern(10,p,test);
       let visible=false; scene.traverseVisible(o=>{if(o===m)visible=true;});return visible;
     });
     world.cavern(10,p,camera);
     const row={...node.userData.approved,pos:pos.toArray(),watery:!!waters.sample(pos),
       map:!!m?.material.map,shared:lam?.material.map===m?.material.map,lightsAdded:node.children.some(x=>x.isLight),
       faces:m?.geometry.index.count/3,vertices:m?.geometry.attributes.position.count,uv:m?.geometry.attributes.uv.count,
       nearFar:levels,calls:renderer.info.render.calls,projection:proj.toArray(),withinOldCamera:Math.abs(proj.x)<.9&&Math.abs(proj.y)<.9&&proj.z>0&&proj.z<1};
     return {old,row};
   },{...c.nook,size:second.rows.find(r=>r.id===c.nook.asset).dimensions.size});
   assert(rec.old.quality===0);
   assert(Math.hypot(rec.old.pos[0]-c.a[0],rec.old.pos[2]-c.a[2])<.01,"same-camera improperly restored");
   rows.push({which,name:c.name,...rec});
   console.log("Actual scene",which,c.name,JSON.stringify({position:rec.old.pos,mesh:rec.row}));
 }
 },options);
 const expected=(which==="after"?second:first).objects.map(x=>x.path).sort();
 assert.deepEqual([...used].sort(),expected);
}
for(const n of cases){
 const [x,y]=rows.filter(r=>r.name===n.name);
 const {camera:c0,pos:p0,...prior}=x.old,{camera:c1,pos:p1,...next}=y.old;
 assert.deepEqual(prior,next);
 assert(Math.hypot(...p0.map((x,i)=>x-p1[i]))<.002);
 assert(Math.hypot(...c0.map((x,i)=>x-c1[i]))<.015);
 assert(prior.tests.some(x=>x[0])&&prior.neg.every(x=>!x));
 assert(x.row===undefined&&y.row.asset===n.nook.asset);
 assert(y.row.collision===false&&y.row.map&&!y.row.lightsAdded&&!y.row.watery&&y.row.variation<.022&&y.row.uv===y.row.vertices);
 assert.deepEqual(y.row.nearFar,[true,false,true]);
 assert(y.row.withinOldCamera,JSON.stringify(y.row.projection));
 assert.equal(y.row.faces,n.name==="prism"?144:192);
 assert.equal(y.row.shared,n.name==="prism");
}
const used=new Set(), path=[];
await withBrowser(async page=>{
 await artRoute(page,used);
 const start=[-113,-9.7,-88.55,"L-1"];
 await page.addInitScript(({id,districts,start,marker})=>{
  localStorage.setItem("windstars.save.2",marker);
  sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id,districts,start,hour:10.5,weather:0}));
 },{id,districts:b,start,marker});
 const {go,drive,state}=await pilot(page,{url:"/?studio=2",start:[start[0],start[2]]});
 for(const [x,z] of [[-113,-91],[-119,-91],[-122,-91],[-122,-105],[-122,-110],[-122,-106],[-122,-91],[-117,-91],[-113,-88.55]])
  path.push(await go(x,z,"L-1"));
 await drive(60);
 assert.equal((await state()).swimFrames,0);
 const before=await page.evaluate(()=>{debug.save();return {raw:sessionStorage.getItem("windstars.save.2"),orig:localStorage.getItem("windstars.save.2"),pos:debug.p.toArray()};});
 assert(before.orig===marker);
 await page.reload();
 await ready(page);
 const back=await page.evaluate(()=>{
   const old=JSON.parse(sessionStorage.getItem("windstars.save.2"));
   const restored=debug.world.restore(old.position)?.toArray();
   const immediate=debug.p.toArray();
   // Host spawn has an intentional upward headroom offset. Compare the
   // settled physical feet, not a renderer's arbitrary first loaded frame.
   for(let i=0;i<36;i++)debug.simulate(1/60);
   return {raw:old,orig:localStorage.getItem("windstars.save.2"),pos:debug.p.toArray(),immediate,restored};
 });
 assert(back.orig===marker);
 assert(Math.hypot(...before.pos.map((x,i)=>x-back.pos[i]))<.004,JSON.stringify({prior:before.pos,after:back.pos,immediate:back.immediate,restore:back.restored}));
 const old=JSON.parse(before.raw);
 assert.deepEqual([back.raw.prefs,back.raw.open,back.raw.found,back.raw.position.region,back.raw.position.layer],
   [old.prefs,old.open,old.found,old.position.region,old.position.layer]);
 path.push({saved:true,before:before.pos,after:back.pos,initialSpawn:back.immediate,worldRestore:back.restored});
},options);
const result={status:"PASS actual dry ceramics/cog, no new lights/colliders nor old coordinates, true textured LOD / dry round trip / isolated reload",
 coreExistingApprovedUse:core,digest:digest(b),newAssetBytes:chain.reduce((sum,x)=>sum+x.bytes,0),leafFiles:second.objects.length,
 rows:rows.map(r=>({...r,old:{...r.old,tests:r.old.tests.length,validHere:r.old.tests.filter(x=>x[0]).length,negativeHigh:r.old.neg.length}})),path};
writeFileSync(join(media,"result.json"),JSON.stringify(result,null,2)+"\n",{flag:"wx"});
console.log(result.status,digest(b),JSON.stringify({existing:core,rows:result.rows.map(r=>[r.which,r.name,r.row]),end:path.at(-1),newAssetBytes:result.newAssetBytes}));
