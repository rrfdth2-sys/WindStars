import * as T from "three";
import { cellAt } from "../cartography/cells";
import { waters } from "../cartography/water/map";
import { gallerySeep } from "./gallery-review";
import type { XYZ } from "../cartography/water/schema";

// Scale/localization comes from the existing dry ledge and its inundated
// continuation, not a new WaterPlan, save region, floor, or collider.
export type ChuteRow = { x:number; z:number; y:number; half:number; bed:number; wet:boolean };
export function galleryChuteRows():ChuteRow[]{
  const route=[
    [-80.69,-159.94,.58],[-80.62,-160.32,.48],[-80.55,-160.78,.26],
    [-80.60,-161.42,.21],[-80.76,-162.20,.19],[-80.62,-163.10,.20],
    [-80.69,-164.00,.19],[-80.75,-164.60,.21],[-80.84,-165.35,.23],
    [-80.93,-165.95,.25],[-81.00,-166.42,.30],[-81.03,-166.68,.38],
  ];
  const rows:ChuteRow[]=[];
  for(const [i,[x,z,half]] of route.entries()){
    const cell=cellAt(x,z);
    if(!cell||!["river-balcony","drowned-river"].includes(cell.id)||cell.layer!=="L-2")
      return [];
    const bed=cell.floor(x,z);
    if(!Number.isFinite(bed))return [];
    const y=Math.max(-26.996,bed+Math.max(.018,.052-i*.004));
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
// Reuse the S4 surface-flow time and pattern, muted locally into a thin
// wet optical film. Only the existing fall's contact effect emits foam.
function wetFilm(base:T.ShaderMaterial){
  const material=base.clone();
  material.uniforms.clock=base.uniforms.clock;
  material.fragmentShader=material.fragmentShader.replace(
    "gl_FragColor=vec4(col,mix(.6+.3*lace,.31+.39*strands,fall));",
    "float edgeWet=1.-smoothstep(.24,.50,abs(x-.5));"
      +"vec3 slate=mix(vec3(.18,.28,.32),vec3(.43,.54,.55),.17+.36*lace);"
      +"gl_FragColor=vec4(slate,edgeWet*(.15+.13*lace));",
  );
  return material;
}

export function mountGalleryWatercourse(root:T.Group, water:T.ShaderMaterial) {
  const rows=galleryChuteRows();
  if(rows.length===0)return null;
  const local=new T.Group();local.name="s4/gallery-watercourse";root.add(local);
  const film=wetFilm(water);
  const [ox,oy,oz]=gallerySeep.points[0];
  // Tuck the upper feed under the overlap, with most of its length behind
  // the existing fall. Do not add a lit horizontal ledge above its head.
  const inlet=new T.Mesh(strip([
    [-80.09,oy+.018,oz+.13,.24],[-80.23,oy+.021,oz+.06,.36],[ox,oy+.016,oz,.47],
  ]),film);
  inlet.name="s4/gallery-rock-source";local.add(inlet);
  const runoff=new T.Mesh(strip(rows.map(r=>[r.x,r.y,r.z,r.half])),film);
  runoff.name="s4/gallery-catch-and-runout";local.add(runoff);
  // One irregular, largely vertical lip, not a stacked rock shelf. The
  // perimeter feather blends into the visually surveyed blue-grey sidewall.
  const rim:XYZ[]=[
    [-80.37,oy+.32,oz-.86],[-80.38,oy+.36,oz-.25],
    [-80.34,oy+.34,oz+.55],[-80.40,oy+.25,oz+.96],
    [-80.57,oy-.02,oz+.74],[-80.48,oy-.11,oz+.41],
    [-80.58,oy-.056,oz+.07],[-80.52,oy-.105,oz-.32],
    [-80.55,oy-.185,oz-.67],[-80.43,oy-.142,oz-.96],
  ];
  const pts:number[]=[],colors:number[]=[],alpha:number[]=[];
  const center:XYZ=[-80.54,oy+.14,oz-.07];
  const inner= new T.Color(0x435163), shaded=new T.Color(0x374653);
  for(let i=0;i<rim.length;i++){
    const a=rim[i],b=rim[(i+1)%rim.length];
    pts.push(...center,...a,...b);
    colors.push(...inner.toArray(),...shaded.toArray(),...shaded.toArray());
    alpha.push(.92,i>=3&&i<=8?.6:.07,i>=2&&i<=7?.6:.07);
  }
  const shell=new T.BufferGeometry();shell.setAttribute("position",new T.Float32BufferAttribute(pts,3));
  shell.setAttribute("tint",new T.Float32BufferAttribute(colors,3));
  shell.setAttribute("blend",new T.Float32BufferAttribute(alpha,1));
  shell.computeBoundingSphere();
  const patina=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 tint;attribute float blend;varying vec3 vTint;varying float vBlend;
    void main(){vTint=tint;vBlend=blend;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vTint;varying float vBlend;
    void main(){gl_FragColor=vec4(vTint,vBlend);
    #include <colorspace_fragment>
    }`,
  });
  const rock=new T.Mesh(shell,patina);rock.name="s4/gallery-wet-strata";rock.renderOrder=4;local.add(rock);
  return {local,inlet,runoff,rock,rows};
}
