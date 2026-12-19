// Original skinned character. Coordinates are in metres, facing -Z.
import { asset } from "./model.mjs";
import * as T from "three";
const { PI, sin, cos, abs, max, min } = Math,
  V = T.Vector3;
const { doc, scene, acc, write } = asset();
const joints = [],
  origins = {},
  nodes = {},
  skin = doc.createSkin("Silver");
function bone(name, x, y, z, parent) {
  let v = (origins[name] = new V(x, y, z));
  let n = (nodes[name] = doc.createNode(name).setTranslation(
    v
      .clone()
      .sub(origins[parent] || new V())
      .toArray(),
  ));
  (nodes[parent] || scene).addChild(n);
  skin.addJoint(n);
  joints.push(name);
}
bone("pelvis", 0, 0.94, 0);
bone("chest", 0, 1.14, 0, "pelvis");
bone("head", 0, 1.47, 0, "chest");
bone("eyes", 0, 1.637, -0.17, "head");
bone("mane", 0, 1.69, 0.12, "head");
bone("tips", 0, 1.26, 0.24, "mane");
bone("hem", 0, 1.01, 0, "pelvis");
bone("tail", 0, 0.955, 0.155, "pelvis");
bone("fin", 0.29, 0.56, 0.62, "tail");
for (let s of [-1, 1]) {
  bone("thigh" + s, s * 0.101, 0.935, 0, "pelvis");
  bone("calf" + s, s * 0.103, 0.505, -0.032, "thigh" + s);
  bone("foot" + s, s * 0.1, 0.102, 0, "calf" + s);
  bone("arm" + s, s * 0.191, 1.356, 0, "chest");
  bone("fore" + s, s * 0.286, 1.089, 0.015, "arm" + s);
  bone("hand" + s, s * 0.314, 0.85, -0.036, "fore" + s);
  bone("wing" + s, s * 0.082, 1.31, 0.113, "chest");
  bone("ribbon" + s, s * 0.135, 1.016, 0.116, "pelvis");
}
bone("blade", 0.314, 0.823, -0.052, "hand1");
// Preserve the original joint slots, tail and fin bind positions and all clips.
// The five flex sections share one spine with the sweep probes in TailPose.
bone("tailMid", 0.066, 0.694, 0.38, "tail");
nodes.tail.removeChild(nodes.fin);
nodes.tailMid.addChild(nodes.fin);
nodes.fin.setTranslation(origins.fin.clone().sub(origins.tailMid).toArray());
bone("tailBend", 0.62, 0.487, 0.72, "fin");
bone("tailFan", 0.866, 0.661, 0.697, "tailBend");
bone("tailTip", 0.93, 0.944, 0.675, "tailFan");
skin.setInverseBindMatrices(
  acc(
    "MAT4",
    joints.flatMap((n) =>
      new T.Matrix4()
        .makeTranslation(...origins[n].clone().negate().toArray())
        .toArray(),
    ),
  ),
);
const P = [],
  I = [],
  J = [],
  W = [],
  C = [];
const milk = 0xf4f5ff,
  pearl = 0xdde4ff,
  ice = 0x81e7fa,
  navy = 0x222048,
  teal = 0x146786,
  gold = 0xfbc36a,
  skinC = 0xffd5c8,
  ink = 0x271932;
