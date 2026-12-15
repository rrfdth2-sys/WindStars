import * as T from "three";
import { time, day } from "./sky";
import { walker, blockers } from "./nature";
import { height, clamp } from "./land";
import { rockVertex, rockFragment, rockFinish } from "./world/ravine-rock-look";
// Project occluders into a half-metre ambient visibility atlas. Sample on
// the surface mesh only, never on a cave or island sharing the same XZ.
function visibility(scene: T.Scene) {
  const n = 1024,
    data = new Uint8Array(n * n).fill(255);
  const stamp = (x: number, z: number, r: number, strength: number) => {
    const X = x * 2 + 511.5,
      Z = z * 2 + 511.5,
      R = 2 * r;
    for (
      let i = Math.max(0, Math.floor(Z - R));
      i <= Math.min(n - 1, Z + R);
      i++
    )
      for (
        let j = Math.max(0, Math.floor(X - R));
        j <= Math.min(n - 1, X + R);
        j++
      ) {
        const t = clamp(1 - ((i - Z) ** 2 + (j - X) ** 2) / (R * R));
        data[i * n + j] = Math.max(
          65,
          data[i * n + j] * (1 - strength * t * t),
        );
      }
  };
  for (const [x, z, r, y, top] of blockers)
    if (y <= height(x, z) + 0.35 && top >= height(x, z) - 0.3)
      stamp(x, z, r * 2.1 + 1.5, 0.63);
  const m = new T.Matrix4(),
    loc = new T.Vector3();
  scene.traverse((o) => {
    if (
      !(o instanceof T.InstancedMesh) ||
      !/^cc0\/(CommonTree_1|Pine_2|TwistedTree_1|Bush_Common_Flowers|Rock_Medium_[13])\//.test(
        o.name,
      )
    )
      return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      loc.setFromMatrixPosition(m);
      if (Math.abs(loc.y - height(loc.x, loc.z)) > 1.8) continue;
      const r = m.getMaxScaleOnAxis();
      stamp(loc.x, loc.z, r * 2.15, 0.42);
      if (/Tree|Pine/.test(o.name))
        stamp(loc.x - 0.7 * r, loc.z + 0.42 * r, r * 4.5, 0.31);
    }
  });
  const tex = new T.DataTexture(data, n, n, T.RedFormat);
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
export function rockAtlas(collection: T.Object3D) {
  // Rock Medium 1 and 3 share the same preloaded CC0 material UV atlas.
  let atlas: T.Texture | undefined;
  collection.getObjectByName("Rock_Medium_1")?.traverse(o => {
    if(o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial &&
       o.material.name === "Rocks" && o.material.map) atlas ??= o.material.map;
  });
  return atlas;
}
// Pigment, three light bands, cloud occlusion, low lying mist.
export function paintWorld(scene: T.Scene, brush: T.Texture, collection: T.Object3D, quality: number) {
  const stone=rockAtlas(collection);
  const tier={value:Number(quality > 0)};
  const atlas = visibility(scene);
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
    const terrain = m.name === "valley-floor";
    const gorge = !!(stone && terrain && m.userData.ravineGeology);
    const finish = terrain
      ? "ground"
      : mineral
        ? "stone"
        : timber
          ? "cedar"
          : "";
    const hook = m.onBeforeCompile.bind(m);
    const key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + "-pigment" + finish + (gorge ? "-ravine" : "");
    m.onBeforeCompile = (s, r) => {
      hook(s, r);
      if (mineral || timber) {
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
        visibilityAtlas: { value: atlas },
        uClock: time,
        uLight: day,
        uWalk: walker,
      });
      if(gorge)Object.assign(s.uniforms,{ravineStone:{value:stone},uRockDetail:tier});
      s.vertexShader =
        (gorge ? rockVertex : "") + "varying vec3 vLand;\n" +
        s.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
 vec4 landPoint=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 landPoint=instanceMatrix*landPoint;
 #endif
 vLand=(modelMatrix*landPoint).xyz;
 ${gorge?"vLithology=ravineLithology;":""}`,
        );
      s.fragmentShader =
        (gorge ? rockFragment : "") + "varying vec3 vLand; uniform sampler2D brush,visibilityAtlas;uniform float uClock,uLight; uniform vec3 uWalk;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
 vec2 uvLand=vLand.xz+vec2(.39,.77)*vLand.y;
 vec3 dab=texture2D(brush,uvLand*.085).rgb;
 vec3 N=inverseTransformDirection(normal,viewMatrix);
 float ray=dot(N,normalize(vec3(.57,.88,-.29)));
 float bounce=clamp(.67-N.y,.0,1.);
 outgoingLight+=diffuseColor.rgb*vec3(.054,.085,.145)*bounce*(.37+.63*uLight);
 ${
   terrain
     ? `
 // Moist pigment above the receding shoreline; refracted caustic veins
 // below it, attenuated exponentially with depth (terrain only).
 float wet=1.-smoothstep(.06,.72,vLand.y+.08*sin(uClock*1.7+vLand.x*.41));
 outgoingLight*=mix(vec3(1.),vec3(.69,.85,.86),wet);
 if(vLand.y<0.){
   float d=-vLand.y;
   vec2 uv=vLand.xz*1.31;
   float a=sin(uv.x+sin(uv.y*.73+uClock*.62)+uClock*.51);
   float b=sin(uv.y+cos(uv.x*.93-uClock*.44)-uClock*.57);
   float lace=pow(1.-min(1.,abs(a+b)*.56),9.);
   outgoingLight*=exp(-vec3(.29,.074,.047)*d);
   outgoingLight+=vec3(.19,.63,.62)*lace*exp(-.13*d)*uLight;
 }
 float occ=texture2D(visibilityAtlas,vLand.xz/512.+.5).r;
 vec3 pigment=texture2D(brush,uvLand*.52).rgb;
 float flakes=smoothstep(.41,.69,pigment.g*.65+dab.r*.35);
 float ledge=1.-smoothstep(.59,.83,N.y+.085*(flakes-.5));
 float stratum=smoothstep(.31,.49,fract(vLand.y*.49+.44*dab.r+.08*vLand.x+.13*pigment.r));
 outgoingLight=mix(outgoingLight,outgoingLight*.41+vec3(.041,.072,.114)*(.78+.34*stratum)*uLight,ledge*.83${gorge?"*(1.-.85*vLithology.x)":""});
 ${gorge ? rockFinish : ""}
 outgoingLight*=mix(vec3(.44,.58,.75),vec3(1.),occ)*mix(vec3(.81,.91,.96),vec3(1.11,1.06,.93),flakes);
 `
     : ""
 }
 float band=.83+.095*smoothstep(-.24,-.09,ray)+.14*smoothstep(.42,.52,ray);
 float cover=sin(vLand.x*.073+uClock*.12)+cos(vLand.z*.123+uClock*.19)+.37*sin((vLand.x+vLand.z)*.23);
 float cloud=.71+.29*smoothstep(-1.21,.13,cover);
 if(vLand.y<0.) cloud=1.;
 float occlude=1.-.43*exp(-3.2*dot(vLand-uWalk,vLand-uWalk));
 outgoingLight*=mix(vec3(.52),vec3(1.26),dab)*band*cloud*occlude;
 float haze=(1.-smoothstep(2.,64.,vLand.y))*smoothstep(55.,220.,length(cameraPosition-vLand));
 outgoingLight=mix(outgoingLight,vec3(.23,.49,.74)*(.16+.84*uLight),.38*haze);
 #include <opaque_fragment>`,
        );
    };
  });
  return (quality:number)=>{tier.value=Number(quality>0);};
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
 c+=bloom*.029;
 // Gentle S-curve, indigo toe and warm paper highlights.
 float y=dot(c,vec3(.24,.67,.09));
 c=mix(c,smoothstep(vec3(0.),vec3(1.),c),.19);
 c+=vec3(.015,.038,.078)*pow(1.-clamp(y,0.,1.),2.);
 c*=mix(vec3(.96,1.,1.04),vec3(1.035,1.,.958),smoothstep(.24,.88,y));
 c=mix(c,vec3(dot(c,vec3(.24,.67,.09))),.058);
 c*=vec3(1.025,1.01,.994)*(1.016-.27*dot(p,p));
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
