import { insideVault } from "../cartography/water/discovery";
import * as T from "three";
import { waters } from "../cartography/water/map";
import type { AquaticLook } from "./presentation-look";
import { presentationBudget } from "./presentation-profile";
// One 256² RGBA8 texture (~256 KiB): signed XZ current, foam/wake and
// optical density. Mobile does not solve a grid or a second render per tick.
export function flowMap() {
  const n = 256,
    bytes = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = 2 * (i % n) - 255,
      z = 2 * Math.floor(i / n) - 255;
    const col = waters.sample({ x, y: 0, z }, 0);
    const c = col?.current;
    bytes[i * 4] = Math.round(127.5 + 58 * (c?.x ?? 0));
    bytes[i * 4 + 1] = Math.round(127.5 + 58 * (c?.z ?? 0));
    bytes[i * 4 + 2] = Math.round(255 * (col?.energy ?? 0));
    bytes[i * 4 + 3] = col
      ? Math.round(
          255 * (0.58 * col.body.turbidity + 0.42 * (1 - col.body.clarity)),
        )
      : 0;
  }
  const texture = new T.DataTexture(bytes, n, n, T.RGBAFormat);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
export function diveOptics(
  scene: T.Scene,
  sky: { sun: T.DirectionalLight; ambient: T.HemisphereLight },
  look: AquaticLook | null = null,
) {
  const clock = { value: 0 },
    blend = { value: 0 },
    surface = { value: 0 },
    velocity = { value: new T.Vector2() },
    light = { value: 1 };
  const siltTint = { value: new T.Vector3(.68, .95, 1.) },
    siltSize={value:new T.Vector2(1,5)}, beamGain={value:1};
  const river=look?.river?look:null;
  const riverDust={value:0};
  const uniforms = { clock, blend, surface, velocity, light, siltTint, siltSize, beamGain,riverDust,
    ...(river?{w14Mask:river.uniforms.w14Mask,w14Bounds:river.uniforms.w14Bounds}:{}) };
  const g = new T.BufferGeometry(),
    points = [];
  for (let j = 0; j < 256; j++)
    points.push(
      ((j + 1) * 0.61803399) % 1,
      (j * 7.3217) % 1,
      (j * 1.79147) % 1,
    );
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const dust = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
     uniform float clock,surface;uniform vec2 velocity,siltSize;varying float fade;
     ${river?"uniform sampler2D w14Mask;uniform vec4 w14Bounds;uniform float riverDust;":""}
     void main(){
       vec3 q=position*13.;
       q.y+=clock*(.046+.039*position.x);q.xz+=velocity*clock*.57;
       vec3 offset=mod(q-cameraPosition+6.5,13.)-6.5;vec3 p=cameraPosition+offset;
       vec4 v=viewMatrix*vec4(p,1.);
       gl_PointSize=clamp(8.*(.36+position.z)/max(1.,-v.z),siltSize.x,siltSize.y);
       fade=(1.-smoothstep(3.4,6.45,length(offset)))*smoothstep(.0,.35,surface-p.y);
       ${river?`if(riverDust>.5){
        vec2 cell=(p.xz-w14Bounds.xy)/w14Bounds.zw;
        float ok=step(0.,cell.x)*step(0.,cell.y)*step(cell.x,1.)*step(cell.y,1.);
        fade*=ok*smoothstep(.3,.91,texture2D(w14Mask,cell).r);
       }`:""}
       gl_Position=projectionMatrix*v;
     }`,
      fragmentShader: `
      uniform float blend,light;uniform vec3 siltTint;varying float fade;
      void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(siltTint,(1.-smoothstep(.06,.5,r))*fade*blend*(.33+.37*light));}`,
    }),
  );
  dust.name = "s4/silt";
  dust.frustumCulled = false;
  dust.renderOrder = 4;
  scene.add(dust);
  const beams = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec2 ray;varying vec3 worldP;
      void main(){ray=uv;vec3 v=position;v.x*=1.45-uv.y;
        vec4 w=modelMatrix*instanceMatrix*vec4(v,1.);w.x+=1.9*(1.-uv.y);worldP=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader: `
      varying vec2 ray;varying vec3 worldP;uniform float clock,blend,light,beamGain;
      void main(){
        float grain=.67+.22*sin(ray.x*18.+worldP.z*.56+clock*.85)+.11*cos(ray.x*59.+.5*clock);
        float soft=1.-smoothstep(.0,.49,abs(ray.x-.5));
        float cap=smoothstep(.0,.5,ray.y)*(1.-smoothstep(.88,1.,ray.y));
        float d=length(worldP-cameraPosition);
        gl_FragColor=vec4(.38,.87,1.,.195*blend*light*beamGain*soft*grain*cap*smoothstep(.12,2.,d)*(1.-smoothstep(13.,26.,d)));
      }`,
    }),
    12,
  );
  beams.name = "s4/shafts";
  beams.frustumCulled = false;
  beams.renderOrder = 3;
  scene.add(beams);
  const ray = new T.Object3D(),
    fog = scene.fog as T.FogExp2;
  const haze = new T.Color(),
    fill = new T.Color();
  const stats = {
    submerged: 0,
    particles: 0,
    beams: 0,
    depth: 0,
    body: "",
    density: 0,
  };
  function update(cam: T.Camera, quality: number, t: number, day: number) {
    look?.quality(quality);
    const p = cam.position,
      col = waters.sample(p, t, 0.22);
    const depth = col ? col.surfaceY - p.y : -1;
    const w = col ? T.MathUtils.smoothstep(depth, -0.14, 0.29) : 0;
    stats.body = col?.body.id ?? "";
    stats.depth = Math.max(0, depth);
    stats.submerged = blend.value = w;
    stats.particles = stats.beams = 0;
    stats.density = fog.density;
    dust.visible = beams.visible = false;
    riverDust.value=0;
    if (!col || w <= 0) return;
    const b = col.body,
      mine = b.ecology === "glow",
      w14=look?.weight(b,p)??0,
      style=w14>0 ? look : null,
      legacyAbsorption=.07+.21*b.turbidity,
      attenuation=style
        ? T.MathUtils.lerp(legacyAbsorption,style.preset.depth_lighting.absorption_coeff,w14)
        : legacyAbsorption;
    const openness = Math.exp(-attenuation * Math.max(0, depth));
    light.value = mine ? 0.32 : (0.22 + 0.78 * day) * (0.36 + 0.64 * openness);
    clock.value = t;
    surface.value = col.surfaceY;
    velocity.value.set(col.current.x, col.current.z);
    haze
      .set(mine ? 0x08375d : 0x066495)
      .lerp(fill.set(mine ? 0x146c81 : 0x43abb9), openness * 0.65);
    if (style) {
      if(style.river)riverDust.value=1;
      const v=style.preset.visibility_and_particles,L=T.MathUtils.lerp;
      fill.copy(style.colors.deep).lerp(style.colors.mid,openness)
        .lerp(style.colors.shallow,.56*openness*openness);
      haze.lerp(fill,w14);
      siltTint.value.set(L(.68,v.particle_tint[0],w14),L(.95,v.particle_tint[1],w14),L(1.,v.particle_tint[2],w14));
      siltSize.value.set(L(1.,Math.min(1.4,v.particle_size_px[0]),w14),L(5.,v.particle_size_px[1],w14));
      beamGain.value=L(1.,style.preset.depth_lighting.sunbeam_strength,w14);
    } else {
      siltTint.value.set(.68,.95,1);
      siltSize.value.set(1,5);
      beamGain.value=1;
    }
    haze.multiplyScalar(mine ? 0.91 : 0.29 + 0.71 * day);
    fog.color.lerp(haze, w);
    const legacyFog=(mine?.078:.044)+.074*b.turbidity+.029*(1-openness);
    const styleFog=style
      ? style.preset.visibility_and_particles.fog_density+.45/style.preset.visibility_and_particles.visibility_range_m+.022*(1-openness)
      : legacyFog;
    fog.density=T.MathUtils.lerp(fog.density,T.MathUtils.lerp(legacyFog,styleFog,w14),w);
    sky.sun.intensity *= 1 - w * (1 - openness * 0.87);
    sky.sun.color.lerp(fill.set(0xbbeef5), w);
    sky.ambient.color.lerp(fill.set(mine ? 0x63bbda : 0xadf9f6), w * 0.78);
    sky.ambient.groundColor.lerp(fill.set(0x397b9d), w * 0.92);
    stats.density = fog.density;
    const budget=presentationBudget(quality);
    stats.particles=Math.round(T.MathUtils.lerp([52,100,175,256][quality],budget.particles,w14));
    g.setDrawRange(0, stats.particles);
    dust.visible = true;
    if (quality > 0 && !mine && !insideVault(p)) {
      const n=Math.round(T.MathUtils.lerp([0,4,8,12][quality],budget.shafts,w14));
      let count = 0;
      for (let i = 0; i < n; i++) {
        const x = Math.round(p.x / 17) * 17 + Math.sin(i * 2.41) * 12;
        const z = Math.round(p.z / 17) * 17 + Math.cos(i * 2.41) * 12;
        const q = waters.sample({ x, y: col.surfaceY - 0.08, z }, t);
        if (!q || q.body.id !== b.id || q.depth < 1.5) continue;
        ray.position.set(x, q.surfaceY - q.depth * 0.5, z);
        ray.rotation.y = Math.atan2(p.x - x, p.z - z);
        ray.scale.set(1.7 + (i % 4) * 0.72, q.depth, 1);
        ray.updateMatrix();
        beams.setMatrixAt(count++, ray.matrix);
      }
      beams.count = count;
      stats.beams = count;
      beams.instanceMatrix.needsUpdate = true;
      beams.visible = count > 0;
    }
  }
  return { stats, update };
}
