// A single continuous mineral tangent field for the old root, the two real
// dry-window shapes, and the already approved host outcrop instances.
// Render only. The stone skin is not applied to water, floors, pillars,
// timbers or exits. A separate exact roof test fixes the surface lake
// rasterizing inside the enclosed West chamber; it adds no physics proxy.

import { Mesh, ShaderMaterial, type MeshStandardMaterial, type Scene } from "three";
import { mineX, sections } from "../world/strata";

const roofY = 1; // unchanged original West ceiling cap for these sections
const roofSurvey = sections.filter(([z])=>z>=74 && z<=108);
const limits = {
  near: roofSurvey[0][0],
  far: roofSurvey[roofSurvey.length-1][0],
  floor: roofSurvey[0][1],
};
const glf=(x:number)=>x.toFixed(3);
const roofSpan = roofSurvey.slice(1).map(([b,, w1],i)=>{
  const [a,,w0]=roofSurvey[i];
  return `if(d<=${glf(b)})return mix(${glf(w0)},${glf(w1)},(d-${glf(a)})/${glf(b-a)});`;
}).join("\n");
function widthAt(d:number) {
  for(let i=1;i<roofSurvey.length;i++) {
    const [a,,w]=roofSurvey[i-1], [b,,v]=roofSurvey[i];
    if(d<=b) return w+(v-w)*(d-a)/(b-a);
  }
  return 0;
}
type Xyz = { x:number;y:number;z:number };
const inRoof = (x:number,z:number,margin=.035) =>
  -z>limits.near+margin && -z<limits.far-margin && Math.abs(x-mineX)<widthAt(-z)-margin;
// Pure companion to the renderer guard; useful for reprojecting a measured
// pixel against actual host collision. No new bathymetry or visibility holes.
export function westRoofOccludes(camera:Xyz, fragment:Xyz) {
  if(camera.y <= limits.floor-.48 || camera.y >= -.40 || !inRoof(camera.x,camera.z) ||
      fragment.y < camera.y+.001 || fragment.y >= roofY-.001) return false;
  const t=(roofY-camera.y)/(fragment.y-camera.y);
  // A ray grazing the lid can instead hit the original upper wall above
  // this erroneous lake pixel. The whole roofed section/upper wall seam,
  // not only rays ending on the top face, must stay visually sealed.
  return inRoof(fragment.x,fragment.z,-.006) ||
    inRoof(camera.x+(fragment.x-camera.x)*t,camera.z+(fragment.z-camera.z)*t);
}
const roofProfile = /* glsl */ `
float westSpanAt(float d){
  ${roofSpan}
  return 0.;
}
`;
const roofOcclusion = /* glsl */ `${roofProfile}
bool westInsideRoof(vec2 xz,float margin) {
  float d=-xz.y;
  return d>${glf(limits.near)}+margin&&d<${glf(limits.far)}-margin&&abs(xz.x-(${glf(mineX)}))<westSpanAt(d)-margin;
}
bool westRoofBlocks(vec3 fragment) {
  vec3 cam=cameraPosition;
  if(cam.y<=${glf(limits.floor-.48)}||cam.y>=-.40||!westInsideRoof(cam.xz,.035)||
     fragment.y<cam.y+.001||fragment.y>=${glf(roofY-.001)})return false;
  vec3 ray=fragment-cam;
  float t=(${glf(roofY)}-cam.y)/ray.y;
  return westInsideRoof(fragment.xz,-.006) || westInsideRoof(cam.xz+t*ray.xz,.035);
}
`;
export function revealWestCeiling(scene:Scene) {
  const lake=scene.getObjectByName("s4/lake-and-river");
  if(!(lake instanceof Mesh)||!(lake.material instanceof ShaderMaterial))
    throw Error("West ceiling preview requires existing surface-water renderer");
  const original=lake.material.fragmentShader;
  const origin="void main(){";
  if(!original.includes(origin))throw Error("West roof guard has no surface shading entry");
  // The y=0 surface-lake used to render from below before our y=1 rock.
  // Remove only pixels that project into the old CLOSED roof from an
  // underground camera. Actual shallow creek, water volumes, normal mirror
  // camera and wet/ground views still go through the same original renderer.
  lake.material.fragmentShader=original.replace(origin,
    roofOcclusion+"\n"+origin+"\nif(westRoofBlocks(w)) discard;\n",
  );
  lake.material.userData.westRoofClip=true;
  lake.material.needsUpdate=true;
}


