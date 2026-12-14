import {trialScatter} from "./scatter-trial";
import { reserved } from "./land";
import * as T from "three";
import { height, path, cos, sin, hypot, PI } from "./land";
import { gust } from "./nature";
import { day, time } from "./sky";
// Stable local seeds prevent regrowth in different locations when travelling back.
export function undergrowth(scene: T.Scene) {
  const tiles = new Map<string, T.Mesh>();
  const shader = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { day, time, gust },
    vertexShader: `
 attribute vec3 shade;attribute float softness;
 varying vec3 colorV;uniform float time,day;uniform vec4 gust;
 void main(){vec3 p=position;vec2 d=p.xz-gust.xy;
 p.xz+=softness*(vec2(.069*sin(p.z+time*2.4),.033*cos(p.x+time))+d/(length(d)+.1)*gust.w*.64*max(0.,1.-abs(length(d)-gust.z)*.31));
 colorV=shade*mix(vec3(.19,.29,.49),vec3(1.),day);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:
      "varying vec3 colorV;void main(){gl_FragColor=vec4(colorV,1.);}",
  });
  const trial=(import.meta.env.DEV || __WS_PRIVATE_CREEK__)?trialScatter(scene,"undergrowth",16,tiles,tile):undefined;
  function tile(i: number, j: number) {
    let seed = (i * 65713 + j * 3499) ^ 5419;
    const pick = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    let p: number[] = [],
      c: number[] = [],
      w: number[] = [],
      indices: number[] = [];
    function pt(x: number, y: number, z: number, t: T.Color, f: number = 0) {
      p.push(x, y, z);
      c.push(...t.toArray());
      w.push(f);
    }
    function blade(
      x: number,
      y: number,
      z: number,
      a: number,
      len: number,
      rise: number,
      width: number,
      tone: number,
      soft: number,
    ) {
      const q = p.length / 3,
        dx = cos(a),
        dz = sin(a),
        u = x + dx * len * 0.47,
        v = z + dz * len * 0.47,
        col = new T.Color(tone).convertLinearToSRGB();
      pt(x, y, z, col.clone().multiplyScalar(0.58));
      pt(u + width * dz, y + rise * 0.66, v - width * dx, col, soft * 0.63);
      pt(u, y + rise * 0.71, v, col.clone().multiplyScalar(0.92), soft * 0.63);
      pt(u - width * dz, y + rise * 0.66, v + width * dx, col, soft * 0.63);
      pt(x + dx * len, y + rise, z + dz * len, col.multiplyScalar(1.18), soft);
      indices.push(
        q,
        q + 1,
        q + 2,
        q,
        q + 2,
        q + 3,
        q + 2,
        q + 1,
        q + 4,
        q + 2,
        q + 4,
        q + 3,
      );
    }
    const groups=(import.meta.env.DEV || __WS_PRIVATE_CREEK__)?trial!.capture(i,j,p,c,w,indices):undefined;
    for (let k = 0; k < 86; k++) {
      const x = (i + pick()) * 16,
        z = (j + pick()) * 16,
        y = height(x, z),
        d = path(x, z);
      if (
        y < 0.05 ||
        reserved(x, z) ||
        hypot(x - 38, z - 76) < 15 ||
        hypot(x - 130, z + 142) < 8
      )
        continue;
      if((import.meta.env.DEV || __WS_PRIVATE_CREEK__))groups?.root(x,z,y);
      let forest = x < -86 && z < 86;
      if (d < 1.85 || y > 41 || k % 4 === 0) {
        let size = pick() * 0.123 + 0.029;
        for (let a = 0; a < 5; a++)
          blade(
            x,
            y + 0.052,
            z,
            a * 1.25,
            size,
            0.02,
            size * 0.77,
            forest ? 0xcca759 : k % 3 ? 0x938f83 : 0x6f9353,
            forest ? 0.32 : 0,
          );
        continue;
      }
      if (sin(x * 0.41) + cos(z * 0.57) > 0.55 || forest || y < 2.2) {
        const s = 0.23 + pick() * 0.52;
        for (let l = 0; l < 16; l++) {
          let h = pick(),
            a = l * 2.4;
          blade(
            x,
            y - 0.06,
            z,
            a,
            s * (1.1 - h * 0.56),
            s * (0.43 + h),
            s * 0.154,
            forest
              ? 0x42a186
              : y < 2.2
                ? 0x98be62
                : l % 2
                  ? 0x5d9f39
                  : 0x86c44d,
            1,
          );
        }
        if (k % 2 === 0 || forest) {
          let h = s * 1.14;
          for (let l = 0; l < 7; l++)
            blade(
              x,
              y + h,
              z,
              (l * 2 * PI) / 7,
              0.107,
              0.072,
              0.053,
              forest ? 0x72efff : k % 3 ? 0xffb3d0 : 0xfffbde,
              1,
            );
          blade(x, y, z, 0, 0.005, h, 0.014, 0x66a049, 1);
        }
      }
    }
    let g = new T.BufferGeometry();
    if((import.meta.env.DEV || __WS_PRIVATE_CREEK__))groups?.finish(g);
    for (const [k, v, n] of [
      ["position", p, 3],
      ["shade", c, 3],
      ["softness", w, 1],
    ] as const)
      g.setAttribute(k, new T.Float32BufferAttribute(v, n));
    g.setIndex(indices);
    let m = new T.Mesh(g, shader);
    scene.add(m);
    return m;
  }
  return (x: number, z: number, quality: number) => {
    let set = new Set<string>(),
      r = quality > 1 ? 2 : 1;
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        let i = Math.floor(x / 16) + a,
          j = Math.floor(z / 16) + b,
          k = i + "," + j;
        set.add(k);
        if (!tiles.has(k)) tiles.set(k, tile(i, j));
      }
    for (const [k, m] of tiles)
      if (!set.has(k)) {
        m.geometry.dispose();
        scene.remove(m);
        tiles.delete(k);
      }
  };
}
