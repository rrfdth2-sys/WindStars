import * as T from "three";
import { mesh, glow, blur } from "../art";
import { time } from "../sky";
import type { shapeRock } from "./karst";
import type { Physics } from "../physics";
import { underground } from "./cells";
import { isStraightDensityV1, type Study } from "./geology";
import { applyWestRim } from "./west-rim";
import { mountPrismSupports } from "./prism-support";
import { mountMinersLoopShoring } from "./miners-loop-support";

type Packet = ReturnType<ReturnType<typeof shapeRock>["finish"]>;
// Local finish hooks into paintWorld and the host's humidity, point-light
// pool, brush atlas and render pass. No extra WebGL context or post pass.
export function mountRock(
  scene: T.Scene,
  phys: Physics,
  data: Packet,
  plan: Study,
  name = "network/geology",
) {
  const { pos, indices, colors, traits, stats, droplets, gems } = data;
  const geo = new T.BufferGeometry();
  const bloom = new Float32Array(pos.length);
  // Bake small deposits once. Larger pools of light are supplied by the sky
  // controller; the lighting cost does not rise per crystal or droplet.
  for (const {
    at: [x, y, z],
    color,
    r,
  } of gems) {
    const c = new T.Color(color);
    for (let i = 0; i < pos.length; i += 3) {
      const d =
        (pos[i] - x) ** 2 + (pos[i + 1] - y) ** 2 + (pos[i + 2] - z) ** 2;
      if (d > r * r * 1.75) continue;
      const n = 0.13 * Math.max(0, 1 - d / (r * r * 1.75)) ** 3;
      bloom[i] += n * c.r;
      bloom[i + 1] += n * c.g;
      bloom[i + 2] += n * c.b;
    }
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("stratum", new T.Float32BufferAttribute(traits, 2));
  geo.setAttribute("bleed", new T.BufferAttribute(bloom, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const stone = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.91,
    metalness: 0.035,
    flatShading: true,
  });
  stone.name = "calcite-schist";
  // Steel guides are cast into the floor, not raised over the surveyed
  // feet. This is surface finish only; the existing floor still supplies
  // its exact 3D ray and collision surface. The raised side shuttle is
  // separate, actual 3D geometry in the same survey shell.
  const guides = plan.preserveLegacy
    ? (plan.fittings ?? []).filter((f) => f.kind === "siding")
      .map((f) => new T.Vector4(f.at[0], f.at[1], f.span, f.along === "z" ? 1 : 0))
    : [];
  const densityFeet=plan.preserveLegacy?(plan.fittings??[]).filter(isStraightDensityV1):[];
  stone.customProgramCacheKey = () => "host-karst-a" + (guides.length ? "-guide-" + guides.length : "") +
    (densityFeet.length?"-bearing-rock-socle-v1-"+densityFeet.length:"");
  stone.onBeforeCompile = (s) => {
    s.uniforms.seepClock = time;
    if (guides.length) s.uniforms.mineGuides = { value: guides };
    if(densityFeet.length){
      const fitted=scene.getObjectByName("network/miners-loop-frames-shoring")?.userData.bearing;
      s.uniforms.densitySockets={value:densityFeet.map(f=>new T.Vector4(...f.at,
        fitted?.some((r:{id:string})=>r.id===f.id)?1:0,f.along==="x"?1:0))};
    }
    const vary = "varying vec3 unitAt, geodeLight; varying vec2 rockClass;\n";
    s.vertexShader =
      vary +
      "attribute vec2 stratum;attribute vec3 bleed;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nunitAt=position;rockClass=stratum;geodeLight=bleed;",
      );
    s.fragmentShader =
      vary +
      (densityFeet.length ? `uniform vec4 densitySockets[${densityFeet.length}];` : "") +
      (guides.length ? `uniform vec4 mineGuides[${guides.length}];` : "") +
      `
   uniform float seepClock;
   float veinHash(vec2 p){
      vec3 u=fract(p.xyx*vec3(.1031,.1030,.0973));
      u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);
   }
   float bedding(vec2 p){
      vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(veinHash(a),veinHash(a+vec2(1.,0.)),f.x),
                 mix(veinHash(a+vec2(0.,1.)),veinHash(a+1.),f.x),f.y);
   }
   ` +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
   #include <map_fragment>
   vec3 p0=unitAt;
   vec2 section=vec2(p0.x*.79+p0.z*.61,p0.y-.26*p0.x+.074*p0.z);
   vec2 strataUV=rockClass.x<.5||abs(rockClass.x-2.)<.25?p0.xz:section;
   float drift=bedding(strataUV*.31+3.8);
   float grit=bedding(strataUV*2.3+drift*2.)*.58+bedding(strataUV*7.4)*.29+bedding(strataUV*28.3)*.13;
   float bandHeight=p0.y+.15*p0.x-.08*p0.z+.56*drift+.14*grit+.28*sin(p0.z*.63+p0.x*.22);
   float fissure=abs(fract(bandHeight*.94)-.51);
   float silver=1.-smoothstep(.005,.025+fwidth(bandHeight)*.3,fissure);
   float stripe=smoothstep(.23,.49,fissure);
   float seam=1.-smoothstep(.007,.06,abs(fract((bandHeight+grit*.1)*.47)-.28));
   float noiseHeight=grit*.60+drift*.4;
   float garnet=smoothstep(.44,.81,noiseHeight);
   float sediment=floor(noiseHeight*7.)*.065+.72;
   if(rockClass.x<.5){
     // Dark mineral patches across a flat, save-compatible walking floor.
     float pool=smoothstep(.42,.58,drift+.19*(grit-.54));
     float fractures=1.-smoothstep(.006,.026,abs(bedding(p0.xz*1.34+grit*.17)-.5));
     diffuseColor.rgb*=mix(vec3(.53,.59,.71),vec3(1.34,1.15,.96),pool)*(.55+grit*.83)-.21*fractures;
     diffuseColor.rgb+=vec3(.04,.028,.019)*step(.79,grit);
     ${guides.length ? `
     for(int j=0;j<${guides.length};j++){
       vec4 course=mineGuides[j];
       vec2 av=p0.xz-course.xy;
       vec2 st=course.w<.5?av:vec2(av.y,-av.x);
       float aa=clamp(.008+max(fwidth(st.x),fwidth(st.y)),.01,.075);
       float span=1.-smoothstep(course.z*.5-aa,course.z*.5+aa,abs(st.x));
       float ties=(1.-smoothstep(.072-aa,.072+aa,abs(fract(st.x/.68+.5)-.5)*.68))
            *(1.-smoothstep(.68-aa,.68+aa,abs(st.y)));
       float groove=abs(abs(st.y)-.425);
       float bevel=1.-smoothstep(.05-aa,.05+aa,groove);
       float tread=1.-smoothstep(.018-aa,.018+aa,groove);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.119,.066,.048)*(.7+grit*.65),span*ties*.9);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.047,.046,.055),span*bevel*.90);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.24,.125)*(.72+grit*.46),span*tread*.94);
     }` : ""}

   }else if(rockClass.x>5.15 && rockClass.x<5.35){
     // The atrium roof's timber grain follows the long header, not gravity.
     float grain=bedding(vec2((p0.y+.31*p0.z)*23.0,p0.x*1.58+drift*.9));
     diffuseColor.rgb*=.57+.90*grain;
   }else if(rockClass.x>4.5 && rockClass.x<5.5){
     float grain=bedding(vec2(dot(p0.xz,vec2(22.,12.)),2.*p0.y+drift*1.5));
     diffuseColor.rgb*=.56+.91*grain;
   }else if(rockClass.x<3.5){
     vec3 vein=vec3(.88,.90,1.1)+vec3(.42,.19,.09)*garnet;
     diffuseColor.rgb*=vein*sediment*(.60+.67*grit+.18*stripe-.38*seam);
     diffuseColor.rgb+=vec3(.18,.15,.085)*silver*smoothstep(.42,.62,grit);
     ${densityFeet.length?`
       // Dress the existing load-carrying rock below the embedded wood.
       // No extra mesh/collider; this is the visible masonry face of the
       // separately measured, physical native wall bearing.
       for(int si=0;si<${densityFeet.length};si++){
       vec4 socket=densitySockets[si];
       vec2 q=p0.xz-socket.xy;
       if(socket.w>0.5)q=q.yx;
       float h=p0.y+9.7, w=.252+.052*(1.-smoothstep(.20,.50,h));
       float cut=(1.-smoothstep(w-.012,w+.012,abs(q.y)))
                 *smoothstep(2.64,2.74,abs(q.x))
                 *smoothstep(-.025,.01,h)*(1.-smoothstep(1.60,1.66,h));
       float mortar=1.-smoothstep(.010,.024,abs(fract(h/.285)-.5)*.285);
       vec3 ashlar=mix(vec3(.124,.122,.153),vec3(.077,.082,.109),mortar)
                    *(.76+grit*.54);
       vec3 face=normalize(cross(dFdx(p0),dFdy(p0)));
       float faceCut=socket.w>0.5
         ?smoothstep(.66,.80,abs(face.z))*(1.-smoothstep(3.27,3.33,abs(q.x))):1.;
       diffuseColor.rgb=mix(diffuseColor.rgb,ashlar,cut*.96*socket.z*faceCut);
       }
     `:""}
   }
   `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `
   #include <emissivemap_fragment>
   vec3 outNormal=inverseTransformDirection(normal,viewMatrix);
   float lamp=dot(outNormal,normalize(vec3(-.45,.74,-.48)))*.5+.5;
   float flecks=smoothstep(.79,.90,bedding(strataUV*21.+.45*drift));
   if(rockClass.x>6.5)totalEmissiveRadiance+=vec3(2.8,1.42,.42);
   else if(rockClass.x>4.5)totalEmissiveRadiance+=diffuseColor.rgb*(.29+.19*lamp)+geodeLight*.5;
   else if(rockClass.x>3.5){
      float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.5);
      totalEmissiveRadiance+=diffuseColor.rgb*(.43+.69*rockClass.y+.43*lamp+.067*sin(.95*seepClock+unitAt.x))+.16*edge;
   }else{
      totalEmissiveRadiance+=diffuseColor.rgb*(.10+.36*lamp)*rockClass.y+geodeLight*(.83+.14*lamp);
      totalEmissiveRadiance+=vec3(.023,.028,.032)*flecks*grit;
   }
   `,
        );
  };
  if (name === "network/west-study" && plan.westRim)
    applyWestRim(stone,plan.seed,true);
  const surface = mesh(scene, geo, stone);
  surface.name = name;
  surface.userData.survey = { ...stats, drips: droplets.length };
  // All facets, including crystal faces and the tip of every hanging rock,
  // use the same array triplets and indices. No invisible box approximation.
  phys.shell(pos, indices, 0);
  if(name==="network/geology"){
    mountPrismSupports(scene,surface,phys,plan,stone);
    mountMinersLoopShoring(scene,surface,phys,plan,stone);
  }
  const halo = gems
    .filter((g) => g.r >= 2.16)
    .slice(0, 14)
    .map((g) =>
      glow(scene, g.at[0], g.at[1], g.at[2], g.r * 0.81, g.color, 0.37),
    );
  if (!droplets.length && !halo.length) return () => 0;
  const visible = new Set(plan.beds.map((b) => b.target));
  const n = droplets.length;
  const mist = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      size: 0.2,
      map: blur,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      color: 0xc0f5ff,
      blending: T.AdditiveBlending,
    }),
  );
  const beads = new T.BufferAttribute(new Float32Array(n * 3), 3);
  mist.geometry.setAttribute("position", beads);
  mist.name = "network/seep";
  mist.frustumCulled = false;
  scene.add(mist);
  const trail = new Float32Array(n * 6);
  const lines = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({
      color: 0xa4eefe,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  lines.name = "network/droplets";
  lines.geometry.setAttribute("position", new T.BufferAttribute(trail, 3));
  lines.frustumCulled = false;
  scene.add(lines);
  const previous = new Float32Array(n).fill(-1);
  return function update(t: number, p: T.Vector3) {
    const active = visible.has(underground(p)?.id ?? "");
    let sound = 0;
    mist.visible = lines.visible = active && n > 0;
    halo.forEach((h) => (h.visible = active));
    if (!active) {
      previous.fill(-1);
      return 0;
    }
    for (let i = 0; i < n; i++) {
      const d = droplets[i],
        h = d.y - d.floor;
      const age = (t + d.phase) % d.period;
      const fall = Math.sqrt((2 * h) / 9.81);
      const y = d.y - 4.905 * Math.min(fall, age) ** 2;
      const distance = Math.hypot(p.x - d.x, p.z - d.z);
      if (
        previous[i] >= 0 &&
        previous[i] < fall &&
        age >= fall &&
        age - fall < 0.18
      )
        sound = Math.max(sound, 1 - distance / 10);
      previous[i] = age;
      const at = age > fall + 0.22 ? d.y : y + 0.034;
      beads.setXYZ(i, d.x, at, d.z);
      trail.set(
        [d.x, at, d.z, d.x, at + (age < fall ? 0.021 + 0.17 * age : 0), d.z],
        i * 6,
      );
    }
    beads.needsUpdate = true;
    lines.geometry.attributes.position.needsUpdate = true;
    return Math.max(0, sound);
  };
}
