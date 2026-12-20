import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Physics} from "../physics";
import {height} from "../land";

export function placeJadeMarker(scene:T.Scene, phys:Physics, canvas:HTMLElement) {
  const x=178.85,z=192.50,y=height(x,z), half=[.35,.68,.225] as const;
  // Physical mounting is intentionally not part of this candidate. Only
  // verify the visual envelope and restore the world streaming centre.
  const Q={x:0,y:0,z:0,w:1}, rayDown={x:0,y:-1,z:0}, hits=[];
  const solid=(c: R.Collider)=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
  for(const dx of [-.33,0,.33]) for(const dz of [-.20,0,.20]){
    const a={x:x+dx,y:y+.16,z:z+dz};
    const h=phys.world.castRayAndGetNormal(new R.Ray(a,rayDown),.24,true,undefined,undefined,undefined,undefined,solid);
    hits.push(h?{y:a.y-h.timeOfImpact,normalY:h.normal.y}:null);
  }
  const obstructed=!!phys.world.intersectionWithShape({x,y:y+.71,z},Q,new R.Cuboid(...half),undefined,undefined,undefined,undefined,solid);
  const supports=hits.every(h=>h&&Math.abs(y-h.y)<.025&&h.normalY>.97);
  const roadClearanceM=196-1.75-(z+half[2]);
  const mountClear=supports&&!obstructed&&roadClearanceM>=1;
  const p={site:"jade-entrance",xyz:[x,y,z],envelope:[.70,1.39,.45],hits,roadClearanceM,obstructed,mountClear};
  canvas.dataset.m03JadeMarker=JSON.stringify(p);
  if(!mountClear)return;
  const group=new T.Group();group.name="m03-jade-marker.private"; group.position.set(x,y,z);
  const stone=new T.MeshLambertMaterial({color:0x615d54}), dark=new T.MeshLambertMaterial({color:0x563a29});
  const roof=new T.MeshLambertMaterial({color:0x284852});
  const plank=new T.MeshLambertMaterial({color:0x7b5035});
  const box=(w:number,h:number,d:number,a:number,b:number,c:number,m:T.Material)=>{
    const g=new T.Mesh(new T.BoxGeometry(w,h,d),m);g.position.set(a,b,c);group.add(g);return g;
  };
  box(.57,.17,.36,0,.085,0,stone);
  for(const a of [-.23,.23]) box(.09,.84,.10,a,.57,0,dark);
  box(.58,.27,.087,0,.85,0,plank);
  for(const s of [-1,1]) {
    box(.65,.072,.22,0,1.078,s*.089,roof).rotation.x=s*.31;
    box(.68,.045,.04,0,1.054,s*.187,roof).rotation.z=s*.018;
  }
  box(.66,.048,.07,0,1.133,0,roof);
  const c=document.createElement("canvas");c.width=384;c.height=128;
  const ctx=c.getContext("2d")!;
  ctx.clearRect(0,0,384,128);ctx.strokeStyle="#c89f5c";ctx.lineWidth=3;ctx.strokeRect(10,10,364,108);
  ctx.fillStyle="#f1dca5";ctx.font='600 50px sans-serif';ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText("听水洞",192,66);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.PlaneGeometry(.54,.18),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
  face.position.set(0,.85,.046);group.add(face);
  scene.add(group);
  group.visible=true;
  canvas.addEventListener("m03-jade-marker-compare", (e)=>{group.visible=(e as CustomEvent).detail===true;});
}
