import assert from "node:assert/strict";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {performance} from "node:perf_hooks";
import {withBrowser,manual,ready} from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
const [from,to,out]=process.argv.slice(2), read=p=>JSON.parse(readFileSync(p,"utf8"));
assert(from&&to&&out);
mkdirSync(out,{recursive:true});
const shots=[
 {id:"descent",at:[-106,-13.322222222222223,-128,"L-1"],eye:[-105.25,-10.5,-126.05],look:[-106.4,-11.25,-131.4]},
 {id:"balcony",at:[-96,-26,-160,"L-2"],eye:[-98.3,-23.48,-161.3],look:[-89.5,-22.95,-159.8]},
];
const id="windstars-underground-review", renders=[];
const {migrate}=await loadForge("/src/core/save.ts");
const save=migrate({open:[0],found:[]});
Object.assign(save.prefs,{quality:0,adaptive:false,shake:false});
const begin=performance.now();
await withBrowser(async (_first,context)=>{
 for(const [run,districts] of [["B16",read(from)],["continuous",read(to)]]){
  const sight=[];
  for(const shot of shots){
    const page=await context.newPage();
    await manual(page);
    await page.addInitScript(({id,districts,shot,save})=>{
     sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id,districts,start:shot.at,hour:16.2,weather:0}));
     sessionStorage.setItem("windstars.save.2",JSON.stringify(save));
     localStorage.setItem("windstars.save.2","old-slot-sentinel");
    },{id,districts,shot,save});
    await page.goto("/?studio=2");await ready(page);
    const data=await page.evaluate(async ({eye,look,at})=>{
     const {camera,p,renderer,scene,waters,world,phys}=debug;
     const point=p.clone();
     const dry=[];
     // Hundreds of points on original connected route, including both
     // edges of the clearance corridor and dry/optional-water junction.
     for(const [center, nominal, varyingZ, coords, layer] of [
      [-106,-9.7,true,[-121,-122,-123,-124,-125,-126,-127,-128,-129,-130,-131,-132,-134,-137],"L-1"],
      [-106,-26,true,[-157,-158,-159,-160,-161,-162,-164,-167,-170,-182,-191,-194],"L-2"],
      [-160,-26,false,[-104,-103,-102,-101,-100,-99,-98,-97,-96,-95,-94,-93,-92,-91,-89],"L-2"],
     ]){
      for(const t of coords)for(const o of [-1.2,-.8,-.4,0,.4,.8,1.2]){
       const [x,z]=varyingZ?[center+o,t]:[t,center+o],guess=layer==="L-1"?nominal-(Math.abs(z)-120)*16.3/36:nominal;
       point.set(x,guess,z);phys.stream(point);
       point.y=phys.surface(x,guess,z);
       const loc=world.locate(point,.62),rest=world.restore(loc);
       dry.push([point.toArray(),world.layer(point),phys.canStand(point),rest?.toArray(),loc]);
      }
     }
     const wet=[[-84,-26,-163],[-84,-27,-168],[-84,-30,-178],[-83,-32,-176],[-80,-30,-176],[-75,-30,-175],[-70,-31,-181],[-84,-27.2,-193]].map(xyz=>{
      point.set(...xyz);phys.stream(point);
      const loc=world.locate(point,.18);
      return {xyz,water:waters.sample(point,1),rest:world.restore(loc)?.toArray(),stand:phys.canStand(point,true)};
     });
     phys.stream(p);
     tick(performance.now()+80);
     camera.position.set(...eye);camera.lookAt(...look);
     renderer.render(scene,camera);
     const rock=scene.getObjectByName("network/rock"), mesh=rock.geometry;
     const hashes=async(v)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)))].map(n=>n.toString(16).padStart(2,"0")).join("");
     const vertices=mesh.attributes.position.array, indices=new Uint32Array(mesh.index.array);
     let sameCollider=false;
     phys.world.colliders.forEach(({shape})=>{
      if(shape.vertices?.length===vertices.length&&shape.indices?.length===indices.length&&
        shape.vertices.every((value,i)=>vertices[i]===value)&&shape.indices.every((value,i)=>indices[i]===value))sameCollider=true;
     });
     const loc=world.locate(p,.43);
     return {pos:p.toArray(),dry,wet,topology:await hashes(indices),vertexDigest:await hashes(vertices),
      plan:waters.plan, anchors:[...world.origins].map(([k,v])=>[k,v.toArray()]),
      marks:world.markers.map(m=>[m.id,m.layer,m.at.toArray()]),transit:phys.carriers.filter(c=>c.line).map(c=>[c.line.id,c.line.points]),
      draw:renderer.info.render.calls, tri:renderer.info.render.triangles, light:scene.children.filter(x=>x.isPointLight).length, sameCollider,
      actualLayer:loc.layer, docs:"no imported player data", old:localStorage.getItem("windstars.save.2")};
    },shot);
    assert(data.sameCollider&&data.actualLayer===shot.at[3],JSON.stringify({kind:shot.id,at:shot.at,actual:data.actualLayer}));
    assert.equal(data.old,"old-slot-sentinel");
    const path=out+"/"+run+"-"+shot.id+".png";
    await page.screenshot({path,timeout:90000});
    sight.push({path,data});
    await page.close();
  }
  renders.push({run,sight});
 }
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
const [old,next]=renders;
const max={warmStart:0, dry:0, wet:0};
function same(a,b,limit,kind){
 if(typeof a==="number"){
  assert.equal(typeof b,"number",kind);
  const d=Math.abs(a-b);
  assert(d<=limit,kind+" delta "+d+" > "+limit);
  max[kind]=Math.max(max[kind],d);
 }else if(Array.isArray(a)){
  assert(Array.isArray(b)&&a.length===b.length,kind);
  a.forEach((row,i)=>same(row,b[i],limit,kind));
 }else if(a&&typeof a==="object"){
  assert.deepEqual(Object.keys(a),Object.keys(b));
  for(const k in a)same(a[k],b[k],limit,kind);
 }else assert.equal(a,b,kind);
}
for(const [i,{data:a}] of old.sight.entries()){
 const b=next.sight[i].data;
 for(const key of ["topology","plan","anchors","marks","transit","draw","tri","light"])
   assert.deepEqual(b[key],a[key],key);
 same(a.pos,b.pos,.025,"warmStart");
 same(a.dry,b.dry,.001,"dry");
 same(a.wet,b.wet,.001,"wet");
 assert.notEqual(b.vertexDigest,a.vertexDigest,"candidate did not change shell geometry");
}
const result={measuredMaxDelta:max,elapsedMs:performance.now()-begin,renders:renders.map(({run,sight})=>({run,sight:sight.map(({path,data})=>({
 path,pos:data.pos,dryProbes:data.dry.length,oldLegals:data.dry.filter(x=>x[2]&&x[3]).length,
 wetProbes:data.wet.length,draw:data.draw,tri:data.tri,light:data.light,vertexDigest:data.vertexDigest,topology:data.topology,sameCollider:data.sameCollider
}))})),footprints:"measured in isolated browser; not Android FPS"};
writeFileSync(out+"/live.json",JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify(result,null,2));
