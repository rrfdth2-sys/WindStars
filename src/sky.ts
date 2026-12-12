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
  const uniforms = {
    time,
    day,
    rain,
    axis: { value: new T.Vector3() },
    haze: { value: new T.Color() },
    dusk: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(740, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader: `
varying vec3 w;uniform float time,day,rain,dusk;uniform vec3 axis,haze;
${noise}
void main(){
vec3 d=normalize(w-cameraPosition);
float h=max(0.,d.y);
vec3 col=mix(haze,mix(vec3(.026,.044,.18),vec3(.045,.37,.80),day),1.-exp(-3.5*h));
vec2 p=d.xz/(h+.04);
float star=hash(floor(p*75.));
col+=(1.-day)*smoothstep(.994,1.,star)*smoothstep(.03,.35,h)*(.75+.25*sin(time*2.+star*1500.));
float s=max(0.,dot(d,axis));
col+=vec3(1.,.79,.5)*(.4*pow(s,12.)+.6*pow(s,220.)+smoothstep(.9991,.99945,s));
vec2 u=p*1.45+vec2(time*.027,0.);
float f=fb(u)+.09*fb(u*5.);
float c=smoothstep(.548,.626,f+.12*rain)*smoothstep(.012,.11,h);
vec3 cloud=mix(vec3(.52,.71,.99),vec3(1.,1.,.99),smoothstep(.58,.74,f+.08*n(u+1.)));
cloud=mix(cloud,vec3(1.,.71,.59),dusk*.65);
col=mix(col,cloud*(.25+.75*day),c);
col=mix(col,vec3(.49,.6,.7)*(.32+.68*day),rain*.62);
gl_FragColor=vec4(col,1.);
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
  const water = new T.Mesh(
    new T.PlaneGeometry(520, 520).rotateX(-PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      uniforms: {
        ...uniforms,
        reflection: { value: target.texture },
        shore: { value: shoreMap() },
        bottom: { value: capture },
        refractWater: { value: 0 },
        vp: { value: matrix },
        enabled: { value: 0 },
      },
      vertexShader,
      fragmentShader: `
varying vec3 w;uniform float time,day,enabled;uniform sampler2D reflection,shore,bottom; uniform float refractWater;uniform mat4 vp;uniform vec3 haze;
${noise}
void main(){
if(abs(w.x+144.)<4. && w.z< -37. && w.z> -75.)discard;
vec3 eye=normalize(cameraPosition-w);
vec2 p=w.xz*vec2(.65,2.);
float f=fb(p+time*.6)+.47*n(p*3.-time);
vec4 q=vp*vec4(w,1.);
vec2 uv=.5+.5*q.xy/q.w+vec2(.008,.043)*(f-.75);
vec3 refl=mix(haze,pow(texture2D(reflection,uv).rgb,vec3(.7)),enabled);
float edge=1.-clamp(eye.y,0.,1.);
vec3 col=mix(vec3(.14,.85,.77),vec3(.04,.48,.78),edge)*(.34+.66*day);
col=mix(col,refl,.17+.5*pow(edge,4.));
col+=smoothstep(1.09,1.18,f)*.72;
float depth=5.-10.*texture2D(shore,(w.xz+256.5)/512.).r;
float foam=(1.-smoothstep(.03,.54,depth+.11*sin(time*2.+f*4.)));
col=mix(col,vec3(.43,.94,.82)*(.31+.69*day),.45*(1.-smoothstep(0.,2.,depth)));
col+=foam*vec3(.48,.51,.45)*(.32+day*.68);
if(refractWater>.5){
 vec2 sampleUV=gl_FragCoord.xy/vec2(textureSize(bottom,0))+.018*vec2(f-.75,n(p)-.5);
 vec3 floorColor=texture2D(bottom,sampleUV).rgb;
 col=mix(col,floorColor,.32*(1.-smoothstep(0.,3.4,depth)));
}
gl_FragColor=vec4(col,mix(.53+.36*smoothstep(.0,3.,depth)+.09*edge,1.,refractWater));
}`,
    }),
  );
  water.renderOrder = -3;
  water.onBeforeRender = (r) => {
    const u = water.material.uniforms;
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
      sun.intensity = (0.4 + 1.46 * light) * (1 - 0.7 * rain.value);
      ambient.intensity = 0.52 + 1.23 * light;
      ambient.color.set(0x7995fa).lerp(new T.Color(0xfffaff), light);
      sun.color
        .set(0x96baff)
        .lerp(new T.Color(0xffefc9), light)
        .lerp(new T.Color(0xff9955), dusk);
      fog.color
        .set(0x283775)
        .lerp(new T.Color(0xb5eaff), light)
        .lerp(new T.Color(0xffb494), dusk * 0.82);
      uniforms.haze.value.copy(fog.color).convertLinearToSRGB();
      fog.density = weather === 1 ? 0.011 : weather === 2 ? 0.006 : 0.00345;
      sky.position.copy(cam.position);
    },
  };
}
