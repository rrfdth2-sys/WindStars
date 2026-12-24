import {surfaceGeometry} from "./water/tributary";
import { underground } from "./cartography/cells";
import { districtAt, districts, studies } from "./cartography/active";
import type { Layer } from "./core/protocol";
import { flowMap } from "./water/optics";
import { waters } from "./cartography/water/map";
import { shoreMap } from "./render";
import * as T from "three";
import { sin, cos, clamp, PI } from "./land";
export const time = { value: 0 },
  day = { value: 1 },
  rain = { value: 0 };
const noise = `
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .55*n(p)+.26*n(p*2.12)+.13*n(p*4.43)+.06*n(p*9.);}`;
const vertexShader = `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export function atmosphere(scene: T.Scene) {
  let sun = new T.DirectionalLight(0xffefc9, 2),
    ambient = new T.HemisphereLight(0xfffaff, 0xffdbed, 1.65);
  sun.castShadow = true;
  sun.shadow.camera.layers.enable(1);
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    bottom: -24,
    top: 24,
    near: 1,
    far: 170,
  });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00022;
  scene.add(sun, ambient, sun.target);
  // The normal daylight/weather loop owns all regional lighting too.
  // Keep a small light pool instead of allocating one lamp per map object.
  const maxLights = Math.max(
    0,
    ...districts.flatMap((d) => d.atmosphere.map((e) => e.lights.length)),
  );
  const pool = Array.from({ length: maxLights }, () => {
    const light = new T.PointLight(0xffffff, 0, 1);
    scene.add(light);
    return light;
  });
  const uniforms = {
    time,
    day,
    rain,
    axis: { value: new T.Vector3() },
    haze: { value: new T.Color() },
    dusk: { value: 0 },
    submerged: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(740, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader: `
varying vec3 w;uniform float time,day,rain,dusk,submerged;uniform vec3 axis,haze;
${noise}
void main(){
vec3 d=normalize(w-cameraPosition);
float h=max(0.,d.y);
// Optical air mass increases towards the horizon. Layer sunlit banks in
// angular space so they keep their volume instead of stretching into stripes.
float mu=dot(d,axis);
float mass=exp(-4.6*pow(h,.81));
vec3 upper=mix(vec3(.035,.048,.19),vec3(.087,.33,.71),day);
upper=mix(upper,vec3(.21,.19,.49),dusk*.65);
vec3 col=mix(upper,haze,mass);
col+=vec3(.11,.19,.21)*day*(1.-dusk)*exp(-abs(h-.145)*7.);
vec2 p=d.xz/(h+.04);
float star=hash(floor(p*75.));
col+=(1.-day)*smoothstep(.994,1.,star)*smoothstep(.03,.35,h)*(.75+.25*sin(time*2.+star*1500.));
float s=max(0.,mu);
col+=vec3(1.,.77,.52)*(.35*pow(s,6.)+.8*pow(s,260.)+smoothstep(.9991,.99945,s));
// From an island or a high dive the viewer sees below the horizon.
// h is clamped there, so the projected cirrus would stretch down to
// the ground in columns. Use the cloud bank's angular fade for both.
float aboveHorizon=smoothstep(.012,.13,h);
vec2 cirrus=p*vec2(.9,1.7)+vec2(time*.021,0.);
col+=smoothstep(.53,.77,fb(cirrus))*.16*day*(1.-rain)*aboveHorizon;
vec2 u=vec2(d.x*(1.08+.24*d.z)+d.z*.39,h+d.z*.16+.16)*vec2(4.,6.4)+vec2(time*.023,0.);
float density=fb(u+fb(u*2.5)*.31)+.06*fb(8.*u);
float bank=density+.09*rain-.48*max(h-.32,0.);
float alpha=smoothstep(.562,.584,bank)*aboveHorizon;
float lit=fb(u+vec2(.08*axis.x,.21))+.14*h;
float rim=1.-smoothstep(.56,.615,bank);
vec3 cloud=mix(vec3(.56,.71,.93),vec3(1.,.975,.91),smoothstep(.45,.68,lit)+.36*rim);
cloud=mix(cloud,mix(vec3(.6,.39,.62),vec3(1.,.77,.51),smoothstep(.4,.64,lit)+.24*rim),dusk);
col=mix(col,cloud*(.19+.81*day),alpha);
col=mix(col,vec3(.49,.6,.7)*(.32+.68*day),rain*.62);
gl_FragColor=vec4(mix(col,vec3(.045,.34,.49)+h*.19,submerged),1.);
}`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);
  const target = new T.WebGLRenderTarget(512, 320),
    mirror = new T.PerspectiveCamera(),
    matrix = new T.Matrix4();
  let capture = new T.FramebufferTexture(1, 1),
    quality = 1;
  const lake = waters.plan.bodies.find((b) => b.id === "moon-lake")!;
  const isExtended=waters.ports.length>0;
  const water = new T.Mesh(
    isExtended? surfaceGeometry(waters,lake.points[0][1]) : new T.PlaneGeometry(520, 520).rotateX(-PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: {
        ...uniforms,
        flowField: { value: flowMap() },
        waves: { value: lake.wave },
        submergedTint: { value: new T.Color() },
        density: { value: 0 },
        reflection: { value: target.texture },
        shore: { value: shoreMap() },
        bottom: { value: capture },
        refractWater: { value: 0 },
        vp: { value: matrix },
        enabled: { value: 0 },
      },
      vertexShader:isExtended?
        "attribute vec4 channel;attribute float sediment;varying vec4 reach;varying float silt;"+
        vertexShader.replace("void main(){","void main(){reach=channel;silt=sediment;"):vertexShader,
      fragmentShader: `
