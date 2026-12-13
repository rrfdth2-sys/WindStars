import * as T from "three";
import { height, path, reserved, sin, cos } from "../land";
import { time } from "../sky";
import { gust, walker } from "../nature";

// A bent stem with paired lanceolate leaves and two-tone, cupped petals.
// Local vertex heights weight the same walk and wind impulse as the meadow.
function flower(petals: number) {
  const xyz: number[] = [],
    rgb: number[] = [],
    idx: number[] = [];
  const point = (x: number, y: number, z: number, c: number) => {
    xyz.push(x, y, z);
    rgb.push(...new T.Color(c).toArray());
    return xyz.length / 3 - 1;
  };
  const strip = (rows: number[][]) => {
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = rows[i - 1],
        [c, d] = rows[i];
      idx.push(a, b, c, b, d, c);
    }
  };
  for (const angle of [0, 1.57]) {
    strip(
      [0, 0.45, 0.78, 1].map((h) =>
        [-1, 1].map((s) =>
          point(
            0.13 * h * h + s * cos(angle) * 0.009,
            h - 0.075,
            s * sin(angle) * 0.009,
            0x73a33f,
          ),
        ),
      ),
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      h = i * 0.105;
    strip(
      [0, 0.37, 0.74, 1].map((t) =>
        [-1, 1].map((s) => {
          const r = t * (0.46 - 0.04 * i),
            w = s * 0.067 * sin(t * Math.PI);
          return point(
            0.13 * h * h + cos(a) * r + sin(a) * w,
            h + 0.35 * t - 0.16 * t * t,
            sin(a) * r - cos(a) * w,
            t < 0.4 ? 0x417e55 : 0xb5d950,
          );
        }),
      ),
    );
  }
  for (let i = 0; i < petals; i++) {
    const a = (i * 2 * Math.PI) / petals;
    strip(
      [0, 0.29, 0.75, 1].map((t) =>
        [-1, 1].map((s) => {
          const r = 0.19 * t,
            w = (s * 0.42 * Math.pow(sin(Math.PI * t), 0.56)) / petals,
            z = r * sin(a) - w * cos(a);
          return point(
            0.13 + r * cos(a) + w * sin(a),
            0.925 + 0.114 * t - 0.05 * t * t - 0.55 * z,
            z,
            t < 0.2 ? 0xffa631 : t < 0.31 ? 0xffdc8d : 0xfffaff,
          );
        }),
      ),
    );
  }
  for (let i = 0; i < 8; i++) {
    const dot = (j: number) =>
      point(
        0.13 + 0.053 * cos(j * 0.7854),
        0.97 - 0.025 * sin(j * 0.7854),
        0.053 * sin(j * 0.7854),
        0xffaa17,
      );
    idx.push(dot(i), dot(i + 1), point(0.13, 1, 0, 0xffea57));
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function bloom(scene: T.Scene) {
  let seed = 0x4e89;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    emissive: 0x040406,
  });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { windTime: time, foot: walker, pulse: gust });
    s.vertexShader =
      "uniform float windTime;uniform vec3 foot;uniform vec4 pulse;\n" +
      s.vertexShader
        .replace(
          "#include <color_vertex>",
          `
      vColor=color;
      if(position.y>.8 && color.b>.7) vColor*=instanceColor;
    `,
        )
        .replace(
          "#include <project_vertex>",
          `
      vec3 root=instanceMatrix[3].xyz;
      vec2 d=root.xz-foot.xz,e=root.xz-pulse.xy;
      vec2 bend=vec2(.15,.043)*sin(root.z*.52+windTime*2.+root.x*.32);
      bend+=d*max(0.,1.-length(root-foot)*.72);
      bend+=pulse.w*.6*normalize(e+.0001)*max(0.,1.-abs(length(e)-pulse.z)*.36);
      vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
      mvPosition.xz+=bend*position.y*position.y*length(instanceMatrix[1].xyz);
      float clearLens=smoothstep(.86,2.26,distance(cameraPosition,root));
      mvPosition.xyz=mix(root-vec3(0.,.05,0.),mvPosition.xyz,clearLens);
      mvPosition=modelViewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;
    `,
        );
  };
  const kinds = [flower(5), flower(9)];
  for (const [cx, cz, rx, rz, count] of [
    [0, 113, 16, 8, 95],
    [-22, 89, 15, 10, 54],
    [0, 88, 13, 9, 63],
    [61, 116, 15, 5, 44],
    [-144, -18, 10, 18, 76],
  ]) {
    const samples: [T.Matrix4, number][][] = [[], []];
    const stamp = new T.Object3D();
    for (let j = 0; j < count; j++) {
      const X = cx + (random() * 2 - 1) * rx,
        Z = cz + (random() * 2 - 1) * rz;
      const color = [0x999cff, 0xfff3e1, 0xff8b9d, 0xffdb5d, 0xa6caff][j % 5];
      for (let k = 0; k < 13; k++) {
        const x = X + random() * 2.3 - 1.15,
          z = Z + random() * 1.5 - 0.75;
        if (reserved(x, z) || path(x, z) < 1.04 || height(x, z) < 0.4) continue;
        stamp.position.set(x, height(x, z) - 0.017, z);
        stamp.scale.setScalar(0.32 + 0.47 * random());
        stamp.rotation.set(
          0.24 * random(),
          random() * 6.28,
          0.34 * random() - 0.17,
        );
        stamp.updateMatrix();
        samples[j % 2].push([stamp.matrix.clone(), color]);
      }
    }
    samples.forEach((items, k) => {
      const flowers = new T.InstancedMesh(kinds[k], material, items.length);
      items.forEach(([mat, color], i) => {
        flowers.setMatrixAt(i, mat);
        flowers.setColorAt(i, new T.Color(color));
      });
      flowers.receiveShadow = true;
      flowers.name = "wildflowers";
      scene.add(flowers);
    });
  }
}
