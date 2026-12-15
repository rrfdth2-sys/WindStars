import * as T from "three";
import type { Body } from "../cartography/water/schema";
import type { Column } from "../cartography/water/field";
import { aquaticPresets, moonPresentation, presentationBudget, ravinePilot, ravinePresentation } from "./presentation-profile";

// A static, read-only L0 visual stencil from the existing S4 field. No
// solver, scene mutation or water geometry. R8 256² = 64 KiB; one sample
// only on already-submerged terrain. It's a pigment mask, not collision.
const size = 256;
type SurfaceField = {
  plan: { bodies: readonly Body[] };
  surface(x: number, z: number, time?: number): Column | null;
};
function stencilFor(
  field: SurfaceField, lake: Body, bounds: readonly [number,number,number,number],
  size: number, feather = 0,
) {
  const [x,z,dx,dz]=bounds, y=lake.points[0][1];
  // This first, low-cost S4 stencil assumes one real surveyed surface Y.
  // A graded/mixed waterbody needs an explicit height sampler, never y=0.
  if (!Number.isFinite(x + z + dx + dz + y) || dx <= 0 || dz <= 0 ||
      lake.points.some(p => p[1] !== y)) return null;
  const mask = new Uint8Array(size * size);
  let owned = 0;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const c = field.surface(x + dx * (i + .5) / size, z + dz * (j + .5) / size, 0);
    if (c?.body !== lake || c.surfaceY !== y || c.depth < .08) continue;
    const u=(i+.5)/size,v=(j+.5)/size;
    const fade=feather?T.MathUtils.smoothstep(Math.min(u*dx,(1-u)*dx,v*dz,(1-v)*dz),.50,feather):1;
    mask[j * size + i] = Math.round(T.MathUtils.smoothstep(c.depth, .08, .66) * fade * 255);
    if (mask[j * size + i]) owned++;
  }
  return owned ? { lake, bounds, mask, y, size, owned } : null;
}
export function lakeStencil(field: SurfaceField) {
  const lake=field.plan.bodies.find(moonPresentation);
  if(!lake)return null;
  const xs=lake.points.map(p=>p[0]),zs=lake.points.map(p=>p[2]);
  const x=Math.min(...xs),z=Math.min(...zs);
  return stencilFor(field,lake,[x,z,Math.max(...xs)-x,Math.max(...zs)-z],size);
}
export function ravineStencil(field: SurfaceField) {
  const b=field.plan.bodies.find(ravinePresentation);
  if(!b)return null;
  const path=b.points.filter(p=>p[0]>=ravinePilot.fromX&&p[0]<=ravinePilot.toX);
  if(path.length<2 || !path.some(p=>p[0]===ravinePilot.fromX) ||
     !path.some(p=>p[0]===ravinePilot.toX))return null;
  const pad=b.width*.5+1, z=Math.min(...path.map(p=>p[2]))-pad,
        top=Math.max(...path.map(p=>p[2]))+pad;
  return stencilFor(field,b,[ravinePilot.fromX-pad,z,ravinePilot.toX-ravinePilot.fromX+2*pad,top-z],ravinePilot.size,2.8);
}
export function aquaticLook(field: SurfaceField, pilot:"moon-lake"|"ravine"="moon-lake") {
  const river=pilot==="ravine";
  const stencil=river?ravineStencil(field):lakeStencil(field);
  if(!stencil)return null;
  const id=river?ravinePresentation(stencil.lake)!:moonPresentation(stencil.lake)!;
  const preset=aquaticPresets[id];
  const water=new T.DataTexture(stencil.mask,stencil.size,stencil.size,T.RedFormat);
  water.name="w14/"+stencil.lake.id+"/ground-stencil";
  water.minFilter = water.magFilter = T.LinearFilter;
  water.needsUpdate = true;
  const c = preset.caustics, depth = preset.depth_lighting, bed = preset.substrate_blend;
  const color = (v: number[]) => new T.Color().setRGB(v[0],v[1],v[2],T.SRGBColorSpace);
  const colors = {
    shallow: color(depth.shallow_tint), mid: color(depth.mid_tint), deep: color(depth.deep_tint),
    silt: color(preset.visibility_and_particles.particle_tint),
  };
  const uniforms = {
    w14Mask: { value: water },
    w14Bounds: { value: new T.Vector4(...stencil.bounds) },
    w14Surface: { value: stencil.y },
    w14Caustic: { value: new T.Vector4(c.intensity,c.scale_uv,c.max_effective_depth_m,depth.absorption_coeff) },
    w14Scroll: { value: new T.Vector2(...c.scroll_speed as [number,number]) },
    w14Bed: { value: new T.Vector3(bed.height_contrast,bed.transition_softness,bed.shore_sand_depth_m) },
    w14Shallow: { value: colors.shallow },
    w14Middle: { value: colors.mid },
    w14Deep: { value: colors.deep },
    w14Dual: { value: 0 },
  };
  const weight=(b:Body,p?:{x:number;z:number})=>{
    if(b!==stencil.lake)return 0;
    if(!river)return 1;
    if(!p)return 0;
    const [x,z,w,h]=stencil.bounds;
    return T.MathUtils.smoothstep(Math.min(p.x-x,x+w-p.x,p.z-z,z+h-p.z),.5,2.8);
  }
  return {
    id, preset, colors, stencil, uniforms, river, weight,
    accepts: (b: Body,p?:{x:number;z:number}) => weight(b,p)>0,
    quality(q: number) { uniforms.w14Dual.value = presentationBudget(q).interference; },
  };
}

