import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser,manual,ready,steps } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved } from "../tools/e10b-build.mjs";
import { digest } from "../tools/forge.mjs";
const dir=process.argv[2], base=process.argv[3];
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const ds=read(dir+"/districts.json"), orig=read(base+"/districts.json"), project=read(dir+"/project.json");
const key="windstars-underground-review", d=ds.find(d=>d.id===key);
const prop=d.caveStudy.dryNooks[0], stripped=structuredClone(ds);
delete stripped.find(d=>d.id===key).caveStudy.dryNooks;
assert.deepEqual(stripped,orig,"only noncolliding art data may change");
const api=await loadForge();
assert.equal(digest(api.assertReady(api.compile(project))),digest(ds));
const reject=fn=>{const next=structuredClone(project);fn(next.areas.find(a=>a.id===key));return ()=>api.assertReady(api.compile(next));};
assert.throws(reject(a=>a.dryNooks[0].at[3]="L-2"),/L-1/);
assert.throws(reject(a=>a.dryNooks[0].at[1]=-9.7),/净空/);
assert.throws(reject(a=>a.dryNooks[0].asset="kaykit:dungeon:wall_scaffold"),/审定/);
assert.throws(reject(a=>a.dryNooks[0].target="ore-line"),/边龛/);
assert.throws(reject(a=>a.dryNooks.push(a.dryNooks[0])),/重复/);
const approved=read("src/resources/e10b-approved.json");
const t=d.caveStudy.westDress;
const closure=planApproved([{id:key,features:[
  {id:"west-high-torch",kind:"model",model:t.asset,solid:false,scale:t.scale,points:[[-144,0,-t.depth,"L-1"]]},
  {id:prop.id,kind:"model",model:prop.asset,solid:false,scale:1,points:[prop.at]},
]}],approved);
assert.equal(closure.rows.length,2);
assert.equal(closure.objects.length,5);
assert.equal(closure.releaseBytes,42098);
const pics=[];
for(const selected of [false,true]){
  const use=selected?ds:orig, assets=new Set();
  await withBrowser(async page=>{
    page.on("request",r=>{
      const url=new URL(r.url());if(url.pathname.startsWith("/e10b-assets/objects/"))assets.add(url.pathname.split("/").at(-1));
    });
    await manual(page);
    await page.addInitScript(({use,key})=>{
      localStorage.setItem("windstars.save.2","legacy-slot-m13-original");
      sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id:key,districts:use,start:[-110,-9.7,-87.8,"L-1"],hour:10.5,weather:0}));
    },{use,key});
    await page.goto("/?studio=2");
    await page.waitForFunction(()=>!!window.debug||document.querySelector("#loading")?.textContent.includes("加载失败"),null,{timeout:120000});
    if(!await page.evaluate(()=>!!window.debug))
      throw Error(await page.locator("#loading").textContent({timeout:2500})??"cannot load actual game");
    await ready(page);
    await steps(page,45);
    const observed=await page.evaluate(({id,at})=>{
      const {world,phys,p,scene,camera,waters}=debug,[x,y,z]=at;
      const node=scene.getObjectByName("network/approved-nook/"+id);
      const lamp=scene.getObjectByName("west/approved/kaykit:dungeon:torch_mounted");
      const col=phys.world.colliders.len();
      const XYZ=p.clone(), tests=[];
      for(const dx of [-.52,-.26,0,.26,.52])for(const dz of [-.52,-.26,0,.26,.52]){
        XYZ.set(x+dx,-9.7,z+dz);
        const w=world.locate(XYZ,.38), q=world.restore(w), stand=phys.canStand(XYZ);
        tests.push([stand,w.region,w.layer,q?.toArray(),phys.surface(XYZ.x,XYZ.y,XYZ.z)]);
      }
      const shelfLegal=[];
      for (const dx of [-.246,0,.246]) for(const dz of [-.246,0,.246])
        shelfLegal.push(phys.canStand(XYZ.set(x+dx,y,z+dz)));
      if(node){
        const leaf=o=>{let hit; o.traverse(n=>{if(n.isMesh)hit=n;});return hit;};
        const mesh=leaf(node),lampMesh=leaf(lamp);
        const test=camera.clone(), p0=node.getWorldPosition(p.clone());
        const buckets=[40.8,41.2,40.8].map(offset=>{
          test.position.copy(p0).add(p.clone().set(offset,0,0));test.updateMatrixWorld(true);
          world.cavern(10,p,test);
          let n=0;scene.traverseVisible(o=>{if(o===mesh)n++;});
          return n;
        });
        world.cavern(10,p,camera);
        debug.save();
        return {tests,shelfLegal,col,row:node.userData.approved,water:waters.sample(p0),at:p0.toArray(),buckets,
          map:!!mesh.material.map,shared:mesh.material.map===lampMesh.material.map,
          indices:mesh.geometry.index.count,uv:mesh.geometry.attributes.uv.count,verts:mesh.geometry.attributes.position.count,
          keep:localStorage.getItem("windstars.save.2"),trial:!!sessionStorage.getItem("windstars.save.2")};
      }
      return {tests,shelfLegal,col,hasNook:!!node,keep:localStorage.getItem("windstars.save.2")};
    },prop);
    pics.push(observed);
    console.log(selected?"Active":"Baseline",JSON.stringify({...observed,tests:undefined}));
    const expected=selected?closure.objects:approved.rows.find(x=>x.id===t.asset).dependencies;
    assert.deepEqual([...assets].sort(),expected.map(x=>x.path).sort());
  },{viewport:{width:900,height:540}});
}
const [x,y]=pics;
assert.equal(x.hasNook,false);
assert.equal(y.row.asset,prop.asset);
assert.equal(y.row.collision,false);
assert.equal(y.indices,432);
assert(y.map && y.shared && y.uv===y.verts);
assert.deepEqual(y.buckets,[1,0,1]);
assert.equal(y.water,null);
assert.equal(y.row.variation<.022,true);
assert.equal(y.keep,x.keep);
assert(y.trial);
assert.equal(x.col,y.col);
assert.deepEqual(x.tests,y.tests);
assert.deepEqual(x.shelfLegal,y.shelfLegal);
assert(y.tests.some(t=>t[0])&&y.shelfLegal.every(v=>!v));
console.log("PASS true non-solid pottery, real supported dry old rock shelf, same original ground/restore and collider count, single original shared atlas and 41m real LOD, no other art",digest(ds),JSON.stringify(closure.areas));
