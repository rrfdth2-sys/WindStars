// Private, additive trim for already mounted houses only. No world, actor,
// collider, storage or clock parameter. IDs, positions and pivots are borrowed.
import * as T from "three";
import layout from "../../checks/v01-f/e/layout.json";
import recipe from "./m04-c-cottages.json";
import seats from "./rustic-seats.json";
import fronts from "./rustic-fronts.json";
import {check} from "../../src/core/protocol";
import {Parts,point as p,X,Z,V} from "./m04-c-joinery";
import {roof,ridgeRows,type Form,type Pane} from "./m04-c-roof";
import {facade,leafFinish} from "./m04-c-facade";

type Lot=typeof recipe.lots[number];
type Source={
  root:T.Group;
  shell:T.Group;
  base:{max:number[];min:number[]};
  halfW:number;halfD:number;plate:number;
  opening:{min:number[];max:number[]};
  panel?:T.Mesh<T.BoxGeometry>;
  windows:number;
  annexRoof?:{limits:{min:number[];max:number[]}};
};
const prefix="m04-c/creekwind/";
const active=new WeakSet<T.Scene>();
const close=(v:number,w:number)=>Math.abs(v-w)<.0001;

function getSource(root:T.Group,row:Lot):Source{
  if(row.source==="rustic-fronts"){
    const stock=fronts.rows.find(r=>r.plot===row.plot);
    check(row.plot==="cw-store"&&row.mark==="plane"&&row.pitchDeg===33&&stock&&
      stock.grammar==="side-lean-v1"&&stock.asset===row.asset&&stock.shutters.length===1&&
      root.name==="facade:"+stock.plot&&root.userData.windstars_v01b?.asset_id===stock.asset&&
      root.userData.windstars_v01b?.lod===1&&stock.annexRoof,
      "Expected the original closed S347 lean-to");
    return {root,shell:root,base:stock.foundation,halfW:stock.wallHalf[0],halfD:stock.wallHalf[1],
      plate:stock.eaveY,opening:stock.shutters[0],windows:2,annexRoof:stock.annexRoof};
  }
  check(row.plot==="cw-home"&&row.source==="rustic-probe"&&row.mark==="brook"&&row.pitchDeg===32,
    "No surveyed clearance for this house");
  const seat=seats.lots.cottage_single;
  const shell=root.children[0],leaf=root.children[1],panel=leaf?.children[0];
  check(root.name==="dev.lot.cw-home"&&seat.assetId===row.asset&&seat.state==="HOLD"&&
    shell instanceof T.Group&&shell.userData.windstars_v01b?.asset_id===row.asset&&
    leaf instanceof T.Group&&leaf.position.distanceTo(new V().fromArray(seat.door.hinge_pos))<.00001&&
    panel instanceof T.Mesh&&panel.geometry instanceof T.BoxGeometry,"Expected the original single S101 portal");
  const {width,height,depth}=panel.geometry.parameters;
  check([width,height,depth].every((v,i)=>close(v,seat.movingLeaf.size[i]))&&
    panel.position.distanceTo(p(width/2,height/2,depth/2))<.00001,"Unexpected leaf dimensions");
  const boxes=shell.userData.windstars_v01b.collision_boxes as {tag:string;min:number[];max:number[]}[];
  const walls=boxes.filter(v=>v.tag.startsWith("wall_"));
  const halfW=seat.envelope.width/2,halfD=seat.envelope.depth/2;
  check(walls.length>0&&walls.every(a=>close(a.max[1],walls[0].max[1]))&&
    close(Math.max(...walls.map(a=>a.max[0])),halfW)&&close(Math.max(...walls.map(a=>a.max[2])),halfD),
    "Wall reference mismatch");
  return {root,shell,base:seat.base,halfW,halfD,plate:walls[0].max[1],
    opening:{min:seat.door.opening_bounds_min,max:seat.door.opening_bounds_max},panel,windows:4};
}

