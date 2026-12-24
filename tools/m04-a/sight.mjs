import assert from "node:assert/strict";
import {xyz,round,hostMesh} from "./survey.mjs";
import {digest} from "./pins.mjs";

export function styleEvidence(base,layer,plan,zones){
  const {scene,T}=base, data=[];
  for(const [j,patch] of plan.islands.entries()){
    const effects=[];
    function item(mesh,i,kind,was,tint){
      const matrix=new T.Matrix4(),pos=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
      mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld);matrix.decompose(pos,q,s);
      const geometry=mesh.geometry,attr=geometry.attributes.position,p=new T.Vector3(),box=new T.Box3();
      for(let k=0;k<attr.count;k++)box.expandByPoint(p.fromBufferAttribute(attr,k).applyMatrix4(matrix));
      effects.push({kind,tile:mesh.name,slot:i,material:mesh.material.name,
        pivot:[0,0,0],xyz:xyz(pos),q:q.toArray().map(v=>round(v,8)),scale:xyz(s),
        staticAABB:[xyz(box.min),xyz(box.max)],previous:was,actual:tint,collision:"unchanged R8 plots proxy"});
    }
    for(const anchor of zones[j].anchors.slice(0,2)){
      const host=hostMesh(scene,...anchor)[0];
      assert(layer.rocks.has(host.mesh));
      item(host.mesh,host.index,anchor[0]+"."+anchor[1],"Rocks","lichen shader root only");
    }
    for(const c of layer.crowns.slice(2*j,2*j+2)){
      assert(c.mesh.name.startsWith("cc0/CommonTree_"));
      const tint=new T.Color();c.mesh.getColorAt(c.i,tint);
      assert.equal(tint.getHex(),patch.crown.tint);
      item(c.mesh,c.i,zones[j].anchors[2].slice(0,2).join("."),c.was.getHexString(),tint.getHexString());
    }
    const ground=[],points=new Set(),seam=new Map();
    const [x0,z0,x1,z1]=patch.bounds;
    const old=new Map();
    let originalSeamDelta=0;
    const marks=new Map();
    for(const m of layer.paints){if(!marks.has(m.rgb))marks.set(m.rgb,[]);marks.get(m.rgb).push(m);}
    scene.traverse(o=>{
      if(!o.isLOD)return;
      const near=o.levels[0]?.object,g=near?.geometry,{position,color}=g?.attributes??{};
      if(!marks.has(color))return;
      const cells=[];
      for(const mark of marks.get(color)){
        const {i,was}=mark,x=position.getX(i),z=position.getZ(i);
        if(x<=x0||x>=x1||z<=z0||z>=z1)continue;
        const actual=[color.getX(i),color.getY(i),color.getZ(i)];
        const key=x+","+z;
        if(seam.has(key))assert.deepEqual(actual,seam.get(key),"Two different colours at the tile seam");
        if(old.has(key))originalSeamDelta=Math.max(originalSeamDelta,...was.toArray().map((v,i)=>Math.abs(v-old.get(key)[i])));
        old.set(key,was.toArray());
        seam.set(key,actual);
        cells.push([x,position.getY(i),z,was.toArray(),actual]);points.add(key);
      }
      if(cells.length)ground.push({center:xyz(o.position),local:xyz(near.position),material:near.material.name,
        sharedAttributes:o.levels[1].object.geometry.attributes.color===color,rows:cells.length,sha256:digest(cells)});
    });
    assert.equal(points.size,patch.washes.length);
    data.push({site:patch.site,effects,ground,samples:points.size,maxSeamDeltaBefore:round(originalSeamDelta,8),maxSeamDeltaAfter:0,seamCopies:ground.reduce((s,r)=>s+r.rows,0)-points.size});
  }
  return data;
}

