import * as T from "three";
import { cellAt } from "../cartography/cells";
import { waters } from "../cartography/water/map";
import { flow } from "../world/spring";
import { gallerySeep } from "./gallery-review";
import type { XYZ } from "../cartography/water/schema";

// Scale/localization comes from the existing dry ledge and its inundated
// continuation, not a new WaterPlan, save region, floor, or collider.
export type ChuteRow = { x:number; z:number; y:number; half:number; bed:number; wet:boolean };
export function galleryChuteRows():ChuteRow[]{
  const route=[
    [-80.69,-159.94,.58],[-80.62,-160.32,.48],[-80.55,-160.78,.26],
    [-80.60,-161.42,.21],[-80.76,-162.20,.19],[-80.62,-163.10,.20],
    [-80.69,-163.93,.19],[-80.75,-164.60,.21],[-80.84,-165.35,.23],
    [-80.93,-165.95,.25],[-81.00,-166.42,.30],[-81.03,-166.68,.38],
  ];
  const rows:ChuteRow[]=[];
  for(const [i,[x,z,half]] of route.entries()){
    const cell=cellAt(x,z);
    if(!cell||!["river-balcony","drowned-river"].includes(cell.id)||cell.layer!=="L-2")
      return [];
    const bed=cell.floor(x,z);
    if(!Number.isFinite(bed))return [];
    const y=Math.max(-26.996,bed+Math.max(.028,.104-i*.008));
    const col=waters.sample({x,y:-27.03,z},0);
    rows.push({x,z,y,half,bed,wet:col?.body.id==="drowned-river"});
  }
  if(rows.some((p,i)=>i>0&&p.y>rows[i-1].y+1e-6)||!rows.at(-1)?.wet||!rows.at(-2)?.wet)
    return [];
  return rows;
}
type Strip = [number,number,number,number][];
function strip(r:Strip){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  let length=0;
  for(let j=0;j<r.length;j++){
    const [x,y,z,half]=r[j];
    const a=r[Math.max(0,j-1)],b=r[Math.min(r.length-1,j+1)];
    const d=Math.hypot(b[0]-a[0],b[2]-a[2]);
    if(j) length+=Math.hypot(x-r[j-1][0],z-r[j-1][2]);
    for(const sign of [-1,1]){
      pos.push(x+sign*half*(b[2]-a[2])/d,y,z-sign*half*(b[0]-a[0])/d);
      uv.push(sign===1?1:0,-length*.16);
    }
    if(j)idx.push(2*j-2,2*j,2*j-1,2*j-1,2*j,2*j+1);
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}
const shades=[new T.Color(0x324b5d),new T.Color(0x476571),new T.Color(0x577383),new T.Color(0x283e50)];
export function mountGalleryWatercourse(root:T.Group) {
  const rows=galleryChuteRows();
  if(rows.length===0)return null;
  const local=new T.Group();local.name="s4/gallery-watercourse";root.add(local);
  const water=flow(false);
  const [ox,oy,oz]=gallerySeep.points[0];
  // The dark, laminated alcove stays on the surveyed east face. The short
  // wet lip is visible and touches the existing S4 fall, not a floating card.
  const inlet = new T.Mesh(strip([
    [-80.025,oy+.105,oz+.09,.43],[-80.18,oy+.053,oz+.02,.55],[ox,oy+.025,oz,.68],
  ]),water);
  inlet.name="s4/gallery-rock-source";inlet.renderOrder=2;local.add(inlet);
  const runoff = new T.Mesh(strip(rows.map(r=>[r.x,r.y,r.z,r.half])),water);
  runoff.name="s4/gallery-catch-and-runout";runoff.renderOrder=2;local.add(runoff);

  // Blend a faceted opening and wet strata into the original rock. In walking
  // space these are skins on the existing floor, never a replacement floor.
  const p:number[]=[],c:number[]=[];
  const tri=(a:XYZ,b:XYZ,d:XYZ,tone:number)=>{
    p.push(...a,...b,...d);const s=shades[tone%4];for(let i=0;i<3;i++)c.push(s.r,s.g,s.b);
  };
  const quad=(a:XYZ,b:XYZ,d:XYZ,e:XYZ,tone:number)=>{
    tri(a,b,d,tone);tri(a,d,e,tone+1);
  };
  const heights=[oy-3.7,oy-2.9,oy-2.04,oy-1.23,oy-.49,oy+.13];
  for(const side of [-1,1])for(let i=1;i<heights.length;i++){
    const lo=heights[i-1],hi=heights[i];
    const za=oz+side*(.68+.09*Math.sin(i*2.12)),zb=oz+side*(1.66+.20*Math.sin(i*1.77));
    quad([-80.22,lo,za],[-80.58,lo+.12,zb],[-80.49,hi-.09,zb+side*.13],[-80.27,hi,za+side*.09],i+(side>0?1:0));
  }
  quad([-80.07,oy-.08,oz-.76],[-80.54,oy-.20,oz-.72],[-80.49,oy-.18,oz+.77],[-80.08,oy-.06,oz+.74],1);
  for(let i=1;i<rows.length-1;i++){
    const a=rows[i-1],b=rows[i];
    for(const s of [-1,1]){
      const taper=Math.sin(i*1.81)*.045;
      quad([a.x+s*(a.half+.03),a.bed+.029,a.z],
           [a.x+s*(a.half+.19+taper),a.bed+.016,a.z+.085],
           [b.x+s*(b.half+.18-taper),b.bed+.016,b.z-.041],
           [b.x+s*(b.half+.03),b.bed+.029,b.z],i+(s>0?2:0));
    }
  }
  const shell=new T.BufferGeometry();shell.setAttribute("position",new T.Float32BufferAttribute(p,3));
  shell.setAttribute("color",new T.Float32BufferAttribute(c,3));shell.computeVertexNormals();shell.computeBoundingSphere();
  const rock=new T.Mesh(shell,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.83,flatShading:true}));
  rock.name="s4/gallery-wet-strata";local.add(rock);
  return {local,inlet,runoff,rock,rows};
}