function measure(o:Source,row:Lot){
  const glass:T.Mesh[]=[],cover:T.Mesh[]=[];
  o.shell.traverse(n=>{
    if(!(n instanceof T.Mesh)||Array.isArray(n.material))return;
    if(n.material.name==="mat_glass_window")glass.push(n);
    if(/^mat_roof_(?:clay_tile|slate)$/.test(n.material.name))cover.push(n);
  });
  check(cover.length===1&&glass.length===1&&cover[0].material instanceof T.MeshStandardMaterial&&
    cover[0].material.map?.image&&cover[0].geometry.index&&glass[0].geometry.index,
    "Missing measured S101 material");
  const {halfW,halfD,plate}=o,roofMat=cover[0].material;
  const pos=cover[0].geometry.getAttribute("position"),vs: T.Vector3[]=[];
  for(let i=0;i<pos.count;i++)vs.push(new V().fromBufferAttribute(pos,i));
  const roofZ=Math.max(...vs.map(v=>v.z));
  const gable=vs.filter(v=>close(Math.abs(v.z),roofZ));
  const roofX=Math.max(...gable.map(v=>v.x));
  const edge=gable.find(v=>close(v.x,roofX))!;
  const tip=gable.reduce((a,b)=>a.y>b.y?a:b);
  const pitch=(tip.y-edge.y)/(edge.x-Math.abs(tip.x)),ridge=edge.y+edge.x*pitch;
  check(Math.abs(T.MathUtils.radToDeg(Math.atan(pitch))-row.pitchDeg)<.01&&
    roofX>halfW+.2&&roofX<halfW+.6&&roofZ>halfD+.2&&roofZ<halfD+.6&&
    Math.abs(ridge-halfW*pitch-plate)<.20,"Unexpected original roof section");
  const g=glass[0].geometry,i=g.index!,a=g.getAttribute("position");
  check(i.count===o.windows*36,"Unrecognized glazing");
  const windows:Pane[]=[];
  for(let j=0;j<i.count;j+=36){
    const box=new T.Box3();
    for(let k=0;k<36;k++)box.expandByPoint(new V().fromBufferAttribute(a,i.getX(j+k)));
    const center=box.getCenter(new V()),size=box.getSize(new V());
    const front=size.z<size.x?Z.clone().multiplyScalar(Math.sign(center.z)):X.clone().multiplyScalar(Math.sign(center.x));
    check(close(Math.min(size.x,size.z),.03)&&size.y>.45&&front.lengthSq()===1,"Window orientation changed");
    windows.push({center,width:Math.max(size.x,size.z),height:size.y,front});
  }
  const {min,max}=o.opening;
  const form:Form={id:row.plot,halfW,halfD,plate,ridge,pitch,roofX,roofZ,floor:o.base.max[1],
    feet:o.base.min[1],windows,doorX:(min[0]+max[0])/2,doorW:max[0]-min[0],
    lintel:max[1],mark:row.mark as Form["mark"],rows:row.tileRows,stone:!!o.panel};
  if(o.annexRoof){
    // Isolate the secondary plane by its original depth and check the
    // measured top corners against the hash-pinned closed-front envelope.
    const annex=vs.filter(q=>Math.abs(q.z)<roofZ-.1),limits=o.annexRoof.limits;
    const bounds=new T.Box3().setFromPoints(annex);
    check(annex.length>=8&&bounds.min.distanceTo(new V().fromArray(limits.min))<.00002&&
      bounds.max.distanceTo(new V().fromArray(limits.max))<.00002,"Unexpected secondary roof");
    const start=annex.reduce((a,b)=>a.y>b.y?a:b),end=annex.reduce((a,b)=>a.x>b.x?a:b);
    check(start.x<halfW&&end.x>roofX&&end.y<start.y&&end.y>2.15,"Lean-to seat changed");
    form.annex={start,end,zMin:bounds.min.z,zMax:bounds.max.z};
  }
  if(o.panel){
    const stones:T.Mesh[]=[];
    o.shell.traverse(obj=>{if(obj instanceof T.Mesh&&obj.material.name==="mat_stone_masonry")stones.push(obj)});
    check(stones.length===1&&stones[0].geometry.index?.count===144,"Unexpected hearth mesh");
    const stone=stones[0].geometry,hull=new T.Box3();
    for(let i=108;i<144;i++)hull.expandByPoint(new V().fromBufferAttribute(stone.attributes.position,stone.index!.getX(i)));
    check(hull.max.y>ridge&&hull.min.y<plate,"Unbacked hearth cap");
    form.stack={center:hull.getCenter(new V()),size:hull.getSize(new V())};
  }
  return {form,roofMat};
}
const mesh=(g:T.BufferGeometry,material:T.Material)=>{
  const item=new T.Mesh(g,material);item.name=g.name;item.frustumCulled=true;item.receiveShadow=true;
  return item;
};
function level(s:Form,near:boolean,mat:T.Material){
  const group=new T.Group(),name=s.id+(near?"/near":"/mid");
  group.name=name;
  const b=new Parts(name);
  roof(b,s,near);facade(b,s,near);
  group.add(mesh(b.finish(),mat));
  const count=near?s.rows:Math.ceil(s.rows/2),g=ridgeRows(s,near);
  const ribs=new T.InstancedMesh(g,mat,count);
  ribs.name=name+"/tile-runs";ribs.receiveShadow=true;ribs.frustumCulled=true;
  const transform=new T.Matrix4(),tint=new T.Color();
  for(let i=0;i<count;i++){
    const z=T.MathUtils.lerp(-s.roofZ+.103,s.roofZ-.103,i/(count-1));
    ribs.setMatrixAt(i,transform.makeTranslation(0,0,z));
    ribs.setColorAt(i,tint.setScalar(.93+.025*((i*3)%7)));
  }
  ribs.instanceMatrix.needsUpdate=true;ribs.instanceColor!.needsUpdate=true;
  ribs.computeBoundingBox();ribs.computeBoundingSphere();
  group.add(ribs);
  return group;
}
function addLOD(name:string,levels:[T.Object3D,number][],hysteresis:number){
  const lod=new T.LOD();lod.name=name;
  for(const [object,distance] of levels){
    lod.addLevel(object,distance,hysteresis);object.visible=distance===0;
  }
  return lod;
}
function disposePart(o:T.Object3D){
  o.removeFromParent();
  o.traverse(c=>{
    if(c instanceof T.InstancedMesh)c.dispose();
    if(c instanceof T.Mesh)c.geometry.dispose();
  });
}
const lotSource=(scene:T.Scene,row:Lot)=>{
  const at=layout.plots.find(p=>p.id===row.plot);
  const name=row.source==="rustic-probe"?"dev.lot.":"facade:";
  const root=scene.getObjectByName(name+row.plot);
  check(root instanceof T.Group&&at&&root.parent===scene&&!root.getObjectByName(prefix+row.plot)&&
    root.position.distanceTo(p(at.x,at.anchorY,at.z))<.00001&&root.scale.equals(p(1,1,1))&&
    root.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(p(0,1,0),T.MathUtils.degToRad(at.yaw)))<1e-6,
    "Unexpected original Forge placement");
  check(Number.isInteger(row.tileRows)&&row.tileRows>=12&&row.tileRows<=23,"Tile budget");
  const binding=getSource(root,row);
  return {...binding,...measure(binding,row)};
};

