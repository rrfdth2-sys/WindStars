// Original skinned character. Coordinates are in metres, facing -Z.
import { readFileSync } from "node:fs";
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
bone("eyes", 0, 1.614, -0.131, "head");
bone("mane", 0, 1.65, 0.12, "head");
bone("tips", 0, 1.26, 0.24, "mane");
bone("hem", 0, 1.01, 0, "pelvis");
bone("tail", 0, 0.955, 0.155, "pelvis");
bone("fin", 0.105, 0.538, 0.442, "tail");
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
// Keep joint indices and clips. The fin pivots follow the shorter Liyue silhouette.
// The five flex sections share one spine with the sweep probes in TailPose.
bone("tailMid", 0.036, 0.712, 0.301, "tail");
nodes.tail.removeChild(nodes.fin);
nodes.tailMid.addChild(nodes.fin);
nodes.fin.setTranslation(origins.fin.clone().sub(origins.tailMid).toArray());
bone("tailBend", 0.235, 0.438, 0.53, "fin");
bone("tailFan", 0.397, 0.452, 0.565, "tailBend");
bone("tailTip", 0.49, 0.607, 0.581, "tailFan");

// Four fingers close together around the hilt. Share three flexible
// creases across the glove so the original palm and blade stay untouched.
const graspAxis = new V(0, Math.cos(-2.47), Math.sin(-2.47));
const across = new V(0, graspAxis.z, -graspAxis.y);
function knuckle(name, x, z, parent) {
  const center = new V(0.316 + x, 0.804, -0.053).addScaledVector(across, z);
  bone(name, ...center.toArray(), parent);
}
knuckle("curl1", 0.024, 0.02, "hand1");
knuckle("curl2", -0.004, 0.031, "curl1");
knuckle("curl3", -0.026, 0.016, "curl2");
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
  ice = 0x81e7fa,
  navy = 0x1b2a44,
  teal = 0x146786,
  gold = 0xedbd6b,
  skinC = 0xffe3d8,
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
      uv.push(0.05, zone);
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
const deep = 0x0d5b7b,
  azure = 0x258fb9,
  sky = 0x6fd5d6,
  gemBlue = 0x14c9d4,
  trim = 0xd9b56e,
  boot = 0x1b2a44,
  glove = 0x243247;
const silk = 0xf5f7fe,
  shade = 0xbdcbe9,
  lightGold = 0xffe9aa;
