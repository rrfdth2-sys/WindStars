import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {withBrowser,manual,ready,snap} from "./browser.mjs";
import {pilot} from "./network-controls.mjs";

const districts=JSON.parse(readFileSync(process.env.WS_DISTRICTS||".studio-build/p1-candidate/districts.json"));
const sha=(s)=>createHash("sha256").update(s).digest("hex");
const districtSha=sha(JSON.stringify(districts));
assert.equal(districtSha,"ad7bb3427d72304143adcfbce78909a860276620c29c92d761e58e528d0363b9","B19 release district identity");
const id="windstars-underground-review";
assert(districts.some(d=>d.id===id&&d.caveStudy));
const anchors=[
 {id:"ore-line-west",expected:"ore-line",coords:[-134,-9.7,-91,"L-1"]},
 {id:"miners-loop-sw",expected:"miners-loop",coords:[-122,-9.7,-91,"L-1"]},
 {id:"ore-line-east",expected:"ore-line",coords:[-86,-9.7,-91,"L-1"]},
 {id:"vault-link-west",expected:"vault-link",coords:[-134,-26,-200,"L-2"]},
];
const start=[-144,-9.7,-91,"L-1"], marker="G07 survey: immutable normal save sentinel";
const out=process.env.WS_ANCHOR_OUT||".studio-build/g07-mine-survey";
mkdirSync(out,{recursive:true});
const rows=[],path=[];
const round=(v)=>+v.toFixed(5);
const isolate=(page,initialSave)=>page.addInitScript(({id,districts,start,marker,initialSave})=>{
 sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id,districts,start,hour:14,weather:0}));
 if(initialSave) sessionStorage.setItem("windstars.save.2",initialSave);
 if(!localStorage.getItem("windstars.save.2")) localStorage.setItem("windstars.save.2",marker);
},{id,districts,start,marker,initialSave});
await withBrowser(async(page,ctx)=>{
 await isolate(page,null);
 page.on("response",r=>{if(r.status()>=400||r.headers()["content-type"]?.startsWith("text/html"))console.log("HTTP",r.status(),r.url());});
 page.on("pageerror",e=>console.log("PAGE",e.stack));
 const {go,state}=await pilot(page,{url:"/?studio=2",start:[start[0],start[2]]});
 const walk=async(x,z,layer)=>{const result=await go(x,z,layer); assert(result.ground&&!result.swimming&&result.aboard===-1,JSON.stringify(result));path.push(result);return result;};
 const survey=async a=>{
  const walkState=await walk(a.coords[0],a.coords[2],a.coords[3]);
  const measured=await page.evaluate(async({coords,expected,marker})=>{
   const {p,world,phys,waters,save}=debug, V=p.constructor, n=(v)=>+v.toFixed(5);
   const {cellAt,underground}=await import("/src/cartography/cells.ts");
   const {stations}=await import("/src/cartography/stations.ts");
   const q=new V(...coords.slice(0,3)), cell=cellAt(q.x,q.z), real=underground(q);
   const ray=(pos,d,max)=>{const m=phys.ray(pos,new V(...d),max);return m===max?null:n(m);};
   const at=(dX,dY,dZ)=>q.clone().add(new V(dX,dY,dZ));
   const sample=(v)=>{const col=waters.sample(v,1);return col?{id:col.body.id,surfaceY:n(col.surfaceY),bedY:n(col.bedY)}:null;};
   const floor=(dx,dz)=>{const dist=ray(at(dx,.62,dz),[0,-1,0],1.3);return dist===null?null:n(q.y+.62-dist);};
   const nearest=stations.filter(s=>s.layer===coords[3]).map(s=>({id:s.id,title:s.title,coords:[s.x,s.y,s.z],meters:n(Math.hypot(q.x-s.x,q.z-s.z))})).sort((a,b)=>a.meters-b.meters).slice(0,2);
   const widths=[.25,1,1.7].map(height=>Object.fromEntries([["east",[1,0,0]],["west",[-1,0,0]],["south",[0,0,1]],["north",[0,0,-1]]].map(([name,dir])=>[name,ray(at(0,height,0),dir,12)])));
   const grid=[];
   for(const dx of [-2,-1,0,1,2]) for(const dz of [-2,-1,0,1,2]){
    const y=floor(dx,dz), g=y===null?at(dx,0,dz):new V(q.x+dx,y,q.z+dz);
    const ceil=ray(g.clone().add(new V(0,.1,0)),[0,1,0],12);
    const l=world.locate(g,0), restore=world.restore(l);
    grid.push({dx,dz,floor:y,headroom:ceil===null?null:n(ceil+.1),stand:phys.canStand(g),layer:world.layer(g),
     feature:underground(g)?.id??null,wet:sample(g),restoreError:restore?n(restore.distanceTo(g)):null});
   }
   const actualFloory=floor(0,0);
   const loc=world.locate(q,0), restored=world.restore(loc);
   const wrong=world.restore({...loc,layer:coords[3]==="L-1"?"L-2":"L-1"});
   save();
   const saved=sessionStorage.getItem("windstars.save.2");
   return {expected,actualGridFeature:cell?.id??null,actualIdentifiedFeature:real?.id??null,
    featureMatch:real?.id===expected,gridLayer:cell?.layer??null,layer:world.layer(q),label:world.label(q),
    exactFloorY:actualFloory, exactStand:phys.canStand(q),exactWater:sample(q), exactLocation:loc,
    exactRestoreErrorMeters:restored?n(restored.distanceTo(q)):null,wrongLayerRejected:!wrong,
    horizontalRayDistancesMeters:{heights:[.25,1,1.7],limit:12,values:widths}, nearbyGridMeters:grid,
    nearestSameLayerStations:nearest,p:p.toArray(),save:saved,normalSaveUntouched:localStorage.getItem("windstars.save.2")===marker,
    rockActive:!!debug.scene.getObjectByName("network/rock")?.userData.regionalShell?.cells};
  },{...a,marker});
  const filename="g07-anchor-"+a.id;
  await snap(page,filename);
  const shotSha=sha(readFileSync("v03-shots/"+filename+".png"));
  assert(measured.rockActive&&measured.exactStand&&measured.exactWater===null&&measured.wrongLayerRejected&&measured.normalSaveUntouched);
  assert(measured.exactRestoreErrorMeters!==null&&measured.exactRestoreErrorMeters<.08);
  assert.equal(measured.layer,a.coords[3]);
  const saved=measured.save; delete measured.save;
  const savedPosition=JSON.parse(saved).position;
  const row={...a,walk:walkState,...measured,saveSlotPosition:savedPosition, screenshot:{path:"v03-shots/"+filename+".png",sha256:shotSha}};
  rows.push(row);
  console.log(a.id,JSON.stringify({feature:row.actualIdentifiedFeature,label:row.label,floor:row.exactFloorY,ray:row.horizontalRayDistancesMeters,headroom:row.nearbyGridMeters.find(p=>!p.dx&&!p.dz).headroom,stand:row.nearbyGridMeters.filter(p=>p.stand).length,station:row.nearestSameLayerStations[0]}));
  // Reload a disposable trial tab from the actual slot the live walk produced.
  // This never resets the uninterrupted walk in the first tab.
  if(process.env.WS_SKIP_RELOAD!=="1"){
   const reloaded=await ctx.newPage();
   try{
    await isolate(reloaded,saved);
    await manual(reloaded);
    await reloaded.goto("/?studio=2");
    await ready(reloaded);
    row.reload=await reloaded.evaluate(({p,marker})=>{
     for(let i=0;i<36;i++) debug.simulate(1/60);
     return {position:debug.p.toArray(),errorMeters:Math.hypot(...debug.p.toArray().map((v,i)=>v-p[i])),
      grounded:debug.phys.grounded,location:debug.world.locate(debug.p,0),normalSaveUntouched:localStorage.getItem("windstars.save.2")===marker};
    },{p:measured.p,marker});
    assert(row.reload.errorMeters<.04&&row.reload.grounded&&row.reload.normalSaveUntouched);
    assert.equal(row.reload.location.region,savedPosition.region);
    assert.equal(row.reload.location.layer,savedPosition.layer);
   }finally{ await reloaded.close(); }
  }
  writeFileSync(out+"/live.json",JSON.stringify({districtSha,rows,path},null,2)+"\n");
 };
 await survey(anchors[0]);
 await survey(anchors[1]);
 await walk(-119,-91,"L-1");
 await walk(-113,-91,"L-1");
 await walk(-104,-91,"L-1");
 await survey(anchors[2]);
 await walk(-92,-91,"L-1");
 await walk(-92,-113,"L-1");
 await walk(-106,-113,"L-1");
 await walk(-106,-160,"L-2");
 await walk(-106,-200,"L-2");
 await survey(anchors[3]);
 await walk(-144,-200,"L-2");
 await walk(-134,-200,"L-2");
 await walk(-106,-200,"L-2");
 const end=await state();
 assert.equal(end.swimFrames,0);
 assert.deepEqual(end.layers,["L-1","L-2"]);
 writeFileSync(out+"/live.json",JSON.stringify({districtSha,rows,path,end,method:{simulationHz:60,horizontalLimitMeters:12,walkNoFlight:true,walkNoSwim:true,measurementsAreExistingNotApproval:true}},null,2)+"\n");
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
console.log("PASS survey",rows.length,"anchors; exact geometry matches",rows.filter(r=>r.featureMatch).length,"of four");