// Mount and release are synchronous after the existing async assembly.
// Three.LOD uses the real render camera. No extra requestAnimationFrame.
export function mountCottageFinish(scene:T.Scene,settings:typeof recipe=recipe){
  const {nearM,farM,hysteresis,leafM}=settings.render;
  check(!active.has(scene)&&settings.schema==="windstars.forge.cottage-finish/1"&&
    settings.world==="windstars"&&settings.district==="creekwind"&&settings.layer==="L0"&&
    settings.units==="m"&&settings.lane==="M04-C"&&settings.admission==="HOLD"&&
    nearM>=10&&nearM<=18&&farM>nearM&&farM<=40&&hysteresis>=.05&&hysteresis<=.22&&leafM>=5&&leafM<=nearM&&
    settings.lots.length>0&&new Set(settings.lots.map(a=>a.plot)).size===settings.lots.length,
    "Invalid cottage scope or duplicate mount");
  const ready=settings.lots.map(row=>lotSource(scene,row));
  const mat=new T.MeshLambertMaterial({name:"M04C_CedarSlate",vertexColors:true});
  const undo:(()=>void)[]=[()=>mat.dispose()];
  const release=()=>{
    if(!undo.length)return;
    while(undo.length)undo.pop()!();
    active.delete(scene);
  };
  try{
    for(const {root,form:s,panel,roofMat} of ready){
      const near=level(s,true,mat);
      undo.push(()=>disposePart(near));
      const mid=level(s,false,mat);
      undo.push(()=>disposePart(mid));
      const lod=addLOD(prefix+s.id,[[near,0],[mid,nearM],[new T.Group(),farM]],hysteresis);
      lod.userData={lane:settings.lane,plot:s.id,layer:"L0",tile:"14_Creek/"+s.id,role:"visual-only"};
      root.add(lod);
      undo.push(()=>lod.removeFromParent());
      // Preserve the original texture, UVs and roughness in all three levels.
      // No material or texture mutation on a shared E09 scenery asset.
      const original=roofMat.color.clone();
      if(roofMat.name==="mat_roof_clay_tile")roofMat.color.setRGB(.074,.64,.96);
      else roofMat.color.setRGB(.29,.78,.99);
      undo.push(()=>{roofMat.color.copy(original)});
      if(panel){
        const {width,height,depth}=panel.geometry.parameters;
        const leaf=mesh(leafFinish(width,height,depth,s.mark),mat);
        const hinge=addLOD(prefix+s.id+"/panel",[[leaf,0],[new T.Group(),leafM]],hysteresis);
        panel.add(hinge);undo.push(()=>disposePart(hinge));
      }
    }
    active.add(scene);
    return release;
  }catch(error){release();throw error}
}
