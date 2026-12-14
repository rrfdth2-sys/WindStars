import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
import {pilot} from "./network-controls.mjs";

const [cooked,output]=process.argv.slice(2);
assert(cooked&&output,"usage: node tests/g07-m01-wall-provenance.mjs exact-districts.json receipt.json");
const districts=JSON.parse(readFileSync(cooked));
const districtSha=createHash("sha256").update(JSON.stringify(districts)).digest("hex");
assert.equal(districtSha,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d");
const start=[-134,-9.7,-91,"L-1"];
await withBrowser(async page=>{
  await page.addInitScript(({districts,start})=>sessionStorage.setItem("windstars.studio.trial.2",
    JSON.stringify({id:"windstars-underground-review",districts,start,hour:14,weather:0})),{districts,start});
  await pilot(page,{url:"/?studio=2",start:[start[0],start[2]]});
  const data=await page.evaluate(async()=>{
    const R=(await import("/tests/g07-m01-rapier-ref.fixture.ts")).default;
    const {phys,scene,p,waters,world}=debug,V=p.constructor, r=v=>+v.toFixed(5);
    const rock=scene.getObjectByName("network/rock"),geom=rock.geometry;
    const renderVertices=geom.attributes.position.array,renderIndices=geom.index.array;
    const candidates=[];
    phys.world.forEachCollider(c=>{
      const s=c.shape;
      if(s?.vertices?.length!==renderVertices.length||s?.indices?.length!==renderIndices.length)return;
      if(s.indices.every((v,i)=>v===renderIndices[i])&&s.vertices.every((v,i)=>v===renderVertices[i]))candidates.push(c);
    });
    const matched=candidates[0];
    if(candidates.length!==1)throw Error("STOCK_RENDER_COLLIDER_MATCH:"+candidates.length);
    const rays=[], owners=new Map();
    function owner(c){
      if(owners.has(c.handle))return owners.get(c.handle);
      const matches=[], sv=c.shape.vertices, si=c.shape.indices;
      if(sv&&si)scene.traverse(o=>{
        const pv=o.geometry?.attributes?.position?.array, ii=o.geometry?.index?.array;
        if(pv?.length===sv.length&&ii?.length===si.length&&pv.every((v,i)=>v===sv[i])&&ii.every((v,i)=>v===si[i]))
          matches.push({name:o.name,vertices:pv.length/3,triangles:ii.length/3});
      });
      owners.set(c.handle,matches);
      return matches;
    }
    function ray(x,y,z,d,m){
      const a=new R.Ray(new V(x,y,z),new V(...d));
      const hit=phys.world.castRayAndGetNormal(a,m,true,undefined,undefined,phys.capsule);
      return hit?{distance:r(hit.timeOfImpact),stockShell:hit.collider.handle===matched.handle,
        shapeType:hit.collider.shape.type, colliderPosition:Object.values(hit.collider.translation()).map(n=>r(n)), extent:hit.collider.shape.halfExtents??null, shapeIndices:hit.collider.shape.indices?.length??null, owner:owner(hit.collider), feature:hit.featureId??null,normal:[hit.normal.x,hit.normal.y,hit.normal.z].map(r)}:null;
    }
    for(const x of [-134.125,-134,-133.875,-132.75]){
      for(const y of [-9.45,-8.7,-8,-7.45])rays.push({x,y,hit:ray(x,y,-91,[0,0,1],5)});
    }
    const profile=[];
    for(const x of [-137,-135.5,-134,-132.5,-131])for(const z of [-88.5,-88,-87.5,-87,-86,-85,-82,-78,-74,-70]){
      const foot=ray(x,-9.08,z,[0,-1,0],1.5),
        y=foot?-9.08-foot.distance:-9.7, q=new V(x,y,z), h=ray(x,y+.085,z,[0,1,0],12);
      profile.push({x,z,floor:foot?r(y):null,roof:h?r(h.distance+.085):null,
        stand:!!foot&&phys.canStand(q),dry:!waters.sample(q,1),region:world.locate(q,0).region});
    }
    const vertex=matched.shape.vertices;
    const triangleTypes={wall:0,floorOrRoof:0,sloped:0};
    for(let i=0;i<renderIndices.length;i+=3){
      const pos=[0,1,2].map(j=>vertex.subarray(renderIndices[i+j]*3,renderIndices[i+j]*3+3));
      if(pos.every(v=>v[2]===-88)&&Math.max(...pos.map(v=>v[0]))>=-137&&Math.min(...pos.map(v=>v[0]))<=-131)triangleTypes.wall++;
      if(pos.every(v=>v[1]===pos[0][1]))triangleTypes.floorOrRoof++;
      else triangleTypes.sloped++;
    }
    return {rays,profile,triangleTypes,matched:candidates.length,colliderVertices:renderVertices.length/3,
      colliderTriangles:renderIndices.length/3,hasRegionalStock:!!rock.userData.regionalShell?.cells,
      localKeys:localStorage.length,sessionTrialOnly:sessionStorage.getItem("windstars.studio.trial.2")!==null};
  });
  assert(data.hasRegionalStock&&data.localKeys===0&&data.sessionTrialOnly);
  assert(data.rays.filter(p=>p.x>=-134).every(s=>s.hit&&!s.hit.stockShell&&s.hit.owner.length===1&&s.hit.owner[0].name==="network/geology"&&Math.abs(s.hit.distance-3)<.002),JSON.stringify(data.rays));
  assert(data.profile.some(s=>s.z>=-86&&!s.stand));
  const report={mode:"B22 stock render and shape provenance; no mutation",districtSha,start,...data,
    testCut:"NOT RUN",actualConnector:"HOLD"};
  writeFileSync(output,JSON.stringify(report,null,2)+"\n");
  console.log(JSON.stringify({triangleTypes:data.triangleTypes,vertices:data.colliderVertices,triangles:data.colliderTriangles,
    matched:data.matched,nonstand:data.profile.filter(q=>!q.stand).length}));
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