const weight = (b, t) => (typeof b === "function" ? b(t) : b);
const uv = [];
let zone = 0.22;
// Sweep a shaped cross-section without twisting the broad face of a lock.
function lock(
  b,
  c,
  points,
  r,
  flat = 0.4,
  ref = [0, 0, 1],
  width = (t) => Math.pow(1 - t, 0.72) * (0.56 + 0.94 * sin(t * PI)),
  n = 10,
  m = 16,
) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
  const guide = new V(...ref),
    u = new V(),
    v = new V();
  let p, rad;
  patch(n, m, (t, a) => {
    if (a === 0) {
      p = curve.getPoint(t);
      const tangent = curve.getTangent(t);
      u.crossVectors(tangent, guide).normalize();
      v.crossVectors(u, tangent);
      rad = r * width(t);
    }
    return [
      p
        .clone()
        .addScaledVector(u, rad * cos(a))
        .addScaledVector(v, rad * flat * sin(a)),
      typeof c === "function" ? c(t, a) : c,
      weight(b, t),
    ];
  });
}
// Bevelled settings, with a raised cyan stone and small reflected highlights.
function jewel(b, x, y, z, w, h, sign = -1, angle = 0) {
  const at = (u, v, d) =>
    new V(
      x + u * w * cos(angle) - v * h * sin(angle),
      y + v * h * cos(angle) + u * w * sin(angle),
      z + sign * d * w,
    );
  const rings = [
    [0.98, 0, 0xb77b39],
    [1, 0.14, trim],
    [0.88, 0.29, lightGold],
    [0.72, 0.3, 0x8f5d29],
    [0.68, 0.31, 0x124c76],
    [0.53, 0.43, gemBlue],
    [0.015, 0.58, 0x8fffff],
  ];
  patch(8, rings.length - 1, (t, a, i) => {
    const [radius, d, col] = rings[i],
      f = radius / (abs(cos(a)) + abs(sin(a)));
    return [
      at(f * cos(a), f * sin(a), d),
      i >= 4
        ? mix(col, sin(a) < 0 ? 0x90ffff : 0x09406e, 0.63 * abs(sin(a)))
        : col,
      b,
    ];
  });
  bead(
    b,
    0xf5ffff,
    ...at(-0.16, 0.21, 0.53).toArray(),
    w * 0.108,
    h * 0.13,
    w * 0.048,
  );
}
function fillet(b, points, r = 0.003, color = gold) {
  lock(b, color, points, r, 1, [0, 0, 1], () => 1, 6, 8);
}
function band(b, x, y, z, w, h, d, c) {
  loft(
    [
      [y - h, w, d, c, b, x, z],
      [y + h, w, d, c, b, x, z],
    ],
    undefined,
    24,
  );
}
// Sleeveless bodice and high collar. Explicit seam rings keep the metallic
// piping crisp across the spine and the waist's two-joint blend.
const waist = [hip, body, 0.65];
loft([
  [0.86, 0.133, 0.108, navy, hip],
  [0.965, 0.131, 0.099, deep, hip],
  [1.012, 0.117, 0.092, deep, hip],
  [1.095, 0.116, 0.091, navy, [hip, body, 0.49]],
  [1.16, 0.113, 0.09, deep, waist],
  [1.203, 0.121, 0.094, deep, [hip, body, 0.88]],
  [1.248, 0.139, 0.112, deep, body, 0, -0.007],
  [1.304, 0.158, 0.117, 0x175277, body, 0, -0.012],
  [1.337, 0.162, 0.109, deep, body, 0, -0.01],
  [1.35, 0.165, 0.106, trim, body, 0, -0.009],
  [1.362, 0.167, 0.106, milk, body, 0, -0.007],
  [1.387, 0.165, 0.097, silk, body],
  [1.39, 0.162, 0.094, skinC, body],
  [1.409, 0.135, 0.08, skinC, body],
  [1.426, 0.067, 0.061, skinC, body],
  [1.44, 0.053, 0.053, skinC, body],
  [1.475, 0.048, 0.048, skinC, [body, head, 0.35]],
  [1.53, 0.049, 0.051, skinC, head],
]);
band(body, 0, 1.459, 0, 0.055, 0.019, 0.055, deep);
for (const y of [1.44, 1.477]) band(body, 0, y, 0, 0.056, 0.003, 0.056, gold);
band(waist, 0, 1.115, 0, 0.122, 0.018, 0.1, boot);
for (const y of [1.096, 1.134]) band(waist, 0, y, 0, 0.123, 0.004, 0.101, gold);
for (const s of [-1, 1]) {
  fillet(
    body,
    [
      [s * 0.049, 1.442, -0.026],
      [s * 0.096, 1.406, -0.064],
      [s * 0.145, 1.35, -0.064],
    ],
    0.011,
    silk,
  );
  fillet(
    body,
    [
      [s * 0.036, 1.44, -0.044],
      [s * 0.079, 1.39, -0.092],
      [s * 0.128, 1.344, -0.088],
    ],
    0.004,
  );
  fillet(
    body,
    [
      [0, 1.306, -0.136],
      [s * 0.089, 1.35, -0.104],
      [s * 0.152, 1.366, -0.055],
    ],
    0.005,
  );
  fillet(
    body,
    [
      [0, 1.288, -0.135],
      [s * 0.094, 1.33, -0.105],
      [s * 0.152, 1.352, -0.055],
    ],
    0.003,
  );
  for (const k of [0, 1]) {
    const side = k ? 1 : -1;
    fillet(
      (t) => [hip, body, 0.65 + 0.35 * t],
      [
        [s * 0.038, 1.11, side * 0.103],
        [s * 0.061, 1.19, side * 0.087],
        [s * 0.113, 1.274, side * (k ? 0.069 : 0.094)],
        [s * 0.137, 1.34, side * 0.072],
      ],
      0.0046,
    );
    fillet(
      (t) => [hip, body, 0.65 + 0.35 * t],
      [
        [s * 0.063, 1.109, side * 0.097],
        [s * 0.089, 1.162, side * 0.07],
        [s * 0.128, 1.239, side * 0.058],
      ],
      0.0028,
      lightGold,
    );
  }
  fillet(
    waist,
    [
      [0, 1.134, -0.102],
      [s * 0.044, 1.22, -0.106],
      [s * 0.012, 1.19, -0.115],
    ],
    0.003,
  );
}
jewel(body, 0, 1.347, -0.13, 0.045, 0.064);
jewel(waist, 0, 1.106, -0.108, 0.039, 0.054);
jewel(waist, 0, 1.106, 0.108, 0.034, 0.048, 1);
jewel(waist, 0, 1.184, -0.104, 0.013, 0.025);
// Three scalloped panels share fold peaks and the hem joint.
function skirt(t, a, l = 0, extra = 0) {
  const k = 1 - t,
    corner = (abs(Math.asin(sin(5 * a))) * 2) / PI;
  const radius =
    0.118 +
    k ** 1.04 * (0.163 - 0.006 * l) -
    0.012 * k * cos(10 * a) +
    0.006 * k * cos(20 * a) +
    extra;
  return new V(
    radius * cos(a),
    1.105 - k * (0.284 + 0.016 * l + 0.022 * sin(a) + k * (0.052 * corner)),
    radius * 0.93 * sin(a),
  );
}
for (let l = 0; l < 3; l++) {
  const rows =
    l === 0
      ? [
          0, 0.016, 0.035, 0.051, 0.068, 0.097, 0.16, 0.22, 0.29, 0.37, 0.48,
          0.6, 0.8, 1,
        ]
      : [0, 0.045, 0.061, 0.12, 0.35, 0.66, 1];
  patch(160, rows.length - 1, (u, a, i) => {
    const t = rows[i],
      k = 1 - t;
    let c =
      l === 2
        ? milk
        : l === 1
          ? 0x124d72
          : mix(
              mix(0x095784, 0x46bae3, t * 3.2),
              silk,
              T.MathUtils.smoothstep(t, 0.2, 0.59),
            );
    c = mix(c, 0x6584af, (0.5 + 0.5 * cos(10 * a)) * 0.18);
    if (t === 0 || i === 1) c = l === 2 ? 0x13577e : gold;
    if (l === 0 && i === 3) c = lightGold;
    if (l === 1 && i === 2) c = 0x133457;
    return [skirt(t, a, l), c, [hip, "hem", k]];
  });
}
for (let j = 0; j < 10; j++) {
  const a = ((j + 0.5) * PI) / 5;
  const edge = (t, r) => skirt(t, a + r, 0, 0.005).toArray();
  const embroidery = (t) => [
    hip,
    "hem",
    1 - (0.125 + 0.345 * (1 - abs(2 * t - 1))),
  ];
  fillet(
    embroidery,
    [
      edge(0.125, 0),
      edge(0.23, -0.083),
      edge(0.47, 0),
      edge(0.23, 0.083),
      edge(0.125, 0),
    ],
    0.0034,
    lightGold,
  );
  fillet([hip, "hem", 0.72], [edge(0.237, 0), edge(0.307, 0)], 0.0035, ice);
}
// Liyue's face. A shallow, gently flattened facial plane keeps the eye
// painting flush with the cheek and the silhouette intact in profile.
zone = 0.32;
const face = [
  [1.498, 0.008, 0.009, skinC, head, 0, -0.089],
  [1.508, 0.042, 0.051, skinC, head, 0, -0.059],
  [1.532, 0.082, 0.082, skinC, head, 0, -0.038],
  [1.552, 0.106, 0.102, skinC, head, 0, -0.026],
  [1.568, 0.115, 0.117, skinC, head, 0, -0.014],
  [1.582, 0.12, 0.122, skinC, head, 0, -0.011],
  [1.598, 0.124, 0.13, skinC, head, 0, -0.005],
  [1.62, 0.128, 0.134, skinC, head, 0, -0.002],
  [1.65, 0.131, 0.136, skinC, head],
  [1.677, 0.132, 0.132, skinC, head],
  [1.72, 0.126, 0.118, skinC, head],
  [1.763, 0.094, 0.095, skinC, head],
  [1.792, 0.002, 0.002, skinC, head],
];
function frontZ(x, y) {
  const j = Math.max(
      1,
      face.findIndex((row) => row[0] >= y),
    ),
    a = face[j - 1],
    b = face[j],
    u = (y - a[0]) / (b[0] - a[0]);
  const v = (k) => (a[k] ?? 0) * (1 - u) + (b[k] ?? 0) * u;
  return (
    v(6) -
    v(2) * Math.max(0, 1 - (x / v(1)) ** 2) ** 0.38 -
    0.013 * Math.exp(-((x / 0.014) ** 2 + ((y - 1.583) / 0.019) ** 2))
  );
}
loft(
  face,
  (p, a, t, c, b) => {
    if (sin(a) < 0) p.z = frontZ(p.x, p.y);
    const cheek = Math.exp(
      -(((abs(p.x) - 0.077) / 0.031) ** 2 + ((p.y - 1.572) / 0.016) ** 2),
    );
    return [p, mix(c, 0xff919c, 0.62 * cheek), b];
  },
  72,
);
fillet(
  head,
  [
    [-0.014, 1.551, -0.1285],
    [-0.006, 1.548, -0.13],
    [0.003, 1.548, -0.13],
    [0.015, 1.55, -0.1285],
  ],
  0.0011,
  0xb16568,
);

