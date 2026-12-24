import assert from "node:assert/strict";
import * as T from "three";
import {digest,json,pins} from "./pins.mjs";
export const round=(v,d=5)=>Number(v.toFixed(d)),xyz=p=>p.toArray().map(v=>round(v));
export const span=(x,z,a,b)=>{
  const [u,v]=a,[r,s]=b,dx=r-u,dz=s-v,t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-u-t*dx,z-v-t*dz);
};
export function railBounds(base,bounds) {
  const [x0,z0,x1,z1]=bounds;
  // Compare against the entire rectangle enlarged by half each original sample interval.
  // The maximum edge interpolation residual of the upstream millimetre survey is also reserved.
  function distance([x,y,z]){return Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));}
  const nearest=rows=>rows.reduce((a,b)=>a.lowerM<b.lowerM?a:b);
  const lines=base.axes.map(({id,line,layer,poses})=>{
    const steps=poses.slice(1).map((p,i)=>new T.Vector3(...p).distanceTo(new T.Vector3(...poses[i])));
    const nearestPoint=poses.reduce((a,b)=>distance(a)<distance(b)?a:b);
    const pad=Math.max(...steps)/2+.002;
    return {line,edge:id,layer,witnessXYZ:nearestPoint,lowerM:round(distance(nearestPoint)-pad,3)};
  });
  const station=s=>({id:s.id??s.node,xyz:s.xyz,lowerM:round(distance(s.xyz),3)});
  const result={
    axes:lines.length,surface:nearest(lines.filter(l=>l.layer==="L0")),below:nearest(lines.filter(l=>l.layer!=="L0")),
    yardBerths:nearest(base.survey.berths.map(station)),station:nearest(base.survey.stations.map(station)),
    northBank:station(base.survey.stations.find(s=>s.id==="m02.mirror-lake.north-bank")),
    creekwind:station(base.survey.stations.find(s=>s.id==="m02.creekwind-sw")),
    closedBuffer:station({id:base.survey.gap.buffer,xyz:base.survey.gap.bufferXYZ})
  };
  assert(result.surface.lowerM>65&&result.yardBerths.lowerM>250&&result.northBank.lowerM>150&&result.creekwind.lowerM>260);
  return result;
}
export function field(base){
  const {land,waters,phys,R}=base;
  // Exact rendered metre-cell triangles, including the float32 narrowing in land.terrain and Physics.stream.
  const h=(x,z)=>Math.fround(land.height(x,z)),cache=new Map();
  function height(x,z){
    const i=Math.floor(x),j=Math.floor(z),key=i+","+j;
    if(!cache.has(key))cache.set(key,[h(i,j),h(i+1,j),h(i,j+1),h(i+1,j+1)]);
    const [a,b,c,d]=cache.get(key),u=x-i,v=z-j;
    return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
  }
  const point=(x,z)=>new T.Vector3(x,height(x,z),z);
  const yaw=new T.Quaternion(),down=new T.Vector3(0,-1,0);
  const wet=(x,y,z)=>[0,10.35,60].some(t=>waters.surface(x,z,t)||waters.sample({x,y:y+.02,z},t,.03));
  const live=c=>c.handle!==phys.capsule.handle&&c.isEnabled()&&!c.isSensor();
  const ground=(x,z)=>{
    const p=point(x,z);phys.stream(p);
    const tile=phys.chunks.get(Math.floor(x/32)+","+Math.floor(z/32));
    const h=phys.world.castRayAndGetNormal(new R.Ray(p.clone().addScaledVector(down,-2),down),4,true,
      undefined,undefined,undefined,undefined,c=>live(c)&&c.handle===tile[0].handle);
    assert(h,"No old support at "+[x,z]);
    return {p,normalY:h.normal.y,err:Math.abs(h.timeOfImpact-2),hitY:p.y+2-h.timeOfImpact};
  };
  function free(p){
    return !phys.world.intersectionWithShape(p.clone().add(new T.Vector3(0,.92,0)),yaw,phys.capsule.shape,
      undefined,undefined,phys.capsule,undefined,live);
  }
  return {height,point,wet,ground,free,live};
}
export function hostMesh(scene,kind,index,model){
  const [x,z]=json("src/world/plots.json")[kind][index],arr=[];
  scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!mesh.name.startsWith("cc0/"+model+"/"))return;
    for(let i=0;i<mesh.count;i++){
      const matrix=new T.Matrix4();mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld);
      const center=new T.Vector3().setFromMatrixPosition(matrix);
      if(Math.hypot(x-center.x,z-center.z)>.00002)continue;
      const item=new T.Mesh(mesh.geometry,mesh.material);item.matrixAutoUpdate=false;
      item.matrix.copy(matrix);item.updateMatrixWorld(true);
      arr.push({item,mesh,index:i,model,root:xyz(center)});
    }
  });
  assert(arr.length,"Original plot no longer mounted "+kind+"."+index);return arr;
}
export function census(scene) {
  const materials=new Set(),geo=new Set();
  let pointLights=0,meshObjects=0,instances=0,triangles=0,instancedDraws=0;
  scene.traverse(o=>{
    if(o.isPointLight)pointLights++;
    if(!o.isMesh)return;
    meshObjects++;
    if(o.isInstancedMesh){instances+=o.count;instancedDraws++;}
    for(const m of [].concat(o.material))materials.add(m);
    geo.add(o.geometry);
    const n=o.geometry.index?.count??o.geometry.attributes.position?.count??0;
    triangles+=(o.isInstancedMesh?o.count:1)*Math.floor(n/3);
  });
  return {materials:materials.size,geometries:geo.size,meshObjects,instancedDraws,instances,triangles,pointLights};
}
export function sceneStamp(base,zone) {
  const {scene,phys,T}=base,{height,ground,free,point,wet}=field(base);
  const [x0,z0,x1,z1]=zone.bounds;
  const raw=[],cells=[],contacts=[];
  let count=0,legal=0,capsuleClear=0,maxError=0,minNormal=1,water=0,pathMin=Infinity;
  const ref=point(...zone.center);phys.stream(ref);
  for(let iz=Math.floor(z0/32);iz<=Math.floor(z1/32);iz++)for(let x=x0;x<=x1;x+=.5)
    for(let z=Math.max(z0,iz*32);z<=z1&&z<(iz+1)*32;z+=.5){
    const {p,normalY,err,hitY}=ground(x,z);assert.equal(base.land.area(x,z,p.y),0);
    maxError=Math.max(maxError,err);minNormal=Math.min(minNormal,normalY);
    const dry=!wet(x,p.y,z),can=phys.canStand(p),open=free(p);
    pathMin=Math.min(pathMin,base.land.path(x,z));count++;water+=+!dry;legal+=+can;capsuleClear+=+open;
    cells.push([x,p.y,z]);raw.push([x,z,p.y,hitY,normalY,can,open,dry]);
  }
  assert(maxError<.00004&&water===0&&pathMin>3.5&&legal>count*.45);
  phys.stream(ref);phys.world.updateSceneQueries();
  const sceneCounts=census(scene),colliders=phys.world.colliders.len(),bodies=phys.world.bodies.len();
  const sources=zone.anchors.flatMap(([kind,index,model])=>hostMesh(scene,kind,index,model).map(v=>{
    const box=new T.Box3().setFromObject(v.item,true);
    const [x,z]=json("src/world/plots.json")[kind][index];
    const occ=base.nature.blockers.find(b=>Math.hypot(x-b[0],z-b[1])<.00001);
    assert(occ);
    const m=v.item.matrixWorld,q=new T.Quaternion(),scale=new T.Vector3();m.decompose(new T.Vector3(),q,scale);
    return {plot:kind+"."+index,asset:"qtn:nature:"+model,approvedRole:kind==="stones"?"rock / box":"tree / trunk",
      collisionOwner:"existing E09 scenery blockers → Physics.stream cylinder",tile:v.mesh.name.split("/").slice(-3).map(Number),
      lod:kind==="plants"?["CommonTree_1","CommonTree_5"]:["authored mesh + distance cull"],
      trs:{pivot:[0,0,0],xyz:v.root,quaternionXYZW:q.toArray().map(a=>round(a,8)),scale:xyz(scale)},
      model,mesh:v.mesh.name,material:v.mesh.material.name,ref:v.index,xyz:v.root,ground:round(height(x,z)),
      triangles:(v.mesh.geometry.index?.count??v.mesh.geometry.getAttribute("position").count)/3,
      box:[xyz(box.min),xyz(box.max)],proxyRadius:round(occ[2]),proxyHeight:[round(occ[3]),round(occ[4])]};
  }));
  const cameras=zone.views.map(({eye,at,fov})=>{
    const p=point(...eye.slice(0,2)),q=point(...at.slice(0,2));
    assert(phys.canStand(p)&&free(p)&&!wet(p.x,p.y,p.z),"Camera footing "+eye);
    const from=p.clone().add(new T.Vector3(0,eye[2],0)),to=q.clone().add(new T.Vector3(0,at[2],0));
    return {position:xyz(from),target:xyz(to),fov,feet:xyz(p)};
  });
  const route=zone.walk.map(([x,z])=>xyz(point(x,z)));
  const start=base.land.sites[0],mark=(json("src/cartography/world.json").features.find(f=>f.id==="meadow-way"));
  for(const [x,,z] of route){
    const p=point(x,z);assert(phys.canStand(p)&&free(p)&&!wet(x,p.y,z),"Blocked route waypoint "+[x,z]);
    contacts.push([x,z,round(ground(x,z).normalY)]);
  }
  const trail=[100,105,110,115,120].map(z=>xyz(point(base.land.trail(z),z)));
  const aabb=new T.Box3();
  for(const [x,y,z] of cells)aabb.expandByPoint(new T.Vector3(x,y,z));
  const hosts=new T.Box3();for(const s of sources)for(const p of s.box)hosts.expandByPoint(new T.Vector3(...p));
  return {status:"PASS_NATIVE_R8_PRECONSTRUCTION",world:"windstars",lane:"M04-A",zone:zone.id,name:zone.name,bounds:zone.bounds,
    groundAABB:[xyz(aabb.min),xyz(aabb.max)],nearHostsAABB:[xyz(hosts.min),xyz(hosts.max)],
    source:{version:"R8 ON / Three r180 / WorldCore 0.4.0",blender:"pre-existing mounted E09 assets, no authored model at baseline"},
    test:"node tests/m04-a-survey.mjs",center:xyz(ref),pins,build:base.build,
    layer:"L0",district:base.land.sites[0][0],meshSpacingM:1,grid:{stepM:.5,samples:count,legal,capsuleClear,wet:water,
      minNormalY:round(minNormal),maxTerrainRapierErrorM:round(maxError,8),
      elevation:[round(Math.min(...cells.map(a=>a[1]))),round(Math.max(...cells.map(a=>a[1])))],
      pathFieldMin:round(pathMin),xyzSHA256:digest(cells),physicalSHA256:digest(raw)},
    priorPaths:{meadow:xyz(point(start[1],start[2])),meadowWay:mark.points[0],trail,description:"No authored road inside the bounds. Walk is a test itinerary over old dry ground only."},
    sources,cameras,route,contacts,rail:railBounds(base,zone.bounds),forge:base.forge,sceneCounts,colliders,bodies,
    note:"WorldCore, full rail, terrain, scenery, E10-B. CPU resource totals include inactive LODs. Includes Character and settlement. No renderer or installed packs. Draw calls, Android, screenshots NOT RUN."};
}
