// Private R20 preview. Keep the original Silver trailhead (4330c3a) and
// unmodified Mirror North arc (347d4f6) on the two outer shoulders of the ring.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {Physics} from "../physics";
import {dist,height} from "../land";
import {createMirrorNorth} from "./m03-mirror-north.local";

type Water = Parameters<typeof createMirrorNorth>[3];
const signName = "m03-silver-west-ring.private";
const sites = [
  {x:-51.5,z:-77,rx:.37,rz:.23,h:1.26,expected:11.01251},
  {x:-52.75,z:-76.5,rx:.55,rz:.33,h:.72,expected:10.941771},
];
const approach = [[-39.017464,-69.820767],[-41.5192,-68.2575],[-42.993,-66.8141],
  [-43.7175,-67.3208],[-48.9128,-71.5]];
const focus = new T.Vector3(sites[0].x,sites[0].expected,sites[0].z);
const present = new WeakSet<T.Scene>();
const down = new T.Vector3(0,-1,0);

function stationDistance(x:number,z:number) {
  let near=Infinity;
  for(let i=1;i<approach.length;i++){
    const [a,b]=approach[i-1],[c,d]=approach[i],u=c-a,v=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    near=Math.min(near,Math.hypot(x-a-u*t,z-b-v*t));
  }
  return near;
}

