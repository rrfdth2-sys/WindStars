import * as T from "three";
import contract from "../../studio/examples/m02/tide-west-transfer.json";
import {verifyUndergroundTransfer,type UndergroundTransfer} from "../../studio/forge/m02-underground-transfer";
import {cellAt} from "./cells";
import {waters} from "./water/map";
import type {BranchHost} from "./m02-regional-branch";
import type {RegionalRailIndex} from "./rail-region";

// Private, read-only Forge transfer marker on existing walking ground.
// It neither owns player controls nor advances an unregistered rail edge.
export function mountTideFootTransfer(host:BranchHost,index:RegionalRailIndex){
 const transfer=verifyUndergroundTransfer(contract as UndergroundTransfer,index);
 const [a,b]=transfer.walkNodes.map(p=>p.position);
 const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2-1.58,c=cellAt(x,z);
 if(!c||c.layer!=="L-2"||c.shaft||c.open||c.exit)throw Error("Tide foot-transfer marker has no old walking-ground anchor");
 const y=c.floor(x,z);
 if(!Number.isFinite(y)||waters.sample({x,y:y+.05,z},10.35,.035))throw Error("Tide foot-transfer marker is not on dry ground");
 const post=new T.Group();post.name=transfer.id;post.position.set(x,y,z);
 host.scene.add(post);
 const timber=new T.MeshLambertMaterial({color:0x664831}),metal=new T.MeshLambertMaterial({color:0x273b47});
 function part(w:number,h:number,d:number,at:number,mat:T.Material){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.y=at;post.add(m);
 }
 // Decorative grounded post outside the 3m-wide old foot path. It does
 // not need a collision body, changes no cave mesh or protected old floor.
 part(.22,.26,.22,.13,metal);
 part(.12,1.42,.12,.71,timber);
 part(1.28,.49,.09,1.38,metal);
 const plate=document.createElement("canvas");plate.width=384;plate.height=142;
 const c2=plate.getContext("2d")!;
 c2.fillStyle="#263139";c2.fillRect(0,0,384,142);c2.lineWidth=5;c2.strokeStyle="#b79565";c2.strokeRect(7,7,370,128);
 c2.textAlign="center";c2.fillStyle="#ffe4b2";c2.font="bold 33px system-ui,sans-serif";c2.fillText("← 步行 · 星泉密殿",192,57,355);
 c2.fillStyle="#d9ccbc";c2.font="bold 22px system-ui,sans-serif";c2.fillText("铁路未接通",192,109,355);
 const ink=new T.CanvasTexture(plate);ink.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(1.21,.445),new T.MeshBasicMaterial({map:ink,side:T.DoubleSide}));
 face.position.set(0,1.38,.05);post.add(face);
 host.canvas.dataset.m02TideWalkingTransfer=JSON.stringify({...transfer,marker:[x,y,z],addedColliders:0});
}