// Each sweep samples a parametric section, with smoothly varying two-joint weights.
function patch(n, m, evalPoint) {
  let offset = P.length / 3;
  for (let i = 0; i <= m; i++)
    for (let j = 0; j < n; j++) {
      let [v, color, bone] = evalPoint(i / m, (j * PI * 2) / n, i);
      let [a, b = a, w = 0] = typeof bone === "string" ? [bone] : bone;
      if (!nodes[a] || !nodes[b]) throw Error(a + "/" + b);
      J.push(joints.indexOf(a), joints.indexOf(b), 0, 0);
      W.push(1 - w, w, 0, 0);
      P.push(...v.toArray());
      C.push(
        ...(color instanceof T.Color ? color : new T.Color(color)).toArray(),
      );
      if (i) {
        let k = offset + i * n + j,
          l = offset + i * n + ((j + 1) % n);
        I.push(k - n, k, l, l, l - n, k - n);
      }
    }
}
function loft(rows, fn, n = 36) {
  patch(n, rows.length - 1, (t, a, i) => {
    let [y, w, d, c, b, x = 0, z = 0] = rows[i];
    let p = new V(x + w * cos(a), y, z + d * sin(a));
    return fn ? fn(p, a, t, c, b) : [p, c, b];
  });
}
function bead(b, c, x, y, z, w, h, d) {
  patch(w < 0.04 ? 12 : 16, w < 0.04 ? 8 : 12, (t, a) => [
    new V(
      x + w * cos(a) * sin(t * PI),
      y - h * cos(t * PI),
      z + d * sin(a) * sin(t * PI),
    ),
    c,
    b,
  ]);
}
function stroke(b, c, points, r, flat = 1, tip = false) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
  let last = new V(0, 0, 1),
    u,
    v,
    p,
    rad;
  // Keep the silhouette budget on hair locks and exposed arcs.
  const fine = r <= 0.018;
  patch(fine ? 7 : 9, fine ? 10 : 14, (t, a) => {
    if (a === 0) {
      p = curve.getPoint(t);
      let dir = curve.getTangent(t);
      if (abs(dir.dot(last)) > 0.998) last = new V(1, 0, 0);
      u = dir.clone().cross(last).normalize();
      v = u.clone().cross(dir);
      last = v;
      rad = r * (tip ? (0.78 + 0.46 * sin(PI * t)) * (1 - t) ** 0.63 : 1);
    }
    let col = typeof c === "function" ? c(t, a) : c;
    return [
      p
        .clone()
        .addScaledVector(u, cos(a) * rad)
        .addScaledVector(v, sin(a) * rad * flat),
      col,
      typeof b === "function" ? b(t) : b,
    ];
  });
}
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), max(0, min(1, t)));
const body = "chest",
  hip = "pelvis",
  head = "head";
loft([
  [0.86, 0.144, 0.114, navy, hip],
  [0.949, 0.198, 0.147, navy, hip],
  [1, 0.168, 0.127, gold, hip],
  [1.046, 0.16, 0.123, navy, [hip, body, 0.29]],
  [1.055, 0.159, 0.121, gold, [hip, body, 0.32]],
  [1.063, 0.157, 0.117, gold, [hip, body, 0.35]],
  [1.074, 0.148, 0.112, 0x1795ac, [hip, body, 0.4]],
  [1.13, 0.141, 0.104, navy, [hip, body, 0.75]],
  [1.21, 0.165, 0.119, teal, body],
  [1.272, 0.193, 0.143, navy, body, 0, -0.016],
  [1.328, 0.209, 0.115, milk, body],
  [1.365, 0.192, 0.098, milk, body],
  [1.398, 0.133, 0.079, milk, body],
  [1.41, 0.074, 0.067, gold, body],
  [1.455, 0.066, 0.065, navy, body],
  [1.466, 0.069, 0.067, gold, body],
  [1.55, 0.056, 0.057, skinC, head],
]);
// The stitch and fabric share the contour and hem influence.
function skirt(t, a, layer = 0, inset = 0) {
  const k = 1 - t;
  const w = 0.158 + k ** 1.43 * (0.251 - 0.022 * layer)
    + 0.016 * k * sin(14 * a) + inset;
  const y = 1.045 - k * (0.342 + 0.042 * layer + 0.065 * sin(a)
    + 0.046 * cos(8 * a) * k);
  return new V(w * cos(a), y, w * 0.89 * sin(a));
}
for (let layer = 0; layer < 3; layer++)
  patch(96, layer === 0 ? 18 : 10, (t, a) => {
    const petal = 0.5 + 0.5 * cos(8 * a);
    const silk = mix(0x164b84, 0x29b8ca, t * 3 + 0.18 * sin(14 * a));
    const fold = mix(silk, milk, (t - 0.13 - petal * 0.17) * 4.1);
    const color = layer === 0 ? fold : layer === 1 ? 0x227ba2 : navy;
    return [
      skirt(t, a, layer),
      t === 0 ? (layer === 1 ? ice : gold) : color,
      [hip, "hem", 1 - t],
    ];
  });
