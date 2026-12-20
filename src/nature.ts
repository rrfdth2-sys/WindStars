import {trialScatter} from "./scatter-trial";
export {reserveMeadow,type MeadowMask} from "./scatter-trial";
import { reserved, riverPass } from "./land";
import * as T from "three";
import { height, path, cos, sin, hypot, clamp, PI, river } from "./land";
import { wallGrass } from "./world/cliff-tufts";
import { time, day } from "./sky";
export const blockers: number[][] = [];
export const gust = { value: new T.Vector4(0, 0, 0, 0) },
  walker = { value: new T.Vector3() };
export function meadow(scene: T.Scene) {
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time, day, gust, walker },
    vertexShader: `
uniform vec4 gust;uniform vec3 walker;attribute vec3 tint;attribute float sway;uniform float time;varying vec3 v;
void main(){vec3 p=position;p.x+=sway*(sin(p.x*1.3+p.z*.7+time*2.5)*.07+.12*sin(p.z*.52+time*2.));vec2 r=p.xz-walker.xz;
p.xz+=sway*.29*r*max(0.,1.-length(r)*.65)*max(0.,1.-abs(p.y-walker.y)*.5);
vec2 d=p.xz-gust.xy;
p.xz+=sway*gust.w*.49*d/(length(d)+.01)*max(0.,1.-abs(length(d)-gust.z)*.36);
float light=.5+.5*sin(p.x*.72+p.z*.38+time*.78+sin(p.z*1.6));
float nearLens=smoothstep(.33,1.18,distance(cameraPosition,p));p.y-=sway*.58*(1.-nearLens);
v=tint*(.81+.22*sway+.16*light)+vec3(.16,.084,.007)*sway*sway*light;
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `
varying vec3 v;uniform float day;void main(){gl_FragColor=vec4(v*mix(vec3(.21,.29,.55),vec3(1.),day),1.);}`,
  });
  const tiles = new Map<string, T.Mesh>();
  const trial=(import.meta.env.DEV || __WS_PRIVATE_CREEK__)?trialScatter(scene,"meadow",10,tiles,tile):undefined;
  function tile(a: number, b: number) {
    let seed = (a * 51421 + b * 7331) ^ 431;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const pos: number[] = [],
      cols: number[] = [],
      sway: number[] = [];
    const groups=(import.meta.env.DEV || __WS_PRIVATE_CREEK__)?trial!.capture(a,b,pos,cols,sway):undefined;
    function point(
      x: number,
      y: number,
      z: number,
      c: number[],
      f: number,
      l: number,
    ) {
      pos.push(x, y, z);
      cols.push(...c.map((n) => n * l));
      sway.push(f);
    }
    for (let i = 0; i < 1560; i++) {
      let x = (a + rand()) * 10,
        z = (b + rand()) * 10,
        y = height(x, z),
        p = path(x, z);
      if (
        reserved(x, z) || riverPass?.cliff(x,z) ||
        hypot(x - 38, z - 76) < 15 ||
        hypot(x - 130, z + 142) < 8 ||
        y < 0.58 ||
        p < 1.12 + rand() * 0.49
      )
        continue;
      if((import.meta.env.DEV || __WS_PRIVATE_CREEK__))groups?.root(x,z,y);
      let size = 0.164 + rand() * 0.255,
        bright = rand() * 0.32;
      for (let j = 0; j < 4; j++) {
        let u = rand() * 6,
          X = x + cos(u) * 0.13,
          Z = z + sin(u) * 0.13,
          h = size * (rand() * 0.6 + 0.55),
          c = [0.32 + bright, 0.64 + bright * 0.59, 0.26 + bright * 0.2];
        point(X - 0.022, y - 0.075, Z, c, 0, 0.57);
        point(X + 0.022, y - 0.075, Z + 0.037, c, 0, 0.68);
        point(
          X + cos(u) * h * 0.58,
          y + h,
          Z + sin(u) * h * 0.58,
          c,
          h * 2,
          1.14,
        );
      }
      if (rand() < 0.071 + 0.15 * sin(x * 0.65) * sin(z * 0.8)) {
        let h = size + 0.16,
          c =
            rand() < 0.36
              ? [1, 0.98, 0.84]
              : sin(x * 1.32 + z * 0.48) > 0
                ? [1, 0.64, 0.25]
                : [0.66, 0.61, 1.2];
        for (let j = 0; j < 6; j++) {
          let u = (j * PI) / 3;
          point(x, y + h, z, [1, 0.76, 0.21], 1, 1);
          for (let k of [-0.37, 0.37])
            point(
              x + cos(u + k) * 0.095,
              y + h + 0.045 + sin(u) * 0.04,
              z + sin(u + k) * 0.095,
              c,
              1,
              1.1,
            );
        }
        point(x - 0.012, y, z, [0.3, 0.5, 0.1], 0, 1);
        point(x + 0.012, y, z, [0.3, 0.6, 0.1], 0, 1);
        point(x, y + h, z, [0.6, 0.8, 0.3], 1, 1);
      }
    }
    let g = new T.BufferGeometry();
    if((import.meta.env.DEV || __WS_PRIVATE_CREEK__))groups?.finish(g);
    for (let [key, arr, n] of [
      ["position", pos, 3],
      ["tint", cols, 3],
      ["sway", sway, 1],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(arr, n));
    let mesh = new T.Mesh(g, material);
    scene.add(mesh);
    return mesh;
  }
  const crag = riverPass && wallGrass(scene, material, {
    high:riverPass.habitatGround,river,dry:riverPass.dry,reserved,
  });
  return (x: number, z: number, q: number, y=0, zoom=1) => {
    crag?.(x,z,q,y,zoom);
    let radius = Math.min(4, q + 1),
      keys = new Set<string>();
    for (let i = -radius; i <= radius; i++)
      for (let j = -radius; j <= radius; j++) {
        let a = Math.floor(x / 10) + i,
          b = Math.floor(z / 10) + j,
          key = a + "," + b;
        keys.add(key);
        if (!tiles.has(key)) tiles.set(key, tile(a, b));
        let g = tiles.get(key)!.geometry;
        g.setDrawRange(
          0,
          Math.floor(
            (((import.meta.env.DEV || __WS_PRIVATE_CREEK__)?trial!.count(g):g.attributes.position.count) / 3) *
              (q === 0 ? 0.54 : 1) *
              clamp(1.6 - hypot(i, j) * 0.48, 0.22),
          ) * 3,
        );
        if((import.meta.env.DEV || __WS_PRIVATE_CREEK__))trial!.adjust(g);
      }
    for (let [k, m] of tiles)
      if (!keys.has(k)) {
        scene.remove(m);
        m.geometry.dispose();
        tiles.delete(k);
      }
  };
}