export const westPhase=(seed:number)=>((seed>>>0)%997)*0.00817;

export const westFinish = /* glsl */ `${roofProfile}
uniform float westRimPhase;
float westHash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float westNoise(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  float a=mix(westHash(i),westHash(i+vec3(1.,0.,0.)),f.x);
  float b=mix(westHash(i+vec3(0.,1.,0.)),westHash(i+vec3(1.,1.,0.)),f.x);
  float c=mix(westHash(i+vec3(0.,0.,1.)),westHash(i+vec3(1.,0.,1.)),f.x);
  float d=mix(westHash(i+vec3(0.,1.,1.)),westHash(i+vec3(1.,1.,1.)),f.x);
  return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
}
// Jittered 2D rock faces in a slanted world-space section. The varying sizes
// are real tangent gradients, never normal changes to a protected collider.
vec2 westChips(vec2 p) {
  vec2 lattice=floor(p),f=fract(p);
  float a=8.,b=8.,stamp=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++) {
    vec2 t=vec2(float(i),float(j));
    vec2 cell=lattice+t;
    vec2 site=.16+.68*vec2(westHash(vec3(cell,2.7)),westHash(vec3(cell,-1.6)));
    vec2 v=t-f+site;
    float m=dot(v,v);
    if(m<a){b=a;a=m;stamp=westHash(vec3(cell,1.17));}
    else if(m<b)b=m;
  }
  return vec2(b-a,stamp);
}
// The height field supplies true lighting normals and self-shadow cues, never
// vertex displacement. Curved bedding traverses the wall/vault junction
// without restarting its coordinate system or exposing a material strip.
vec3 westSurface(vec3 p){
  vec3 v=p+vec3(westRimPhase,0.,westRimPhase*.48);
  float fold=westNoise(v*vec3(.27,.28,.23)+vec3(1.9,13.8,-7.1));
  float plates=westNoise(v*vec3(.71,.56,.93)+vec3(fold*2.8,-1.6,5.6));
  float grit=westNoise(v*vec3(2.2,3.5,2.02)+plates*.63);
  // Broad, slanting lithic plates with locally interrupted cleavages,
  // not an even mosaic. Stretch along the regional sediment direction.
  vec2 chip=westChips(vec2(.37*v.x-.31*v.z+.16*v.y,.19*v.x+.91*v.y+.49*v.z)
    +vec2(.97*fold,.85*plates));
  float jointWeight=.18+.78*smoothstep(.24,.78,.68*fold+.32*plates);
  float grout=mix(1.,smoothstep(.012,.135,chip.x),jointWeight);
  float lift=smoothstep(.018,.39,chip.x)*jointWeight;
  float bed=.83*v.y+.21*v.x-.28*v.z+.31*sin(v.z*.29+v.x*.32)
    +1.19*fold+.27*plates+.12*chip.y;
  float shelf=fract(bed);
  float arch=fract(bed*.36+.29*plates);
  float seam=1.-smoothstep(.025,.144,abs(shelf-.53)+.04*abs(plates-.5));
  float cleavage=smoothstep(.07,.66,shelf)+.31*smoothstep(.24,.73,arch);
  float h=.47*fold+.38*plates+.14*grit+.19*cleavage-.089*seam + lift*(.17+.32*chip.y);
  return vec3(h,(1.-.41*seam)*(.43+.57*grout),.21*chip.y+.34*plates+.22*grit+.23*fold);
}
vec3 westRimFinish(vec3 previous,vec3 w,float stoneSurface){
  vec3 p=w+vec3(144.,0.,0.);
  float d=-p.z;
  float span=smoothstep(74.,76.1,d)*(1.-smoothstep(106.2,108.,d));
  float dry=smoothstep(-9.61,-8.62,p.y);
  // No texture alteration on the wetted left bank. Above the shallow air
  // margin, both exposed old upper walls and the original ceiling connect.
  dry*=mix(smoothstep(-9.14,-8.02,p.y),1.,smoothstep(-6.58,-5.88,p.x));
  float tag=span*dry*stoneSurface;
  if(tag<=.002)return previous;
  vec3 tx=dFdx(p),ty=dFdy(p);
  vec3 n=normalize(cross(tx,ty));
  vec3 view=normalize(cameraPosition-w);
  if(dot(n,view)<0.)n=-n;
  // Round the old meeting of the two faces in the light, not in their mesh.
  // The protected capsule, true ceiling and cut outline are never inset.
  float toWall=max(.00,westSpanAt(d)-abs(p.x));
  float toRoof=max(.00,${glf(roofY)}-p.y);
  vec3 into=normalize(vec3(-sign(p.x)/(toWall+.51),-1./(toRoof+.53),.0));
  float corner=(1.-smoothstep(.05,1.86,toWall))*(1.-smoothstep(.08,2.25,toRoof));
  n=normalize(mix(n,into,.74*corner));
  // Surface-gradient bump mapping, same world tangent even across a crease.
  vec3 m=westSurface(p);
  vec3 u=cross(ty,n),v=cross(n,tx);
  float det=dot(tx,u);
  vec3 grad=sign(det)*(u*dFdx(m.x)+v*dFdy(m.x))/max(abs(det),.00001);
  vec3 r=normalize(n-grad*.92);
  float northing=smoothstep(98.8,105.3,d);
  vec3 dark=mix(vec3(.030,.049,.074),vec3(.069,.047,.061),northing);
  vec3 slate=mix(vec3(.188,.262,.296),vec3(.278,.186,.141),northing);
  vec3 quartz=mix(vec3(.24,.46,.51),vec3(.37,.244,.158),northing);
  float grain=smoothstep(.19,.83,m.z);
  vec3 fill=mix(dark,slate,.18+.76*grain);
  float l=.71+.31*dot(r,normalize(vec3(-.49,-.62,.61)));
  float paper=.76+.25*dot(r,normalize(vec3(.19,-.40,-.91)));
  float scarf=pow(clamp(1.-max(0.,dot(r,view)),0.,1.),3.6);
  vec3 color=fill*l*paper*(.43+.57*m.y);
  color+=quartz*(smoothstep(.67,.95,m.z)*.055 + scarf*grain*.058);
  // Surface air retains the old scene's haze and actual cyan landmark
  // lighting through a small original-material contribution.
  return mix(previous,color,.92*tag);
}
`;