loft(
  [
    [1.46, 0.019, 0.018, skinC, head, 0, -0.109],
    [1.483, 0.081, 0.088, skinC, head, 0, -0.073],
    [1.525, 0.143, 0.14, skinC, head, 0, -0.042],
    [1.552, 0.166, 0.166, skinC, head, 0, -0.024],
    [1.575, 0.18, 0.179, skinC, head, 0, -0.015],
    [1.596, 0.19, 0.187, skinC, head, 0, -0.01],
    [1.618, 0.195, 0.194, skinC, head, 0, -0.005],
    [1.65, 0.199, 0.201, skinC, head],
    [1.74, 0.201, 0.19, skinC, head],
    [1.814, 0.154, 0.147, skinC, head],
    [1.861, 0.006, 0.006, skinC, head],
  ],
  (p, a, t, c, b) => {
    if (p.z < 0)
      p.z -=
        0.018 * Math.exp(-((p.x / 0.026) ** 2 + ((p.y - 1.577) / 0.034) ** 2));
    const blush = Math.exp(-(((abs(p.x)-0.109)/0.047)**2+((p.y-1.574)/0.023)**2));
    return [p, p.z < 0 ? mix(c, 0xfa767d, blush * 0.63) : c, b];
  },
  64,
);
stroke(
  head,
  0xb95768,
  [
    [-0.028, 1.539, -0.188],
    [0, 1.534, -0.192],
    [0.028, 1.539, -0.188],
  ],
  0.003,
);
bead(head, pearl, 0, 1.724, 0.035, 0.223, 0.205, 0.211);
for (let i = -10; i <= 10; i++) {
  let a = i * 0.147,
    x = sin(a),
    z = cos(a),
    len = 0.944 - 0.21 * x * x + 0.046 * cos(i * 3);
  stroke(
    (t) =>
      t < 0.45
        ? ["head", "mane", min(1, t * 4)]
        : ["mane", "tips", min(1, (t - 0.45) * 3)],
    (t, a) => mix(i % 3 ? milk : pearl, 0x419ac4, t ** 2.55 + 0.09 * sin(a * 2)),
    [
      [0.071 * x, 1.849, 0.057 * z],
      [0.208 * x, 1.702, 0.064 + 0.138 * z],
      [0.214 * x, 1.448, 0.108 + 0.134 * z],
      [0.26 * x - 0.018, 1.227, 0.208 + 0.094 * z],
      [0.325 * x + 0.031, 1.007 + 0.1 * x * x, 0.323 + 0.062 * z],
      [0.386 * x + 0.062 * sin(i) + 0.055, 1.777 - len, 0.38 + 0.088 * z],
    ],
    0.064,
    0.63,
    true,
  );
}
for (let s of [-1, 1]) {
  let arm = "arm" + s,
    fore = "fore" + s,
    hand = "hand" + s,
    leg = "thigh" + s,
    knee = "calf" + s,
    shoe = "foot" + s;
  const X = s * 0.101;
  loft([
    [0.054, 0.061, 0.079, navy, shoe, X],
    [0.103, 0.054, 0.061, navy, shoe, X],
    [0.141, 0.051, 0.057, gold, [shoe, knee, 0.56], X],
    [0.214, 0.049, 0.054, navy, knee, X],
    [0.315, 0.068, 0.074, navy, knee, X, 0.01],
    [0.386, 0.072, 0.073, teal, knee, X],
    [0.43, 0.067, 0.068, gold, knee, X, -0.01],
    [0.443, 0.068, 0.07, navy, knee, X, -0.015],
    [0.481, 0.064, 0.072, skinC, [knee, leg, 0.24], X, -0.03],
    [0.515, 0.069, 0.069, skinC, [knee, leg, 0.64], X, -0.03],
    [0.59, 0.078, 0.084, skinC, leg, X, -0.018],
    [0.643, 0.089, 0.094, navy, leg, X],
    [0.662, 0.089, 0.095, gold, leg, X],
    [0.778, 0.098, 0.12, navy, leg, X],
    [0.91, 0.097, 0.123, navy, leg, X],
  ]);
  loft([
    [0.009, 0.069, 0.136, ink, shoe, X, -0.055],
    [0.025, 0.071, 0.141, gold, shoe, X, -0.054],
    [0.049, 0.071, 0.14, navy, shoe, X, -0.054],
    [0.077, 0.062, 0.113, navy, shoe, X, -0.033],
    [0.112, 0.056, 0.069, navy, shoe, X],
    [0.157, 0.049, 0.05, navy, shoe, X],
  ]);
  loft([
    [0.814, 0.031, 0.026, navy, hand, s * 0.315, -0.048],
    [0.87, 0.042, 0.039, gold, [hand, fore, 0.55], s * 0.315, -0.034],
    [0.89, 0.069, 0.066, gold, fore, s * 0.315, -0.027],
    [0.912, 0.073, 0.066, navy, fore, s * 0.315, -0.022],
    [0.944, 0.072, 0.064, 0x207493, fore, s * 0.31, -0.014],
    [1.017, 0.059, 0.054, milk, fore, s * 0.298],
    [1.072, 0.046, 0.045, navy, [fore, arm, 0.24], s * 0.289, 0.017],
    [1.114, 0.047, 0.047, gold, [fore, arm, 0.72], s * 0.28, 0.012],
    [1.16, 0.049, 0.051, skinC, arm, s * 0.262],
    [1.233, 0.055, 0.057, skinC, arm, s * 0.242],
    [1.246, 0.064, 0.062, gold, arm, s * 0.236],
    [1.297, 0.078, 0.077, 0x18548a, arm, s * 0.22],
    [1.322, 0.081, 0.078, 0x2694ad, arm, s * 0.212],
    [1.33, 0.081, 0.078, gold, arm, s * 0.211],
    [1.356, 0.073, 0.069, milk, [arm, body, 0.24], s * 0.206],
    [1.39, 0.043, 0.047, milk, [arm, body, 0.44], s * 0.19],
    [1.395, 0.005, 0.006, milk, body, s * 0.18],
  ]);
  // Curl four gloved fingers around the actual SwordMount axis. The
  // thumb crosses the index, keeping the guard clear of the wrist.
  const palm = new V(s * 0.316, 0.804, -0.053);
  const axis = new V(0, 1, 0).applyAxisAngle(new V(1,0,0), -2.47);
  const across = new V(0, axis.z, -axis.y);
  const digit = (x, y, z) => palm.clone().addScaledVector(axis, y)
    .addScaledVector(across, z).add(new V(s*x,0,0)).toArray();
  bead(hand, navy, s * 0.332, 0.813, -0.047, 0.029, 0.051, 0.042);
  for(let j=0;j<4;j++){
    const y = 0.034 - j*0.021;
    stroke(hand, (t) => mix(0x353962, 0x16758e, t*t), [
      digit(0.032,y,-0.01), digit(0.025,y,0.021),
      digit(-0.003,y,0.031), digit(-0.026,y,0.016),
      digit(-0.03,y,-0.012+j*0.003),
    ], 0.011, 0.95);
  }
  stroke(hand, navy, [
    digit(0.019,-0.026,-0.021), digit(-0.008,0.004,-0.033),
    digit(-0.03,0.031,-0.019),digit(-0.037,0.022,0.006),
  ],0.014);
  bead(hand,gold,s*0.358,0.814,-0.054,0.006,0.021,0.015);
  for (let j = 0; j < 3; j++)
    stroke(
      body,
      j ? gold : ice,
      [
        [s * (0.109 + j * 0.025), 1.353, -0.089],
        [s * 0.109, 1.249, -0.139],
        [s * (0.034 + j * 0.02), 1.136, -0.1],
        [s * 0.051, 1.036, -0.109],
      ],
      0.005,
    );
  for (let j = 0; j < 3; j++)
    stroke(
      "ribbon" + s,
      j === 0 ? navy : j === 1 ? gold : ice,
      [
        [s * 0.143, 1.026, 0.073],
        [s * 0.204, 0.874, 0.274],
        [s * 0.303, 0.674, 0.346],
        [s * (0.476 - j * 0.092), 0.445 + 0.033 * j, 0.432],
        [s * (0.418 - 0.098 * j), 0.19 + 0.084 * j, 0.628],
      ],
      0.098 - j * 0.027,
      0.22,
      true,
    );
  for (let j = 0; j < 3; j++)
    stroke(
      head,
      j === 2 ? gold : milk,
      [
        [s * 0.128, 1.82, 0],
        [s * 0.24, 1.921, 0.032],
        [s * (0.281 + j * 0.033), 2.016 - 0.044 * j, 0.113],
        [s * (0.223 + j * 0.104), 2.163 - 0.091 * j, 0.17],
      ],
      0.061 - j * 0.017,
      1,
      true,
    );
  for (let j = 0; j < 3; j++)
    bead(
      head,
      gold,
      s * (0.18 + j * 0.027),
      1.86 + j * 0.026,
      0.025 + j * 0.008,
      0.057 - 0.005 * j,
      0.029,
      0.059 - j * 0.004,
    );
  bead(head, skinC, s * 0.19, 1.59, 0, 0.035, 0.064, 0.038);
  bead(head, gold, s * 0.213, 1.533, -0.008, 0.014, 0.036, 0.014);
  stroke(
    head,
    (t) => mix(milk, ice, t * t),
    [
      [s * 0.146, 1.811, -0.088],
      [s * 0.19, 1.647, -0.098],
      [s * 0.189, 1.481, -0.148],
      [s * 0.14, 1.308, -0.182],
      [s * 0.227, 1.18, -0.167],
    ],
    0.049,
    0.69,
    true,
  );
  for (let j = 0; j < 4; j++) {
    let x = 0.044 * j;
    stroke(
      head,
      j % 2 ? milk : pearl,
      [
        [s * x, 1.882, -0.044],
        [s * (x + 0.007), 1.79, -0.167 + x * 0.43],
        [s * (x + 0.015), 1.73, -0.208 + x * 0.47],
        [
          s * (x + 0.022),
          1.664 + 0.055 * sin((PI * j) / 3),
          -0.223 + x * 0.527,
        ],
      ],
      0.047,
      0.51,
      true,
    );
    stroke(
      head,
      j % 2 ? teal : gold,
      [
        [s * 0.165, 1.698, 0.143],
        [s * 0.248, 1.732 - j * 0.035, 0.151],
        [s * (0.278 + 0.025 * j), 1.815 - j * 0.069, 0.143],
      ],
      0.029,
      0.39,
      true,
    );
  }
  const eye = "eyes";
  bead(eye, 0xfff9f7, s * 0.088, 1.633, -0.18, 0.054, 0.048, 0.017);
  bead(eye, ink, s * 0.084, 1.632, -0.193, 0.035, 0.048, 0.012);
  patch(20, 10, (t, a) => {
    const h = -cos(PI*t), r = sin(PI*t);
    const hue = mix(0x49eeea, 0x184579, 0.63 + h * 0.71);
    return [new V(s*0.084+0.029*r*cos(a), 1.631+0.041*h,
      -0.201+0.009*r*sin(a)), hue, eye];
  });
  bead(eye, 0x112147, s * 0.084, 1.639, -0.208, 0.016, 0.025, 0.005);
  bead(eye, milk, s * 0.084-0.011, 1.653, -0.215, 0.01, 0.012, 0.003);
  bead(eye, 0xcffffe, s * 0.084+0.011, 1.608, -0.212, 0.006, 0.005, 0.002);
  stroke(
    eye,
    ink,
    [
      [s * 0.035, 1.662, -0.199],
      [s * 0.079, 1.682, -0.201],
      [s * 0.118, 1.675, -0.185],
      [s * 0.155, 1.682, -0.152],
    ],
    0.0068,
    0.74,
  );
  stroke(
    head,
    0x59426b,
    [
      [s * 0.041, 1.717, -0.194],
      [s * 0.096, 1.723, -0.175],
      [s * 0.143, 1.71, -0.141],
    ],
    0.005,
    0.55,
    true,
  );
  for (let j = 0; j < 16; j++) {
    let a = j / 15;
    stroke(
      "wing" + s,
      (t, v) => mix(j % 3 === 0 ? 0x207fa4 : 0x8df2ff, milk, t + 0.16 * cos(v)),
      [
        [s * 0.072, 1.338, 0.12],
        [s * 0.459, 1.64 - a * 0.186, 0.19],
        [s * (1.016 - a * 0.43), 1.69 - a * 0.554, 0.249],
        [s * (1.46 - a * 0.76), 1.81 - a * 0.998, 0.321],
        [s * (2.04 - a * 1.36), 2.143 - a * 1.64, 0.474],
      ],
      0.12,
      0.28,
      true,
    );
  }
}
const spine = ["tail", "tailMid", "fin", "tailBend", "tailFan", "tailTip"];
function tailWeight(u) {
  // Crossfade only around the bend so long stretches keep their volume.
  const i = max(0, min(3, Math.floor(u - 0.5)));
  const w = T.MathUtils.smoothstep(u, i + 0.54, i + 1.46);
  return [spine[i], spine[i+1], w];
}
stroke(
  (t) => tailWeight(t * 5),
  (t, a) => mix(0x2c83ae, 0xc7fcff, t + 0.25 * sin(7 * a)),
  spine.map(name=>origins[name].toArray()),
  0.099,
  1,
  true,
);
for (let i = 0; i < 5; i++)
  stroke(
    (t) => tailWeight(3.55 + 1.45*t),
    i % 2 ? gold : ice,
    [
      [0.764, 0.55, 0.72],
      [0.856, 0.66, 0.71],
      [0.828 + 0.052 * i, 0.963 - 0.029 * i, 0.694],
    ],
    0.043,
    0.44,
    true,
  );
