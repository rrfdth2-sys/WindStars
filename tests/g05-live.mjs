import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
const [b,c,out]=process.argv.slice(2), read=p=>JSON.parse(readFileSync(p,"utf8"));
const base=read(b),candidate=read(c),pilot=read("studio/examples/g05-dry-mine-pilot.json"),id=pilot.region;
const {westSection}=await loadForge("/src/cartography/west-sweep.ts"),{migrate}=await loadForge("/src/core/save.ts");
mkdirSync(out,{recursive:true});
const d=pilot.mount.lamp.depth, startWest = d - 4.5;
const view=[
 {name:"lamp",start:[-144,westSection(startWest).floor,-startWest,"L-1"],look:[-147.25,westSection(d).floor+3.1,-d],eye:[-142.9,westSection(startWest).floor+2.95,-startWest+1.1],
  marker:"west/approved/kaykit:dungeon:torch_mounted/g05"},
 {name:"maintenance",start:[-122.1,-9.7,-108.1,"L-1"],look:[-121.15,-6.6,-104.66],eye:[-121.37,-7.45,-108.25],
  marker:"network/approved-nook/"+pilot.shelf.nook.id},
];
const save=migrate({open:[0],found:[]});
Object.assign(save.prefs,{quality:0,adaptive:false,shake:false});
const snapshot=[];
for(const [label,data] of (process.env.G05_FAST?[["G05",candidate]]:[["B17-forge",base],["G05",candidate]])){
 await withBrowser(async(page,ctx)=>{
  for(const [i,shot] of view.entries()){
   const p=i?await ctx.newPage():page;
   await manual(p);
   p.on("pageerror",e=>console.error(e.stack));
   await p.addInitScript(({d,at,id,save})=>{
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts:d,id,start:at,hour:14,weather:0}));
    sessionStorage.setItem("windstars.save.2",JSON.stringify(save));
    localStorage.setItem("windstars.save.2","guard-old-save-g05");
   },{d:data,at:shot.start,id,save});
   await p.goto("/?studio=2");await ready(p);
   const stats=await p.evaluate(async({view,added})=>{
    const {camera,p,renderer,scene,waters,world,phys}=debug,V=p.constructor;
    const {cellAt}=await import("/src/cartography/cells.ts");
    const {westSection}=await import("/src/cartography/west-sweep.ts");
    const o=scene.getObjectByName(view.marker);
    if(added!==Boolean(o))throw Error("Wrong declared decorative set: "+view.marker);
    const oldMarker=localStorage.getItem("windstars.save.2");
    const test=(x,y,z,swim=false)=>{
      const loc=new V(x,y,z);phys.stream(loc);const save=world.locate(loc,.43);
      return [loc.toArray(),world.layer(loc),phys.canStand(loc,swim),world.restore(save)?.toArray(),save];
    };
    const feet=[];
    for(const depth of [109.5,110,111,112,113,114,115,116,117,118,119,120,121,122,124,125]){
      const q=westSection(depth);
      for(const x of [-146.25,-145.5,-144.75,-144,-143.25,-142.5,-141.75])feet.push(test(x,q.floor,-depth));
    }
    for(let x=-124.3;x< -118.8;x+=.37)for(let z=-109;z< -101;z+=.42){
      const c=cellAt(x,z);
      if(c?.id!=="miners-loop"||c.layer!=="L-1")continue;
      feet.push(test(x,c.floor(x,z),z));
    }
    const negative=[];
    for(const x of [-121.87,-121.47,-121.07])for(const z of [-104.907,-104.70,-104.493])negative.push(test(x,-6.255,z));
    const wet=[[-84,-26,-163],[-84,-27,-168],[-84,-30,-178],[-75,-30,-175]].map(v=>{const q=new V(...v);return [waters.sample(q,1),test(...v,true)];});
    phys.stream(p);phys.world.updateSceneQueries();
    tick(performance.now()+42);
    camera.position.set(...view.eye);camera.lookAt(...view.look);camera.updateMatrixWorld();
    world.cavern(14,p,camera);renderer.render(scene,camera);
    let draws=0,triangle=0;
    o?.traverse(el=>{if(el.isMesh){draws++; const g=el.geometry;triangle+=(g.index?.count??g.attributes.position.count)/3;}});
    const modelAt=o?.getWorldPosition(new V()), old=scene.getObjectByName("west/approved/kaykit:dungeon:torch_mounted");
    const gear=scene.getObjectByName("network/approved-nook/loop-spare-gear");
    const model=o?{at:modelAt.toArray(),draw:o.visible,projected:modelAt.clone().project(camera).toArray(),draws,triangle,...o.userData.approved}:null;
    return {feet,negative,wet,oldMarker,model,oldLamp:old?.getWorldPosition(new V()).toArray(),oldGear:gear?.getWorldPosition(new V()).toArray(),
      nav:scene.getObjectByName("wayfinding/boards")?.children.map(n=>[n.name,n.rotation.y,n.position.toArray()]),
      marks:world.markers.map(m=>[m.id,m.layer,m.at.toArray()]),transit:phys.carriers.filter(c=>c.line).map(c=>[c.line.id,c.line.points]),
      worldWater:waters.plan,
      draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,lights:scene.children.filter(x=>x.isPointLight).length,colliders:phys.world.colliders.len()
    };
   },{view:shot,added:label==="G05"});
   assert.equal(stats.oldMarker,"guard-old-save-g05");
   assert(stats.oldLamp&&stats.oldGear&&stats.nav.length>0);
   assert(stats.feet.filter(v=>v[2]&&v[3]).length>=150);
   assert(stats.negative.every(v=>!v[2]),"new shelf must not be an old playable footprint");
   if(label==="G05")assert(stats.model?.draw&&stats.model.collision===false&&stats.model.draws>0&&
     stats.model.projected.slice(0,2).every(v=>Math.abs(v)<.96),JSON.stringify(stats.model));
   const file=out+"/"+label+"-"+shot.name+".png";
   await p.screenshot({path:file,timeout:90000});
   snapshot.push({label,scene:shot.name,hash:createHash("sha256").update(readFileSync(file)).digest("hex"),...stats});
   console.log(JSON.stringify({label,scene:shot.name,model:stats.model,feet:stats.feet.length,draws:stats.draws,triangles:stats.triangles}));
   if(i)await p.close();
  }
 },{viewport:{width:1024,height:512},deviceScaleFactor:1});
}
if(!process.env.G05_FAST)for(const [a,b] of [[snapshot[0],snapshot[2]],[snapshot[1],snapshot[3]]]){
 for(const field of ["feet","negative","wet","oldLamp","oldGear","nav","marks","transit","worldWater","oldMarker","lights","colliders"])
  assert.deepEqual(b[field],a[field],field);
 assert(b.draws-a.draws<=2&&b.triangles-a.triangles<=1700,"budget "+a.scene+" "+[a.draws,b.draws,a.triangles,b.triangles]);
}
writeFileSync(out+"/summary.json",JSON.stringify(snapshot.map(({feet,negative,wet,nav,marks,transit,worldWater,...o})=>({
 ...o,samples:feet.length,legal:feet.filter(v=>v[2]&&v[3]).length,protectedHigh:negative.length,wet:wet.length,markers:marks.length,transit:transit.length
})),null,2)+"\n");
