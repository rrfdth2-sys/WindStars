import * as T from "three";
import { cellAt } from "./cells";
import { waters } from "./water/map";
import { artByKey,e10Placement,type ApprovedArt } from "../resources/e10b-approval";
import type { ApprovedAssetPool } from "../resources/e10b-loader";
import type { Physics } from "../physics";
import type { Bounds } from "./region";
import type { DryNook } from "./geology";

function inset(row:ApprovedArt, n:DryNook, fn:(x:number,z:number)=>void) {
  const [x,,z]=n.at, c=Math.cos(n.yaw), s=Math.sin(n.yaw),
    [rx,,rz]=row.dimensions.size.map(v=>v/2+.008);
  for (const dx of [-rx,0,rx]) for (const dz of [-rz,0,rz])
    fn(x+dx*c+dz*s,z-dx*s+dz*c);
}
export function nookAsset(n:DryNook,targets?:Set<string>,bounds?:Bounds) {
  if(!n || Object.keys(n).length!==5 || !Object.keys(n).every(k=>["id","asset","target","at","yaw"].includes(k)))
    throw Error("干燥边龛只接受审定标识、锚点及朝向");
  if(typeof n.id!=="string"||!/^[a-z][a-z0-9-]{0,37}$/.test(n.id) ||
      typeof n.target!=="string"||(targets&&!targets.has(n.target))||
      !Array.isArray(n.at)||n.at.length!==4||n.at[3]!=="L-1"||!n.at.slice(0,3).every(Number.isFinite)||
      !Number.isFinite(n.yaw)||Math.abs(n.yaw)>Math.PI)
    throw Error("干燥边龛须使用已测 L-1 矿区范围");
  const row=artByKey(n.asset), y=n.at[1];
  if(!row || row.role!=="floor-decor"||row.anchor!=="ground"||row.colliders.length||
      !e10Placement(row,1,false,"L-1")||row.dimensions.min[1]!==0||
      row.dimensions.size.some(v=>!Number.isFinite(v)||v<=0||v>0.9))
    throw Error("干燥边龛须采用适地且无实体的审定原尺寸资产");
  inset(row,n,(x,z)=>{
    const q=cellAt(x,z);
    if(!q||q.layer!=="L-1"||q.id!==n.target||q.open||q.shaft||q.exit||
       bounds&&(x<bounds[0]||x>bounds[2]||z<bounds[1]||z>bounds[3]))
      throw Error("陈设超出已勘原 L-1 边龛");
    const floor=q.floor(x,z);
    if(y-floor<2.48 || y+row.dimensions.size[1]>floor+q.height-.5 ||
      [floor,y,y+row.dimensions.size[1]].some(h=>waters.sample({x,y:h,z},0,.1)))
      throw Error("陈设不满足旧脚面净空或干区规定");
  });
  return row;
}
export async function mountDryNook(root:T.Group,phys:Physics,pool:ApprovedAssetPool,n:DryNook) {
  // The stable host registers original E09 scenery colliders just after
  // constructing WorldCore. Probe only the fully assembled base, not
  // its transient during-boot shell (which misses the original crate).
  await Promise.resolve();
  const row=nookAsset(n),[x,y,z]=n.at, down=new T.Vector3(0,-1,0);
  const samples:number[]=[];
  phys.world.updateSceneQueries();
  inset(row,n,(u,v)=>{
    const start=new T.Vector3(u,y+.48,v);
    if(phys.canStand(new T.Vector3(u,y,v)))
      throw Error("陈设不能占用旧高处合法脚点："+n.id+"@"+[u,y,v].join(","));
    const dist=phys.ray(start,down,.65);
    if(dist>=.65)throw Error("原边龛不能支持整个模型");
    samples.push(start.y-dist);
  });
  const roof=Math.max(...samples), variation=roof-Math.min(...samples);
  if(Math.abs(roof-y)>.018||variation>.022)
    throw Error("原边龛表面与已勘位置不符");
  const support=roof+.002;
  const thickness=row.dimensions.size[1]-.028, up=new T.Vector3(0,1,0);
  inset(row,n,(u,v)=>{
    // Sweep vertical lines on the actual mesh within the entire registered
    // footprint. The original shelf remains the support, not a new collider.
    if(phys.ray(new T.Vector3(u,support+.014,v),up,thickness)<thickness)
      throw Error("边龛没有陈设净空");
  });
  const g=(await pool.lease(row).mesh).clone();
  g.name="network/approved-nook/"+n.id;
  g.userData.dynamic=true; // same native batch exclusion as the wall lamp
  g.position.set(x-root.position.x,support-root.position.y,z-root.position.z);
  g.rotation.y=n.yaw;
  g.userData.approved={asset:row.id,collision:false,support,variation,source:row.model.path};
  root.add(g);
  const at=new T.Vector3(x,support,z);
  return (camera:T.Camera)=>{g.visible=camera.getWorldPosition(new T.Vector3()).distanceTo(at)<row.lod.far;};
}
