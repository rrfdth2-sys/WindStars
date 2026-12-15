import { cellAt } from "../cartography/cells";
import type { Plant } from "../cartography/water/habitat";
import * as T from "three";
import type { Physics } from "../physics";
import { stock } from "../cartography/water/habitat";
import { waters } from "../cartography/water/map";
import type { XYZ } from "../cartography/water/schema";
import { rockIds, stoneBatch } from "./stone";
import { time } from "../sky";
import { school } from "./flock";
import type { AquaticLook } from "./presentation-look";
import { aquaticFloraBound, loadAquaticFlora } from "./presentation-flora";
const { PI, cos, sin, hypot } = Math;
const V = T.Vector3,
  axis = new V(1, 0, 0),
  dir = new V(),
  prop = new T.Object3D();
// All aquatic silhouettes are originals. E09 has approved stones, not a
// fish or kelp model; do not disguise terrestrial ferns as sea vegetation.
function shape() {
  const positions: number[] = [],
    colors: number[] = [];
  return {
    tri: (c: number, ...pts: XYZ[]) => {
      const col = new T.Color(c);
      for (const p of pts) {
        positions.push(...p);
        colors.push(col.r, col.g, col.b);
      }
    },
    end: () => {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      return g;
    },
  };
}
function fry() {
  const { tri, end } = shape();
  const rings = [
    [-0.32, 0.029],
    [-0.14, 0.108],
    [0.094, 0.142],
    [0.26, 0.087],
    [0.34, 0.014],
  ];
  function p(i: number, j: number): XYZ {
    const [x, r] = rings[i],
      a = (PI * j) / 4;
    return [x, r * sin(a), r * 0.64 * cos(a)];
  }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < 8; j++) {
      const c = j < 1 || j === 3 ? 0xffce69 : j < 4 ? 0x619bae : 0xfff2c1;
      tri(
        c,
        p(i, j),
        p(i + 1, j),
        p(i, j + 1),
        p(i + 1, j),
        p(i + 1, j + 1),
        p(i, j + 1),
      );
    }
  for (const s of [-1, 1]) {
    tri(
      0xeab057,
      [-0.32, 0.034 * s, 0],
      [-0.53, 0.16 * s, 0],
      [-0.445, 0, 0],
      [-0.32, 0.034 * s, 0],
      [-0.445, 0, 0],
      [-0.29, -0.035 * s, 0],
    );
    tri(
      0x4d8994,
      [0.081, -0.01, 0.08 * s],
      [-0.123, -0.085, 0.17 * s],
      [-0.03, -0.064, 0.063 * s],
    );
    const eye: XYZ = [0.229, 0.035, 0.064 * s];
    tri(
      0x12243d,
      [0.188, 0.015, 0.071 * s],
      eye,
      [0.226, 0.068, 0.055 * s],
      [0.188, 0.015, 0.071 * s],
      [0.226, 0.068, 0.055 * s],
      [0.18, 0.056, 0.07 * s],
    );
  }
  tri(0x5d9aa5, [-0.17, 0.09, 0], [-0.19, 0.208, 0], [0.09, 0.139, 0]);
  return end();
}
function ray() {
  const { tri, end } = shape();
  for (const s of [-1, 1]) {
    tri(
      0x73dbf0,
      [0.45, 0, 0],
      [0.14, 0.17, 0],
      [0.03, 0.03, 0.73 * s],
      [0.03, 0.03, 0.73 * s],
      [0.14, 0.17, 0],
      [-0.22, 0.04, 0.13 * s],
    );
    tri(
      0x334684,
      [0.45, 0, 0],
      [0.03, 0.03, 0.73 * s],
      [-0.13, -0.075, 0],
      [-0.13, -0.075, 0],
      [0.03, 0.03, 0.73 * s],
      [-0.22, 0.04, 0.13 * s],
    );
    tri(
      0xbffffa,
      [-0.23, 0.05, 0.13 * s],
      [0.035, 0.035, 0.72 * s],
      [-0.29, 0.065, 0.28 * s],
    );
    tri(
      0x86faff,
      [-0.18, 0.03, 0.094 * s],
      [-0.26, 0.04, -0.01 * s],
      [-0.98, 0.02, 0.089 * s],
    );
  }
  return end();
}
function kelp() {
  const { tri, end } = shape();
  for (let j = 0; j < 6; j++) {
    const a = j * 2.41,
      m = 0.63 + 0.37 * cos(a * 0.86),
      span = 0.12 + 0.31 * sin(a * 2.59) ** 2;
    function point(i: number, side: number): XYZ {
      const t = i / 5,
        bend = t * t * span + 0.036 * sin(PI * t * 3 + a),
        w = (0.018 + 0.044 * sin(PI * t)) * side * (i === 5 ? 0.075 : 1);
      return [cos(a) * bend + sin(a) * w, t * m, sin(a) * bend - cos(a) * w];
    }
    for (let i = 0; i < 5; i++) {
      const c = [0x455e61, 0x518581, 0x68aaa7, 0xa8e691, 0xf0ffbe][i];
      tri(
        c,
        point(i, -1),
        point(i, 1),
        point(i + 1, -1),
        point(i + 1, -1),
        point(i, 1),
        point(i + 1, 1),
      );
    }
  }
  return end();
}
function material(type: "fin" | "wing" | "frond", glow = false) {
  const mat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    emissive: glow ? (type === "frond" ? 0x094d4a : 0x246e84) : 0x071011,
  });
  mat.customProgramCacheKey = () => "s4-" + type;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.reefTime = time;
    const uv = type === "frond" ? "attribute vec2 flowLean;" : "";
    const motion =
      type === "frond"
        ? `
     float phase=dot(instanceMatrix[3].xz,vec2(1.31,.57));
     mat2 turn=mat2(normalize(instanceMatrix[0].xz),normalize(instanceMatrix[2].xz));
     vec2 localFlow=transpose(turn)*flowLean;
     float gust=sin(reefTime*(1.02+.55*length(localFlow))+phase);
     transformed.xz+=position.y*position.y*(localFlow*(.48+.135*gust)+vec2(.047*gust,.026*cos(phase+reefTime)));
   `
        : type === "wing"
          ? `
     transformed.y+=pow(abs(position.z),1.3)*.44*sin(reefTime*3.+instanceMatrix[3].z);
     transformed.z+=max(0.,-position.x)*.081*cos(reefTime*5.);
   `
          : `
     transformed.z+=pow(max(0.,-position.x),1.75)*.39*sin(reefTime*9.+2.*instanceMatrix[3].x+position.x*4.);
   `;
    shader.vertexShader =
      "uniform float reefTime;" +
      uv +
      "\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + motion,
      );
  };
  return mat;
}
// Small rooted colonies in the protected edge band of the north run. Use
// sampled old bed and actual collision clearance, not assumed tank heights.
function echoFringe(phys:Physics):Plant[] {
  const sites=[[-77.35,-176.62],[-75.76,-173.41],[-73.92,-176.56],[-71.50,-173.42]];
  const seeds=sites.flatMap(([x,z],i)=>[[x,z,i],[x+.29,z+(i%2?-.08:.08),i]]);
  const out:Plant[]=[];
  for(const [x,z,i] of seeds) {
    if(cellAt(x,z)?.id!=="echo-run"||[-.93,.93].every(p=>cellAt(x,z+p)?.id==="echo-run"))continue;
    const b=waters.plan.bodies.find(q=>q.id==="echo-run");
    if(!b)continue;
    const col=waters.sample({x,y:b.points[0][1]-.05,z});
    if(!col||col.body!==b)continue;
    const y=col.bedY+.43, hit=phys.ray(new V(x,y,z),new V(0,-1,0),.77);
    const bed=y-hit;
    if(hit<.10||hit>=.77||Math.abs(bed-col.bedY)>.12)continue;
    const root=waters.sample({x,y:bed+.14,z});
    if(!root||root.body!==b||!phys.clearForFish(new V(x,bed+.37,z)))continue;
    out.push({at:[x,bed-.028,z],height:.37+.14*(i%3),angle:.45+i*1.72,
      lean:[root.current.x,root.current.z],alga:true});
  }
  return out;
}
export function reef(scene: T.Scene, phys: Physics, library: T.Object3D,
  look: AquaticLook | null = null) {
  const stones = stoneBatch(library, scene, phys, rockIds[1]);
  const moon = waters.plan.bodies.find((b) => b.id === "moon-lake")!;
  for (const [x, z, r] of moon.obstacles ?? []) {
    const w = waters.sample({ x, y: -0.2, z });
    if (!w) continue;
    stones.at(
      [x, w.bedY + 0.64 * r, z],
      [1.84 * r, 1.85 * r, 1.75 * r],
      0.32,
      true,
      0x79a696,
    );
  }
  stones.finish();
  phys.world.updateSceneQueries();
  const fronds = kelp(),
    sward = material("frond"),
    glow = material("frond", true);
  const shoals = (waters.plan.habitats ?? []).map((h) => {
    const site = stock(waters, h),
      boids = school(site, phys);
    const echo=h.body==="echo-run"&&h.id==="east-colony";
    const plants = echo?echoFringe(phys):site.plants,
      geo = fronds.clone();
    const vectors = new T.InstancedBufferAttribute(
      new Float32Array(plants.length * 2),
      2,
    );
    geo.setAttribute("flowLean", vectors);
    const mesh = new T.InstancedMesh(
      geo,
      site.luminous&&!echo ? glow : sward,
      plants.length,
    );
    mesh.name = "s4/kelp/" + h.id;
    if(echo)mesh.userData.echoFringe=plants;
    plants.forEach((a, i) => {
      const w = echo ? .58 : a.alga ? 0.91 : 1.04;
      prop.position.set(...a.at);
      prop.rotation.set(0, a.angle, 0);
      prop.scale.set(w, a.height, w);
      prop.updateMatrix();
      mesh.setMatrixAt(i, prop.matrix);
      mesh.setColorAt(
        i,
        new T.Color(
          echo? (i%3===0?0x88a974:0x72998d):site.luminous
            ? i % 3
              ? 0x74ebff
              : 0xbe9def
            : a.alga
              ? 0x789953
              : i % 4
                ? 0x88e1ba
                : 0xffdf80,
        ),
      );
      vectors.setXY(i, ...a.lean);
    });
    mesh.computeBoundingSphere();
    mesh.receiveShadow = true;
    mesh.visible = false;
    scene.add(mesh);
    return { site, boids, mesh, plants, kept:plants.length, checked: false,
      replacement: null as T.InstancedMesh | null };
  });
  const fishCount = shoals.reduce((n, x) => n + x.boids.fish.length, 0);
  const fish = new T.InstancedMesh(
    fry(),
    material("fin"),
    Math.max(1, fishCount),
  );
  const manta = new T.InstancedMesh(
    ray(),
    material("wing", true),
    Math.max(1, fishCount),
  );
  fish.name = "s4/silver-dace";
  manta.name = "s4/lantern-rays";
  for (const m of [fish, manta]) {
    m.count = 0;
    m.frustumCulled = false;
    m.receiveShadow = true;
    scene.add(m);
  }
  const stats = {
    sites: shoals.length,
    active: 0,
    fish: 0,
    rays: 0,
    plants: 0,
    avoidance: 0,
  };
  function tick(dt: number, p: T.Vector3, q: number) {
    for (const s of shoals) s.boids.tick(dt, p, q);
  }
  function draw(eye: T.Vector3, q: number) {
    fish.count =
      manta.count =
      stats.active =
      stats.plants =
      stats.avoidance =
        0;
    for (const shoal of shoals) {
      const { site,boids } = shoal;
      const d = eye.distanceTo(boids.center);
      if (look && !shoal.checked && d < 29 && look.accepts(site.b) && aquaticFloraBound(site.h)) {
        shoal.checked = true;
        loadAquaticFlora(look,phys,shoal.plants).then(result=>{
          const core=shoal.mesh;
          core.userData.w14R2 = result ? "candidate" : "fallback";
          if (!result) return;
          const replaced=new Set(result.slots), flow=core.geometry.getAttribute("flowLean");
          const M=new T.Matrix4(), C=new T.Color();
          let kept=0;
          for(let i=0;i<shoal.plants.length;i++){
            if(replaced.has(i))continue;
            core.getMatrixAt(i,M);core.setMatrixAt(kept,M);
            core.getColorAt(i,C);core.setColorAt(kept,C);
            flow.setXY(kept++,flow.getX(i),flow.getY(i));
          }
          core.count=shoal.kept=kept;
          core.instanceMatrix.needsUpdate=true;
          core.instanceColor!.needsUpdate=true;
          flow.needsUpdate=true;
          core.computeBoundingSphere();
          shoal.replacement = result.mesh;
          scene.add(result.mesh);
        }).catch(err=>{
          // Missing/invalid vendor asset never blocks the host ecology.
          shoal.mesh.userData.w14R2 = "fallback: " + String(err);
        });
      }
      const mesh=shoal.mesh,r2=shoal.replacement;
      stats.avoidance += boids.deflections;
      mesh.visible = d < [21, 36, 48, 54][q];
      if(r2)r2.visible=mesh.visible;
      if (!mesh.visible) continue;
      stats.active++;
      const fraction=d > 21 ? 0.29 : q === 0 ? 0.53 : 1;
      const whole=Math.ceil(shoal.plants.length*fraction);
      if(r2)r2.count=Math.min(r2.instanceMatrix.count,Math.floor(r2.instanceMatrix.count*fraction));
      mesh.count=Math.min(shoal.kept,whole-(r2?.count??0));
      stats.plants += mesh.count+(r2?.count??0);
      for (let i = 0; i < boids.moving; i++) {
        const f = boids.fish[i],
          m = f.special ? manta : fish;
        prop.position.copy(f.p);
        dir.copy(f.v).normalize();
        if (dir.lengthSq() < 0.01) dir.copy(axis);
        prop.quaternion.setFromUnitVectors(axis, dir);
        prop.scale.setScalar(f.size * (f.special ? 1.13 : 1));
        prop.updateMatrix();
        m.setMatrixAt(m.count, prop.matrix);
        m.setColorAt(
          m.count,
          new T.Color(
            f.special
              ? 0xd2faff
              : site.luminous
                ? 0x8fe8f1
                : i % 4
                  ? 0xffdf98
                  : 0xff9471,
          ),
        );
        m.count++;
      }
    }
    for (const m of [fish, manta]) {
      m.visible = m.count > 0;
      if (m.visible) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
    stats.fish = fish.count;
    stats.rays = manta.count;
  }
  return { stats, shoals, tick, draw };
}