for (const s of [-1, 1]) {
  // Two curved grids on the existing blink joint. The first strip of
  // the atlas stays white for the vertex-painted fabric and skin.
  const n = 20,
    m = 12,
    start = P.length / 3;
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      const x = 0.009 + (0.097 * j) / n,
        y = 1.654 - (0.086 * i) / m;
      P.push(s * x, y, frontZ(x, y) - 0.0022);
      C.push(1, 1, 1);
      J.push(joints.indexOf("eyes"), 0, 0, 0);
      W.push(1, 0, 0, 0);
      uv.push((106 + (532 * j) / n) / 640, i / m);
      if (!i || !j) continue;
      const k = start + i * (n + 1) + j;
      if (s > 0) I.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2);
      else I.push(k - n - 2, k - 1, k, k, k - n - 1, k - n - 2);
    }
  const f = (x, y) => [s * x, y, frontZ(x, y) - 0.0017];
  lock(
    head,
    0x796987,
    [f(0.027, 1.657), f(0.06, 1.665), f(0.095, 1.661)],
    0.0028,
    0.63,
    [0, 0, 1],
    (t) => (1 - t) ** 0.45,
  );
  bead(head, skinC, s * 0.122, 1.591, 0, 0.021, 0.036, 0.019);
  for (let v = 0; v < 3; v++)
    fillet(
      head,
      [f(0.065 + 0.008 * v, 1.567), f(0.069 + 0.008 * v, 1.572)],
      0.00075,
      0xf7adab,
    );
}
// Fitted crown and individually tapered, cool-shadowed silver locks.
zone = 0.45;
const glint = (t, a) =>
  0.2 * Math.exp(-(((t - 0.38) / 0.07) ** 2)) + 0.055 * cos(4 * a);
const hair = (t, a) =>
  mix(0xffffff, 0xb0bde0, 0.21 + 0.31 * t + 0.24 * cos(a * 2) - glint(t, a));