// Actual CPU rays against the old terrain LOD and local CC0 rock / tree meshes.
// This deliberately does not claim pixel visibility through grass, fog, FX or postprocess.
export function sightEvidence(base,layer,originals,zones,cameraEvidence){
  const {scene,T}=base;
  const camera=new T.PerspectiveCamera(42,16/9,.07,950),p=new T.Vector3(),m=new T.Matrix4();
  const geometry=new Map(),all=[],floors=[];
  scene.traverse(o=>{
    if(o.isLOD&&o.levels[0]?.object?.material?.name==="valley-floor"&&
      o.position.x>=-85&&o.position.x<=32&&o.position.z>=75&&o.position.z<=190)floors.push(o);
    if(!o.isInstancedMesh||!/^cc0\/(Rock_Medium_|CommonTree_|Pine_)/.test(o.name))return;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);p.setFromMatrixPosition(m);
      if(p.x< -76||p.x>10||p.z<96||p.z>149||p.y<1)continue;
      const a=new T.Mesh(o.geometry,o.material);a.matrixAutoUpdate=false;a.matrix.copy(m);a.updateMatrixWorld(true);
      all.push({a,batch:o,root:xyz(p)});
    }
  });
  function top(mesh,i){
    let key=geometry.get(mesh);
    if(!key){key=[];geometry.set(mesh,key);}
    if(!key[i]){
      const pos=mesh.geometry.attributes.position;
      mesh.getMatrixAt(i,m);m.premultiply(mesh.matrixWorld);
      const highest=new T.Vector3(0,-Infinity,0);
      for(let k=0;k<pos.count;k++){
        p.fromBufferAttribute(pos,k).applyMatrix4(m);
        if(p.y>highest.y)highest.copy(p);
      }
      key[i]=highest;
    }
    return key[i];
  }
  const records=[];
  for(const [j,zone] of zones.entries()){
    const views=originals[j].cameras;
    const tests=[];
    for(const [index,v] of views.entries()){
      camera.position.fromArray(v.position);camera.lookAt(...v.target);camera.fov=v.fov;
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      base.terrain(0);base.lod(camera,0,false);layer.update(camera,0,false);
      const objects=all.filter(o=>o.batch.visible).map(o=>o.a);
      for(const floor of floors){floor.update(camera); objects.push(floor.levels[floor.getCurrentLevel()].object);}
      const cast=new T.Raycaster(),q=new T.Vector3(),eye=camera.position;
      const inFrame=point=>{q.copy(point).project(camera);return Math.abs(q.x)<1&&Math.abs(q.y)<1&&Math.abs(q.z)<1;};
      let tested=0,clear=0,first;
      const tile=layer.tiles[j];
      for(const b of tile.batches){
        if(!b.mesh.name.endsWith("/0"))continue;
        for(let k=0;k<b.mesh.count;k++){
          const tip=top(b.mesh,k);
          if(!inFrame(tip))continue;
          const distance=eye.distanceTo(tip); tested++;
          cast.set(eye,q.copy(tip).sub(eye).normalize()); cast.near=.07;cast.far=distance-.01;
          if(!cast.intersectObjects(objects,false).length){clear++;first??=xyz(tip);}
        }
      }
      const rocks=zone.anchors.slice(0,2).map(a=>hostMesh(scene,...a)[0].root);
      const hit=[];
      for(const stone of all.filter(a=>a.batch.visible&&rocks.some(pt=>pt.every((v,i)=>Math.abs(v-a.root[i])<.00005)))){
        const center=new T.Box3().setFromObject(stone.a,true).getCenter(new T.Vector3());
        if(!inFrame(center))continue;
        cast.set(eye,q.copy(center).sub(eye).normalize());cast.far=eye.distanceTo(center)+6;
        const impact=cast.intersectObjects(objects,false)[0];
        if(impact?.object===stone.a)hit.push(xyz(impact.point));
      }
      tests.push({index,level:tile.level(),testedTips:tested,clearTips:clear,firstClearXYZ:first,rockFacesXYZ:hit});
    }
    assert(tests[1].clearTips>=2&&tests[5].clearTips===0,JSON.stringify(tests));
    // Locate a partial cull on a short real-camera pan using the measured per-LOD sphere.
    const baseView=views[0];
    const look=new T.Vector3(...baseView.target).sub(new T.Vector3(...baseView.position));
    const up=new T.Vector3(0,1,0);
    function at(angle){
      const pose={position:baseView.position,target:look.clone().applyAxisAngle(up,angle*Math.PI/180)
          .add(new T.Vector3(...baseView.position)).toArray(),fov:baseView.fov};
      return {angle,pose,cpu:cameraEvidence(base,layer,pose)};
    }
    const scan=[];
    for(let a=0;a<=126;a+=2)scan.push(at(a));
    const edge=scan.find((v,i)=>i>0&&v.cpu.tileObjects[j]===0&&scan[i-1].cpu.tileObjects[j]>0);
    assert(edge,"No measured batch edge");
    const sweep=Array.from({length:9},(_,i)=>at(edge.angle-10+i*2));
    assert(sweep[0].cpu.tileObjects[j]>0&&sweep.at(-1).cpu.tileObjects[j]===0);
    records.push({site:zone.id,tests,sweep,
      scope:"Static clipped apex rays through native terrain and nearby old tree and rock geometry only. No screen or GPU inference."});
  }
  return records;
}
