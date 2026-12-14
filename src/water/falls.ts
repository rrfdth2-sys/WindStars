import * as T from "three";
import type { Physics } from "../physics";
import { day, time } from "../sky";
import { dropAt, windX } from "../cartography/water/field";
import type { Body, XYZ } from "../cartography/water/schema";
import { waters } from "../cartography/water/map";
import { underground } from "../cartography/cells";
import { gallerySeep,reviewGalleryFall } from "./gallery-review";
import { stoneBatch, rockIds } from "./stone";
import { mountGalleryWatercourse } from "./gallery-watercourse";
import { flow } from "../world/spring";
const { sin, cos, PI, hypot, abs, max, min, sqrt } = Math;
const TAU = 2 * PI;
const V = T.Vector3;
const mistCaps = [112, 256, 512, 768];
const seepCaps=[0,12,24,36];
type FallSpec=Pick<Body,"id"|"points"|"width"|"wall">;
const noise = `
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
`;
const planeVertex = `
varying vec3 w;varying vec2 tex;
void main(){tex=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
function indexed(pos: number[], uv: number[], indices: number[]) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
function basis(f: FallSpec) {
  const [[x, , z], [a, , c]] = f.points;
  const angle = Math.atan2(a - x, c - z);
  return {
    rx: cos(angle),
    rz: -sin(angle),
    dx: sin(angle),
    dz: cos(angle),
    angle,
  };
}
// Tube cross-sections flatten at the lip. Each ring is equally spaced in
// *flight time*, not distance; highlights therefore accelerate with gravity.
function sheets(f: FallSpec, detail: boolean, local=false) {
  const { rx, rz, dx, dz } = basis(f),
    v: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const rings = local?detail?16:7:detail?46:15,
    sides = local?detail?5:4:detail?9:5,
    count = local?detail?3:1:detail?9:4;
  const w = f.width,
    wall = f.wall,
    H = f.points[0][1] - f.points[1][1];
  for (let i = 0; i < count; i++) {
    const offset = ((i + 0.5) / count - 0.5) * w,
      phase = i * 2.41;
    for (let j = 0; j <= rings; j++) {
      const t = j / rings,
        p = dropAt(f, t),
        y = f.points[0][1] - p.y;
      const guide = wall
        ? Math.exp(-(((y - wall.drop) / max(0.4, wall.radius * 1.35)) ** 2))
        : 0;
      const deflect = wall
        ? Math.exp(-(((offset - wall.offset) / wall.radius) ** 2))
        : 0;
      const split = wall
        ? Math.sign(offset - wall.offset) *
          deflect *
          wall.radius *
          (guide * 0.58 + 0.29 * min(1, max(0, (y - wall.drop) / 1.8)))
        : 0;
      const s =
        offset * (1 + 0.47 * t * t) +
        split +
        w * 0.062 * t * sin(phase + t * 5.3);
      const bend =
        0.38 * t * sin(phase * 2.2 + t * 2.46) + guide * deflect * 0.8;
      const radius = (w / count) * (0.65 - 0.085 * sin(t * PI) + t * t * 0.45);
      const thick =
        min(0.5, 0.095 + 0.1 * w) * (0.72 + 0.28 * cos(phase) + 0.34 * t);
      for (let k = 0; k <= sides; k++) {
        const a = (TAU * k) / sides,
          u = s + radius * cos(a),
          z = bend + thick * sin(a) * sin(t * 1.18);
        v.push(
          p.x + rx * u + dx * z,
          p.y + thick * sin(a) * cos(t * 1.18) - 0.018,
          p.z + rz * u + dz * z,
        );
        uv.push(i + 0.001 + (0.998 * k) / sides, p.elapsed);
        const m = v.length / 3 - 1,
          l = sides + 1;
        if (j && k) index.push(m - l - 1, m - l, m, m - l - 1, m, m - 1);
      }
    }
  }
  const g = indexed(v, uv, index);
  const mat = new T.ShaderMaterial({
    uniforms: {
      clock: time,
      day,
      duration: { value: dropAt(f, 1).duration },
      wind: { value: 0 },
      drop: { value: H },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      uniform float clock,wind,duration;
      varying vec2 tex;varying vec3 N,P;
      void main(){tex=uv;float p=uv.y/duration;
        float phase=floor(uv.x-.0001)*4.1;
        vec3 q=position;
        float a=uv.y-clock;
        q.x+=p*(.112*sin(12.*a+phase)+.056*sin(39.*a+3.*phase)+.17*wind);
        q.z+=p*(.067*sin(23.*a+phase)+.11*cos(8.*a+phase));
        N=normal;P=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
    fragmentShader: `
      uniform float clock,day,duration,drop;varying vec2 tex;varying vec3 N,P;
      ${noise}
      void main(){
        float a=(tex.y-clock),u=tex.x,p=tex.y/duration;
        float silk=n(vec2(u*14.,a*4.2))+.47*n(vec2(45.*u,a*9.));
        float air=n(vec2(u*8.,a*12.));
        float shade=.5+.5*dot(normalize(N),normalize(vec3(.56,.32,.72)));
        float frost=smoothstep(.78,1.27,silk+.14*shade)+.18*air;
        float gaps=smoothstep(.34,.79,p)*(1.-smoothstep(.23,.58,air+.14*silk));
        float rim=pow(1.-abs(dot(normalize(N),normalize(cameraPosition-P))),2.);
        vec3 col=mix(vec3(.088,.53,.69),vec3(.47,.86,.92),.27+.54*shade);
        col=mix(col,vec3(.96,1.,.985),clamp(frost+.22*rim+smoothstep(.84,1.,p)*.28,0.,1.));
        float fogWeight=${local?"clamp(1.-exp(-.019*length(cameraPosition-P)),0.,.57)":"0."};
        gl_FragColor=vec4(mix(col*(.39+.61*day),vec3(.18,.34,.44),fogWeight),(.47+.37*frost+.1*rim)*(1.-.96*gaps)*${local?".76":"1."});
      }`,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.renderOrder = 0;
  mesh.name = detail ? "s4/fall/braided" : "s4/fall/distance";
  return mesh;
}
// One GPU batch: droplets, widening broken side jets, windborne mist and
// ballistic splashes. Static seeds; drawRange implements the particle budget.
function spray(f: FallSpec, local=false) {
  const g = new T.BufferGeometry(),
    seeds = [];
  for (let i = 0; i < (local?seepCaps[3]:mistCaps[3]); i++)
    seeds.push(i % 11, ((i * 239) % 997) / 997, ((i * 197) % 661) / 661);
  g.setAttribute("position", new T.Float32BufferAttribute(seeds, 3));
  const D = dropAt(f, 1).duration;
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      clock: time,
      day,
      wind: { value: 0 },
      start: { value: new V(...f.points[0]) },
      end: { value: new V(...f.points[1]) },
      duration: { value: D },
      width: { value: f.width },
    },
    vertexShader: `
      uniform float clock,wind,duration,width;uniform vec3 start,end;
      varying float alpha,mist;
      void main(){
        float kind=position.x,id=position.y,seed=position.z;
        float a=6.283185*id,life=.36+seed*.52;
        vec2 radial=vec2(cos(a),sin(a));vec3 p=end;
        float size=.095;mist=0.;
        if(kind<3.){
          float s=fract(clock*(.31+.09*id)+seed);
          p.xz+=radial*width*(.28+s*.76);p.x+=wind*s*1.55;
          p.y+=(.4+3.9*s*seed)*${local?".146":"1."};size=(1.4+3.8*s)*(.66+.65*seed)*${local?".188":"1."};
          alpha=.2*sin(3.14159*s);mist=1.;
        }else if(kind<7.){
          float t=fract(clock/duration+seed);
          p=mix(start,end,t);p.y=mix(start.y,end.y,t*t);
          p.xz+=radial*width*(.38+t*(.12+.45*seed));
          p.x+=wind*t*.16;
          alpha=.76*smoothstep(.02,.24,t);
          size=.06+.095*id;
        }else{
          float t=fract(clock/life+seed+id);
          p.xz+=radial*width*(.16+.82*t*(.35+seed));
          p.y+=.1+4.905*life*life*t*(1.-t);
          alpha=.9*sin(3.14159*t);size=.062+.185*seed;
        }
        vec4 pc=viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(540.*size/max(.5,-pc.z),1.,${local?"26.":"140."});
        gl_Position=projectionMatrix*pc;
      }`,
    fragmentShader: `
       varying float alpha,mist;uniform float day;
       void main(){float r=length(gl_PointCoord-.5)*2.;
         float a=(1.-smoothstep(.45*(1.-mist),1.,r))*alpha;
         gl_FragColor=vec4(mix(vec3(.94,1.,1.),vec3(.78,.94,1.),mist)*(.47+.53*day),a);
       }`,
  });
  const ps = new T.Points(g, mat);
  ps.name = "s4/fall/spray";
  ps.frustumCulled = false;
  ps.renderOrder = 2;
  return ps;
}
function foam(f: FallSpec, local=false) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(f.width * (local?.69:4.85), f.width * (local?.46:4.85)).rotateX(-PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock: time, day },
      vertexShader: planeVertex,
      fragmentShader: `
      varying vec3 w;varying vec2 tex;uniform float clock,day;
      ${noise}
      void main(){
       vec2 p=(tex-.5)*2.;p.x*=.85;float r=length(p);if(r>.86)discard;
       vec2 q=w.xz-.54*clock*p/max(.02,r);
       float a=n(q*3.)+.52*n(q*7.3+.32*clock);
       float edge=.26+.11*a;
       float wash=(1.-smoothstep(.08,edge,r))*(.36+.64*smoothstep(.28,1.04,a));
       float ripple=abs(fract((r+.028*a)*6.8-clock*.78)-.5);
       float ring=(1.-smoothstep(.016,.077,ripple))*(1.-smoothstep(.23,.87,r));
       gl_FragColor=vec4(mix(vec3(.26,.8,.85),vec3(.95,1.,1.),smoothstep(.14,.82,a))*(.41+.59*day),min(.98,wash+ring*.69));
      }`,
    }),
  );
  mesh.position.set(...f.points[1]);
  mesh.position.y += local? .025 : .038;
  mesh.renderOrder = -1;
  mesh.name = "s4/fall/wash";
  return mesh;
}
function supply(b: Body, stone: ReturnType<typeof stoneBatch>) {
  const pos: number[] = [],
    uv: number[] = [],
    tri: number[] = [];
  if (b.kind === "pond") {
    const centre = new V();
    b.points.forEach((v) => centre.add(new V(...v)));
    centre.divideScalar(b.points.length);
    pos.push(...centre.toArray());
    uv.push(0.5, 0.5);
    for (const [i, [x, y, z]] of b.points.entries()) {
      pos.push(x, y, z);
      uv.push(i % 2, Math.abs(z - centre.z));
      tri.push(0, i + 1, ((i + 1) % b.points.length) + 1);
      const [u, , v] = b.points[(i + 1) % b.points.length];
      if (z < centre.z + 0.95)
        stone.at(
          [(x + u) / 2, y - 0.08, (z + v) / 2],
          [hypot(u - x, v - z) + 0.45, 0.49 + 0.2 * sin(i), 0.87],
          Math.atan2(z - v, u - x),
          true,
          0x8da99a,
        );
    }
  } else {
    let arc = 0;
    for (const [i, [x, y, z]] of b.points.entries()) {
      const [a, , c] = b.points[max(i - 1, 0)],
        [u, , v] = b.points[min(i + 1, b.points.length - 1)];
      const angle = Math.atan2(u - a, v - c);
      arc += hypot(x - a, z - c);
      for (const side of [-1, 1]) {
        const X = x + 0.5 * b.width * cos(angle) * side,
          Z = z - 0.5 * b.width * sin(angle) * side;
        pos.push(X, y + 0.006, Z);
        uv.push((side + 1) / 2, arc);
        if (i) {
          const k = pos.length - 3 - 6;
          const len = hypot(X - pos[k], Z - pos[k + 2]);
          const yaw = Math.atan2(X - pos[k], Z - pos[k + 2]);
          stone.at(
            [(X + pos[k]) * 0.5, y - 0.11, (Z + pos[k + 2]) * 0.5],
            [
              0.62 + 0.16 * cos(i * side),
              0.49 + 0.13 * sin(i * side),
              len + 0.7,
            ],
            yaw,
            true,
            0x99ada1,
          );
        }
      }
      if (i) tri.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
  }
  const lake = b.kind === "pond";
  const m = new T.Mesh(
    indexed(pos, uv, tri),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: {
        day,
        clock: time,
        speed: { value: b.speed },
        source: { value: +lake },
      },
      vertexShader: planeVertex,
      fragmentShader: `uniform float speed,clock,day,source;varying vec3 w;varying vec2 tex;
      ${noise}
      void main(){
        vec2 p=mix(tex*vec2(5.,1.2),w.xz,source);
        float streak=n(p*vec2(2.,1.)-vec2(.1,speed)*clock)+.42*n(p*6.-vec2(.47,speed*5.)*clock);
        float rim=source>.5?0.:1.-smoothstep(.008,.135,min(tex.x,1.-tex.x));
        vec3 col=mix(vec3(.055,.48,.57),vec3(.36,.86,.82),streak*.8);
        col=mix(col,vec3(.91,1.,.97),smoothstep(.86,1.34,streak+rim*.53));
        gl_FragColor=vec4(col*(.39+.61*day),.86);
      }`,
    }),
  );
  m.name = "s4/source/" + b.id;
  return m;
}
function createFallVisual(scene:T.Scene,f:FallSpec,profile:"sky"|"ledge"){
  const local=profile==="ledge";
  const root=new T.Group();
  root.name=local?"s4/gallery-seep-review":"s4/"+f.id;
  scene.add(root);
  const O=new V(...f.points[0]),P=new V(...f.points[1]);
  const halfway=P.clone().lerp(O,.5);
  const near=sheets(f,true,local),far=sheets(f,false,local);
  const ps=spray(f,local),impact=foam(f,local);
  const soundPoint=P.clone();
  soundPoint.y+=1.6;
  if(local)root.add(near,far,ps,impact);
  return {root,O,P,halfway,near,far,ps,impact,soundPoint};
}
export function falls(scene: T.Scene, phys: Physics, library: T.Object3D) {
  const flows = waters.falls.map((f) => {
    const fx=createFallVisual(scene,f,"sky");
    const {root,O,P}=fx;
    const stones = stoneBatch(library, root, phys, rockIds[0]);
    const feed = waters.plan.bodies.find((b) => b.next === f.id);
    if (feed) {
      const pool = waters.plan.bodies.find((b) => b.next === feed.id);
      if (pool?.kind === "pond") root.add(supply(pool, stones));
      root.add(supply(feed, stones));
    }
    if (f.wall) {
      const { drop, radius: r, offset } = f.wall;
      const { rx, rz, dx, dz, angle } = basis(f),
        v = dropAt(f, sqrt(drop / (O.y - P.y)));
      const center: XYZ = [
        v.x + rx * offset - dx * r * 0.57,
        v.y - 0.38 * r,
        v.z + rz * offset - dz * r * 0.57,
      ];
      stones.at(center, [2 * r, 2.31 * r, 2.07 * r], angle, true, 0x83959d);
      stones.at(
        [center[0] - dx * 1.1, center[1] - 0.34, center[2] - dz * 1.1],
        [4.25 * r, 3.45 * r, 2.7 * r],
        angle,
        false,
        0x8299a9,
      );
    }
    stones.finish();
    root.add(fx.near,fx.far,fx.ps,fx.impact);
    return fx;
  });
  const review=reviewGalleryFall()?createFallVisual(scene,gallerySeep,"ledge"):undefined;
  const course=review?mountGalleryWatercourse(review.root,flow(false)):null;
  const gallery={enabled:!!review,visible:false,triangles:0,particles:0,draws:0,watercourse:!!course};
  let nextAudio = -1;
  const stats = {
    detail: false,
    particles: 0,
    visible: 0,
    occluded: false,
    cutoff: 3200,
    gain: 1,
  };
  return {
    stats,gallery,
    update(camera: T.Camera, p: T.Vector3, q: number, t: number) {
      if(review){
        const {root,near,far,ps,impact,halfway}=review;
        const eye=camera.position,range=eye.distanceTo(halfway);
        const here=underground(eye)?.id;
        root.visible=range<36&&eye.y>-26.95&&eye.y<-17&&(here==="river-balcony"||here==="dry-descent"||p.distanceTo(halfway)<17);
        near.visible=root.visible&&q>0&&range<[0,21,27,30][q];
        far.visible=root.visible&&!near.visible;
        ps.visible=root.visible&&q>0&&range<19;
        impact.visible=root.visible&&q>0&&range<21;
        const particles=ps.visible?seepCaps[q]:0;
        ps.geometry.setDrawRange(0,particles);
        const wind=windX(t,review.P.z)*.17;
        ps.material.uniforms.wind.value=wind;
        near.material.uniforms.wind.value=wind;
        far.material.uniforms.wind.value=wind;
        gallery.visible=root.visible; gallery.particles=particles;
        gallery.triangles=root.visible?((near.visible?near:far).geometry.index!.count/3)+(impact.visible?2:0):0;
        gallery.draws=root.visible?1+Number(ps.visible)+Number(impact.visible):0;
      }
      stats.detail = false;
      stats.particles = 0;
      stats.visible = 0;
      let nearest = Infinity,
        listenerTarget: T.Vector3 | undefined;
      for (const { root, O, P, halfway, near, far, ps, impact, soundPoint } of flows) {
        const eye = camera.position;
        const d = Math.min(
          eye.distanceTo(P),
          eye.distanceTo(O),
          eye.distanceTo(halfway),
        );
        root.visible = d < 210 && eye.y > -13;
        if (root.visible) {
          stats.visible++;
          near.visible = d < [41, 65, 94, 112][q];
          far.visible = !near.visible;
          impact.visible = d < 145;
          ps.visible = d < [52, 72, 104, 124][q];
          stats.detail ||= near.visible;
          const cap = ps.visible ? mistCaps[q] : 0;
          ps.geometry.setDrawRange(0, cap);
          stats.particles += cap;
          const wind = windX(t, P.z);
          ps.material.uniforms.wind.value = wind;
          near.material.uniforms.wind.value = wind;
          far.material.uniforms.wind.value = wind;
        }
        const dist = p.distanceTo(soundPoint);
        if (dist < nearest) {
          nearest = dist;
          listenerTarget = soundPoint;
        }
      }
      if (listenerTarget && t >= nextAudio) {
        nextAudio = t + 0.18;
        const ear = p.clone();
        ear.y += 1.43;
        const diff = listenerTarget.clone().sub(ear),
          d = diff.length();
        stats.occluded =
          d < 48 && d > 0.6 && phys.ray(ear, diff.normalize(), d) < d - 0.38;
        const wet = waters.sample(ear, t);
        const muffled = !!wet && ear.y < wet.surfaceY;
        stats.cutoff = muffled
          ? 490
          : stats.occluded
            ? 880
            : max(1130, 5100 - d * 89);
        stats.gain = (stats.occluded ? 0.37 : 1) * (muffled ? 0.58 : 1);
      }
      return stats;
    },
  };
}