${isExtended?"varying vec4 reach;varying float silt;":""}
varying vec3 w;uniform float time,day,enabled,rain;uniform sampler2D reflection,shore,bottom,flowField; uniform float refractWater,waves,density;uniform vec3 submergedTint;uniform mat4 vp;uniform vec3 haze,axis;
${noise}
void main(){
if(abs(w.x+144.)<4. && w.z< -37. && w.z> -75.)discard;
vec3 eye=normalize(cameraPosition-w);
vec4 hydrology=texture2D(flowField,(w.xz+256.)/512.);
vec2 flow=(hydrology.rg*255.-127.5)/58.;
${isExtended?"if(reach.z>=0.){flow=reach.xy;hydrology.ba=vec2(reach.w,silt);}":""}
float speed=length(flow),wakes=hydrology.b,mud=hydrology.a;
// Two staggered, periodically re-seeded advections prevent surface detail
// stretching indefinitely where adjacent currents diverge.
float t0=fract(time*.21),t1=fract(time*.21+.5);
vec2 k=vec2(.51,1.73),q0=(w.xz-flow*t0*4.7619)*k,q1=(w.xz-flow*t1*4.7619)*k;
vec2 p=q0;
vec2 wind=vec2(-.52,-.24)*time*(.45+waves+.37*rain);
float f=mix(fb(q0+wind),fb(q1+wind),abs(2.*t0-1.))+.47*n(w.xz*3.-time*.7+flow);
if(eye.y<0.){
  float windowLight=smoothstep(.36,.86,-eye.y+(f-.71)*.07);
  vec3 underside=mix(vec3(.028,.28,.42),vec3(.62,.92,.94),windowLight);
  float d=length(w-cameraPosition)*density;
  float scatter=1.-exp(-d*d);
  vec3 through=underside*(.22+.78*day)*(.86+.17*f);
  gl_FragColor=vec4(mix(through,submergedTint,scatter),1.-.095*windowLight*(1.-scatter));return;
}
vec4 q=vp*vec4(w,1.);
vec2 uv=.5+.5*q.xy/q.w+vec2(.014,.068)*(f-.75);
vec3 reflected=texture2D(reflection,uv).rgb;
vec3 refl=mix(haze,pow(reflected,vec3(.74)),enabled);
float edge=1.-clamp(eye.y,0.,1.);
float depth=5.-10.*texture2D(shore,(w.xz+256.5)/512.).r;
${isExtended?"if(reach.z>=0.)depth=reach.z;":""}
float shallows=1.-smoothstep(.2,4.8,depth+.22*(f-.74));
float ripples=n(p+time*.34)-n(p-vec2(time*.89,.0));
vec3 col=mix(vec3(.018,.385,.63),vec3(.13,.82,.72),shallows)*(.29+.71*day);
col=mix(col,vec3(.092,.37,.30)*(.31+.69*day),mud*.41);
float fresnel=.0204+.9796*pow(edge,5.);
col=mix(col,refl,.24+.54*fresnel);
float coast=depth+.15*sin(time*1.75+f*7.+depth*3.);
float foam=1.-smoothstep(.09,.32,coast);
foam+=.65*(1.-smoothstep(.025,.096,abs(coast-.49)))*smoothstep(.5,.88,f);
foam+=wakes*smoothstep(.86,1.13,f)*.85+smoothstep(.8,1.5,speed)*smoothstep(1.12,1.26,f)*.34;
float shine=pow(max(0.,dot(reflect(-eye,normalize(vec3(.14*ripples,1.,.29*(f-.72)))),axis)),180.);
float glints=smoothstep(1.07,1.16,f+.07*ripples)*(.085+.48*day);
col+=vec3(.42,.48,.4)*foam*(.18+day*.82)+glints+vec3(1.,.85,.58)*shine;
if(refractWater>.5){
 vec2 sampleUV=gl_FragCoord.xy/vec2(textureSize(bottom,0))+.018*vec2(f-.75,n(p)-.5);
 vec3 floorColor=texture2D(bottom,sampleUV).rgb;
 col=mix(col,floorColor,(.55-.26*mud)*(1.-smoothstep(0.,4.7,depth))*(1.-fresnel*.58));
}
gl_FragColor=vec4(col,mix(.53+.36*smoothstep(.0,3.,depth)+.09*edge,1.,refractWater));
}`,
    }),
  );
  water.position.y = lake.points[0][1];
  water.name = "s4/lake-and-river";
  water.renderOrder = -3;
  water.onBeforeRender = (r) => {
    const u = water.material.uniforms;
    u.submergedTint.value.copy(fog.color).convertLinearToSRGB();
    u.density.value = fog.density;
    u.refractWater.value = quality >= 2 ? 1 : 0;
    if (quality < 2) return;
    let { width, height } = r.domElement;
    if (capture.image.width !== width || capture.image.height !== height) {
      capture.dispose();
      capture = new T.FramebufferTexture(width, height);
      u.bottom.value = capture;
    }
    r.copyFramebufferToTexture(capture);
  };
  scene.add(water);
  let fog = (scene.fog = new T.FogExp2(0xb6e9ff, 0.004));
  return {
    sun,
    ambient,
    quality(q: number) {
      quality = q;
      let n = [512, 1024, 1536, 2048][q];
      sun.shadow.mapSize.set(n, n);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      target.setSize(n / 2, n * 0.3125);
    },
    reflect(r: T.WebGLRenderer, cam: T.PerspectiveCamera, enable: boolean) {
      water.material.uniforms.enabled.value = +enable;
      if (!enable) return;
      mirror.copy(cam);
      mirror.layers.set(0);
      mirror.position.y *= -1;
      mirror.rotation.set(
        -cam.rotation.x,
        cam.rotation.y,
        -cam.rotation.z,
        cam.rotation.order,
      );
      mirror.updateMatrixWorld();
      matrix.multiplyMatrices(
        mirror.projectionMatrix,
        mirror.matrixWorldInverse,
      );
      water.visible = false;
      sky.position.copy(mirror.position);
      r.shadowMap.autoUpdate = false;
      r.setRenderTarget(target);
      r.render(scene, mirror);
      r.setRenderTarget(null);
      r.shadowMap.autoUpdate = true;
      water.visible = true;
      sky.position.copy(cam.position);
    },
    update(
      cam: T.Camera,
      pos: T.Vector3,
      hour: number,
      weather: number,
      t: number,
      room: "mine" | "inn" | "outside",
      layer: Layer = "L0",
    ) {
      time.value = t;
      rain.value = weather === 2 ? 1 : 0;
      const a = ((hour - 6) * PI) / 12,
        s = sin(a),
        light = (day.value = clamp(s * 2 + 0.36)),
        dusk = (uniforms.dusk.value = clamp(1 - Math.abs(s) * 3));
      const axis = uniforms.axis.value.set(cos(a), s, -0.47).normalize();
      if (s < -0.2) axis.negate();
      sun.target.position.copy(pos);
      sun.position.copy(pos).addScaledVector(axis, 74);
      sun.position.y = pos.y + Math.max(18, axis.y * 74);
      sun.intensity = (0.33 + 1.94 * light) * (1 - 0.7 * rain.value);
      ambient.intensity = 0.46 + 1.05 * light;
      ambient.color.set(0x7995fa).lerp(new T.Color(0xddecff), light);
      sun.color
        .set(0x96baff)
        .lerp(new T.Color(0xffefc9), light)
        .lerp(new T.Color(0xff8d42), dusk);
      fog.color
        .set(0x283775)
        .lerp(new T.Color(0xa4daef), light)
        .lerp(new T.Color(0xffaa88), dusk * 0.82);
      uniforms.haze.value.copy(fog.color).convertLinearToSRGB();
      fog.density = weather === 1 ? 0.011 : weather === 2 ? 0.006 : 0.00276;
      ambient.groundColor.set(0x8677b4).lerp(new T.Color(0xeacebb), light);
      if (room === "mine") {
        const shade = clamp((8.3 - pos.y) / 8);
        sun.intensity *= 1 - 0.97 * shade;
        ambient.color.lerp(new T.Color(0x86aaff), shade);
        ambient.groundColor.lerp(new T.Color(0x9e83d6), shade);
        ambient.intensity += (0.94 - ambient.intensity) * shade;
      } else if (room === "inn") {
        ambient.groundColor.set(0xffb675);
        ambient.intensity += 0.35;
      } else if (pos.y > 58) {
        fog.density *= 1 - 0.39 * clamp((pos.y - 58) / 45);
      }
      const owner = studies.length && room==="mine" ? underground(pos)?.id : undefined;
      const d = (owner && studies.find(s=>s.caveStudy!.beds.some(b=>b.target===owner))) || districtAt(pos.x, pos.z),
        env = d?.atmosphere.find((e) => e.layer === layer);
      let mix = 0;
      if (env && d) {
        const [x, z, u, v] = d.field.bounds;
        mix = clamp(Math.min(pos.x - x, u - pos.x, pos.z - z, v - pos.z) / 5);
        const a = env.strength * mix;
        ambient.color.lerp(new T.Color(env.ambient), a);
        fog.color.lerp(new T.Color(env.fogColor), a);
        fog.density += (env.fog - fog.density) * a;
        uniforms.haze.value.copy(fog.color).convertLinearToSRGB();
      }
      pool.forEach((light, i) => {
        const o = env?.lights[i];
        light.intensity = (o?.intensity ?? 0) * mix;
        if (o) {
          light.position.set(o.at[0], o.at[1], o.at[2]);
          light.color.set(o.color);
          light.distance = o.range;
        }
      });
      sky.position.copy(cam.position);
    },
    // The camera's surveyed S4 column owns the blend, including free camera.
    setImmersion(w: number) {
      uniforms.submerged.value = w;
    },
  };
}
