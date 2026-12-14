// DEV-only joint mounting. One existing host tick for the gate. No crop state,
// water flow, permanent map records or production registry changes.
import * as T from "three";
import type R from "@dimforge/rapier3d-compat";
import {check} from "../../src/core/protocol";
import {reserveMeadow} from "../../src/nature";
import type {Physics} from "../../src/physics";
import {mountContact,readLayer,contactFit,boxes,type PacketCache} from "./rural-contact";
import {fieldFrame,type Model,type Instance,type XYZ} from "./rural-frame";
import {ruralSection} from "./rural-section";
type Slot={kind:string;at:XYZ;axis:XYZ};
type Row=Instance & {anchors:Record<string,Slot>};
type Staged=Model & {params:{growth_stage:string};lods:{lod1:Model["lods"]["lod0"]}};
type Batch={instances:Row[];models:Record<string,Staged>;schema:string;state:string};
type Socket={child:string;mount:string};
type Rig=Awaited<ReturnType<typeof mountContact>>;
const down=new T.Vector3(0,-1,0);

function shareTextures(cache:PacketCache,files:Record<string,Uint8Array>){
  const refs=new Map<string,T.Texture>();
  const seen=new Set<T.Texture>();
  for(const [id,root] of cache){
    const data=files[id],n=new DataView(data.buffer,data.byteOffset).getUint32(12,true);
    const doc=JSON.parse(new TextDecoder().decode(data.subarray(20,20+n)));
    root.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      for(const mat of [o.material].flat()){
        const map=mat.map as T.Texture|undefined;
        if(!map)continue;
        const matches=doc.images.filter((i:{name:string})=>i.name===map.name);
        check(matches.length===1 && /^\.\.\/textures\/[0-9a-f]{64}\.png$/.test(matches[0].uri),
          "ambiguous garden atlas");
        const k=JSON.stringify([matches[0].uri,map.wrapS,map.wrapT,map.magFilter,map.minFilter,
          map.colorSpace,map.flipY,map.matrix.elements]);
        seen.add(map);
        if(!refs.has(k))refs.set(k,map);
        else if(map!==refs.get(k)){map.dispose();mat.map=refs.get(k);}
      }
    });
  }
  return {decoded:seen.size,bound:refs.size};
}

function clear(cache:PacketCache){
  const maps=new Set<T.Texture>();
  for(const root of cache.values())root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    o.geometry.dispose();
    for(const m of [o.material].flat()){
      if(m.map)maps.add(m.map);m.dispose();
    }
  });
  maps.forEach(t=>t.dispose());cache.clear();
}


// Rectangle footprints in the actual gate frame, not an entire district or
// even an entire reserve. Account for wind and the 130 mm blade spread.
function clearGarden(scene:T.Scene,rows:Row[],models:Batch["models"]){
  const gate=rows.find(r=>models[r.modelId].local.asset_type==="fence_gate")!;
  const centre=new T.Vector3(...gate.position);
  const frame=fieldFrame(gate,"fence_gate"), inv=frame.clone().invert();
  const margin=.46;
  const rects=rows.map(row=>{
    const model=models[row.modelId], q=fieldFrame(row,model.local.asset_type);
    const origin=new T.Vector3(...row.position).sub(centre);
    const box=new T.Box2();
    for(const b of model.local.collision_boxes)
      for(const x of [b.min[0],b.max[0]])for(const y of [b.min[1],b.max[1]])
        for(const z of [b.min[2],b.max[2]]){
          const p=new T.Vector3(x,y,z).applyQuaternion(q).add(origin).applyQuaternion(inv);
          box.expandByPoint(new T.Vector2(p.x,p.z));
        }
    return box.expandByScalar(margin);
  });
  const gateBox=rects[rows.indexOf(gate)];
  rects.push(new T.Box2(new T.Vector2(gateBox.min.x,Math.min(...rects.map(b=>b.min.y))),
    new T.Vector2(gateBox.max.x,gateBox.max.y+.65)));
  const bounds=new T.Box2(),p=new T.Vector3(),xz=new T.Vector2();
  for(const b of rects)for(const x of [b.min.x,b.max.x])for(const z of [b.min.y,b.max.y]){
    p.set(x,0,z).applyQuaternion(frame).add(centre);
    bounds.expandByPoint(xz.set(p.x,p.z));
  }
  return reserveMeadow(scene,{bounds:[bounds.min.x,bounds.min.y,bounds.max.x,bounds.max.y],
    contains(x,z){
      p.set(x,centre.y,z).sub(centre).applyQuaternion(inv);xz.set(p.x,p.z);
      return rects.some(r=>r.containsPoint(xz));
    }});
}

