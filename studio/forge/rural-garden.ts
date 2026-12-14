// DEV | reserve-centred accessory placement for an existing Forge district.
// Surfaces stay owned by the host. Emit ordinary rural-stage placements, no save writes.
import * as T from "three";
import {sample,type District} from "../../src/cartography/region";
import {check} from "../../src/core/protocol";
import {fieldFrame,groundContact,type Model,type Instance,type XYZ} from "./rural-frame";

type XZ=[number,number];
type Slot={id:string;offset_m:XZ;slots:string[]};
type Template={
  schema:"forge-rural-garden/1"; reserve:string; aisleWidth_m:number; gateOffset_m:number;
  berms:Slot[];trough:{offset_m:XZ;fallPct:number};
  recipes:Record<string,{asset_type:string}>;
};
type Land={district:string;reserves:{role:string;id:string;center:XZ;radius:number}[]};
type Prototype=Model & {params:{width:number;length:number};local:{mount_anchors:{id:string;pos:XYZ}[]}};
type Kit={state:string;instances:Instance[];models:Record<string,Prototype>};
const fixed=(n:number)=>Math.round(n*1e6)/1e6;

export function planGarden(recipe:Template,layout:Land,district:District,kit:Kit){
  const reserve=layout.reserves.find(q=>q.id===recipe.reserve&&q.role==="field");
  check(recipe.schema==="forge-rural-garden/1" && district.id===layout.district && reserve &&
     kit.state==="HOLD" && recipe.aisleWidth_m>=1.2 && recipe.aisleWidth_m<=reserve.radius,
    "incompatible field reserve");
  const [cx,cz]=reserve.center, heights=(x:number,z:number)=>
    sample(district.field,x,z,()=>{throw Error("terrain sample outside district");});
  const dx=heights(cx-1,cz)-heights(cx+1,cz), dz=heights(cx,cz+1)-heights(cx,cz-1);
  const yaw=Math.atan2(dz,dx),degrees=fixed(yaw*180/Math.PI);
  const frame=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
  const id=(name:string)=>district.id+"/"+reserve.id+"-"+name;
  const pick=(name:string)=>{
    const item=kit.instances.find(i=>i.instanceId===district.id+"/"+name);
    const model=item&&kit.models[item.modelId];
    check(model && !model.approved && model.local.asset_type===recipe.recipes[name]?.asset_type,
      "absent profile "+name);
    return model;
  };
  const placements:{instanceId:string;position:XYZ;yawDeg:number;fallPct?:number;params:object}[]=[];
  const unique=new Set<string>();
  const footprints:{id:string;x1:number;x2:number;z1:number;z2:number}[]=[];
  const supports:Record<string,ReturnType<typeof groundContact>>={};
  const sockets:{child:string;mount:string}[]=[];
  const send=(profile:string,inst:Instance)=>{
    check(!unique.has(inst.instanceId),"duplicate rural slot");
    unique.add(inst.instanceId);
    const {modelId,...row}=inst;
    placements.push({...row,params:recipe.recipes[profile]});
  };
  // A single walk ribbon follows downhill +X. Only the operable gate
  // may span it. Reserve and road setbacks tested in metres, at the footprint.
  function put(profile:string,name:string,xz:XZ,shift=0,fallPct?:number){
    const model=pick(profile),[x,z]=xz;
    const site=new T.Vector3(x,0,z).applyQuaternion(frame);
    const inst:Instance={instanceId:id(name),modelId:model.id,
        position:[fixed(cx+site.x),0,fixed(cz+site.z)],yawDeg:fixed(degrees+shift),
        ...(fallPct!==undefined?{fallPct}:{})};
    const q=fieldFrame(inst,model.local.asset_type);
    const {min,max}=groundContact(model,inst,heights,true);
    // Centred in the inherited [20,150] mm burial window. Actual fit mandatory.
    inst.position[1]=fixed((min+max)/2-.085);
    supports[inst.instanceId]=groundContact(model,inst,heights);
    let x1=Infinity,x2=-Infinity,z1=Infinity,z2=-Infinity;
    for(const b of model.local.collision_boxes)
      for(const u of [b.min[0],b.max[0]])for(const v of [b.min[2],b.max[2]])
        for(const y of [b.min[1],b.max[1]]){
          const p=new T.Vector3(u,y,v).applyQuaternion(q).applyQuaternion(frame.clone().invert());
          const a=x+p.x,c=z+p.z;
          check(Math.hypot(a,c)<=reserve!.radius-.05,"outside field reserve");
          x1=Math.min(x1,a);z1=Math.min(z1,c);x2=Math.max(x2,a);z2=Math.max(z2,c);
        }
    check(profile==="gate" || z1>=recipe.aisleWidth_m/2 || z2<=-recipe.aisleWidth_m/2,"blocked aisle");
    for(const f of footprints)check(x1>=f.x2-1e-5 || x2<=f.x1+1e-5 || z1>=f.z2-1e-5 ||
      z2<=f.z1+1e-5,"intersecting field props");
    footprints.push({id:inst.instanceId,x1,x2,z1,z2});send(profile,inst);
    return {model,inst,q};
  }
  const gate=put("gate","gate",[recipe.gateOffset_m,0],-90);
  check(gate.model.params.width-.16>=1,"too narrow");
  const spacing=(gate.model.params.width+pick("rail").params.width)/2;
  put("rail","fence-l",[recipe.gateOffset_m,-spacing],-90);
  put("rail","fence-r",[recipe.gateOffset_m,spacing],-90);
  put("trough","trough",recipe.trough.offset_m,0,recipe.trough.fallPct);
  for(const bed of recipe.berms){
    const {model,inst,q}=put("bed","plot-"+bed.id,bed.offset_m);
    const slots=model.local.mount_anchors;
    check(bed.slots.length===slots.length && slots.length>0,"crop count mismatch");
    for(const [i,profile] of bed.slots.entries()){
      const crop=pick(profile);
      check(/^crop_(wheat|corn|carrot|cabbage)$/.test(crop.local.asset_type),"invalid plant");
      const socket=slots[i], p=new T.Vector3(...socket.pos).applyQuaternion(q).add(new T.Vector3(...inst.position));
      const child=id("plant-"+bed.id+"-"+i);
      // The same socket has the same identity through growth-stage changes.
      sockets.push({child,mount:inst.instanceId+"/"+socket.id});
      send(profile,{instanceId:child,modelId:crop.id,position:[fixed(p.x),fixed(p.y),fixed(p.z)],yawDeg:degrees});
    }
  }
  // Keep the existing roads and the host's vegetation envelopes. The reserve
  // bounds every new footprint; reject any encroaching legacy road or plant.
  let margin=Infinity;
  for(const way of district.ways){
    for(let i=1;i<way.points.length;i++){
      const [x,,z]=way.points[i-1],[u,,v]=way.points[i],dx=u-x,dz=v-z;
      const t=T.MathUtils.clamp(((cx-x)*dx+(cz-z)*dz)/(dx*dx+dz*dz||1),0,1);
      margin=Math.min(margin,Math.hypot(x+t*dx-cx,z+t*dz-cz)-way.width/2-reserve.radius);
    }
  }
  check(margin>=0,"existing road inside reserve");
  for(const item of district.features)if(item.kind==="model")
    for(const [x,,z] of item.points)check(Math.hypot(cx-x,cz-z)>reserve.radius,"occupied reserve");
  return {schema:"forge-rural-plan/1",yawDeg:degrees,margin_m:margin,footprints,supports,sockets,
    aisleWidth_m:recipe.aisleWidth_m,reserve:reserve.id,
    input:{schema:"windstars.forge.rural-placements.2",district:district.id,placements}};
}