// C06. The blade pivot is the centre of the palm. Keep the original
// joint, material, outline and skin draw, including the open hip carrier.
const silver = 0xc7fbff;
function profile(rows, parent, transform) {
  loft(rows.map(([y,w,d,c])=>[y,w,d,c,parent]),(v,a,t,c,b)=>{
    const facet = c===silver ? (Math.abs(sin(a))>.96 ? 0x209bc4 : Math.abs(cos(a))>.95 ? milk : silver) : c;
    return [transform(v),facet,b];
  }, 10);
}
const grip = v=>v.add(origins.blade);
profile([
  [-.164,.002,.002,gold],[-.136,.038,.034,gold],[-.113,.031,.026,ice],
  [-.095,.022,.022,navy],[.095,.021,.021,navy],[.109,.041,.036,gold],
  [.125,.154,.034,gold],[.155,.108,.028,teal],[.192,.059,.024,gold],
  [.227,.072,.025,silver],[.39,.054,.023,silver],[.93,.041,.019,silver],
  [1.085,.001,.001,milk]
], "blade", grip);
for (const s of [-1,1]) {
  stroke("blade",gold,[[.314,.964,-.052],[.314+s*.113,.97,-.052],
    [.314+s*.17,1.024,-.052]],.018,1,true);
  bead("blade",ice,.314,.968,-.052+s*.034,.028,.041,.014);
}
// A lateral opening lets the enchanted blade leave the clasp sideways.
const sheath=v=>v.applyAxisAngle(new V(1,0,0),1.99).add(new V(.296,.938,-.135));
profile([[.18,.076,.041,gold],[.21,.077,.044,gold],[.23,.075,.042,teal],
 [.262,.074,.041,navy],[.87,.054,.031,navy],[.89,.053,.033,teal],
 [.914,.053,.033,gold],[.94,.05,.03,navy],[1.049,.032,.024,gold],
 [1.11,.002,.002,gold]],"pelvis",sheath);
