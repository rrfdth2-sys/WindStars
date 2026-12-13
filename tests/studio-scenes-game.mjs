import assert from "node:assert/strict";
import { readFileSync,mkdirSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { digest } from "../tools/forge.mjs";
import { withBrowser,ready,steps,snap } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const root=process.argv[2]??".studio-build/g04",wanted=new Set(process.argv.slice(3));
const reportDir=join(root,"real"),shots="studio-g04";
mkdirSync(reportDir,{recursive:true});
mkdirSync("v03-shots/"+shots,{recursive:true});
const marker="preexisting-player-record-preserved";
const [viewW,viewH]=[832,468];
for(const rec of read(join(root,"qa-static.json"))){
 if(wanted.size&&!wanted.has(rec.region))continue;
 assert(rec.ok,rec.region+" lacks static admission");
 const districts=read(join(root,rec.region+".districts.json")), d=districts.find(x=>x.id===rec.region), started=Date.now();
 const stats=await withBrowser(async page=>{
  page.setDefaultTimeout(120000);
  await page.addInitScript(({districts,id,start,marker})=>{
    if(localStorage.getItem("windstars.save.2")===null)localStorage.setItem("windstars.save.2",marker);
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start,hour:10.5,weather:0}));
  },{districts,id:d.id,start:d.start,marker});
  const test=await pilot(page,{url:"/?studio=2",start:[d.start[0],d.start[2]]});
  await test.drive(33);
  const support=await page.evaluate((d)=>{
   const {world,phys,p,scene,waters}=debug;
   const models=d.features.filter(f=>f.kind==="model"), requires=new Set(models.map(f=>f.model));
   const found=new Set(); let lights=0;
   scene.traverse(o=>{
     if(o.isInstancedMesh&&o.name.startsWith("cc0/"))found.add(o.name.split("/")[1]);
     if(o.isPointLight)lights++;
   });
   const shell=scene.getObjectByName("network/rock")?.userData.regionalShell;
   const platform=d.features.find(f=>f.kind==="island"), deck=platform&&scene.getObjectByName(platform.id);
   const place=world.restore(world.locate(p,.33));
   const contacts=[];
   for(const f of models.filter(f=>f.points[0][3]==="L0")){
     const [u,y,v]=f.points[0];
     phys.stream(p.clone().set(u,y,v));
     const piece=phys.chunks.get(Math.floor(u/32)+","+Math.floor(v/32))?.[0];
     if(!piece)throw Error("no active Rapier terrain chunk for "+f.id);
     const ray=piece.castRay({origin:p.clone().set(u,y+.64,v),dir:p.clone().set(0,-1,0)},1.38,true);
     contacts.push([f.id,ray<0?null:y+.64-ray-y]);
   }
   phys.stream(p);
   const wet=[];
   for(const [dx,dz] of [[-5,0],[5,0],[0,-5],[0,5],[-9,0],[9,0],[0,-9],[0,9]]){
      const x=d.field.bounds[0]+(d.field.bounds[2]-d.field.bounds[0])/2+dx,
        z=d.field.bounds[1]+(d.field.bounds[3]-d.field.bounds[1])/2+dz;
      const label=waters.sample(p.clone().set(x,-.12,z))?.body.id;
      if(label)wet.push(label);
   }
   return {ready:document.body.dataset.ready,webgl:!!debug.renderer.getContext()&&!debug.renderer.getContext().isContextLost(),
    missing:[...requires].filter(k=>!found.has(k)),cave:shell??null,deck:!!deck,lights,contacts,wet,
    startStand:phys.canStand(p),startRestore:place?.distanceTo(p)??null,colliders:phys.world.colliders.len()};
  },d);
  assert(support.ready==="1"&&support.webgl&&support.startStand&&support.startRestore!==null&&support.startRestore<.09,JSON.stringify(support));
  assert.deepEqual(support.missing,[]);
  if(support.contacts.length)assert(support.contacts.every(([id,gap])=>gap!==null&&Math.abs(gap)<.052),JSON.stringify(support.contacts));
  if(rec.scene==="riverbank_lakeside")assert(support.wet.includes("moon-lake"),"actual neighboring old water not demonstrated");
  if(rec.scene==="sky_island")assert(support.deck,"missing real island deck");
  if(d.caveStudy)assert(support.cave?.cells>20,"actual shell generated no original cells");
  if(d.ways.length){
   const pts=d.ways[0].points;
   for(const i of [Math.floor(pts.length*.25),Math.floor(pts.length*.53),Math.floor(pts.length*.77),pts.length-1])
      await test.go(pts[i][0],pts[i][2],pts[i][3]);
  }else if(rec.scene==="natural_cave"){
   await test.go(-116,-91,"L-1");await test.go(-111,-91,"L-1");
  }else if(rec.scene==="mine_corridor"){
   await test.go(-97,-91,"L-1");await test.go(-92,-91,"L-1");
  }else if(rec.scene==="g03_layout"){
   await test.go(d.start[0]+2.8,d.start[2]-.25,"L0");
  }else if(rec.scene==="sky_island"){
   await test.go(-96,94,"L+2");await test.go(-91,94.5,"L+2");
  }
  const state=await test.state();
  assert(state.frames>90 && state.ground && state.swimFrames===0);
  await snap(page,shots+"/"+rec.region);
  const saved=await page.evaluate(()=>{
    const {world,game,p,renderer}=debug;
    const loc=world.locate(p,.3), again=world.restore(loc);
    debug.save();
    return {region:loc.region,layer:loc.layer,restored:again?.distanceTo(p),
      at:p.toArray(),frames:renderer.info.render,old:localStorage.getItem("windstars.save.2"),trial:!!sessionStorage.getItem("windstars.save.2")};
  });
  assert(saved.restored<.12&&saved.trial&&saved.old===marker);
  await page.reload(); await ready(page); await steps(page,30);
  const restored=await page.evaluate(()=>{
    const {world,p}=debug, loc=world.locate(p,.3);
    return {at:p.toArray(),region:loc.region,layer:loc.layer,old:localStorage.getItem("windstars.save.2")};
  });
  const displacement=Math.hypot(...restored.at.map((n,i)=>n-saved.at[i]));
  assert(restored.region===saved.region&&restored.layer===saved.layer&&restored.old===marker&&displacement<.06,JSON.stringify({saved,restored,displacement}));
  return {support,state,saved,restored,displacement};
 },{viewport:{width:viewW,height:viewH},isMobile:false,hasTouch:false,deviceScaleFactor:1});
 assert(stats,"browser helper did not return the actual receipt");
 const out={...stats,scene:rec.scene,area:d.id,districts:digest(districts),wallMs:Date.now()-started,width:viewW,height:viewH};
 writeFileSync(join(reportDir,d.id+".json"),JSON.stringify(out,null,2)+"\n");
 console.log("PASS actual game",JSON.stringify({area:d.id,scene:rec.scene,frames:stats.state.frames,triangles:stats.saved.frames.triangles,
   contacts:stats.support.contacts.length,recall:stats.displacement,ms:out.wallMs}));
}
