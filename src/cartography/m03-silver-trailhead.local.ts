import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Physics} from "../physics";
import {dist,height} from "../land";

const mounts=[
  {x:-51.5,z:-77,rx:.37,rz:.23,h:1.26},
  {x:-52.75,z:-76.5,rx:.55,rz:.33,h:.72}
];
const platforms=[[-39.017464,-69.820767],[-41.5192,-68.2575],[-42.993,-66.8141],[-43.7175,-67.3208],[-48.9128,-71.5]];
const stationDistance=(x:number,z:number)=>{
  let nearest=Infinity;
  for(let i=1;i<platforms.length;i++){
    const [a,b]=platforms[i-1],[c,d]=platforms[i],u=c-a,v=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    nearest=Math.min(nearest,Math.hypot(x-a-u*t,z-b-v*t));
  }
  return nearest;
};

export function placeSilverTrailhead(scene:T.Scene,phys:Physics,canvas:HTMLCanvasElement){
  const q={x:0,y:0,z:0,w:1},down={x:0,y:-1,z:0},world=phys.world;
  const valid=(c:R.Collider)=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
  // dist has global Lipschitz bound 1.06+hypot(.32,.36)<1.55.
  // 1.83 is the maximum path tint width parameter in the stock land colour.
  // Bound the unmodified broad procedural trail by its full 1.83 ring band.
  const checks=mounts.map(m=>{
    const ys:number[]=[],ns:number[]=[],n=Math.hypot(m.rx,m.rz);
    for(const sx of [-1,0,1])for(const sz of [-1,0,1]){
      const x=m.x+sx*m.rx,z=m.z+sz*m.rz,y=height(x,z);
      const ray=world.castRayAndGetNormal(new R.Ray({x,y:y+.44,z},down),.88,true,undefined,undefined,undefined,undefined,valid);
      if(ray){ys.push(y+.44-ray.timeOfImpact);ns.push(ray.normal.y);}
    }
    const lo=Math.min(...ys),hi=Math.max(...ys);
    const pathEdgeClearanceM=(dist(m.x,m.z)-91-1.83)/1.55-n;
    const stationEdgeClearanceM=stationDistance(m.x,m.z)-n-1.4;
    const blocked=ys.length===9 && !!world.intersectionWithShape({x:m.x,y:hi+.035+m.h/2,z:m.z},q,new R.Cuboid(m.rx,m.h/2,m.rz),undefined,undefined,undefined,undefined,valid);
    return {...m,ys,ns,y:ys[4],lo,hi,pathEdgeClearanceM,stationEdgeClearanceM,blocked,
      fit:ys.length===9&&hi-lo<=.27&&Math.min(...ns)>.86&&pathEdgeClearanceM>=1&&stationEdgeClearanceM>=1&&!blocked};
  });
  canvas.dataset.m03SilverTrailhead=JSON.stringify(checks);
  if(!checks.every(c=>c.fit))return;
  const group=new T.Group();group.name="m03-silver-west-ring.private";
  const material=(color:number)=>new T.MeshLambertMaterial({color});
  const timber=material(0x51372b),warm=material(0x734833),ribs=material(0x263f46),stone=material(0x645d49),endgrain=material(0xbf8250);
  const box=(g:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material)=>{
    const b=new T.Mesh(new T.BoxGeometry(w,h,d),m); b.position.set(x,y,z);g.add(b);return b;
  };
  const sign=new T.Group(),trim=new T.Group();group.add(sign,trim);
  sign.position.set(checks[0].x,checks[0].y,checks[0].z);
  trim.position.set(checks[1].x,checks[1].y,checks[1].z);
  box(sign,.67,.24+(checks[0].hi-checks[0].lo),.34,0,.09+(checks[0].lo-checks[0].y)/2,0,stone);
  for(const a of [-.22,.22]) box(sign,.073,.77,.082,a,.50,0,timber);
  box(sign,.57,.22,.08,0,.77,.015,warm);
  for(const s of [-1,1]){
    box(sign,.69,.055,.20,0,1.012,s*.089,ribs).rotation.x=s*.29;
    box(sign,.715,.034,.055,0,.99,s*.18,ribs).rotation.z=-s*.04;
  }
  box(sign,.70,.046,.045,0,1.073,0,ribs);
  const c=document.createElement("canvas");c.width=384;c.height=114;
  const ctx=c.getContext("2d")!;ctx.strokeStyle="#c99f62";ctx.lineWidth=2;ctx.strokeRect(7,12,370,88);
  ctx.fillStyle="#f0d3a0";ctx.font="600 47px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("银月林径",192,58);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const writing=new T.Mesh(new T.PlaneGeometry(.54,.16),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  writing.position.set(0,.77,.057);sign.add(writing);
  for(const a of [-.35,.35])box(trim,.09,.17+(checks[1].hi-checks[1].lo),.52,a,.05+(checks[1].lo-checks[1].y)/2,0,timber);
  for(const [y,z] of [[.22,-.15],[.22,.135],[.43,-.015]]){
    const b=new T.Mesh(new T.CylinderGeometry(.13,.125,1.01,7,1),[timber,endgrain,endgrain]);
    b.rotation.z=Math.PI/2;b.position.set(0,y,z);trim.add(b);
  }
  scene.add(group);
  canvas.addEventListener("m03-silver-trailhead-compare",e=>{group.visible=(e as CustomEvent).detail===true;});
}