// Filigree, hair comb and long embroidered streamers.
for (let s of [-1, 1]) {
  for (let j = 0; j < 3; j++) {
    stroke(
      "mane",
      j === 1 ? gold : teal,
      [
        [s * 0.21, 1.738, 0.139],
        [s * 0.152, 1.654 + j * 0.021, 0.211],
        [s * 0.082, 1.611 + j * 0.013, 0.242],
        [0, 1.603 + j * 0.007, 0.256],
      ],
      0.009,
      0.72,
    );
    stroke(
      "chest",
      gold,
      [
        [s * 0.14, 1.375, -0.081],
        [s * 0.071, 1.312 + j * 0.012, -0.132],
        [0, 1.285 + j * 0.02, -0.155],
      ],
      0.005,
    );
    stroke(
      "mane",
      j === 1 ? gold : navy,
      [
        [0, 1.618, 0.248],
        [s * 0.102, 1.606, 0.268],
        [s * 0.168, 1.655 - j * 0.059, 0.274],
        [s * 0.238, 1.684 - j * 0.073, 0.228],
      ],
      0.031,
      0.47,
      true,
    );
  }
  stroke(
    (t) => ["mane", "tips", t],
    (t, a) => mix(teal, ice, t),
    [
      [s * 0.021, 1.568, 0.266],
      [s * 0.123, 1.435, 0.289],
      [s * 0.145, 1.251, 0.36],
      [s * 0.262, 1.041, 0.398],
      [s * 0.231, 0.849, 0.481],
    ],
    0.025,
    0.31,
    true,
  );
}
for (let [b, y, z] of [
  ["mane", 1.605, 0.279],
  ["chest", 1.297, -0.171],
  ["pelvis", 1.014, -0.14],
]) {
  bead(b, gold, 0, y, z, 0.046, 0.072, 0.017);
  bead(b, teal, 0, y, z * 1.067, 0.034, 0.054, 0.016);
  bead(b, ice, 0, y + 0.014, z * 1.129, 0.012, 0.021, 0.009);
}
for (let k = 0; k < 16; k++) {
  let a = (k * PI) / 8;
  const edge = (t, b) => skirt(t, b, 0, 0.006).toArray();
  stroke(
    (t) => [hip, "hem", 1 - (0.059 + 0.207 * (1 - abs(2*t-1)))],
    k % 2 ? ice : gold,
    [edge(0.059, a),edge(0.152, a-0.058),edge(0.266,a),
      edge(0.152,a+0.058),edge(0.059,a)],
    0.004,
  );
}
const geom = new T.BufferGeometry();
geom.setIndex(I);
geom.setAttribute("position", new T.Float32BufferAttribute(P, 3));
geom.computeVertexNormals();
const prim = doc
  .createPrimitive()
  .setAttribute("POSITION", acc("VEC3", P))
  .setAttribute("NORMAL", acc("VEC3", geom.attributes.normal.array))
  .setAttribute("JOINTS_0", acc("VEC4", J, Uint16Array))
  .setAttribute("WEIGHTS_0", acc("VEC4", W))
  .setAttribute("COLOR_0", acc("VEC3", C))
  .setIndices(acc("SCALAR", I, Uint32Array))
  .setMaterial(
    doc.createMaterial("Silk").setDoubleSided(true).setMetallicFactor(0),
  );
