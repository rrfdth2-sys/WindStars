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
    "float u=abs(x-.5+.038*sin(y*7.1));float edgeWet=1.-smoothstep(.18,.50,u);"
      +"float thread=(1.-smoothstep(.035,.22,u))*(.68+.32*lace);vec3 slate=mix(vec3(.031,.088,.10),vec3(.44,.72,.74),thread*.67);"
      +"gl_FragColor=vec4(slate,edgeWet*(.54+.30*lace));",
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
  const runoff=new T.Mesh(strip(rows.map(r=>[r.x,r.y,r.z,r.half*(r.wet?1:1.42)])),film);
  runoff.name="s4/gallery-catch-and-runout";local.add(runoff);
  // Bond the film to the measured stock wall. Reject discontinuous joins
  // rather than spanning gaps with projecting decoration.
  const stock=["network/rock","network/geology"].map(n=>root.parent?.getObjectByName(n)).filter((o):o is T.Object3D=>!!o);
  stock.forEach(o=>o.updateWorldMatrix(true,false));
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(1,0,0),.04,4.4);
  const project=(y:number,z:number)=>{
    ray.ray.origin.set(-83.25,y,z);
    const h=ray.intersectObjects(stock,false)[0];
    return h?.face&&h.point.x>-81.35&&h.point.x<-78.8?h:undefined;
  };
  const N=16,M=15, grid=Array.from({length:N+1},(_,i)=>Array.from({length:M+1},(_,j)=>{
    const h=project(oy-3.0+3.87*i/N,oz-1.65+3.3*j/M);
    return h&&Math.abs(h.face!.normal.x)>.42?h.point.clone().addScaledVector(ray.ray.direction,-.022):undefined;
  }));
  const pts:number[]=[], cover:number[]=[];
  const face=(a:T.Vector3,b:T.Vector3,c:T.Vector3,v:number)=>{
    pts.push(...a.toArray(),...b.toArray(),...c.toArray()); cover.push(v,v,v);
  };
  const tri=(a?:T.Vector3,b?:T.Vector3,c?:T.Vector3)=>{
    if(!a||!b||!c||Math.max(Math.abs(a.x-b.x),Math.abs(a.x-c.x),Math.abs(b.x-c.x))>.35)return;
    face(a,b,c,0);
  };
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
    const a=grid[i][j],b=grid[i][j+1],c=grid[i+1][j],d=grid[i+1][j+1];
    tri(a,b,c);tri(b,d,c);
  }
  const cuts=[[-1.10,.07],[-.77,.13],[-.43,.22],[-.12,.13],[.18,.17],[.44,.09],[.76,.14],[1.04,.06]];
  const mouth=cuts.map(([z,h],i)=>{
    const hit=project(oy+h+.055,oz+z);
    if(!hit)return null;
    const wall=hit.point,x=Math.max(wall.x-.44,ox-.13+.07*Math.sin(i*2.1));
    if(x>wall.x-.04)return null;
    return [new T.Vector3(x,oy+h,wall.z),new T.Vector3(wall.x+.035,oy+h+.11,wall.z),
      new T.Vector3(x+.052,oy+h-.083,wall.z),new T.Vector3(wall.x+.034,oy+h-.075,wall.z)];
  });
  for(let i=1;i<mouth.length;i++){
    const a=mouth[i-1],b=mouth[i];if(!a||!b||Math.abs(a[1].x-b[1].x)>.42)continue;
    face(a[0],b[0],a[1],1);face(a[1],b[0],b[1],1);
    face(a[0],a[2],b[0],.72);face(b[0],a[2],b[2],.72);
    face(a[2],a[3],b[2],.51);face(b[2],a[3],b[3],.51);
  }
  if(!pts.length){root.remove(local);return null;}
  const shell=new T.BufferGeometry();
  shell.setAttribute("position",new T.Float32BufferAttribute(pts,3));
  shell.setAttribute("lip",new T.Float32BufferAttribute(cover,1));
  shell.computeBoundingSphere();
  const filmRock=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{origin:{value:new T.Vector2(oy,oz)}},
    vertexShader:`attribute float lip;varying vec2 at;varying float cover;
    void main(){at=position.yz;cover=lip;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 at;varying float cover;uniform vec2 origin;
    void main(){
      vec2 p=at-origin;
      float h=p.x,s=p.y;
      float edge=(1.-smoothstep(.95,1.6,abs(s)))*smoothstep(-2.98,-2.1,h)*(1.-smoothstep(.34,.85,h));
      float trace=abs(s+.075*sin(h*3.3+s*2.)+.065*sin(h*8.4));
      float runnel=pow(max(0.,1.-trace/1.47),1.3)*smoothstep(.43,.72,sin(s*17.+.9*sin(h*2.)));
      float slit=(1.-smoothstep(.037,.16,abs(h-.34-.095*sin(s*3.4)-.045*sin(s*10.8))))*(1.-smoothstep(.65,1.27,trace));
      float grain=.5+.5*sin(h*42.+s*13.+4.4*sin(s*8.)+1.6*sin(h*21.));
      float band=smoothstep(.68,.98,sin(h*19.+2.1*sin(s*2.9)+.78*sin(s*7.4)));
      vec3 damp=mix(vec3(.029,.058,.078),vec3(.107,.165,.196),.16+.55*band+.23*grain);
      damp=mix(damp,vec3(.008,.017,.023),slit);
      gl_FragColor=vec4(damp,edge*max(slit*.95,.14+.29*runnel+.19*band));
      if(cover>.4)gl_FragColor=vec4(mix(vec3(.016,.033,.047),vec3(.078,.106,.136),cover*(.57+.34*band)),.92);
      #include <colorspace_fragment>
    }`,
  });
  const rock=new T.Mesh(shell,filmRock);rock.name="s4/gallery-wet-strata";rock.renderOrder=-1;local.add(rock);
  return {local,inlet,runoff,rock,rows};
}