// Same dry shoulders and clearance guards as the old sign. Also require the
// streamed ground itself, the surveyed height and all sampled water levels.
function inspect(phys:Physics,ground:R.Collider,water:Water) {
  const checked=[];
  for (const site of sites){
    const {x,z,rx,rz,h}=site, ys:number[]=[], normals:number[]=[];
    for(const sx of [-1,0,1])for(const sz of [-1,0,1]){
      const u=x+rx*sx,v=z+rz*sz,y=height(u,v);
      const hit=phys.world.castRayAndGetNormal(new R.Ray({x:u,y:y+.44,z:v},down),.88,true,
        R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
      if(!hit||hit.collider.handle!==ground.handle||!(hit.normal.y>.86))return "unsupported";
      if(water.surface(u,v,0)||water.surface(u,v,10.35)||water.surface(u,v,19.25))return "wet";
      ys.push(y+.44-hit.timeOfImpact);normals.push(hit.normal.y);
    }
    const lo=Math.min(...ys),hi=Math.max(...ys),radius=Math.hypot(rx,rz);
    if(Math.abs(ys[4]-site.expected)>.008||hi-lo>.27)return "ground-changed";
    const pathEdgeM=(dist(x,z)-91-1.83)/1.55-radius;
    const stationEdgeM=stationDistance(x,z)-radius-1.4;
    if(!(pathEdgeM>=1&&stationEdgeM>=1))return "occupied-path";
    if(phys.world.intersectionWithShape({x,y:hi+.035+h/2,z},{x:0,y:0,z:0,w:1},
      new R.Cuboid(rx,h/2,rz),R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule,undefined,
      c=>c.isEnabled()&&c.handle!==ground.handle))return "blocked";
    checked.push({x,z,y:ys[4],lo,hi,ys,normalY:Math.min(...normals),pathEdgeM,stationEdgeM});
  }
  return checked;
}
type Bearings=Exclude<ReturnType<typeof inspect>,string>;

// Batch the original timber, sign, roof and log stack into one opaque mesh.
// Vertex colours reuse the lunar arc palette. The existing face points south,
// so +X on its wooden board points east along the old ring toward Mirror North.
function assemble([sign,wood]:Bearings) {
  const label=document.createElement("canvas");
  label.width=384;label.height=114;
  const ctx=label.getContext("2d");
  if(!ctx)return;
  ctx.fillStyle="#563926";ctx.fillRect(0,0,384,114);
  ctx.strokeStyle="#d09b59";ctx.lineWidth=4;ctx.strokeRect(6,8,372,98);
  ctx.fillStyle="#ffe1a9";ctx.font="700 58px sans-serif";
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("银月林径",146,59);
  ctx.fillStyle="#98ebd9";ctx.font="700 61px sans-serif";ctx.fillText("→",323,56);
  const root=new T.Group();root.name=signName;
  root.position.set(sign.x,sign.y,sign.z);
  const iron=0x51585a,stone=0x817d72,oak=0x71553f,timber=0x603a2b,
    slate=0x2a5365,tile=0x326172,copper=0xc38144,pale=0xb99667;
  const parts:T.BufferGeometry[]=[];
  function piece(g:T.BufferGeometry,colour:number,ends?:number){
    const flat=g.index?g.toNonIndexed():g;
    if(flat!==g)g.dispose();
    flat.deleteAttribute("uv");
    const n=flat.getAttribute("position").count, rgb=new Float32Array(n*3);
    const c=new T.Color(colour);
    for(let i=0;i<n;i++) c.toArray(rgb,3*i);
    if(ends!==undefined)for(const group of flat.groups){
      if(group.materialIndex===0)continue;
      c.setHex(ends);
      for(let i=group.start;i<group.start+group.count;i++)c.toArray(rgb,3*i);
    }
    flat.clearGroups();flat.setAttribute("color",new T.BufferAttribute(rgb,3));parts.push(flat);
  }
  function box(w:number,h:number,d:number,x:number,y:number,z:number,colour:number,rx=0,rz=0){
    piece(new T.BoxGeometry(w,h,d).rotateX(rx).rotateZ(rz).translate(x,y,z),colour);
  }
  const foot=sign.lo-sign.y-.025,cap=sign.hi-sign.y+.13;
  box(.67,cap-foot,.34,0,(foot+cap)/2,0,stone);
  for(const side of [-1,1]){
    // The posts now meet the roof instead of ending at the board.
    box(.073,1.04-cap+.025,.082,side*.22,(1.04+cap-.025)/2,0,timber);
    box(.094,.046,.096,side*.22,cap+.052,0,copper);
    box(.69,.055,.20,0,1.012,side*.089,tile,side*.29);
    box(.715,.034,.055,0,.99,side*.18,slate,0,-side*.04);
  }
  box(.70,.046,.045,0,1.073,0,iron);
  box(.656,.231,.08,0,.77,.015,oak);
  const u=wood.x-sign.x,v=wood.z-sign.z,low=wood.lo-sign.y-.025,top=wood.hi-sign.y+.11;
  for(const side of [-1,1])box(.09,top-low,.52,u+side*.35,(low+top)/2,v,timber);
  for(const [y,z] of [[.10,-.129],[.10,.129],[.29,0]]){
    piece(new T.CylinderGeometry(.13,.125,1.01,7,1).rotateZ(Math.PI/2)
      .translate(u,top+y,v+z),timber,pale);
  }
  const joined=mergeGeometries(parts);
  parts.forEach(g=>g.dispose());
  const body=new T.Mesh(joined,new T.MeshLambertMaterial({vertexColors:true}));
  body.receiveShadow=true;body.name="timber";
  const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Mesh(new T.PlaneGeometry(.63,.187),new T.MeshBasicMaterial({map}));
  plaque.position.set(0,.77,.057);plaque.name="direction";
  root.add(body,plaque);root.visible=false;root.updateMatrixWorld(true);
  return root;
}

export function createMoonWalk(scene:T.Scene,phys:Physics,canvas:HTMLCanvasElement,water:Water) {
  if(present.has(scene))return;
  present.add(scene);
  const arc=createMirrorNorth(scene,phys,canvas,water);
  let sign:T.Group|undefined,checked=false,level=-1;
  return (p:T.Vector3,camera:T.Camera,quality:number,underground:boolean)=>{
    arc(p,camera,quality,underground);
    if(!sign){
      if(checked||underground||!(p.distanceToSquared(focus)<=27**2))return;
      const ground=phys.chunks.get("-2,-3")?.[0];
      if(!ground)return;
      checked=true;
      const result=scene.getObjectByName(signName)?"duplicate":inspect(phys,ground,water);
      if(typeof result==="string"){
        canvas.dataset.m03SilverTrailhead=JSON.stringify({status:"HOLD",reason:result});return;
      }
      sign=assemble(result);
      if(!sign){canvas.dataset.m03SilverTrailhead=JSON.stringify({status:"HOLD",reason:"canvas"});return;}
      scene.add(sign);
      canvas.dataset.m03SilverTrailhead=JSON.stringify({status:"VISUAL_ONLY",bearings:result});
    }
    const d2=camera.position.distanceToSquared(focus);
    const near=(quality===0?10:14)+(level===0?1:0);
    const far=(quality===0?22:27)+(level>=0?2:0);
    const next=underground||d2>far**2?-1:d2<near**2?0:1;
    if(next===level)return;
    sign.visible=next>=0;sign.children[1].visible=next===0;
    canvas.dataset.m03SilverTrailheadLod=String(next);level=next;
  };
}