scene.addChild(
  doc
    .createNode("Liora")
    .setMesh(doc.createMesh().addPrimitive(prim))
    .setSkin(skin),
);
const cycles = {
  idle: 4,
  walk: 1.06,
  run: 0.76,
  sprint: 0.59,
  start: 0.33,
  brake: 0.38,
  turn: 0.29,
  jump: 0.32,
  air: 0.6,
  fall: 0.7,
  land: 0.34,
  hard: 0.54,
  climb: 1.2,
  swim: 1.5,
  glide: 1.8,
  flight: 1.1,
  slash1: 0.44,
  slash2: 0.48,
  slash3: 0.51,
  slash4: 0.68,
  charge: 0.8,
  heavy: 0.79,
  plunge: 0.6,
  wind: 0.65,
  frost: 1.62,
  hit: 0.31,
  dodge: 0.4,
  recover: 0.38,
};
for (let [action, dur] of Object.entries(cycles)) {
  const clip = doc.createAnimation(action);
  let frames = Array.from({ length: 25 }, (_, i) => i / 24),
    times = acc(
      "SCALAR",
      frames.map((t) => t * dur),
    );
  function track(n, path, type, fn) {
    let a = doc
      .createAnimationSampler()
      .setInput(times)
      .setOutput(acc(type, frames.flatMap(fn)));
    clip
      .addSampler(a)
      .addChannel(
        doc
          .createAnimationChannel()
          .setTargetNode(nodes[n])
          .setTargetPath(path)
          .setSampler(a),
      );
  }
  const speed = { walk: 0.49, run: 0.78, sprint: 1, start: 0.34 }[action] || 0,
    fly = ["flight", "glide", "frost"].includes(action),
    swing = +action.at(-1) || 0;
  function pose(t) {
    let a = t * 2 * PI,
      f = sin(a),
      u = sin(t * PI),
      d = cos(a),
      y = 0.005 * f + speed * 0.045 * (0.5 - abs(d)),
      body = -0.18 * speed,
      twist = 0.115 * f * speed;
    const rot = {};
    for (let s of [-1, 1]) {
      let thigh = s * f * speed + 0.15 * speed,
        knee = -speed * (0.17 + max(0, s * d) * 1.02),
        arm = -s * f * speed * 0.74,
        elbow = 0.095 + 0.79 * speed,
        side = 0.066 + 0.028 * f;
      if (fly) {
        body = action === "flight" ? -0.96 : -0.39;
        thigh = -0.19 + s * 0.18;
        knee = -0.34;
        side = 1.1 + 0.11 * d;
        rot["wing" + s] = [
          0,
          s * 0.18,
          s * (0.12 + f * (action === "glide" ? 0.11 : 0.43)),
        ];
      }
      if (action === "swim") {
        body = -1.16;
        thigh = s * f * 0.38;
        knee = -0.36;
        arm = 1.5 + s * f;
        side = 0.52 + 0.41 * d;
      }
      if (action === "climb") {
        thigh = 0.72 + s * 0.58 * f;
        knee = -thigh;
        arm = 2.15 - s * 0.68 * f;
        side = 0.31;
      }
      if (["land", "hard", "brake"].includes(action)) {
        let k = (action === "hard" ? 0.99 : 0.59) * u;
        thigh = k;
        knee = -2 * k;
        body = -k * 0.54;
        y = -0.78 * (1 - cos(k));
        arm = -k;
      }
      if (["jump", "air", "fall", "wind", "plunge"].includes(action)) {
        let h = action === "jump" ? u : 1;
        thigh = h * (0.184 + s * 0.42);
        knee = -h * (0.49 + s * 0.23);
        side = h * (action === "fall" ? 1.14 : 0.52);
        arm = -s * 0.75;
        if (action === "plunge") {
          body = -0.7;
          arm = -1.9;
        }
        if (action === "wind") twist = a;
      }
      if (action === "turn") {
        twist = 0.49 * u;
        thigh = 0.34 * s * u;
        knee = -0.46 * u;
      }
      if (action === "dodge") {
        body = -0.92 * u;
        side = 0.71;
        thigh = 0.61 * u * s;
        knee = -0.43 * u;
        y = -0.11 * u;
      }
      if (action === "hit" || action === "recover") {
        body = (action === "hit" ? 0.61 : -0.22) * u;
        arm = 0.4 * u;
        twist = -0.3 * u;
      }
      if (swing || action === "heavy" || action === "charge") {
        let sign = swing % 2 ? 1 : -1,
          w = action === "charge" ? -0.9 : sin(PI * (t - 0.53));
        twist = sign * w * (swing === 4 ? PI : 1.15);
        body = -u * 0.39;
        arm = s === 1 ? 1.24 + 0.51 * w + (swing === 3 ? 0.81 : 0) : -0.65 * u;
        side = 0.57 + 0.33 * w;
        elbow = 0.51 - 0.29 * w;
        rot["hand" + s] = [0.17 + u * 0.54, 0, s * sign * w * 0.94];
        thigh = 0.32 * u - s * 0.31 * u;
        knee = -0.51 * u;
        y = -0.07 * u;
      }
      rot["arm" + s] = [arm, 0, s * side];
      rot["fore" + s] = [elbow, 0, 0];
      rot["thigh" + s] = [thigh, 0, 0];
      rot["calf" + s] = [knee, 0, 0];
      rot["foot" + s] = [-(thigh + knee) * 0.66, 0, 0];
    }
    rot.chest = [body + 0.018 * f, twist, 0.024 * d];
    rot.head = [
      -body * 0.39 + 0.035 * d,
      action === "idle" ? 0.24 * f : -twist * 0.29,
      0,
    ];
    return { rot, y };
  }
  let samples = frames.map(pose);
  for (let n of Object.keys(samples[0].rot))
    track(n, "rotation", "VEC4", (t) =>
      new T.Quaternion().setFromEuler(new T.Euler(...pose(t).rot[n])).toArray(),
    );
  track("pelvis", "translation", "VEC3", (t) => [
    speed * 0.032 * sin(2 * PI * t),
    0.94 + pose(t).y,
    0,
  ]);
}
await write("public/liora.glb");
console.log(P.length / 3, joints.length, doc.getRoot().listAnimations().length);
