// Dry art mask and existing mesh/atlas identity. Shader execution and visual
// review are separate WebGL tests; this is not proof from strings alone.
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import * as T from "three";
const arg=process.argv[2];
assert(/^[a-z0-9][a-z0-9_-]{1,48}$/.test(arg));
const bytes=fs.readFileSync(".studio-build/f/production/"+arg+"/districts.json");
const district=JSON.parse(bytes).find(d=>d.id==="creekwind");
assert(district?.exterior);
const sha=x=>createHash("sha256").update(x).digest("hex");
const raw=fs.readFileSync("public/scenery.glb");
const jsonLength=raw.readUInt32LE(12);
const asset=JSON.parse(raw.subarray(20,20+jsonLength));
const rocks=asset.nodes.find(n=>n.name==="Rock_Medium_1");
const mat=asset.materials[asset.meshes[rocks.mesh].primitives[0].material];
const img=asset.images[asset.textures[mat.pbrMetallicRoughness.baseColorTexture.index].source];
const view=asset.bufferViews[img.bufferView], offset=28+jsonLength+view.byteOffset;
const png=raw.subarray(offset,offset+view.byteLength);
assert.equal(mat.name,"Rocks");
assert.equal(img.name,"Rocks_Diffuse.png");
assert.equal(sha(png),"781c4836f7e1f3bb80f983e4d28bd5803facd45dc53221bd752b5a2e38ef2f18");
const ssr=await createServer({configFile:false,appType:"custom",logLevel:"error",define:{__WS_PRIVATE_CREEK__:"false"},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:[district],id:district.id,start:district.start})};
try {
  const {terrain, beginLandmarks, riverPass, height, river}=await ssr.ssrLoadModule("/src/land.ts");
  const {ravineGeology}=await ssr.ssrLoadModule("/src/cartography/ravine-geology.ts");
  const {paintWorld,rockAtlas}=await ssr.ssrLoadModule("/src/render.ts");
  assert(riverPass);
  function make(active) {
    const scene=new T.Scene(), shapes=[];
    beginLandmarks();terrain(scene,active);
    scene.traverse(q=>{if(q.isMesh)shapes.push(q)});
    return {scene,shapes};
  }
  const A=make(false), B=make(true);
  assert.equal(A.shapes.length,B.shapes.length);
  const pools=new Set(), geoHash=createHash("sha256");
  let bytesExtra=0, masks=0, marks=0, deposits=0, vertices=0;
  for(let i=0;i<A.shapes.length;i++){
    const a=A.shapes[i].geometry,b=B.shapes[i].geometry;
    const clone=B.shapes[i], prev=A.shapes[i];
    assert.equal(prev.material.name, clone.material.name);
    assert.deepEqual(prev.position,clone.position);
    for(const k of ["position","normal","color"]){
      const base=a.getAttribute(k).array,next=b.getAttribute(k).array;
      assert.deepEqual(base,next);
      geoHash.update(next);
    }
    assert.deepEqual(a.index.array,b.index.array);
    geoHash.update(b.index.array);
    assert(!a.hasAttribute("ravineLithology"));
    const mask=b.getAttribute("ravineLithology");
    vertices+=b.getAttribute("position").count;
    if(!mask) continue;
    assert(clone.material.userData.ravineGeology);
    assert(mask.array instanceof Uint8Array&&mask.normalized);
    assert.equal(mask.itemSize,2);
    masks++;
    if(pools.has(mask))continue;
    pools.add(mask);bytesExtra+=mask.array.byteLength;
    const pts=b.getAttribute("position");
    let valid=0;
    for(let j=0;j<mask.count;j++) {
      const [x,y,z]=[pts.getX(j),pts.getY(j),pts.getZ(j)];
      const [rock,sediment]=[...mask.array.subarray(2*j,2*j+2)];
      if(!rock)continue;
      assert.deepEqual([rock,sediment],ravineGeology(x,y,z,height,river,riverPass.dry));
      assert(y>=1.28&&riverPass.dry(x,z)>=2.2&&Math.abs(z-river(x))>=5.6);
      valid++;
      if (sediment>=60) deposits++;
    }
    assert(valid>0);
    marks+=valid;
  }
  assert(masks>0 && masks<=28 && marks>900 && deposits>19);
  assert(bytesExtra<82000);
  // Static reference check only. The actual asset resolution & on-screen
  // shader compilation are exercised against the real build by Playwright.
  const collection=new T.Group(), texture=new T.Texture(), brush=new T.Texture();
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name:"Rocks",map:texture}));
  mesh.name="Rock_Medium_1"; collection.add(mesh);
  assert.equal(rockAtlas(collection),texture);
  const material=B.shapes.find(o=>o.material.userData.ravineGeology).material;
  const fallback=A.shapes.find(o=>o.material.name==="valley-floor").material;
  const build=()=>({uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader});
  const shader=build(), untouchedShader=build();
  const set=paintWorld(B.scene,brush,collection,0);
  paintWorld(A.scene,brush,new T.Group(),0);
  material.onBeforeCompile(shader);
  fallback.onBeforeCompile(untouchedShader);
  assert.equal(shader.uniforms.ravineStone.value,texture);
  assert.equal(shader.uniforms.uRockDetail.value,0);
  assert(shader.fragmentShader.includes("if(uRockDetail>.5"));
  assert(!untouchedShader.uniforms.ravineStone&&!untouchedShader.fragmentShader.includes("vLithology"));
  set(1);assert.equal(shader.uniforms.uRockDetail.value,1);
  set(0);assert.equal(shader.uniforms.uRockDetail.value,0);
  assert.deepEqual(ravineGeology(70,9,20,()=>49,()=>16,()=>99),[0,0]);
  assert.deepEqual(ravineGeology(165,0.28,20,()=>50,()=>16,()=>99),[0,0]);
  assert.deepEqual(ravineGeology(165,9,20,()=>50,()=>13,()=>1),[0,0]);
  console.log(JSON.stringify({proof:"windstars.v01.crag-look.1",physicsChanged:false,wetMaskUnchanged:true,scope:"Mesh attrs and shared map only; no physical test substituted",renderedTerrainObjects:A.shapes.length,terrainTotalVertices:vertices, terrainPositionsIndicesNormalsColors:geoHash.digest("hex"),rockMaskMeshes:masks,uniqueRockMaskBuffers:pools.size,maskBytes:bytesExtra,visiblyFlaggedVertices:marks,depositVertices:deposits,stockTexture:{license:"CC0-1.0 Quaternius, public/licenses/Quaternius-Nature.txt",name:img.name,sha256:sha(png),duplicatedTexture:false},controls:["no duplicate geometry or colliders", "off-region, water and road no effect", "low detail switch checks existing material hook", "actual shader compiled in separate production browser runs"],android:"NOT RUN",admission:"HOLD"},null,2));
}finally{await ssr.close()}