export type AquaticLook = NonNullable<ReturnType<typeof aquaticLook>>;

export const aquaticGroundUniforms = `
uniform sampler2D w14Mask;
uniform vec4 w14Bounds,w14Caustic;
uniform float w14Surface,w14Dual;
uniform vec2 w14Scroll;
uniform vec3 w14Bed,w14Shallow,w14Middle,w14Deep;
`;

// Adapted from W14's dual scrolling wave, depth attenuation and normalized
// splat bands. Grade the host pigment, not a second bed mesh; reuse its
// already sampled brush as pseudo-height on mobile (no new R2 atlas).
export const aquaticGroundMask = `
vec3 beforeBed=outgoingLight;
float lakeWeight=0.;
float lakeDepth=w14Surface-vLand.y;
if(lakeDepth>0. && vLand.x>=w14Bounds.x && vLand.z>=w14Bounds.y &&
   vLand.x<=w14Bounds.x+w14Bounds.z && vLand.z<=w14Bounds.y+w14Bounds.w){
  vec2 shoreUV=(vLand.xz-w14Bounds.xy)/w14Bounds.zw;
  lakeWeight=smoothstep(.28,.90,texture2D(w14Mask,shoreUV).r)*smoothstep(.035,.38,lakeDepth);
}
`;
export const aquaticGround = `
if(lakeWeight>.001){
    float shallow=1.-smoothstep(w14Bed.z*.30,w14Bed.z*1.5,lakeDepth);
    float pebble=smoothstep(.35,.82,pigment.g*.57+dab.g*.43);
    float shelf=1.-smoothstep(.52,.94,abs(N.y));
    vec4 score=vec4((1.-shallow)*(.54+.36*dab.r),.85*shallow*(1.-.57*shelf),
                     .28+.4*pigment.b,shelf*.81+.35*pebble)
                +w14Bed.x*.18*vec4(dab.r,dab.b,pigment.b,pigment.g);
    float dominant=max(max(score.x,score.y),max(score.z,score.w));
    vec4 layers=max(vec4(0.),score-vec4(dominant-w14Bed.y));
    layers/=max(.001,dot(layers,vec4(1.)));
    vec3 bed=layers.x*vec3(.64,.81,.81)+layers.y*vec3(1.29,1.10,.75)
             +layers.z*vec3(.99,.91,.68)+layers.w*vec3(.75,.82,1.02);
    float lightThrough=exp(-w14Caustic.w*lakeDepth);
    vec3 tint=mix(w14Deep,mix(w14Middle,w14Shallow,shallow),lightThrough);
    vec2 a=vLand.xz*w14Caustic.y+w14Scroll*uClock;
    float wave=sin(a.x*3.1+cos(a.y*2.7))*cos(a.y*2.9-sin(a.x*2.3));
    if(w14Dual>.5){
      vec2 b=vLand.xz*(1.37*w14Caustic.y)-w14Scroll.yx*(.82*uClock);
      wave=.53*wave+.47*sin(b.x*2.6-sin(b.y*3.4))*cos(b.y*2.2+cos(b.x*3.));
    }
    float lace=max(0.,1.-abs(wave*1.85+.19));
    float flash=lace*lace*lace*lace*w14Caustic.x*uLight
               *max(.0,1.-lakeDepth/w14Caustic.z)*max(.15,dot(N,normalize(vec3(.57,.88,-.29))));
    vec3 aquatic=beforeBed*bed*(.69+.31*lightThrough)*(vec3(.54,.71,.81)+tint*.63);
    aquatic+=flash*vec3(.20,.59,.44)*lightThrough;
    outgoingLight=mix(outgoingLight,aquatic,lakeWeight);
}
`;
