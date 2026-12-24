// Local only. Export an editable, linked-mesh study from a measured and accepted private plan.
// The .blend and intermediate file contain source geometry. Neither belongs in the public branch.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {writeFileSync as write} from "node:fs";
import {withHost} from "./native-host.mjs";
import {pins,digest,json} from "./pins.mjs";
import {hostMesh} from "./survey.mjs";
import {atTurn} from "./entry.mjs";
import {sites} from "./sites.mjs";
const {createCanvas}=createRequire(import.meta.url)("@napi-rs/canvas");
const [recovery,atlas,planFile,before,local]=process.argv.slice(2);
assert(local&&local.endsWith(".private.json"),"RECOVERY ATLAS PLAN BEFORE LOCAL.private.json");
const plan=json(planFile),evidence=json(join(dirname(planFile),"native.json"));
assert.equal(evidence.status,"PASS_NATIVE_R8");assert.equal(evidence.build.sha256,pins.r8);
assert.equal(digest(plan),evidence.planSHA256);
await withHost(recovery,atlas,async base=>{
  const {T,scene,collection}=base;
  const {mountHabitat}=await base.mod("cartography/m04-a-surface");
  const overlay=mountHabitat(scene,collection,plan);
  scene.updateMatrixWorld(true);
  const meshes=[],groups=[],cameras=[],map=new Map(),images=new Map();
  const sources=evidence.source;
  const image=texture=>{
    if(!texture)return;
    if(!images.has(texture)){
      const source=texture.image;
      const {width:w,height:h}=source;
      const g=createCanvas(w,h).getContext("2d");
      g.drawImage(source,0,0,w,h);
      const data=g.getImageData(0,0,w,h).data;
      images.set(texture,([u,v])=>{
        const x=Math.min(w-1,Math.floor((u-Math.floor(u))*w));
        const y=Math.min(h-1,Math.floor((v-Math.floor(v))*h));
        const i=4*(x+w*y);
        return new T.Color(data[i]/255,data[i+1]/255,data[i+2]/255).convertSRGBToLinear();
      });
    }
    return images.get(texture);
  };
  const vertex=(g,i)=>new T.Vector3().fromBufferAttribute(g.attributes.position,i).toArray();
  function part(mesh,kind) {
    const g=mesh.geometry;
    if(map.has(g))return map.get(g);
    const key=meshes.length;
    const mat=mesh.material,attr=g.attributes;
    const xyz=[],rgb=[],mask=[],faces=Array.from(g.index.array);
    const sample=image(mat.map);
    for(let i=0;i<attr.position.count;i++){
      const p=vertex(g,i);
      const c=mat.color.clone();
      if(attr.color)c.multiply(new T.Color().fromBufferAttribute(attr.color,i));
      if(sample&&attr.uv)c.multiply(sample([attr.uv.getX(i),attr.uv.getY(i)]));
      // Use the source maps and actual vertex colours as local workshop swatches.
      // The game's painterly shading, dynamic wind, mist and lighting stay in R8.
      xyz.push(p);rgb.push(c.toArray());
      mask.push(kind.startsWith("bloom")?Number(p[1]>.8&&c.b>.7):1);
    }
    meshes.push({name:kind+"/"+(mat.name||"windflowers"),material:mat.name||"bloom",xyz,rgb,mask,faces});
    map.set(g,key);return key;
  }
  function floor(patch){
    const [x0,z0,x1,z1]=patch.bounds;
    const xyz=[],rgb=[],faces=[],mask=[],keys=new Map();
    scene.traverse(o=>{
      if(!o.isLOD||o.levels[0]?.object?.material?.name!=="valley-floor")return;
      const g=o.levels[0].object.geometry,attr=g.attributes;
      const pos=attr.position;
      if(pos.getX(0)>x1||pos.getZ(0)>z1||pos.getX(pos.count-1)<x0||pos.getZ(pos.count-1)<z0)return;
      for(let i=0;i<g.index.count;i+=3){
        const ids=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)];
        if(ids.some(j=>pos.getX(j)<x0||pos.getZ(j)<z0||pos.getX(j)>x1||pos.getZ(j)>z1))continue;
        for(const j of ids){
          const p=vertex(g,j),key=p.join("/");
          if(!keys.has(key)){
            keys.set(key,xyz.length); xyz.push(p); mask.push(0);
            rgb.push(new T.Color().fromBufferAttribute(attr.color,j).toArray());
          }
          faces.push(keys.get(key));
        }
      }
    });
    assert.equal(faces.length,(x1-x0)*(z1-z0)*6);
    return meshes.push({name:patch.site+"/original slope",material:"valley-floor",xyz,rgb,mask,faces})-1;
  }
  for(const [i,patch] of plan.islands.entries()){
    const tile=overlay.tiles[i],zone=sites.find(z=>z.id===patch.site);
    const placed=new Map();
    const append=(id,role,matrix,collision,through=2)=>{
      const group={site:patch.site,id,role,tile:tile.node.name,matrix:matrix.toArray(),collision,through,parts:[]};
      groups.push(group);return group;
    };
    const group=append(patch.site+".floor","original terrain",new T.Matrix4(),"Physics.stream terrain");
    group.parts.push({mesh:floor(patch),tint:[1,1,1]});
    for(const anchor of zone.anchors){
      const [kind,n,model]=anchor;
      const records=hostMesh(scene,...anchor);
      const old=append(patch.site+"."+kind+"."+n,"retained "+model,records[0].item.matrixWorld,
        "original "+kind+"."+n+" blocker");
      for(const row of records) {
        const color=new T.Color();
        if(row.mesh.instanceColor)row.mesh.getColorAt(row.index,color);
        old.parts.push({mesh:part(row.mesh,model),tint:color.toArray()});
      }
    }
    for(const b of tile.batches){
      const m=b.mesh,tint=new T.Color(),matrix=new T.Matrix4(),kind=b.stamps[0].kind;
      const index=part(m,kind);
      for(let k=0;k<m.count;k++){
        m.getMatrixAt(k,matrix);m.getColorAt(k,tint);
        const stamp=b.stamps[k],id=patch.plants.indexOf(stamp);
        assert(id>=0);
        if(!placed.has(id))placed.set(id,append(patch.site+".plant."+String(id).padStart(3,"0"),
          kind,matrix,"visual only",stamp.through));
        const parent=placed.get(id);
        assert.deepEqual(parent.matrix,matrix.toArray());
        parent.parts.push({mesh:index,tint:tint.toArray()});
      }
    }
    assert.equal(placed.size,patch.plants.length);
    const source=json(join(before,zone.id+"-before.json"));
    assert.equal(source.build.sha256,pins.r8);
    for(const [n,v] of [...source.cameras,atTurn(source)].entries()){
      const camera=new T.PerspectiveCamera(v.fov,16/9,.07,950);
      camera.position.fromArray(v.position);camera.lookAt(...v.target);camera.updateMatrixWorld(true);
      cameras.push({name:zone.id+".view."+n,fov:v.fov,world:camera.matrixWorld.toArray()});
    }
  }
  const record={lane:plan.lane,layer:"L0",world:plan.world,build:base.build,planSHA256:digest(plan),sources,
    cameras,meshes,groups,localOnly:true};
  write(local,JSON.stringify(record),{flag:"wx",mode:0o600});
  console.log("Local editable selection",groups.length,meshes.length,cameras.length);
  overlay.dispose();
});
