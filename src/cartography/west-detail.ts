import * as T from "three";
import type { Physics } from "../physics";
import { ApprovedAssetPool } from "../resources/e10b-loader";
import { artByKey,e10Placement } from "../resources/e10b-approval";
import { westSection } from "./west-sweep";
import { mineX } from "../world/strata";
import type { WestDress } from "./geology";

// One review-approved rear mounted, above-route accent. The visible face is
// found using the ACTUAL host Rapier shell. Nothing is made solid or lit.
export async function mountWestDetail(root:T.Group,phys:Physics,detail:WestDress,pool=new ApprovedAssetPool(),suffix="") {
  const row=artByKey(detail.asset);
  const section=westSection(detail.depth);
  if(!row||!section||row.role!=="mount-decor"||row.anchor!=="rear"||row.colliders.length||
     !e10Placement(row,detail.scale,false,section.layer))throw Error("Not an approved dry mounted decoration");
  const y=section.floor+detail.height;
  const floorMargin=detail.height+detail.scale*row.dimensions.min[1]-.12;
  if(floorMargin<3.05)throw Error("Mounted detail might overlap the protected old route");
  phys.world.updateSceneQueries();
  const origin=new T.Vector3(mineX,y,-detail.depth);
  const direction=new T.Vector3(detail.side,0,0);
  const length=phys.ray(origin,direction,section.width+.35);
  if(length<section.width-.78||length>section.width+.025)throw Error("Mounted detail did not hit a checked wall");
  const lease=pool.lease(row), prototype=await lease.mesh;
  const g=prototype.clone();
  g.name="west/approved/"+detail.asset+suffix;
  g.position.set(detail.side*(length-.012),y,-detail.depth);
  g.rotation.y=-detail.side*Math.PI*.5;
  g.scale.setScalar(detail.scale);
  // The ordinary color-only batch strips UVs and detaches its children.
  // Use the host's existing dynamic-ancestor rule so this model retains the
  // approved texture and the original authored camera-distance LOD.
  g.userData.dynamic=true;
  g.userData.approved={asset:row.id,model:row.model.path,collision:false,
    wallRay:length,gap:.012,minLocalClearance:floorMargin,distance:row.lod.far};
  root.add(g);
  g.updateMatrixWorld(true);
  const at=g.getWorldPosition(new T.Vector3());
  return {
    update(camera:T.Camera){g.visible=camera.getWorldPosition(new T.Vector3()).distanceTo(at)<row.lod.far;},
  };
}