export async function mountGarden(scene:T.Scene,phys:Physics,batch:Batch,sockets:Socket[],
      files:Record<string,Uint8Array>,height:(x:number,z:number)=>number) {
  check(import.meta.env.DEV && batch.schema==="windstars.forge.rural-candidate.2" &&
    batch.state==="HOLD","only isolated field trials");
  const cache:PacketCache=new Map(),rigs=new Map<string,Rig>();
  const beds=new Map<string,Slot>(),links=new Map<string,string>();
  const groups:T.LOD[]=[], contacts:R.Collider[]=[];
  const vegetation:Row[]=[],structures:Row[]=[];
  const survey:Record<string,ReturnType<typeof contactFit>>={};
  const roots=[],channels=[];
  const own=new Set<string>();
  const counters={nearTriangles:0,farTriangles:0,contactless:0};
  const get=(r:Row)=>{
    const m=batch.models[r.modelId];check(m?.id===r.modelId && m.approved===false,"bad model binding");return m;
  };
  let cover:ReturnType<typeof reserveMeadow>|undefined;
  function remove(){
    cover?.release();
    groups.forEach(x=>scene.remove(x));
    contacts.forEach(x=>phys.world.removeCollider(x,false));
    rigs.forEach(x=>x.release());
    clear(cache);phys.world.updateSceneQueries();
  }
  for(const i of batch.instances){
    check(!own.has(i.instanceId),"duplicate field member");own.add(i.instanceId);
    const m=get(i),kind=m.local.asset_type;
    if(/^crop_(corn|carrot|wheat|cabbage)$/.test(kind)){vegetation.push(i);continue;}
    check(["farm_plot","wooden_fence","fence_gate","irrigation_trough"].includes(kind),"unreviewed accessory");
    structures.push(i);
    survey[i.instanceId]=contactFit(m,i,(x,z)=>phys.surface(x,height(x,z),z));
    if(kind==="farm_plot")for(const [key,socket] of Object.entries(i.anchors)){
      if(socket.kind!=="mount")continue;
      check(key.startsWith(i.instanceId+"/crop_slot_")&&!beds.has(key),"slot ownership");
      beds.set(key,socket);
    }
    if(kind==="irrigation_trough")channels.push(ruralSection(m,i));
  }
  const keys=new Set<string>();
  for(const {child,mount} of sockets){
    check(!links.has(child)&&!keys.has(mount)&&beds.has(mount),"unknown or duplicate crop slot");
    links.set(child,mount);keys.add(mount);
  }
  check(vegetation.length===links.size && links.size===beds.size && structures.filter(i=>
    get(i).local.asset_type==="fence_gate").length===1,"unbound field");
  const start=performance.now();
  try{
    for(const inst of structures){
      const rig=await mountContact(scene,phys,get(inst),inst,files,height,cache);
      rigs.set(inst.instanceId,rig);
    }
    const gate=rigs.get(structures.find(i=>get(i).local.asset_type==="fence_gate")!.instanceId)!;
    let staticError=0;
    rigs.forEach(r=>{staticError=Math.max(staticError,r.state().positionErrorM);});
    // Resolve each staged crop against the real raised soil. No field averaging.
    // Do all vertical contact rays before adding any plant collider.
    const solid:{point:T.Vector3;q:T.Quaternion;size:T.Vector3}[]=[];
    for(const row of vegetation){
      const m=get(row),frame=fieldFrame(row,m.local.asset_type),centre=new T.Vector3(...row.position);
      const at=beds.get(links.get(row.instanceId)??"");
      check(at && centre.distanceTo(new T.Vector3(...at.at))<1e-5,"crop not seated at its own socket");
      const group=new T.LOD();group.name=row.instanceId;
      group.position.copy(centre);group.quaternion.copy(frame);
      const ground=new Map<string,T.Vector3>();
      let under=0;
      for(const k of ["lod0","lod1"] as const){
        const layer=m.lods[k];
        const mesh=await readLayer(layer,files,cache);
        let tri=0,count=0;
        mesh.traverse(node=>{
          if(!(node instanceof T.Mesh))return;
          const geo=node.geometry;
          tri+=geo.index.count/3;
          const pos=geo.getAttribute("position");
          for(let j=0;j<pos.count;j++){
            const point=node.localToWorld(new T.Vector3().fromBufferAttribute(pos,j));
            if(point.y>.0001)continue;
            check(point.y>=-.012,"buried plant mesh");under=Math.max(under,-point.y);
            count++;point.y=0;
            ground.set([point.x,point.z].join(","),point);
          }
        });
        check(count>0 && tri>0,"floating or empty plant");
        if(k==="lod0")counters.nearTriangles+=tri;else counters.farTriangles+=tri;
        group.addLevel(mesh,k==="lod0"?0:7,.10);
      }
      let mismatch=0;
      for(const point of ground.values()){
        point.applyQuaternion(frame).add(centre);point.y+=.03;
        const error=Math.abs(phys.ray(point,down,.20)-.03);
        check(error<.001,"plant root misses ridge: "+row.instanceId);mismatch=Math.max(mismatch,error);
      }
      const col=m.lods.col as {mode?:string;sha256?:string};
      const shape=m.local.collision_boxes;
      if(m.params.growth_stage==="seedling"){
        check(col.mode==="none" && !col.sha256 && !shape.length,"invalid seedling contact");
        counters.contactless++;
      }else{
        check(col.sha256 && shape.length===1,"missing crop contact");
        const proxy=await readLayer(m.lods.col,files,cache);
        const bodies=boxes(proxy),b=bodies[0],lo=new T.Vector3(...shape[0].min),hi=new T.Vector3(...shape[0].max);
        check(bodies.length===1 && b.centre.distanceTo(lo.clone().lerp(hi,.5))<1e-4 &&
          b.size.distanceTo(hi.sub(lo))<1e-4 && Math.abs(lo.y)<1e-5,"crop collider dimensions");
        solid.push({point:b.centre.clone().applyQuaternion(frame).add(centre),q:frame.multiply(b.rotation),size:b.size});
      }
      roots.push({id:row.instanceId,count:ground.size,under_m:under,miss_m:mismatch});
      groups.push(group);
    }
    const atlas=shareTextures(cache,files);
    for(const {point,size,q} of solid){
      const c=phys.box(point.x,point.y,point.z,size.x,size.y,size.z);contacts.push(c);c.setRotation(q);
      staticError=Math.max(staticError,point.distanceTo(c.translation()));
    }
    groups.forEach(g=>scene.add(g));phys.world.updateSceneQueries();
    cover=clearGarden(scene,structures,batch.models);
    const info={survey,roots,channels,counters,staticError,atlas,buffers:cache.size,
      cropBoxes:contacts.length,structures:rigs.size,mount_ms:performance.now()-start};
    return {remove,gate,info,groups,rigs,cover};
  }catch(e){remove();throw e;}
}