patch(64, 20, (t, a) => {
  const q = t * (1.56 + 0.74 * sin(a));
  return [
    new V(
      0.147 * cos(a) * sin(q),
      1.655 + 0.163 * cos(q),
      0.017 + 0.148 * sin(a) * sin(q),
    ),
    mix(silk, shade, 0.25 * t + 0.09 * cos(a * 18)),
    head,
  ];
});
for (let j = -9; j <= 9; j++) {
  const a = j * 0.161,
    x = sin(a),
    z = cos(a),
    alt = sin(j * 2.65),
    side = abs(x);
  const end = 0.892 + side * 0.09 + 0.047 * alt;
  const part = (t) =>
    t < 0.45
      ? [head, "mane", T.MathUtils.smoothstep(t, 0.1, 0.37)]
      : ["mane", "tips", T.MathUtils.smoothstep(t, 0.45, 0.95)];
  lock(
    part,
    (t, b) => mix(hair(t, b), 0x8ebce9, t ** 3 * 0.5),
    [
      [0.057 * x, 1.798, 0.018 + 0.058 * z],
      [0.145 * x, 1.702, 0.02 + 0.126 * z],
      [0.146 * x, 1.535, 0.064 + 0.109 * z],
      [0.155 * x, 1.37, 0.08 + 0.102 * z],
      [0.205 * x + 0.014 * alt, 1.176, 0.117 + 0.13 * z],
      [0.26 * x + 0.024 * alt, 1.003, 0.17 + 0.11 * z],
      [0.245 * x + 0.047 * cos(j * 3), end, 0.249 + 0.08 * z + 0.037 * alt],
    ],
    0.042,
    0.62,
    [x * 0.6, 0, z + 0.35],
    (t) => (0.42 + 0.81 * sin(t * 2.73)) * (1 - t ** 7),
    10,
    22,
  );
}
for (const s of [-1, 1]) {
  // See-through fringe with a soft part, two distinct cheek locks.
  for (let j = 0; j < 6; j++) {
    const x = [0.008, 0.031, 0.052, 0.079, 0.098, 0.119][j],
      tip =
        [1.636, 1.658, 1.651, 1.661, 1.646, 1.574][j] + 0.004 * s * sin(j * 2);
    const z = -0.149 + 0.052 * (x / 0.12) ** 2;
    lock(
      head,
      hair,
      [
        [s * x * 0.28, 1.806, 0.012],
        [s * x * 0.57, 1.789, -0.065],
        [s * x * 0.85, 1.748, -0.115 + 0.022 * (x / 0.12) ** 2],
        [s * x, 1.694, z + 0.006],
        [
          s * (x + (j < 3 ? -0.008 : 0.009)) - 0.006 * cos(j * 3),
          tip,
          z - 0.006,
        ],
      ],
      j === 5 ? 0.029 : 0.023,
      0.46,
      [0, 0, 1],
      (t) => (0.53 + 0.61 * sin(t * PI)) * (1 - t ** 7),
    );
  }
  for (const k of [0, 1]) {
    lock(
      head,
      hair,
      [
        [s * 0.074, 1.784, -0.046],
        [s * (0.119 + k * 0.018), 1.705, -0.068],
        [s * (0.127 + k * 0.012), 1.599, -0.072 + k * 0.027],
        [s * (0.122 + 0.005 * k), 1.485, -0.094 + k * 0.031],
        [s * (0.099 + 0.04 * k), 1.381, -0.123 + k * 0.026],
        [s * (0.095 + k * 0.039), 1.291 + 0.042 * k, -0.155],
      ],
      0.037,
      0.52,
      [s * 0.44, 0, 1],
      (t) => (0.62 + 0.55 * sin(PI * t)) * (1 - t ** 4),
    );
  }
  // Flyaways staggered over the side silhouette and cheek.
  for (let j = 0; j < 3; j++) {
    const d = j * 0.018;
    lock(
      (t) =>
        t < 0.4
          ? [head, "mane", T.MathUtils.smoothstep(t, 0.1, 0.4)]
          : ["mane", "tips", T.MathUtils.smoothstep(t, 0.53, 0.98)],
      hair,
      [
        [s * 0.132, 1.645, 0.036],
        [s * (0.152 + d), 1.432, 0.085],
        [s * (0.24 + d), 1.236, 0.12 + d],
        [s * (0.337 + d), 1.093 + 0.017 * j, 0.194],
        [s * (0.274 + d), 0.907 + 0.056 * j, 0.256 + d],
      ],
      j === 1 ? 0.014 : 0.007,
      0.51,
      [s * 0.48, 0, 1],
      (t) => sin(PI * t) ** 0.7,
      7,
      21,
    );
  }
  lock(
    head,
    hair,
    [
      [s * 0.106, 1.702, -0.079],
      [s * 0.114, 1.548, -0.108],
      [s * 0.084, 1.415, -0.136],
      [s * 0.063, 1.364, -0.147],
    ],
    0.006,
    0.69,
  );
  // Braid crossing behind each ear, with two alternating over-under strands.
  for (const q of [0, PI]) {
    const pts = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28,
        a = t * PI * 0.5,
        f = t * PI * 7 + q;
      pts.push([
        s * (0.162 + 0.01 * cos(f)) * cos(a),
        1.68 - 0.162 * t + 0.013 * sin(f),
        0.032 + 0.166 * sin(a) + 0.01 * cos(f),
      ]);
    }
    lock(
      head,
      (t, a) => mix(silk, 0x9daed7, 0.43 + 0.28 * cos(2 * a)),
      pts,
      0.019,
      0.88,
      [0, 0, 1],
      (t) => 0.91 + 0.1 * cos(t * PI * 14),
      9,
      42,
    );
  }
  // Horns taper into a gold tip. The smaller spur follows the outer curve.
  const horn = [
    [s * 0.109, 1.704, 0.026],
    [s * 0.17, 1.746, 0.034],
    [s * 0.199, 1.821, 0.036],
    [s * 0.169, 1.893, 0.026],
    [s * 0.115, 1.936, 0.014],
  ];
  const enamel = (t, a) =>
    t > 0.93
      ? gold
      : mix(silk, 0xa3abd1, 0.24 + 0.21 * cos(a * 2) + 0.1 * cos(t * PI * 15));
  lock(
    head,
    enamel,
    horn,
    0.054,
    0.9,
    [0, 0, 1],
    (t) => 1.03 * (1 - t) ** 0.78,
    18,
    34,
  );
  lock(
    head,
    (t, a) => mix(trim, lightGold, 0.45 + 0.39 * cos(a)),
    [
      [s * 0.138, 1.721, 0.014],
      [s * 0.197, 1.73, 0.029],
      [s * 0.237, 1.75, 0.032],
      [s * 0.255, 1.784, 0.023],
    ],
    0.026,
    0.72,
    [0, 0, 1],
    (t) => 1 - t ** 1.3,
  );
  for (let j = 0; j < 3; j++)
    fillet(
      head,
      [
        [s * (0.095 + 0.018 * j), 1.705 + 0.011 * j, -0.023],
        [s * (0.148 + 0.014 * j), 1.711 + 0.019 * j, -0.021],
        [s * (0.186 + 0.008 * j), 1.763 + 0.02 * j, -0.008],
      ],
      0.0029,
      trim,
    );
  fillet(
    head,
    [
      [s * 0.21, 1.826, 0.015],
      [s * 0.175, 1.88, 0.008],
      [s * 0.116, 1.934, 0.012],
    ],
    0.002,
    gold,
  );
  // Gold leaf settings with turquoise inlays and pendant.
  for (let i = 0; i < 4; i++) {
    const angle = (i - 1.65) * 0.71;
    const leaf = [
      [s * 0.14, 1.614, -0.047],
      [s * (0.152 + 0.035 * cos(angle)), 1.615 + 0.036 * sin(angle), -0.003],
      [s * (0.156 + 0.087 * cos(angle)), 1.616 + 0.096 * sin(angle), 0.011],
    ];
    lock(
      head,
      (t, a) => (abs(cos(a)) > 0.81 ? gold : mix(deep, sky, t)),
      leaf,
      0.022,
      0.32,
      [0, 0, 1],
      (t) => sin(PI * t) ** 0.73,
      12,
      10,
    );
  }
  jewel(head, s * 0.171, 1.618, -0.048, 0.021, 0.035, -1, s * 0.1);
  fillet(
    head,
    [
      [s * 0.171, 1.605, -0.045],
      [s * 0.187, 1.543, -0.054],
    ],
    0.002,
  );
  jewel(head, s * 0.187, 1.518, -0.055, 0.012, 0.032, -1, s * 0.08);
}
// Back bow, broad loops and a pair of long, gold-edged ties.
for (const s of [-1, 1]) {
  for (let j = 0; j < 2; j++) {
    lock(
      head,
      (t, a) =>
        abs(cos(a)) > 0.91
          ? gold
          : mix(deep, 0x2a9aba, 0.34 + 0.28 * cos(a * 3)),
      [
        [0, 1.51, 0.186],
        [s * 0.053, 1.519 - 0.031 * j, 0.204],
        [s * 0.101, 1.53 - 0.053 * j, 0.183],
      ],
      0.026,
      0.57,
      [0, 0, 1],
      (t) => 0.32 + 0.87 * sin(PI * t * 0.63),
      12,
      9,
    );
  }
  lock(
    (t) => ["mane", "tips", T.MathUtils.smoothstep(t, 0.28, 1)],
    (t, a) => (abs(cos(a)) > 0.89 ? gold : mix(0x145476, 0x48bcd0, t)),
    [
      [0, 1.506, 0.201],
      [s * 0.041, 1.41, 0.224],
      [s * 0.057, 1.277, 0.245],
      [s * 0.072, 1.135, 0.292],
      [s * 0.116, 1.016, 0.344],
    ],
    0.03,
    0.23,
    [0, 0, 1],
    (t) => (t < 0.87 ? 0.87 + 0.14 * t : (1 - t) * 7.6),
    16,
    18,
  );
}
jewel(head, 0, 1.506, 0.231, 0.026, 0.042, 1);
zone = 0.22;
for (const s of [-1, 1]) {
  const arm = "arm" + s,
    fore = "fore" + s,
    hand = "hand" + s,
    shoe = "foot" + s,
    leg = "thigh" + s,
    knee = "calf" + s,
    X = 0.101 * s;
  // Boots with separate heel and toe, diamond collar and ankle clasp.
  loft(
    [
      [0.002, 0.027, 0.027, boot, shoe, X, 0.03],
      [0.024, 0.029, 0.03, boot, shoe, X, 0.03],
      [0.089, 0.038, 0.04, boot, shoe, X, 0.03],
    ],
    undefined,
    18,
  );
  loft(
    [
      [0.004, 0.046, 0.062, ink, shoe, X, -0.103],
      [0.018, 0.055, 0.076, boot, shoe, X, -0.102],
      [0.036, 0.056, 0.078, boot, shoe, X, -0.098],
      [0.052, 0.055, 0.081, boot, shoe, X, -0.089],
      [0.072, 0.05, 0.096, boot, shoe, X, -0.044],
      [0.094, 0.046, 0.071, boot, shoe, X, -0.012],
      [0.129, 0.042, 0.048, boot, shoe, X],
      [0.157, 0.042, 0.047, boot, [shoe, knee, 0.31], X],
      [0.17, 0.045, 0.049, boot, [shoe, knee, 0.58], X],
      [0.196, 0.047, 0.052, boot, knee, X],
      [0.272, 0.053, 0.058, boot, knee, X, 0.002],
      [0.378, 0.063, 0.066, boot, knee, X, -0.003],
      [0.423, 0.059, 0.062, boot, knee, X, -0.017],
      [0.451, 0.06, 0.063, boot, knee, X, -0.021],
      [0.452, 0.057, 0.057, skinC, knee, X, -0.022],
      [0.481, 0.052, 0.054, skinC, [knee, leg, 0.25], X, -0.03],
      [0.524, 0.051, 0.057, skinC, [knee, leg, 0.68], X, -0.032],
      [0.561, 0.055, 0.059, skinC, leg, X, -0.023],
      [0.621, 0.062, 0.067, skinC, leg, X, -0.013],
      [0.718, 0.072, 0.078, skinC, leg, X, -0.004],
      [0.8, 0.076, 0.083, skinC, leg, X],
      [0.827, 0.074, 0.079, boot, leg, X],
      [0.89, 0.063, 0.073, navy, [leg, hip, 0.47], X * 0.94],
      [0.963, 0.056, 0.071, navy, hip, X * 0.73],
    ],
    undefined,
    28,
  );
  band(knee, X, 0.426, -0.019, 0.067, 0.037, 0.069, deep);
  for (const y of [0.389, 0.463])
    band(knee, X, y, -0.019, 0.068, 0.004, 0.07, gold);
  band([shoe, knee, 0.69], X, 0.169, 0, 0.05, 0.015, 0.053, gold);
  jewel([shoe, knee, 0.7], X, 0.169, -0.053, 0.012, 0.014);
  jewel(knee, X, 0.426, -0.091, 0.021, 0.041);
  for (const side of [-1, 1]) {
    fillet(
      knee,
      [
        [X + side * 0.011, 0.427, -0.089],
        [X + side * 0.037, 0.396, -0.079],
        [X + side * 0.066, 0.391, -0.033],
      ],
      0.0036,
    );
    fillet(
      shoe,
      [
        [X, 0.074, -0.144],
        [X + side * 0.043, 0.047, -0.14],
        [X + side * 0.053, 0.03, -0.109],
      ],
      0.004,
    );
  }
  jewel(shoe, X, 0.065, -0.148, 0.012, 0.015);
  // Upper-arm bands, exposed shoulder, articulated balloon sleeve, two cuffs.
  loft(
    [
      [0.818, 0.027, 0.028, glove, hand, s * 0.315, -0.046],
      [0.865, 0.033, 0.032, glove, [hand, fore, 0.6], s * 0.314, -0.033],
      [0.89, 0.044, 0.042, glove, fore, s * 0.314, -0.03],
      [0.917, 0.045, 0.043, silk, fore, s * 0.31, -0.025],
      [0.948, 0.076, 0.071, 0xa0c5de, fore, s * 0.308, -0.016],
      [0.987, 0.084, 0.076, silk, fore, s * 0.306, -0.009],
      [1.045, 0.064, 0.061, silk, fore, s * 0.297, 0.007],
      [1.081, 0.053, 0.053, shade, [fore, arm, 0.36], s * 0.287, 0.016],
      [1.113, 0.06, 0.056, silk, [fore, arm, 0.71], s * 0.279, 0.014],
      [1.142, 0.071, 0.065, silk, arm, s * 0.272, 0.01],
      [1.183, 0.057, 0.058, silk, arm, s * 0.26, 0.008],
      [1.248, 0.047, 0.048, silk, arm, s * 0.233, 0.004],
      [1.271, 0.05, 0.049, milk, arm, s * 0.224, 0.002],
      [1.285, 0.049, 0.05, skinC, arm, s * 0.219],
      [1.323, 0.05, 0.051, skinC, arm, s * 0.207],
      [1.355, 0.052, 0.054, skinC, [arm, body, 0.11], s * 0.189],
      [1.384, 0.041, 0.049, skinC, [arm, body, 0.29], s * 0.177],
      [1.4, 0.022, 0.027, skinC, [arm, body, 0.61], s * 0.162],
      [1.403, 0.004, 0.009, skinC, body, s * 0.15],
    ],
    (p, a, t, c, b) => {
      if (c === silk) {
        const fold = 0.5 + 0.5 * cos(9 * a + p.y * 5);
        p.x += 0.004 * fold * cos(a);
        p.z += 0.004 * fold * sin(a);
        c = mix(silk, shade, 0.48 * (1 - fold));
      }
      return [p, c, b];
    },
    36,
  );
  for (const [b, y, x, z, r, size] of [
    [arm, 1.299, 0.216, 0.001, 0.054, 0.02],
    [[fore, arm, 0.45], 1.089, 0.285, 0.016, 0.064, 0.016],
    [fore, 0.905, 0.312, -0.028, 0.05, 0.016],
  ]) {
    band(b, s * x, y, z, r, size, r, deep);
    for (const t of [-1, 1])
      band(b, s * x, y + size * t, z, r + 0.001, 0.004, r + 0.001, gold);
    jewel(b, s * x, y, z - r, 0.013, 0.02);
  }
  for (let k = 0; k < 3; k++) {
    lock(
      arm,
      (t, a) => (abs(cos(a)) > 0.73 ? trim : deep),
      [
        [s * 0.25, 1.294, -0.03],
        [s * (0.27 + 0.01 * k), 1.27, -0.044],
        [s * (0.264 + 0.024 * k), 1.22 + 0.009 * k, -0.039],
      ],
      0.01,
      0.36,
    );
  }
  // Hand and hilt share the palm centre. Knuckles blend to visible fingertips.
  const palm = new V(s * 0.316, 0.804, -0.053),
    axis = graspAxis;
  const digit = (x, y, z) =>
    palm
      .clone()
      .addScaledVector(axis, y)
      .addScaledVector(across, z)
      .add(new V(s * x, 0, 0))
      .toArray();
  bead(hand, glove, s * 0.329, 0.815, -0.048, 0.026, 0.044, 0.037);
  for (let j = 0; j < 4; j++) {
    const y = 0.031 - j * 0.02;
    const pts =
      s === 1
        ? [
            digit(0.032, y, -0.01),
            digit(0.024, y, 0.02),
            digit(-0.004, y, 0.031),
            digit(-0.026, y, 0.016),
            digit(-0.029, y, -0.011 + j * 0.003),
          ]
        : [
            [s * 0.329, 0.803, -0.077 + j * 0.018],
            [s * 0.33, 0.782, -0.081 + j * 0.019],
            [s * 0.333, 0.753, -0.088 + j * 0.021],
            [s * 0.336, 0.725 + abs(j - 1) * 0.008, -0.092 + j * 0.023],
          ];
    const finger =
      s === 1
        ? (t) => {
            const i = Math.min(2, Math.floor(Math.max(0, 4 * t - 0.5)));
            return [
              i ? "curl" + i : hand,
              "curl" + (i + 1),
              T.MathUtils.smoothstep(4 * t, i + 0.7, i + 1.3),
            ];
          }
        : hand;
    lock(
      finger,
      (t) => (t < 0.54 ? glove : skinC),
      pts,
      0.009,
      0.88,
      [0, 0, 1],
      (t) => Math.min(1, Math.sqrt(1 - t) * 2.8),
      8,
      12,
    );
  }
  lock(
    hand,
    (t) => (t < 0.64 ? glove : skinC),
    [
      digit(0.019, -0.026, -0.021),
      digit(-0.008, 0.004, -0.033),
      digit(-0.024, 0.031, -0.019),
      digit(-0.033, 0.023, 0.006),
    ],
    0.012,
    1,
    [0, 0, 1],
    (t) => Math.min(1, Math.sqrt(1 - t) * 2),
  );
  jewel(hand, s * 0.33, 0.822, -0.081, 0.01, 0.02);
  // Tapered split streamers behind the skirt.
  for (let k = 0; k < 2; k++)
    lock(
      "ribbon" + s,
      (t, a) =>
        abs(cos(a)) > 0.9 ? gold : mix(k ? deep : navy, k ? sky : azure, t),
      [
        [s * 0.113, 1.083, 0.058],
        [s * 0.17, 0.939, 0.154],
        [s * 0.202, 0.793, 0.211],
        [s * (0.246 - 0.053 * k), 0.652, 0.26],
        [s * (0.29 - 0.115 * k), 0.496 + 0.072 * k, 0.306],
      ],
      k ? 0.029 : 0.051,
      0.17,
      [0, 0, 1],
      (t) => (0.57 + 0.5 * sin(PI * t)) * (1 - t ** 6),
      14,
      18,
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
  return [spine[i], spine[i + 1], w];
}
const path = spine.map((name) => origins[name].toArray());
const arc = new T.CatmullRomCurve3(spine.map((name) => origins[name]));
const radius = (t) => 0.066 * (1 - 0.62 * t);
lock(
  (t) => tailWeight(t * 5),
  (t, a) =>
    mix(
      0x539ecd,
      0xc3f7ff,
      0.26 + 0.39 * t + 0.18 * cos(a) + 0.083 * sin(6 * a),
    ),
  path,
  1,
  1,
  [0, 0, 1],
  radius,
  18,
  40,
);
// Small overlapping scales follow the same local curve as the collision chain.
for (let i = 0; i < 14; i++) {
  const u = 0.26 + 0.038 * i;
  const point = (t, h) => {
    const n = arc
      .getTangent(t)
      .cross(new V(0, 0, 1))
      .normalize()
      .negate();
    if (n.y < 0) n.negate();
    return arc
      .getPoint(t)
      .addScaledVector(n, radius(t) * h)
      .toArray();
  };
  lock(
    (t) => tailWeight(5 * (u + 0.033 * t)),
    (t, a) => mix(0x6ab6e8, milk, t),
    [point(u, 0.85), point(u + 0.019, 1.12), point(u + 0.034, 1.38)],
    0.015,
    0.49,
    [0, 1, 0],
    (t) => 1 - t * t,
    7,
    6,
  );
}
// Three upward leaf fins, all within the swept tip volume.
for (const [x, y, z, w] of [
  [0.348, 0.617, 0.53, 0.023],
  [0.582, 0.657, 0.59, 0.026],
  [0.46, 0.731, 0.611, 0.03],
]) {
  const vein = (t, a) =>
    mix(0x429dcf, 0xdbffff, 0.22 + 0.5 * t + 0.19 * cos(4 * a) + 0.12 * cos(a));
  lock(
    (t) => tailWeight(4.12 + 0.88 * t),
    vein,
    [
      [0.424, 0.475, 0.566],
      [0.442 + (x - 0.45) * 0.44, 0.538, 0.569],
      [0.455 + (x - 0.45) * 0.69, y - 0.061, z - 0.008],
      [x, y, z],
    ],
    w,
    0.39,
    [0, 0, 1],
    (t) => (0.12 + 0.94 * sin(PI * t) ** 1.13) * (1 - t ** 10),
    14,
    16,
  );
}
// Liyue's single-hand crystal sword. The hilt, guard and cutting edge
// move as one with the existing palm socket, including draw and sheathe.
const grip = (v) => v.add(origins.blade);
const bladePoint = ([x, y, z]) => grip(new V(x, y, z)).toArray();
function profile(rows, parent, transform, n = 12) {
  loft(
    rows.map(([y, w, d, c]) => [y, w, d, c, parent]),
    (v, a, t, c, b) => [transform(v), c, b],
    n,
  );
}
profile(
  [
    [-0.164, 0.001, 0.001, gold],
    [-0.13, 0.036, 0.023, lightGold],
    [-0.098, 0.021, 0.019, gold],
    [-0.09, 0.016, 0.016, navy],
    [0.091, 0.016, 0.016, navy],
    [0.099, 0.025, 0.02, gold],
    [0.123, 0.027, 0.022, deep],
    [0.144, 0.043, 0.026, trim],
    [0.186, 0.035, 0.023, gold],
    [0.24, 0.036, 0.018, teal],
    [0.256, 0.03, 0.019, gold],
  ],
  "blade",
  grip,
);
for (let j = 0; j < 5; j++) {
  const y = -0.08 + j * 0.037;
  profile(
    [
      [y, 0.0166, 0.0166, trim],
      [y + 0.004, 0.017, 0.017, lightGold],
    ],
    "blade",
    grip,
  );
}
loft(
  [
    [0.246, 0.034, 0.015, azure, "blade"],
    [0.286, 0.032, 0.016, azure, "blade"],
    [0.475, 0.028, 0.014, gemBlue, "blade"],
    [0.948, 0.026, 0.013, ice, "blade"],
    [1.085, 0.0001, 0.0001, milk, "blade"],
  ],
  (v, a, t, c, b) => [
    grip(v),
    abs(cos(a)) > 0.88 ? milk : abs(cos(a)) < 0.1 ? 0x76faff : c,
    b,
  ],
  8,
);
for (const s of [-1, 1]) {
  const metal = (t, a) =>
    abs(cos(a)) > 0.67 ? gold : mix(trim, lightGold, 0.5 + 0.5 * sin(a));
  const wing = (points, r, c) =>
    lock(
      "blade",
      c,
      points.map(bladePoint),
      r,
      0.63,
      [0, 0, 1],
      (t) => (1 - t ** 4) * (0.77 + 0.34 * sin(PI * t)),
      12,
      14,
    );
  wing(
    [
      [0, 0.152, 0],
      [s * 0.064, 0.134, 0],
      [s * 0.111, 0.126, 0],
      [s * 0.163, 0.155, 0],
    ],
    0.026,
    metal,
  );
  wing(
    [
      [s * 0.024, 0.156, 0],
      [s * 0.078, 0.136, 0],
      [s * 0.098, 0.115, 0],
      [s * 0.113, 0.082, 0],
    ],
    0.015,
    metal,
  );
  wing(
    [
      [s * 0.023, 0.145, -0.001],
      [s * 0.061, 0.146, -0.002],
      [s * 0.087, 0.132, 0],
    ],
    0.011,
    deep,
  );
  wing(
    [
      [s * 0.014, 0.165, 0],
      [s * 0.041, 0.207, 0],
      [s * 0.064, 0.226, 0],
    ],
    0.011,
    metal,
  );
  for (const j of [-1, 1]) {
    fillet(
      "blade",
      [
        [s * 0.04, 0.203, j * 0.011],
        [s * 0.026, 0.275, j * 0.012],
        [s * 0.017, 0.34, j * 0.013],
        [0, 0.403, j * 0.016],
      ].map(bladePoint),
      0.004,
      trim,
    );
    fillet(
      "blade",
      [
        [0, 0.169, j * 0.024],
        [s * 0.06, 0.15, j * 0.023],
        [s * 0.103, 0.128, j * 0.018],
        [s * 0.151, 0.149, j * 0.008],
      ].map(bladePoint),
      0.004,
      lightGold,
    );
  }
  jewel("blade", ...bladePoint([0, 0.153, s * 0.027]), 0.047, 0.07, s);
  jewel("blade", ...bladePoint([0, -0.128, s * 0.018]), 0.029, 0.036, s);
}
// A narrow, open-sided carrier follows the original hip reference frame.
const sheath = (v) =>
  v
    .applyAxisAngle(new V(0, 1, 0), Math.PI / 2)
    .applyAxisAngle(new V(1, 0, 0), 1.83)
    .add(new V(0.296, 0.938, -0.135));
profile(
  [
    [0.24, 0.046, 0.027, gold],
    [0.252, 0.048, 0.029, gold],
    [0.27, 0.046, 0.026, teal],
    [0.29, 0.043, 0.026, boot],
    [0.92, 0.036, 0.022, boot],
    [0.944, 0.035, 0.023, teal],
    [0.962, 0.034, 0.023, gold],
    [1.038, 0.02, 0.016, navy],
    [1.098, 0.001, 0.001, gold],
  ],
  "pelvis",
  sheath,
);
if (!P.every(Number.isFinite) || !uv.every(Number.isFinite))
  throw Error("Nonfinite Liyue vertex");
const geom = new T.BufferGeometry();
geom.setIndex(I);
geom.setAttribute("position", new T.Float32BufferAttribute(P, 3));
geom.computeVertexNormals();
const atlas = doc
  .createTexture("Liyue / painted eyes")
  .setImage(readFileSync(new URL("./liyue/eyes.png", import.meta.url)))
  .setMimeType("image/png");
const prim = doc
  .createPrimitive()
  .setAttribute("POSITION", acc("VEC3", P))
  .setAttribute("TEXCOORD_0", acc("VEC2", uv))
  .setAttribute("NORMAL", acc("VEC3", geom.attributes.normal.array))
  .setAttribute("JOINTS_0", acc("VEC4", J, Uint16Array))
  .setAttribute("WEIGHTS_0", acc("VEC4", W))
  .setAttribute("COLOR_0", acc("VEC3", C))
  .setIndices(acc("SCALAR", I, Uint32Array))
  .setMaterial(
    doc
      .createMaterial("Silk")
      .setDoubleSided(true)
      .setMetallicFactor(0)
      .setAlphaMode("MASK")
      .setAlphaCutoff(0.46)
      .setBaseColorTexture(atlas),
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
