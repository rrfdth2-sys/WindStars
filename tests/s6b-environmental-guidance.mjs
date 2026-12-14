import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {withBrowser,manual,ready} from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
const [input,out]=process.argv.slice(2);
assert(input&&out,"node tests/s6b-environmental-guidance.mjs DISTRICTS REPORT-DIR");
const districts=JSON.parse(readFileSync(input)),id="windstars-underground-review";
assert.equal(districts.find(q=>q.id===id)?.caveStudy.tidalFinish.balcony,true);
mkdirSync(out,{recursive:true});
const {migrate}=await loadForge("/src/core/save.ts");
const save=migrate({open:[0],found:[]});
const shots=[
  {key:"junction",pos:[-106,-26,-161.5],facing:[-109.7,-24.5,-161]},
  {key:"waterfall",pos:[-94,-26,-160],facing:[-88,-22.5,-160]},
];
await withBrowser(async (page,context)=>{
  const results=[];
  for(const shot of shots){
    const p=results.length?await context.newPage():page;
    await manual(p);
    delete save.position;
    Object.assign(save.clock,{flow:false,hour:19.4,mode:0});
    Object.assign(save.prefs,{quality:0,adaptive:false,shake:false});
    await p.addInitScript(({districts,id,shot,save})=>{
      sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start:[...shot.pos,"L-2"],hour:19.4,weather:0}));
      sessionStorage.setItem("windstars.save.2",JSON.stringify(save));
      localStorage.setItem("windstars.save.2","leave-normal-save-alone");
    },{districts,id,shot,save});
    await p.goto("/?studio=2");await ready(p);
    const scene=await p.evaluate(({pos,facing})=>{
      tick(performance.now()+30);
      const {camera,renderer,scene,world,p,wayfinding}=debug;
      const group=scene.getObjectByName("wayfinding/boards");
      wayfinding.update(p,world.layer(p),false,false);
      const records=group.children.map(el=>({id:el.name,position:el.position.toArray(),rotation:el.rotation.y,visible:el.visible,backing:el.children[0]?.name}));
      wayfinding.setSigns(false);
      tick(performance.now()+60);
      if(group.children.some(b=>b.visible)) throw Error("Disable left visible markers");
      wayfinding.setSigns(true);
      tick(performance.now()+95);
      camera.position.set(pos[0]-.9,pos[1]+1.56,pos[2]-.8);
      camera.lookAt(...facing);
      wayfinding.update(p,world.layer(p),false,false);
      const fixed=records.every(({id,rotation})=>scene.getObjectByName(id).rotation.y===rotation);
      renderer.render(scene,camera);
      return {fixed,records,patina:scene.getObjectByName("network/rock").userData.tidePatina,
        actual:p.toArray(),route:document.querySelector("#route").textContent,
        untouched:localStorage.getItem("windstars.save.2")};
    },shot);
    assert(scene.fixed);
    assert.equal(scene.untouched,"leave-normal-save-alone");
    assert(scene.records.every(m=>m.backing==="wayfinding/masonry-backing"));
    assert(scene.records.some(m=>m.id==="wayfinding/"+(shot.key==="junction"?"waterfall-fork":"waterfall-end")&&m.visible),JSON.stringify(scene));
    assert.equal(scene.route,"","the environment, not the HUD, shows the untracked fork");
    await p.screenshot({path:out+"/"+shot.key+".png",timeout:90000});
    results.push({...scene,key:shot.key});
    if(p!==page)await p.close();
  }
  writeFileSync(out+"/report.json",JSON.stringify(results,null,2)+"\n");
  console.log("PASS fixed rock-backed guides, no duplicate HUD, existing local slot unchanged",results.map(r=>[r.key,r.records.length,r.patina]));
},{viewport:{width:1024,height:512}});
