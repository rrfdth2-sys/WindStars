import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { privateFlora } from "./presentation-flora-input";
import type { Habitat } from "../cartography/water/schema";
import type { Plant } from "../cartography/water/habitat";
import type { Physics } from "../physics";
import { waters } from "../cartography/water/map";
import { time } from "../sky";
import type { AquaticLook } from "./presentation-look";

const maxBendM = .22;
// The shallower lily bank failed the existing root/envelope margin for most
// candidates. Pilot the longer surveyed gold-fin patch instead.
const branch = "gold-fin";
export const aquaticFloraBound = (site: Pick<Habitat,"body"|"id">) =>
  site.body === "moon-lake" && site.id === branch;

// One optional LOD1 material/mesh replaces part of the old preview's
// visible plant group, not a new ecology or creature simulation.
export async function loadAquaticFlora(
  look: AquaticLook, phys: Physics, plants: readonly Plant[],
): Promise<{mesh:T.InstancedMesh;slots:number[]} | null> {
  const input = privateFlora();
  if (!input) return null;
  const atlas = "T_AquaticFlora_Atlas_Albedo.png";
  const manager = new T.LoadingManager();
  manager.setURLModifier(url =>
    url.endsWith("/" + atlas) ? "data:image/png;base64," + input.albedo
      : url.startsWith("data:") || url.startsWith("blob:") ? url
      : (()=>{throw Error("R2 asset URL is not in the isolated package")})()
  );
  const bytes = Uint8Array.from(atob(input.glb), c => c.charCodeAt(0));
  const source = await new GLTFLoader(manager).parseAsync(bytes.buffer, "/aqueous/");
  const meshes: T.Mesh[] = [];
  source.scene.traverse(node=>{if(node instanceof T.Mesh) meshes.push(node)});
  const m = meshes[0];
  if (meshes.length !== 1 || !m || !(m.material instanceof T.MeshStandardMaterial) ||
      !m.material.map || m.material.map.image.width !== 512 ||
      m.material.map.image.height !== 512) throw Error("unexpected R2 ShortGrass color/material");
  source.scene.updateMatrixWorld(true);
  const g=m.geometry.clone().applyMatrix4(m.matrixWorld);
  g.computeBoundingBox();
  const bounds=g.boundingBox!, pos=g.getAttribute("position"), stamp=g.getAttribute("color");
  const originalHeight=bounds.max.y;
  if (!g.index || g.index.count!==24*3 || !stamp || stamp.itemSize<3 ||
      stamp.count!==pos.count || Math.abs(bounds.min.y)>.006 ||
      originalHeight<.35 || originalHeight>.8) throw Error("unexpected R2 mesh contract");
  let radius=0;
  for(let i=0;i<pos.count;i++){
    radius=Math.max(radius,Math.hypot(pos.getX(i),pos.getZ(i)));
    if(pos.getY(i)<.005 && stamp.getX(i)>.04) throw Error("moving R2 root");
  }
  g.setAttribute("w14Sway",stamp);
  g.deleteAttribute("color"); // W14 metadata, not a color multiply.
  const samples:{slot:number;at:[number,number,number];yaw:number;scale:number;flow:[number,number]}[]=[];
  const o=new T.Vector3(), down=new T.Vector3(0,-1,0);
  const y=look.stencil.y;
  let rootDelta=0;
  for(let slot=0;slot<plants.length;slot++){
    const a=plants[slot];
    const [x,,z]=a.at, col=waters.sample({x,y:y-.03,z});
    if (!col || !look.accepts(col.body) || col.depth<.58) continue;
    const CY=col.bedY+.38, r=phys.ray(o.set(x,CY,z),down,.74), bed=CY-r;
    if(r<=.12 || r>=.74 || Math.abs(bed-col.bedY)>.095) continue;
    const height=Math.min(originalHeight*1.18,a.height,col.depth-.17),
          scale=height/originalHeight,
          reach=radius*scale+maxBendM, tipY=bed+height+.09;
    if(scale<.47 || tipY>=y || !phys.clearForFish(o.set(x,bed+height*.51,z))) continue;
    let supported=true;
    for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++){
      const local=waters.sample({x:x+ix*reach,y:tipY,z:z+iz*reach});
      if(!local || !look.accepts(local.body) || local.surfaceY-tipY<.07 ||
          local.bedY>bed+height*.40) supported=false;
    }
    if(!supported)continue;
    const current=waters.sample({x,y:bed+.16,z})?.current??col.current;
    rootDelta=Math.max(rootDelta,Math.abs(bed-col.bedY));
    samples.push({slot,at:[x,bed-.022,z],yaw:a.angle,scale,flow:[current.x,current.z]});
  }
  if (samples.length < 12) {
    g.dispose();m.geometry.dispose();m.material.map.dispose();m.material.dispose();
    return null;
  }
  const flows = new T.InstancedBufferAttribute(new Float32Array(samples.length*2),2);
  g.setAttribute("flowLean",flows);
  const mat=new T.MeshLambertMaterial({
    map:m.material.map,side:T.DoubleSide,alphaTest:m.material.alphaTest,
  });
  const style=look.preset.flora_sway;
  const coeff={value:new T.Vector4(style.sway_amplitude_m,style.flow_bend_scale,style.turbulence_freq_hz*2*Math.PI,maxBendM)};
  mat.customProgramCacheKey=()=>"w14-r2-rooted-1";
  mat.onBeforeCompile=shader=>{
    shader.uniforms.w14FloraTime=time;
    shader.uniforms.w14Flora=coeff;
    shader.vertexShader=`attribute vec3 w14Sway;attribute vec2 flowLean;
uniform float w14FloraTime;uniform vec4 w14Flora;\n`+shader.vertexShader.replace("#include <begin_vertex>",`
#include <begin_vertex>
float phase=w14Sway.b*6.283185+dot(instanceMatrix[3].xz,vec2(.37,.53));
float phaseT=w14FloraTime*w14Flora.z;
vec2 osc=vec2(sin(phaseT+phase),cos(.63*phaseT+1.4*phase));
float weight=clamp(w14Sway.r,0.,1.);
vec2 worldBend=weight*(flowLean*w14Flora.y+osc*w14Flora.x/max(.25,w14Sway.g));
worldBend*=min(1.,w14Flora.w/max(1.e-4,length(worldBend)));
vec2 u=instanceMatrix[0].xz,v=instanceMatrix[2].xz;
mat2 invRotation=transpose(mat2(normalize(u),normalize(v)));
transformed.xz+=(invRotation*worldBend)/vec2(length(u),length(v));
transformed.y-=.22*dot(worldBend,worldBend)/length(instanceMatrix[1].xyz);
`);
  };
  const mesh=new T.InstancedMesh(g,mat,samples.length);
  const prop=new T.Object3D();
  samples.forEach(({at,yaw,scale,flow},i)=>{
    prop.position.set(...at);prop.rotation.y=yaw;
    prop.scale.setScalar(scale);prop.updateMatrix();mesh.setMatrixAt(i,prop.matrix);
    flows.setXY(i,...flow);
  });
  mesh.name="s4/kelp/"+branch+"/w14-r2-lod1";
  mesh.userData.w14RootAudit={rooted:samples.length,sourceHeight:originalHeight,maxBendM,rootDelta,triangles:g.index.count/3};
  mesh.computeBoundingSphere();
  mesh.boundingSphere!.radius += maxBendM;
  mesh.receiveShadow=true;
  mesh.visible=false;
  m.geometry.dispose();m.material.dispose();
  return {mesh,slots:samples.map(x=>x.slot)};
}