export function applyWestRim(material:MeshStandardMaterial, seed:number, strata:boolean) {
  const existing=material.onBeforeCompile;
  const key=material.customProgramCacheKey();
  material.userData.westRim=true;
  material.customProgramCacheKey=()=>key+"|west-laminated-1|"+Number(strata);
  material.onBeforeCompile=(shader,renderer)=>{
    existing.call(material,shader,renderer);
    shader.uniforms.westRimPhase={value:westPhase(seed)};
    shader.vertexShader="varying vec3 westRimAt;\n"+shader.vertexShader.replace("#include <worldpos_vertex>",`
      #include <worldpos_vertex>
      vec4 westRaw=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        westRaw=instanceMatrix*westRaw;
      #endif
      westRimAt=(modelMatrix*westRaw).xyz;
    `);
    // rockClass is declared by the existing Karst shader. Outcrop instances
    // are all rocks and don't have that attribute. Never classify a beam.
    const mask=strata?"(rockClass.x>=.5&&rockClass.x<3.5?1.:0.)":"1.";
    shader.fragmentShader="varying vec3 westRimAt;\n"+westFinish+shader.fragmentShader
      .replace("#include <opaque_fragment>",`
        outgoingLight=westRimFinish(outgoingLight,westRimAt,${mask});
        #include <opaque_fragment>
      `);
  };
}
