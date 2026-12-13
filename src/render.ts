import * as T from "three";
import { time, day } from "./sky";
import { walker } from "./nature";
import { height, clamp } from "./land";
// Pigment, three light bands, cloud occlusion, low lying mist.
export function paintWorld(scene: T.Scene, brush: T.Texture) {
  const seen = new Set<T.Material>();
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material;
    if (
      seen.has(m) ||
      !(
        m instanceof T.MeshLambertMaterial ||
        m instanceof T.MeshStandardMaterial
      )
    )
      return;
    seen.add(m);
    const mineral = /^(PathRocks|Rocks)$/.test(m.name);
    const timber = /^(MI_WoodTrim|Bark_)/.test(m.name);
    const finish = mineral ? "stone" : timber ? "cedar" : "";
    const hook = m.onBeforeCompile.bind(m);
    const key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + "-pigment" + finish;
    m.onBeforeCompile = (s, r) => {
      hook(s, r);
      if (finish) {
        const tones = mineral
          ? "vec3(.065,.096,.17),vec3(.49,.55,.63)"
          : "vec3(.09,.032,.052),vec3(.68,.335,.145)";
        s.fragmentShader = s.fragmentShader.replace(
          "#include <map_fragment>",
          `
           #include <map_fragment>
           float grain=dot(diffuseColor.rgb,vec3(.28,.61,.11));
           float wash=.5*smoothstep(.025,.21,grain)+.24*smoothstep(.1,.32,grain)+.26*smoothstep(.3,.62,grain);
           vec3 stain=mix(${tones},wash);
           diffuseColor.rgb=mix(diffuseColor.rgb,stain,.61);
        `,
        );
      }
      Object.assign(s.uniforms, {
        brush: { value: brush },
        uClock: time,
        uLight: day,
        uWalk: walker,
      });
      s.vertexShader =
        "varying vec3 vLand;\n" +
        s.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
 vec4 landPoint=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 landPoint=instanceMatrix*landPoint;
 #endif
 vLand=(modelMatrix*landPoint).xyz;`,
        );
      s.fragmentShader =
        "varying vec3 vLand; uniform sampler2D brush;uniform float uClock,uLight; uniform vec3 uWalk;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
 vec2 uvLand=vLand.xz+vec2(.39,.77)*vLand.y;
 vec3 dab=texture2D(brush,uvLand*.085).rgb;
 float ray=dot(inverseTransformDirection(normal,viewMatrix),normalize(vec3(.48,.88,.29)));
 float band=.83+.095*smoothstep(-.24,-.09,ray)+.14*smoothstep(.42,.52,ray);
 float cloud=.85+.15*smoothstep(-.86,.47,sin(vLand.x*.107+uClock*.12)+cos(vLand.z*.122+uClock*.19));
 float occlude=1.-.43*exp(-3.2*dot(vLand-uWalk,vLand-uWalk));
 outgoingLight*=mix(vec3(.52),vec3(1.26),dab)*band*cloud*occlude;
 float haze=(1.-smoothstep(2.,64.,vLand.y))*smoothstep(55.,220.,length(cameraPosition-vLand));
 outgoingLight=mix(outgoingLight,vec3(.41,.66,.86)*(.16+.84*uLight),.32*haze);
 #include <opaque_fragment>`,
        );
    };
  });
}
export function shoreMap() {
  const n = 512,
    buf = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++)
    buf[i] = Math.round(
      255 * clamp((height((i % n) - 256, Math.floor(i / n) - 256) + 5) / 10),
    );
  const m = new T.DataTexture(buf, n, n, T.RedFormat);
  m.minFilter = m.magFilter = T.LinearFilter;
  m.needsUpdate = true;
  return m;
}
export class Grade {
  copy = new T.FramebufferTexture(1, 1);
  scene = new T.Scene();
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  uniforms = {
    image: { value: this.copy },
    pixel: { value: new T.Vector2() },
    blur: { value: 0 },
  };
  constructor() {
    this.scene.add(
      new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms: this.uniforms,
          depthTest: false,
          depthWrite: false,
          vertexShader:
            "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
          fragmentShader: `
 uniform sampler2D image;uniform vec2 pixel;uniform float blur;varying vec2 v;
 void main(){
 vec3 c=texture2D(image,v).rgb;
 vec3 bloom=vec3(0.);
 for(int i=0;i<9;i++){
 float a=float(i)*2.4;
 vec2 off=pixel*vec2(cos(a),sin(a))*(2.+float(i)*1.33);
 vec3 s=texture2D(image,v+off).rgb;
 bloom+=max(vec3(0.),s-.77);
 }
 vec2 p=v-.5;
 c=mix(c,.5*(texture2D(image,v-p*blur).rgb+texture2D(image,v-p*blur*.5).rgb),min(blur*75.,.48));
 c+=bloom*.047;
 c=mix(c,vec3(dot(c,vec3(.24,.67,.09))),.058);
 c*=vec3(1.025,1.01,.994)*(1.023-.224*dot(p,p));
 gl_FragColor=vec4(c,1.);
 }`,
        }),
      ),
    );
  }
  apply(r: T.WebGLRenderer, blur: number) {
    let { width: w, height: h } = r.domElement;
    if (this.copy.image.width !== w || this.copy.image.height !== h) {
      this.copy.dispose();
      this.copy = new T.FramebufferTexture(w, h);
      this.uniforms.image.value = this.copy;
      this.uniforms.pixel.value.set(1 / w, 1 / h);
    }
    this.uniforms.blur.value = blur;
    r.copyFramebufferToTexture(this.copy);
    r.render(this.scene, this.cam);
  }
}
