// Original skinned character. Coordinates are in metres, facing -Z.
import { readFileSync } from "node:fs";
import { fitKnee } from "../src/animation/knee.mjs";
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
bone("tail", 0, 0.957, 0.083, "pelvis");
bone("fin", 0.104, 0.556, 0.338, "tail");
// Share the calf contour centre with the joint bind positions.
const legAxis = (y) =>
  0.066 +
  0.006 * T.MathUtils.smoothstep(y, 0.518, 0.752) +
  0.005 * Math.exp(-(((y - 0.418) / 0.083) ** 2));
for (let s of [-1, 1]) {
  bone("thigh" + s, s * 0.072, 0.935, 0, "pelvis");
  bone("calf" + s, s * legAxis(0.505), 0.505, -0.018, "thigh" + s);
  bone("foot" + s, s * 0.066, 0.135, 0, "calf" + s);
  bone("arm" + s, s * 0.191, 1.356, 0, "chest");
  bone("fore" + s, s * 0.286, 1.089, 0.015, "arm" + s);
  bone("hand" + s, s * 0.314, 0.85, -0.036, "fore" + s);
  bone("wing" + s, s * 0.082, 1.31, 0.113, "chest");
  bone("ribbon" + s, s * 0.135, 1.016, 0.116, "pelvis");
}
bone("blade", 0.314, 0.823, -0.052, "hand1");
// Keep joint indices and clips. The fin pivots follow the shorter Liyue silhouette.
// The five flex sections share one spine with the sweep probes in TailPose.
bone("tailMid", 0.028, 0.726, 0.198, "tail");
nodes.tail.removeChild(nodes.fin);
nodes.tailMid.addChild(nodes.fin);
nodes.fin.setTranslation(origins.fin.clone().sub(origins.tailMid).toArray());
bone("tailBend", 0.252, 0.482, 0.486, "fin");
bone("tailFan", 0.427, 0.529, 0.584, "tailBend");
bone("tailTip", 0.494, 0.743, 0.565, "tailFan");
// Model the relaxed pose in wrist space. Store the socket-fit pose in
// joint extras so model inspection, export and gameplay share one grip.
const hands = new Map();
const gripPitch = -2.47 + PI / 2;

const mx = new V(1, 0, 0);
const roll = new T.Quaternion().setFromAxisAngle(mx, gripPitch);
for (const s of [-1, 1]) {
  const hilt = new V(s * 0.316, 0.804, -0.053);
  const clasp = (x, along, across) =>
    new V(s * x * 1.062, -across * 1.062, -along).applyQuaternion(roll).add(hilt);
  const hand = "hand" + s,
    palm = "palm" + s,
    knuckles = new V(s * 0.32, 0.78, -0.05);
  bone(palm, ...knuckles.toArray(), hand);
  const palmTarget = clasp(0.028, 0, 0.005);
  nodes[palm].setExtras({
      gripRotation: roll.toArray(),
      gripOffset: palmTarget.clone().sub(origins[hand]).toArray(),
    });
  const digits = [];
  function phalanges(label, base, rest, closed, parent, thumb = false) {
    const names = [],
      path = [base];
    let frame = thumb ? new T.Quaternion() : roll;
    for (let j = 0; j < 3; j++) {
      const key = label + (j + 1) + "_" + (s === 1 ? "R" : "L");
      const origin = path[j],
        goal = closed[j + 1].clone().sub(closed[j]);
      const edge = rest[j].clone().setLength(goal.length());
      const target = new T.Quaternion().setFromUnitVectors(
        edge.clone().normalize(),
        goal.normalize(),
      );
      if (!thumb) {
        // Remove axial twist. The finger bends within its own sagittal
        // plane after the palm has turned toward the hilt.
        const local = goal.clone().applyQuaternion(roll.clone().invert());
        target
          .copy(roll)
          .multiply(
            new T.Quaternion().setFromUnitVectors(
              edge.clone().normalize(),
              local,
            ),
          );
      }
      bone(key, ...origin.toArray(), parent);
      {
        const gripRotation = frame.clone().invert().multiply(target).toArray();
        const extra = { gripRotation };
        if (thumb && j === 0)
          extra.gripOffset = closed[0].clone().sub(origins[hand]).toArray();
        nodes[key].setExtras(extra);
      }
      names.push(key);
      path.push(origin.clone().add(edge));
      parent = key;
      frame = target;
    }
    digits.push({ names, path, thumb });
  }
  // A shallow knuckle arc and independent MCP/PIP/DIP axes. The little
  // finger is shorter, begins higher and curls a little more at rest.
  for (let i = 0; i < 4; i++) {
    const name = ["index", "middle", "ring", "little"][i],
      along = [0.027, 0.0085, -0.0095, -0.0265][i];
    const rise = [0.0015, 0, 0.002, 0.007][i];
    const base = knuckles.clone().add(new V(0, rise, -along));
    const rest = [0.035 + i * 0.039, 0.151 + i * 0.059, 0.22 + i * 0.074].map(
      (flex, j) =>
        new V(
          -s * sin(flex),
          -cos(flex),
          [-0.116, -0.023, 0.044, 0.149][i] * (1 - 0.2 * j),
        ),
    );
    const closed = [
      clasp(0.028, along, 0.005 - rise),
      clasp(
        [0.007, 0.004, 0.005, 0.012][i],
        along,
        [0.029, 0.03, 0.029, 0.026][i],
      ),
      clasp(
        [-0.014, -0.018, -0.017, -0.007][i],
        along,
        [0.024, 0.022, 0.021, 0.027][i],
      ),
      clasp(
        [-0.026, -0.028, -0.027, -0.021][i],
        along,
        [0.009, 0.004, 0.006, 0.016][i],
      ),
    ];
    phalanges(name, base, rest, closed, palm);
  }
  // Thumb saddle, metacarpophalangeal joint and interphalangeal joint.
  // It opposes the index on the side of the grip, never inside the palm.
  phalanges(
    "thumb",
    new V(s * 0.309, 0.827, -0.061),
    [
      new V(-s * 0.34, -0.71, -0.66),
      new V(-s * 0.21, -0.83, -0.52),
      new V(-s * 0.07, -0.95, -0.29),
    ],
    [
      clasp(0.017, 0.019, -0.024),
      clasp(-0.009, 0.033, -0.03),
      clasp(-0.031, 0.031, -0.016),
      clasp(-0.035, 0.029, 0.005),
    ],
    hand,
    true,
  );
  hands.set(s, { palm, digits });
}
// Append two skinning helpers. Existing joint indices, the IK chain and
// the ankle transforms remain intact.
for (const s of [-1, 1])
  bone("flex" + s, ...origins["calf" + s].toArray(), "thigh" + s);
// Append after the existing joints. Slide the carrier on its own belt socket.
bone("scabbard", 0.296, 0.938, -0.135, "pelvis");
// The supplied front elevation is 802 px from sole (813) to horn (11).
// Fit the original construction coordinates to those landmarks BEFORE
// writing inverse bind matrices. The capsule and animation clock are unchanged.
const level = (pixel) => ((813 - pixel) * 1.942) / 802;
function mapBetween(y, keys) {
  const i = keys.findIndex((row) => row[0] >= y);
  if (i <= 0) {
    const [start, end] = keys[i < 0 ? keys.length - 1 : 0];
    return y - start + end;
  }
  const [a, x] = keys[i - 1],
    [b, z] = keys[i];
  return x + ((y - a) / (b - a)) * (z - x);
}
const legs = [
  [0, 0],
  [0.104, 0.104],
  [0.169, level(717)],
  [0.389, level(630)],
  [0.463, level(594)],
  [0.505, level(540)],
  [0.72, level(464)],
  [0.8, level(430)],
  [0.935, 1.043],
];
const sleeves = [
  [0.85, 1.053],
  [0.905, level(367)],
  [1.089, level(310)],
  [1.299, level(237)],
  [1.403, level(199)],
];
function tailorArm(p, s) {
  const y = p.y;
  const shift = mapBetween(y, [
    [0.85, 0.065],
    [1.089, 0.109],
    [1.299, 0.07],
    [1.403, 0.039],
  ]);
  const center = mapBetween(y, [
    [0.85, 0.314],
    [1.089, 0.27],
    [1.299, 0.183],
    [1.403, 0.131],
  ]);
  const taper = T.MathUtils.smoothstep(y, 0.85, 0.96);
  p.x = s * (center - shift) + (p.x - s * center) * (1 - 0.17 * taper);
  p.z *= 1 - 0.13 * taper;
  p.y = mapBetween(y, sleeves);
}
const crown = (y) => y + 0.078 * (1.942 - y);
function fit(p, part, s = 1) {
  if (part === "head") {
    const loose =
      T.MathUtils.smoothstep(1.48 - p.y, 0, 0.39) *
      T.MathUtils.smoothstep(p.z, -0.025, 0.065);
    p.x *= 0.871 + 0.235 * loose;
    // Fit depth separately from face width. Ease the braid and back
    // of the skull inwards, leaving the long free hair below the neck.
    const nearScalp = T.MathUtils.smoothstep(p.y, 1.27, 1.55);
    p.z *=
      0.948 * (1 - 0.21 * nearScalp * T.MathUtils.smoothstep(p.z, 0, 0.145));
    p.y = crown(p.y) - 0.011 * T.MathUtils.smoothstep(p.y, 1.64, 1.82);
    // All facial landmarks, horns and hair roots scale around the upper
    // neck together. Fade the adjustment out along the long loose hair.
    const scale = 1 - 0.11 * T.MathUtils.smoothstep(p.y, 1.17, 1.49);
    p.x *= scale;
    p.z *= scale;
    p.y = 1.615 + (p.y - 1.615) * scale;
  } else if (part === "leg") {
    p.y = mapBetween(p.y, legs);
  } else if (part === "arm") {
    tailorArm(p, s);
  } else if (part === "hand") {
    p.x -= s * 0.065;
    p.y += 0.203;
  } else if (part === "dress") {
    const skirt = T.MathUtils.smoothstep(1.22 - p.y, 0.04, 0.36);
    p.x *= 0.831 + 0.09 * skirt;
    p.z *= 0.89 + 0.035 * skirt;
    p.y = mapBetween(p.y, [
      [0.78, 0.841],
      [1.164, level(305)],
      [1.34, level(232)],
      [1.41, level(202)],
      [1.459, level(187)],
      [1.53, 1.566],
    ]);
  } else if (part === "train") {
    p.y += 0.085;
    p.x *= 0.94;
  }
}
for (const [name, p] of Object.entries(origins)) {
  const s = Math.sign(p.x) || 1;
  if (/^(arm|fore)/.test(name)) fit(p, "arm", s);
  else if (/^(hand|palm|index|middle|ring|little|thumb|blade)/.test(name))
    fit(p, "hand", s);
  else if (/^(calf|thigh|foot|flex)/.test(name)) fit(p, "leg", s);
  else if (/^(head|eyes|mane|tips)/.test(name)) fit(p, "head", s);
  else if (/^ribbon/.test(name)) fit(p, "train", s);
  else if (name === "hem") fit(p, "dress");
}
for (const [name, p] of Object.entries(origins)) {
  const parent = nodes[name].getParentNode();
  nodes[name].setTranslation(
    p
      .clone()
      .sub(parent ? origins[parent.getName()] : new V())
      .toArray(),
  );
}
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
      let [v, color, bone, tex] = evalPoint(i / m, (j * PI * 2) / n, i);
      let [a, b = a, w = 0] = typeof bone === "string" ? [bone] : bone;
      if (!nodes[a] || !nodes[b]) throw Error(a + "/" + b);
      J.push(joints.indexOf(a), joints.indexOf(b), 0, 0);
      W.push(1 - w, w, 0, 0);
      P.push(...v.toArray());
      uv.push(...(tex || [0.05, zone]));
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
function fitRange(start, part, s = 1) {
  const p = new V();
  for (let i = start; i < P.length; i += 3) {
    p.fromArray(P, i);
    fit(p, part, s);
    p.toArray(P, i);
  }
}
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
      zone === 0.45 ? [0.059 + 0.042 * cos(a), 0.441 + 0.018 * t] : null,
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
  [0.86, 0.128, 0.104, navy, hip],
  [0.965, 0.119, 0.09, deep, hip],
  [1.012, 0.097, 0.08, deep, hip],
  [1.095, 0.095, 0.077, navy, [hip, body, 0.49]],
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
]);
const collarBase = P.length / 3 - 36;
band(body, 0, 1.459, 0, 0.055, 0.019, 0.055, deep);
for (const y of [1.44, 1.477]) band(body, 0, y, 0, 0.056, 0.003, 0.056, gold);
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
}
jewel(body, 0, 1.347, -0.13, 0.039, 0.068);
// Cutouts and colored stones along the high waist and collar.
jewel(body, 0, 1.458, -0.059, 0.011, 0.021);
for (const s of [-1, 1]) {
  fillet(
    body,
    [
      [0, 1.393, -0.104],
      [s * 0.047, 1.406, -0.086],
      [s * 0.059, 1.427, -0.054],
    ],
    0.0026,
    lightGold,
  );
  fillet(
    body,
    [
      [s * 0.035, 1.351, -0.14],
      [s * 0.069, 1.37, -0.126],
      [s * 0.085, 1.383, -0.101],
    ],
    0.0029,
  );
  fillet(
    body,
    [
      [s * 0.028, 1.338, -0.145],
      [s * 0.062, 1.351, -0.127],
      [s * 0.085, 1.378, -0.101],
    ],
    0.0021,
  );
  for (let j = 0; j < 2; j++) {
    const x = 0.036 + j * 0.033;
    fillet(
      body,
      [
        [s * x, 1.166, -0.092],
        [s * (x + 0.017), 1.218, -0.095],
        [s * (x + 0.021), 1.261, -0.115],
      ],
      0.0017,
      0x5eb4c5,
    );
  }
}
// Keep the original joints and fit the bodice to the high waistline.
for (let k = 0; k < P.length; k += 3) {
  const y = P[k + 1];
  P[k] *= 0.887;
  P[k + 2] *= 0.895;
  P[k + 1] +=
    0.059 *
    T.MathUtils.smoothstep(y, 0.89, 1.085) *
    (1 - T.MathUtils.smoothstep(y, 1.12, 1.39));
}
// Bevelled gold frames use local tangent and normal, including the
// clasps on the sides of the belt and ankles.
function setting(b, x, y, z, w, h, yaw = 0) {
  const tiers = [
    [0.48, -0.36, 0x77502c],
    [0.87, -0.22, 0xa8713c],
    [1, 0, 0x815338],
    [1, 0.09, 0xc88841],
    [0.93, 0.17, 0xffe196],
    [0.78, 0.22, 0xffcf73],
    [0.71, 0.18, 0x79462c],
    [0.675, 0.2, 0x06496b],
    [0.54, 0.34, 0x03b5d5],
    [0.32, 0.46, 0x49edfb],
    [0, 0.48, 0xbbffff],
  ];
  patch(8, tiers.length - 1, (t, a, i) => {
    const [radius, d, c] = tiers[i],
      f = radius / (abs(cos(a)) + abs(sin(a)));
    const u = w * f * cos(a),
      v = h * f * sin(a),
      depth = w * d;
    const flash = cos(a + PI * 0.75);
    let color = mix(c, lightGold, 0.29 * max(0, flash));
    if (i >= 7)
      color = mix(c, sin(a) > 0 ? 0x003264 : 0xacffff, 0.76 * abs(sin(a)));
    if (i === 8 && flash > 0.99) color = 0xffffff;
    return [
      new V(
        x + u * cos(yaw) + depth * sin(yaw),
        y + v,
        z + u * sin(yaw) - depth * cos(yaw),
      ),
      color,
      b,
    ];
  });
}
// The waistband is fitted after the corset. Use the skirt root for both
// the stones and the metal so torso twist does not split the clasp.
const sash = [
  [1.139, 0.123, 0x663b2a],
  [1.142, 0.124, trim],
  [1.146, 0.124, lightGold],
  [1.147, 0.123, 0x103456],
  [1.162, 0.119, teal],
  [1.163, 0.121, 0x80522a],
  [1.166, 0.121, gold],
  [1.177, 0.12, 0xffd584],
  [1.18, 0.119, 0x976029],
];
patch(64, sash.length - 1, (t, a, i) => {
  const [y, r, c] = sash[i];
  return [
    new V(r * cos(a), y, 0.9 * r * sin(a)),
    mix(c, 0xfff7cf, i === 6 || i === 7 ? 0.55 * max(0, cos(a * 7)) ** 6 : 0),
    hip,
  ];
});
for (const s of [-1, 1]) {
  for (const [a, w, h] of [
    [0.46, 0.019, 0.018],
    [0.78, 0.014, 0.015],
    [1.11, 0.011, 0.016],
    [1.49, 0.016, 0.023],
    [1.83, 0.012, 0.018],
    [2.35, 0.016, 0.018],
    [2.72, 0.019, 0.018],
  ]) {
    setting(hip, s * 0.123 * sin(a), 1.15, -0.111 * cos(a), w, h, s * a);
  }
}
setting(hip, 0, 1.143, -0.11, 0.037, 0.05);
setting(hip, 0, 1.143, 0.11, 0.034, 0.047, PI);

// Align the two chevrons with the fold peaks. The gathered lining has
// its own shorter wave and a narrower radius, visible between points.
function skirt(t, a, l = 0, extra = 0) {
  const k = 1 - t,
    corner = (2 * abs(Math.asin(sin(5 * a)))) / PI;
  const lace = l === 2;
  const radius =
    0.11 +
    k ** 1.14 * (0.17 - 0.013 * l) -
    0.011 * k * cos(10 * a) +
    0.003 * k * cos(20 * a) +
    (lace ? 0.0075 : 0.002) * k * sin(a * 30) +
    extra;
  const drop = lace
    ? 0.371 + 0.013 * corner + 0.007 * sin(30 * a)
    : 0.307 + 0.018 * l + k * 0.065 * corner;
  return new V(
    radius * cos(a),
    1.164 - k * (drop + 0.008 * sin(a)),
    radius * 0.89 * sin(a),
  );
}
for (let l = 0; l < 3; l++) {
  const rows =
    l === 0
      ? [
          0, 0.004, 0.023, 0.027, 0.033, 0.067, 0.077, 0.084, 0.089, 0.107,
          0.15, 0.21, 0.27, 0.33, 0.42, 0.51, 0.6, 0.72, 0.85, 0.95, 1,
        ]
      : l === 1
        ? [0, 0.014, 0.022, 0.032, 0.09, 0.16, 0.32]
        : [0, 0.013, 0.03, 0.062, 0.14, 0.26];
  patch(l === 0 ? 200 : l === 1 ? 100 : 180, rows.length - 1, (u, a, i) => {
    const t = rows[i],
      k = 1 - t;
    const shadeFold = (1 + cos(a * 10)) * 0.5;
    let c = mix(
      mix(0x16799f, 0x6ae5f6, 1 - t * 4.5),
      silk,
      T.MathUtils.smoothstep(t, 0.105 + 0.025 * cos(a * 10), 0.53),
    );
    if (l === 1) c = new T.Color(0x10365e);
    if (l === 2) c = mix(0x9197bd, silk, 0.72 - 0.41 * sin(30 * a) - t * 1.55);
    c.multiplyScalar(
      1 - 0.09 * shadeFold - 0.16 * shadeFold ** 7 + 0.03 * cos(20 * a),
    );
    if (l < 2 && i <= 3) c = [0x8f5e36, 0xffda83, lightGold, 0x9c693c][i];
    if (!l && i >= 6 && i <= 8) c = [0xaa783f, lightGold, gold][i - 6];
    return [skirt(t, a, l), c, [hip, "hem", k]];
  });
}
// A single open lozenge grows out of each peak of the gold braid.
for (let j = 0; j < 20; j++) {
  const a = (j * PI) / 10;
  const odd = j % 2 === 1;
  for (const sign of [-1, 1]) {
    const knots = odd
      ? [
          [0.084, 0],
          [0.134, 0.043],
          [0.181, 0.084],
          [0.238, 0.043],
          [0.296, 0],
        ]
      : [
          [0.084, 0],
          [0.189, 0.05],
          [0.23, 0.085],
          [0.249, 0.046],
          [0.26, 0],
        ];
    const points = knots.map(([t, u]) =>
      skirt(t, a + sign * u, 0, 0.0026).toArray(),
    );
    const bone = (t) => [
      hip,
      "hem",
      1 -
        mapBetween(
          t,
          knots.map(([v], i) => [i / 4, v]),
        ),
    ];
    lock(
      bone,
      (t) => mix(gold, lightGold, t),
      points,
      0.00235,
      0.64,
      [cos(a), 0, sin(a)],
      () => 1,
      5,
      8,
    );
  }
}
// Overlapping blue waist tabs sit on the side folds rather than on
// the arm rig. Their edges and gilded insets follow the same hem weight.
for (const s of [-1, 1]) {
  const a = s > 0 ? -0.22 : PI + 0.22;
  for (const short of [false, true]) {
    const point = (t, u, d = 0) => {
      const v = 0.93 - (short ? 0.36 : 0.58) * t + 0.072 * abs(u) * t * t;
      const theta = a + s * u * (0.14 + 0.042 * sin(PI * t)) - s * 0.045 * t;
      const p = skirt(v, theta, 0, (short ? 0.019 : 0.01) + 0.011 * t + d);
      return [p, [hip, "hem", 1 - v]];
    };
    const rows = [
      0, 0.04, 0.12, 0.26, 0.42, 0.55, 0.66, 0.75, 0.84, 0.91, 0.93, 0.97, 1,
    ];
    patch(16, rows.length - 1, (f, theta, i) => {
      const t = rows[i],
        u = cos(theta);
      const [p, b] = point(t, u, 0.002 * sin(theta));
      const c =
        i === 12 || abs(u) > 0.995
          ? 0xa36d35
          : i >= 10 || abs(u) > 0.91
            ? lightGold
            : mix(0x103054, 0x146087, t);
      return [p, c, b];
    });
    for (const dir of [-1, 1]) {
      const design = short
        ? [
            [0.04, 0],
            [0.22, 0.29],
            [0.48, 0],
            [0.65, 0.61],
          ]
        : [
            [0.69, 0],
            [0.78, 0.24],
            [0.89, 0],
          ];
      lock(
        (t) => point(T.MathUtils.lerp(design[0][0], design.at(-1)[0], t), 0)[1],
        gold,
        design.map(([v, w]) => point(v, w * dir, 0.003)[0].toArray()),
        0.0019,
        0.8,
        [s, 0, -0.15],
        () => 1,
        5,
        9,
      );
    }
  }
}
fitRange(0, "dress");
// Share only the forward folds with the lifting thigh. Apply this after
// fitting so piping, tabs and all three layers sample the same envelope.
// Waist remains on the pelvis and the back keeps its free hem motion.
for (let i = 0; i < P.length / 3; i++) {
  const k = i * 4;
  if (J[k + 1] !== joints.indexOf("hem") || J[k] !== joints.indexOf(hip))
    continue;
  const x = P[3 * i],
    front = -P[3 * i + 2];
  const follow = 0.77 * W[k + 1] * T.MathUtils.smoothstep(front, 0.02, 0.125);
  if (follow <= 0) continue;
  const right = T.MathUtils.smoothstep(x, -0.09, 0.09);
  J[k + 2] = joints.indexOf("thigh-1");
  J[k + 3] = joints.indexOf("thigh1");
  W[k + 1] -= follow;
  W[k + 2] = follow * (1 - right);
  W[k + 3] = follow * right;
}
const headStart = P.length;
// Face coordinates come from the close-up design. In the front view
// the chin is at row 616, the two pupil centres are 56 px off centre.
// Work in bind space before fitRange applies the character proportions.
zone = 0.32;
const fx = 0.00095,
  fy = 0.0009;
const faceY = (row) => 1.501 + (616 - row) * fy;
// Front row, half-width in pixels, anterior depth (excluding the nose),
// sagittal centre. More sections at the lips preserve the profile in turns.
const face = [
  [616, 1.5, 0.109, -0.107],
  [613, 10, 0.113, -0.095],
  [605, 28, 0.115, -0.081],
  [594, 51, 0.118, -0.061],
  [584, 67, 0.122, -0.046],
  [577, 75, 0.127, -0.034],
  [573, 78, 0.1273, -0.03],
  [570, 80, 0.126, -0.028],
  [566, 83, 0.13, -0.025],
  [560, 87, 0.1314, -0.021],
  [551, 92, 0.1305, -0.017],
  [540, 97, 0.129, -0.012],
  [521, 104, 0.1275, -0.007],
  [496, 112, 0.1265, -0.002],
  [468, 118, 0.13, 0.001],
  [439, 124, 0.129, 0.004],
  [407, 128, 0.123, 0.007],
  [377, 127, 0.115, 0.009],
  [338, 111, 0.095, 0.01],
  [306, 66, 0.064, 0.01],
  [294, 2, 0.004, 0.01],
].map(([row, w, depth, z]) => [faceY(row), w * fx, depth + z, z]);
function section(y) {
  const j = Math.max(
    1,
    face.findIndex((row) => row[0] >= y),
  );
  const a = face[j - 1],
    b = face[j],
    prev = face[j - 2] || a,
    next = face[j + 1] || b;
  const h = b[0] - a[0],
    u = T.MathUtils.clamp((y - a[0]) / h, 0, 1);
  return [1, 2, 3].map((i) => {
    const da = (h * (b[i] - prev[i])) / (b[0] - prev[0]);
    const db = (h * (next[i] - a[i])) / (next[0] - a[0]);
    return (
      a[i] +
      u *
        (da +
          u *
            (3 * (b[i] - a[i]) -
              2 * da -
              db +
              u * (da + db - 2 * (b[i] - a[i]))))
    );
  });
}
const falloff = (v, scale) => Math.exp(-((v / scale) ** 2));
function frontZ(x, y) {
  const [w, d, z] = section(y);
  const dy = y - faceY(532);
  const tip = 0.015 * falloff(x, 0.011) * falloff(dy, dy > 0 ? 0.012 : 0.017);
  const bridge = 0.004 * falloff(x, 0.013) * falloff(dy - 0.009, 0.022);
  const eyeSocket =
    0.011 * falloff(abs(x) - 0.039, 0.028) * falloff(y - faceY(492), 0.043);
  // Only the central philtrum and lips have relief. Carrying the lip
  // profile all the way to the jaw would carve horizontal grooves.
  const row = 616 - (y - 1.501) / fy;
  const contour = T.MathUtils.lerp(
    0.131,
    0.115,
    T.MathUtils.smoothstep(row, 553, 600),
  );
  const mask =
    T.MathUtils.smoothstep(row, 546, 559) *
    (1 - T.MathUtils.smoothstep(row, 581, 602));
  const lip = mask * (1 - falloff(x, 0.015)) * (d - z - contour);
  return (
    z -
    d * Math.max(0, 1 - (x / w) ** 2) ** 0.475 -
    tip -
    bridge +
    eyeSocket +
    lip
  );
}
// The face, underside of the jaw and throat share rings. At the front,
// the surface doubles back under the chin. At the sides it rises smoothly
// towards the ears. Only the throat blends the chest and head joints.
const jawY = faceY(577);
const rings = [jawY];
for (let i = face.findIndex((r) => r[0] === jawY) + 1; i < face.length; i++) {
  const from = face[i - 1][0],
    to = face[i][0],
    count = Math.ceil((to - from) / 0.005);
  for (let j = 1; j <= count; j++) rings.push(from + ((to - from) * j) / count);
}
const throatSteps = 16;
const neckBase = P.length / 3;
patch(96, throatSteps + rings.length - 1, (t, a, i) => {
  const phase = a - 0.135 * sin(4 * a);
  const y = rings[max(0, i - throatSteps)],
    [w, d, z] = section(y);
  if (i < throatSteps) {
    const u = cos(phase),
      v = sin(phase),
      f = max(0, -v),
      back = max(0, v);
    // Retain the shallow V of the front design without a cusp at x=0.
    const taper = f * (Math.sqrt(u * u + 0.0016) - 0.04) * (1 - abs(u));
    const curve = new T.CatmullRomCurve3([
      new V(0.048 * u, 1.456, 0.043 * v),
      new V(0.046 * u, 1.477, 0.042 * v + 0.002),
      new V(0.045 * u, 1.491, 0.043 * v + 0.003),
      new V(0.046 * u, 1.503, 0.046 * v + 0.002),
      new V(0.049 * u, 1.514 - 0.005 * f, 0.052 * v - 0.007),
      new V(
        0.055 * u,
        1.521 - 0.015 * f + 0.012 * taper,
        0.057 * v - 0.017 - 0.009 * f,
      ),
      new V(
        0.062 * u,
        1.526 - 0.0255 * f ** 2 + 0.005 * back + 0.024 * taper,
        -0.017 - 0.09 * f ** 1.6 + 0.069 * back,
      ),
      new V(
        0.067 * u,
        1.531 - 0.017 * f ** 2 + 0.002 * back + 0.014 * taper,
        -0.025 - 0.091 * f ** 1.3 + 0.078 * back,
      ),
      new V(w * u, y, v < 0 ? frontZ(w * u, y) : z + d * v),
    ]);
    const p = curve.getPoint(i / throatSteps);
    const light = T.MathUtils.smoothstep(i, 9, 15);
    const color = mix(
      0xffeee6,
      0xe58781,
      (1 - light) * (0.2 + 0.075 * f) +
        0.15 * light * T.MathUtils.smoothstep(abs(u), 0.88, 1),
    );
    const weight = T.MathUtils.smoothstep(i, 1, 11);
    const coord =
      i < 12 || v >= 0
        ? [0.05, 0.34]
        : [
            0.063 - (p.x / fx) * 0.00036,
            0.324 + (96 - (p.y - 1.501) / fy) * 0.000074,
          ];
    return [p, color, [body, head, weight], coord];
  }
  const x = w * cos(phase),
    px = abs(x) / fx,
    row = 616 - (y - 1.501) / fy;
  const cheek = falloff(px - 69, 31) * falloff(row - 538, 18);
  const temple = T.MathUtils.smoothstep(px, 74, 119);
  const eyeShade = falloff(px - 55, 46) * falloff(row - 472, 29);
  const lowerLip = falloff(px, 12) * falloff(row - 574, 4);
  const blush = mix(0xffeee6, 0xffa8a7, 0.31 * cheek + 0.27 * lowerLip);
  const shadow =
    0.32 * temple +
    0.19 * eyeShade +
    0.24 * T.MathUtils.smoothstep(y, faceY(476), faceY(409));
  return [
    new V(x, y, sin(phase) < 0 ? frontZ(x, y) : z + d * sin(phase)),
    mix(blush, 0xe58781, shadow),
    head,
    // Encode sheet coordinates inside the opaque white atlas margin.
    // Only the anterior surface carries the runtime face paint.
    sin(phase) < 0
      ? [0.063 - (x / fx) * 0.00036, 0.324 + (row - 520) * 0.000074]
      : [0.05, 0.34],
  ];
});
// Zip the 36-sample neckline to the finer 96-sample throat without
// duplicating the seam vertices. Shared indices also share normals.
for (let j = 0, k = 0; j < 36 || k < 96;) {
  const lower = collarBase + (j % 36),
    upper = neckBase + (k % 96);
  if ((j + 1) * 96 <= (k + 1) * 36) {
    j++;
    I.push(lower, upper, collarBase + (j % 36));
  } else {
    k++;
    I.push(lower, upper, neckBase + (k % 96));
  }
}
// Shallow, tapered marks on the face. Avoid round tubes and outline
// extrusion on the nostril, lip corners and eyebrows.
function detail(color, from, to, row, thickness, steps = 20) {
  patch(6, steps, (t, a) => {
    const x = fx * (from + t * (to - from)),
      y = faceY(row(t) + cos(a) * thickness(t));
    return [
      new V(x, y, frontZ(x, y) - 0.00034 - 0.00009 * sin(a)),
      typeof color === "function" ? color(t) : color,
      head,
      // Neutral brows and lips remain visible in ordinary GLB readers.
      [y < faceY(555) || y > faceY(452) ? 0.125 : 0.118, 0.32],
    ];
  });
}
const taperLine = (t) => sin(PI * t) ** 0.6;
detail(
  (t) => mix(0xe8aea6, 0x633638, Math.pow(abs(t * 2 - 1), 3)),
  -17,
  17,
  (t) => 569 + 1.36 * sin(PI * t),
  (t) => taperLine(t) * (0.46 + 1.9 * Math.pow(2 * t - 1, 4)),
);
detail(
  0xfffdf5,
  -5,
  6,
  () => 575,
  (t) => 0.83 * taperLine(t),
);
detail(
  0xbc7569,
  -0.72,
  0.77,
  (t) => 539 - 0.3 * t,
  (t) => 1.65 * taperLine(t),
  8,
);
detail(
  0xffffff,
  -3.3,
  3.3,
  (t) => 527 + 2 * t,
  (t) => 4.1 * taperLine(t),
  12,
);
for (const s of [-1, 1]) {
  // Each eyelid conforms to the same surface as the cheek, with the
  // original eyes joint controlling closure. Texture rows share one atlas.
  const n = 32,
    m = 17,
    start = P.length / 3;
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      const px = 20 + (89 * j) / n,
        x = px * fx,
        y = faceY(450 + (77 * i) / m);
      P.push(s * x, y, frontZ(x, y) - 0.0013);
      C.push(1, 1, 1);
      J.push(joints.indexOf("eyes"), 0, 0, 0);
      W.push(1, 0, 0, 0);
      uv.push(px / 120, ((s > 0 ? 1 : 0) + i / m) / 3);
      if (!i || !j) continue;
      const k = start + i * (n + 1) + j;
      if (s > 0) I.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2);
      else I.push(k - n - 2, k - 1, k, k, k - n - 1, k - n - 2);
    }
  detail(
    0x917585,
    s * 20,
    s * 95,
    (t) => 444 + 5 * t - 11 * sin(PI * t),
    (t) => 1.8 * (1 - t ** 1.8) * Math.min(1, t * 13),
  );
  // The tragus sits behind the jaw hinge. Curve a raised helix around
  // a warm recessed concha, leaving space between the bangs and pin.
  const pinna = [
    [0.03, 0.124, 0xc67566],
    [0.34, 0.126, 0xe18e7e],
    [0.56, 0.13, 0xffb3a0],
    [0.68, 0.128, 0xe78471],
    [0.83, 0.135, 0xffc7b6],
    [0.98, 0.129, skinC],
    [1, 0.12, 0xf3ae98],
    [0.59, 0.092, skinC],
  ];
  patch(24, pinna.length - 1, (t, a, i) => {
    const [r, x, col] = pinna[i];
    const v = r * sin(a),
      u = r * cos(a) * (1 + 0.17 * v);
    return [
      new V(
        s * (x + 0.005 * v),
        1.59 + 0.029 * v,
        -0.007 + s * 0.015 * u + 0.006 * v,
      ),
      col,
      head,
    ];
  });
  const earStart = uv.length;
  lock(
    head,
    0xffd7bd,
    [
      [s * 0.129, 1.573, -0.019],
      [s * 0.13, 1.58, -0.011],
      [s * 0.128, 1.587, -0.012],
      [s * 0.13, 1.597, -0.006],
      [s * 0.13, 1.603, -0.01],
    ],
    0.0035,
    0.76,
    [s, 0, 0],
    (t) => sin(PI * t) ** 0.6,
    7,
    14,
  );
  for (let i = earStart; i < uv.length; i += 2) uv[i] = 0.118;
}
// A soft parted fringe built in overlapping irregular clumps. Smaller
// strands are drawn in the same sweep UV band as the large locks.
zone = 0.45;
const hair = (t, a) =>
  mix(
    0xfffdff,
    0x929ed2,
    0.16 +
      0.28 * cos(a) ** 2 +
      0.31 * t -
      0.26 * Math.exp(-(((t - 0.44) / 0.075) ** 2)),
  );
patch(72, 24, (t, angle) => {
  const a = -angle;
  // Round the crown under the parting and cover the temple above
  // the brow. The lower boundary rises at the centre of the forehead.
  const q = t * (1.65 + 0.49 * sin(a));
  const temple = T.MathUtils.smoothstep(-sin(a), 0.08, 0.52);
  return [
    new V(
      (0.139 + 0.011 * temple) * cos(a) * sin(q),
      1.662 +
        0.157 * cos(q) -
        0.005 * falloff(cos(a) * sin(q), 0.108) * falloff(q, 0.54),
      0.016 + (0.145 + 0.019 * temple) * sin(a) * sin(q),
    ),
    mix(
      silk,
      0x9da6da,
      0.25 +
        0.2 * t +
        0.06 * cos(a * 18) +
        0.2 * falloff(cos(a) * sin(q), 0.055),
    ),
    head,
  ];
});
const strandWeight = (t) =>
  t < 0.42
    ? [head, "mane", T.MathUtils.smoothstep(t, 0.12, 0.4)]
    : ["mane", "tips", T.MathUtils.smoothstep(t, 0.42, 1)];
for (let j = -8; j <= 8; j++) {
  const a = j * 0.178,
    x = sin(a),
    z = cos(a),
    alt = sin(j * 2.65),
    side = abs(x);
  const end = 0.957 + side * 0.055 + 0.047 * alt;
  lock(
    strandWeight,
    (t, b) =>
      mix(
        hair(t, b),
        0x869dd6,
        0.13 + 0.29 * t ** 2 + 0.11 * alt + 0.23 * falloff(t, 0.14),
      ),
    [
      [0.034 * x, 1.802, 0.011 + 0.042 * z],
      [0.136 * x, 1.706, 0.012 + 0.131 * z],
      [0.137 * x, 1.536, 0.04 + 0.121 * z],
      [0.15 * x, 1.388, 0.07 + 0.113 * z],
      [0.205 * x + 0.01 * alt, 1.247, 0.091 + 0.137 * z],
      [0.269 * x + 0.026 * alt, 1.142, 0.171 + 0.135 * z],
      [0.291 * x + 0.027 * alt, 1.057 + 0.029 * alt, 0.225 + 0.116 * z],
      [0.221 * x + 0.037 * cos(j * 3), end, 0.236 + 0.085 * z + 0.053 * alt],
    ],
    0.038,
    0.61,
    [x * 0.64, 0, z + 0.35],
    (t) => (0.45 + 0.76 * sin(t * 2.57)) * (1 - t ** 6),
    10,
    27,
  );
}
// The inner and outer borders of each forelock follow separate curves.
// One row describes the left/right edges in the frontal study, vertical
// landmark, and projection in profile. Keep the temple tips clear of the iris.
// Project the highlights across the part rather than giving every lock
// an independent horizontal stripe. The coordinate row follows the sheet.
function forelock(rows, depth = 0.007, tint = 0) {
  const edge = (col) =>
    new T.CatmullRomCurve3(
      rows.map((r) => new V(-r[col] * fx, faceY(r[2]), -r[3] * 0.001)),
      false,
      "catmullrom",
      0.46,
    );
  const left = edge(0),
    right = edge(1);
  let l, r;
  patch(depth < 0.003 ? 7 : 14, depth < 0.003 ? 17 : 29, (t, a) => {
    if (!a) {
      l = left.getPoint(t);
      r = right.getPoint(t);
    }
    const p = l.clone().lerp(r, 0.5 - 0.5 * cos(a));
    const row = 616 - (p.y - 1.501) / fy;
    const side = p.x / 0.114;
    p.z +=
      0.046 * side ** 2 - depth * sin(a) * Math.min(1, l.distanceTo(r) * 60);
    // Project the root back onto the crown ellipsoid. Both borders
    // must emerge from the scalp, including at a grazing profile angle.
    if (row < 356) {
      const dz = p.z - 0.016,
        dy = p.y - 1.662;
      const temple = T.MathUtils.smoothstep(
        -dz / Math.hypot(p.x, dz),
        0.08,
        0.52,
      );
      const rho = Math.hypot(
        p.x / (0.139 + 0.011 * temple),
        dy / 0.157,
        dz / (0.145 + 0.019 * temple),
      );
      const place =
        0.972 + 0.068 * T.MathUtils.smoothstep(row, 264, 319) + 0.014 * sin(a);
      const scale = T.MathUtils.lerp(
        place / rho,
        1,
        T.MathUtils.smoothstep(row, 298, 356),
      );
      p.set(p.x * scale, 1.662 + dy * scale, 0.016 + dz * scale);
    }
    // A root shadow, a soft midtone and cooler edges group the fine tips.
    const c = cos(a);
    const shadow =
      0.27 +
      0.19 * c * c +
      0.17 * falloff(row - 292, 23) +
      0.26 * T.MathUtils.smoothstep(row, 401, 487) +
      tint;
    return [
      p,
      mix(0xfffeff, 0x969dd5, shadow),
      head,
      [0.059 + 0.042 * c, 0.501 + (0.018 * (row + 23 * side ** 2 - 260)) / 300],
    ];
  });
}
// A tapered S curve on the centre lock and two offset, thinner tips.
forelock(
  [
    [-7, 8, 284, 68],
    [-19, 25, 328, 132],
    [-27, 27, 384, 155],
    [-18, 19, 440, 160],
    [-14, 4, 475, 153],
    [-21, -21, 489, 138],
  ],
  0.007,
);
forelock(
  [
    [1, 8, 303, 99],
    [13, 34, 352, 141],
    [22, 39, 406, 156],
    [17, 32, 451, 157],
    [7, 21, 474, 151],
    [-6, -6, 486, 138],
  ],
  0.004,
  0.035,
);
forelock(
  [
    [-6, 1, 302, 101],
    [-32, -17, 342, 138],
    [-42, -25, 407, 155],
    [-35, -25, 450, 156],
    [-23, -23, 481, 143],
  ],
  0.004,
  0.035,
);
forelock(
  [
    [-4, 0, 317, 125],
    [-21, -13, 372, 155],
    [-19, -12, 442, 167],
    [-17, -12, 469, 161],
    [-23, -23, 486, 147],
  ],
  0.0016,
  -0.055,
);
for (const s of [-1, 1]) {
  const tuft = (rows, depth, tint = 0) =>
    forelock(
      rows.map(([l, r, y, d]) => (s < 0 ? [-r, -l, y, d] : [l, r, y, d])),
      depth,
      tint,
    );
  // Lift the roots up from the part and sweep the heavier fan towards
  // the ear. Split the ends without cutting a V into the brow line.
  tuft(
    [
      [0, 4, 288, 89],
      [9, 52, 290, 101],
      [25, 85, 336, 137],
      [43, 100, 393, 151],
      [71, 111, 439, 137],
      [91, 109, 465, 114],
      [105, 105, 481, 98],
    ],
    0.007,
  );
  tuft(
    [
      [5, 16, 308, 106],
      [20, 48, 347, 142],
      [36, 59, 403, 155],
      [48, 56, 439, 152],
      [65, 65, 463 + (s > 0 ? 4 : -2), 141],
    ],
    0.0038,
    0.01,
  );
  tuft(
    [
      [12, 19, 321, 121],
      [35, 43, 371, 160],
      [49, 55, 419, 158],
      [69, 72, 448, 152],
      [90, 90, 475, 132],
    ],
    0.0018,
    -0.06,
  );
  tuft(
    [
      [8, 35, 278, 53],
      [43, 93, 313, 114],
      [77, 123, 384, 151],
      [98, 136, 444, 117],
      [109, 131, 490, 96],
      [97, 117, 521, 96],
      [72, 72, 544, 97],
    ],
    0.008,
  );
  tuft(
    [
      [18, 46, 285, 64],
      [74, 114, 359, 131],
      [112, 138, 451, 106],
      [118, 132, 497, 95],
      [97, 97, 536, 100],
    ],
    0.004,
    0.045,
  );
  tuft(
    [
      [81, 86, 369, 150],
      [99, 104, 433, 140],
      [110, 116, 490, 107],
      [100, 105, 520, 106],
      [84, 84, 534, 104],
    ],
    0.0015,
    -0.09,
  );
  // The hairline folds into a shallow M at the part. The short outer
  // ribbons sit just above the crown rather than converging into a pole.
  tuft(
    [
      [0, 1, 267, -7],
      [4, 45, 269, 15],
      [31, 78, 280, 34],
      [81, 109, 305, 72],
      [129, 129, 362, 82],
    ],
    0.005,
    0.075,
  );
  tuft(
    [
      [0, 2, 294, 94],
      [18, 39, 284, 103],
      [48, 70, 301, 124],
      [77, 88, 343, 143],
      [90, 90, 390, 154],
    ],
    0.003,
    -0.045,
  );
  // Layer the cheek locks. Their ends carry only a fraction of the
  // existing mane sway; roots and the short fringe stay fixed to the head.
  const sideLock = (curve, r, flat, shadeBias, lag, steps = 21) => {
    lock(
      (t) => [head, "mane", lag * T.MathUtils.smoothstep(t, 0.37, 1)],
      (t, b) => mix(hair(t, b), 0x8791cc, shadeBias + 0.07 * cos(3 * b)),
      curve.map(([x, y, z]) => [s * x, y, z]),
      r,
      flat,
      [s * 0.51, 0, 1],
      (t) => (0.48 + 0.67 * sin(t * 2.74)) * (1 - t ** 3.3),
      r > 0.012 ? 12 : 7,
      steps,
    );
  };
  sideLock(
    [
      [0.059, 1.795, -0.035],
      [0.111, 1.708, -0.075],
      [0.12, 1.618, -0.046],
      [0.119, 1.533, -0.058],
      [0.11, 1.473, -0.101],
      [0.083, 1.434, -0.126],
    ],
    0.019,
    0.51,
    0.03,
    0.045,
  );
  sideLock(
    [
      [0.082, 1.753, -0.022],
      [0.126, 1.68, -0.038],
      [0.131, 1.594, -0.034],
      [0.136, 1.486, -0.046],
      [0.117, 1.409, -0.105],
      [0.078, 1.384, -0.129],
      [0.044, 1.386, -0.124],
    ],
    0.022,
    0.49,
    0.05,
    0.095,
  );
  sideLock(
    [
      [0.107, 1.707, -0.022],
      [0.14, 1.612, -0.026],
      [0.151, 1.5, -0.03],
      [0.155, 1.427, -0.067],
      [0.133, 1.357, -0.084],
      [0.096, 1.299, -0.126],
    ],
    0.016,
    0.53,
    0.135,
    0.15,
  );
  sideLock(
    [
      [0.114, 1.684, -0.059],
      [0.116, 1.595, -0.054],
      [0.11, 1.514, -0.076],
      [0.094, 1.458, -0.112],
      [0.069, 1.427, -0.115],
    ],
    0.003,
    0.48,
    0.07,
    0.055,
  );
  sideLock(
    [
      [0.137, 1.601, -0.018],
      [0.152, 1.501, -0.045],
      [0.146, 1.419, -0.083],
      [0.118, 1.364, -0.119],
      [0.085, 1.346, -0.117],
    ],
    0.006,
    0.56,
    0.07,
    0.11,
  );
  sideLock(
    [
      [0.142, 1.588, -0.02],
      [0.16, 1.494, -0.029],
      [0.168, 1.402, -0.062],
      [0.144, 1.322, -0.089],
      [0.142, 1.283, -0.08],
    ],
    0.0026,
    0.6,
    0.18,
    0.18,
  );
  // Short locks behind the lobe frame the jaw and cover the nape.
  lock(
    head,
    (t, b) => mix(hair(t, b), 0x8381b1, 0.43),
    [
      [s * 0.131, 1.693, -0.043],
      [s * 0.131, 1.645, -0.017],
      [s * 0.112, 1.621, 0.024],
      [s * 0.105, 1.579, 0.032],
      [s * 0.081, 1.512, 0.036],
      [s * 0.068, 1.474, 0.025],
    ],
    0.021,
    0.42,
    [s, 0, 0],
    (t) => (0.35 + sin(PI * t)) * (1 - t ** 4),
    12,
    25,
  );
  for (let j = 0; j < 5; j++) {
    const d = j * 0.015;
    lock(
      strandWeight,
      hair,
      [
        [s * 0.126, 1.644, 0.04],
        [s * (0.146 + d * 0.47), 1.422, 0.082 + d],
        [s * (0.231 + d), 1.264, 0.148 + d],
        [s * (0.299 + d * 0.88), 1.159 + 0.012 * j, 0.221 + d],
        [s * (0.311 + d * 0.67), 1.069 + 0.016 * j, 0.274 + d],
        [s * (0.259 + d * 0.62), 0.991 + 0.012 * j, 0.27 + d],
      ],
      j === 1 || j === 3 ? 0.012 : 0.004,
      0.52,
      [s * 0.48, 0, 1],
      (t) => sin(PI * t) ** 0.62,
      7,
      19,
    );
  }
  // Three interlocking strands tuck under the bow. Their alternating depth
  // produces a V braid in back view instead of a string of beads.
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40,
        a = t * PI * 0.5,
        f = t * PI * 3.9 + (k * 2 * PI) / 3;
      const r = 0.011 * sin(f * 2);
      pts.push([
        s * (0.149 + r) * cos(a),
        1.684 - 0.168 * t + 0.021 * sin(f),
        0.019 + (0.178 + r) * sin(a),
      ]);
    }
    lock(
      head,
      (t, a) => mix(silk, 0x8191cb, 0.21 + 0.35 * cos(a) ** 2),
      pts,
      0.014,
      0.92,
      [0, 0, 1],
      (t) => 1 - 0.14 * t,
      10,
      56,
    );
  }
}
// Paired ivory crescents with fluted enamel, gold bases and branches.
zone = 0.22;
for (const s of [-1, 1]) {
  const horn = [
    [s * 0.102, 1.686, -0.008],
    [s * 0.155, 1.733, 0.021],
    [s * 0.196, 1.771, 0.073],
    [s * 0.201, 1.83, 0.111],
    [s * 0.171, 1.895, 0.099],
    [s * 0.107, 1.942, 0.047],
  ];
  const curve = new T.CatmullRomCurve3(horn.map((p) => new V(...p)));
  const size = (t) => 0.054 * (1 - t) ** 0.72 * (1 + 0.26 * sin(PI * t * 1.22));
  function shell(t, a) {
    const p = curve.getPoint(t),
      n = curve
        .getTangent(t)
        .cross(new V(0, 0, s))
        .normalize();
    const r =
      size(t) *
      (1 + 0.031 * cos(8 * a + 6 * t) + 0.022 * cos(54 * t + 2 * cos(a)));
    p.addScaledVector(n, r * cos(a));
    p.z += 0.92 * r * sin(a);
    return p;
  }
  patch(30, 38, (t, a) => {
    const shadow =
      0.29 +
      0.14 * cos(3 * a + t) +
      0.13 * cos(a * 2 + 5 * t) +
      0.07 * cos(54 * t + 2 * cos(a));
    const ivory = mix(0xfffdfd, 0x9797c0, shadow);
    return [
      shell(t, a),
      t > 0.912 || t < 0.091
        ? mix(trim, lightGold, 0.35 + 0.3 * sin(5 * a))
        : ivory,
      head,
    ];
  });
  for (const flank of [-1, 1]) {
    const line = [];
    for (let i = 0; i <= 18; i++) {
      const u = i / 18,
        p = shell(0.048 + 0.91 * u, flank * (1.62 + 0.67 * sin(u * PI * 1.76)));
      line.push(p.toArray());
    }
    lock(head, trim, line, 0.0026, 0.89, [0, 0, 1], (t) => 1 - t ** 0.8, 6, 24);
  }
  const spur = [
    [s * 0.135, 1.701, 0.004],
    [s * 0.19, 1.71, 0.041],
    [s * 0.247, 1.725, 0.117],
    [s * 0.274, 1.75, 0.15],
  ];
  lock(
    head,
    (t, a) => mix(0xac6e32, lightGold, 0.57 + 0.37 * cos(a * 2)),
    spur,
    0.025,
    0.86,
    [0, 0, 1],
    (t) => (1 + 0.19 * sin(t * 7)) * (1 - t ** 1.45),
  );
  lock(
    head,
    trim,
    [
      [s * 0.181, 1.732, 0.041],
      [s * 0.235, 1.751, 0.084],
      [s * 0.261, 1.812, 0.109],
    ],
    0.014,
    0.88,
    [0, 0, 1],
    (t) => 1 - t ** 1.25,
  );
  // Delicate inlaid leaves wrap the root, with gold at the inner seam.
  for (let j = 0; j < 3; j++) {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      const point = shell(
        0.018 + j * 0.035 + t * (0.25 - 0.052 * j),
        -2.41 + 0.23 * j - 0.29 * sin(t * PI),
      );
      point.z -= 0.0016;
      return point.toArray();
    });
    lock(
      head,
      (t, a) => (abs(cos(a)) > 0.64 ? trim : lightGold),
      pts,
      0.004,
      0.52,
      [0, 0, 1],
      (t) => sin(t * PI) ** 0.7,
      7,
      10,
    );
  }
  const settingStart = P.length;
  // Faceted ear ornaments: paired leaf settings and suspended crystal.
  for (let j = 0; j < 5; j++) {
    const a = (j - 2) * 0.64,
      dx = cos(a),
      dy = sin(a);
    const r = [0.106, 0.093, 0.075, 0.097, 0.079][j];
    const pts = [
      [s * 0.138, 1.615, -0.019],
      [s * (0.148 + dx * 0.035), 1.618 + 0.038 * dy, 0.005],
      [s * (0.143 + r * dx), 1.619 + r * dy, 0.063 + 0.018 * sin(j * 3)],
    ];
    lock(
      head,
      (t, a) =>
        abs(cos(a)) > 0.84
          ? gold
          : mix(0x064067, 0x1bb6c8, 0.25 + 0.23 * cos(a * 3) + 0.44 * t),
      pts,
      0.017,
      0.42,
      [0.55 * s, 0, -1],
      (t) => sin(PI * t) ** 0.78,
      14,
      12,
    );
    fillet(
      head,
      pts.map(([x, y, z], i) => [
        x + 0.003 * s,
        y,
        z - (i === 1 ? 0.009 : 0.002),
      ]),
      0.0014,
      lightGold,
    );
  }
  jewel(head, s * 0.155, 1.617, -0.027, 0.018, 0.032, -1, s * 0.16);
  jewel(head, s * 0.177, 1.646, -0.008, 0.016, 0.041, -1, -s * 0.27);
  fillet(
    head,
    [
      [s * 0.156, 1.605, -0.03],
      [s * 0.172, 1.562, -0.006],
      [s * 0.19, 1.526, -0.004],
    ],
    0.002,
  );
  jewel(head, s * 0.177, 1.556, -0.009, 0.008, 0.011, -1, s * 0.41);
  jewel(head, s * 0.201, 1.506, -0.004, 0.01, 0.035, -1, s * 0.29);
  // Wrap the setting round the temple rather than presenting its
  // edge to the profile camera. Hold the frontal pin positions.
  for (let i = settingStart; i < P.length; i += 3) {
    const u = s * P[i] - 0.155;
    P[i + 2] = 0.012 + 0.51 * u + 0.6 * (P[i + 2] + 0.027);
  }
}
// Double bow with knotted inlays, tapering into two brocade ties.
for (const s of [-1, 1]) {
  for (let j = 0; j < 2; j++) {
    lock(
      head,
      (t, a) =>
        abs(cos(a)) > 0.89
          ? gold
          : mix(0x073653, 0x1b91a2, 0.44 + 0.39 * cos(a * 3)),
      [
        [0, 1.501, 0.202],
        [s * 0.049, 1.509 - 0.033 * j, 0.219],
        [s * 0.091, 1.525 - 0.057 * j, 0.192],
      ],
      0.027,
      0.52,
      [0, 0, 1],
      (t) => 0.32 + 0.78 * sin(PI * t * 0.68),
      14,
      10,
    );
    fillet(
      head,
      [
        [0, 1.507, 0.222],
        [s * 0.057, 1.509 - 0.036 * j, 0.233],
        [s * 0.087, 1.518 - 0.057 * j, 0.206],
      ],
      0.0017,
    );
  }
  const b = (t) => ["mane", "tips", T.MathUtils.smoothstep(t, 0.28, 1)];
  const line = [
    [0, 1.506, 0.219],
    [s * 0.036, 1.408, 0.232],
    [s * 0.048, 1.297, 0.258],
    [s * 0.079, 1.186, 0.311],
    [s * 0.119, 1.067, 0.366],
  ];
  lock(
    b,
    (t, a) => (abs(cos(a)) > 0.89 ? gold : mix(0x093750, 0x38b3cb, t)),
    line,
    0.032,
    0.26,
    [0, 0, 1],
    (t) => (t < 0.82 ? 0.81 + 0.19 * t : (1 - t) * 5.45),
    16,
    18,
  );
  for (const sign of [-1, 1]) {
    fillet(
      b,
      line.map(([x, y, z], i) => [
        x + sign * 0.013 * sin((i * PI) / 4),
        y,
        z + 0.009,
      ]),
      0.0019,
      lightGold,
    );
    fillet(
      ["mane", "tips", 0.75],
      [
        [s * 0.065, 1.235, 0.3],
        [s * (0.079 + 0.017 * sign), 1.186, 0.324],
        [s * 0.095, 1.137, 0.347],
      ],
      0.0022,
    );
  }
}
jewel(head, 0, 1.505, 0.236, 0.022, 0.042, 1);

fitRange(headStart, "head");
zone = 0.22;
for (const s of [-1, 1]) {
  const arm = "arm" + s,
    fore = "fore" + s,
    hand = "hand" + s,
    shoe = "foot" + s,
    leg = "thigh" + s,
    knee = "calf" + s,
    X = 0.066 * s;
  const legStart = P.length;
  // Boots with separate heel and toe, diamond collar and ankle clasp.
  loft(
    [
      [0.001, 0.028, 0.027, ink, shoe, X, 0.034],
      [0.006, 0.028, 0.027, ink, shoe, X, 0.034],
      [0.007, 0.028, 0.028, boot, shoe, X, 0.034],
      [0.024, 0.029, 0.03, boot, shoe, X, 0.03],
      [0.066, 0.034, 0.034, boot, shoe, X, 0.027],
      [0.088, 0.04, 0.041, boot, shoe, X, 0.019],
    ],
    undefined,
    18,
  );
  const bootRows = [
    [0.001, 0.05, 0.071, ink, shoe, X, -0.104],
    [0.005, 0.056, 0.078, 0x303653, shoe, X, -0.104],
    [0.017, 0.056, 0.078, 0x333955, shoe, X, -0.104],
    [0.019, 0.056, 0.078, 0x191c35, shoe, X, -0.104],
    [0.022, 0.055, 0.077, boot, shoe, X, -0.104],
    [0.034, 0.056, 0.078, boot, shoe, X, -0.102],
    [0.047, 0.055, 0.079, boot, shoe, X, -0.099],
    [0.053, 0.054, 0.081, boot, shoe, X, -0.094],
    [0.059, 0.053, 0.089, boot, shoe, X, -0.079],
    [0.068, 0.051, 0.101, boot, shoe, X, -0.049],
    [0.079, 0.049, 0.094, boot, shoe, X, -0.034],
    [0.092, 0.047, 0.078, boot, shoe, X, -0.016],
    [0.105, 0.045, 0.064, boot, shoe, X, -0.006],
    [0.117, 0.043, 0.054, boot, shoe, X, -0.002],
    [0.129, 0.042, 0.048, boot, shoe, X],
    [0.136, 0.042, 0.047, boot, shoe, X],
    [0.146, 0.043, 0.047, boot, shoe, X],
    [0.157, 0.044, 0.047, boot, knee, X],
    [0.17, 0.045, 0.049, boot, knee, X],
    [0.196, 0.047, 0.052, boot, knee, X],
    [0.272, 0.052, 0.055, boot, knee, X, 0.002],
    [0.331, 0.058, 0.063, boot, knee, X, 0.005],
    [0.378, 0.061, 0.06, boot, knee, X, -0.003],
    [0.423, 0.059, 0.062, boot, knee, X, -0.017],
    [0.442, 0.055, 0.056, boot, knee, X, -0.021],
    [0.443, 0.055, 0.056, skinC, knee, X, -0.022],
    [0.471, 0.057, 0.06, skinC, knee, X, -0.023],
    [0.475, 0.056, 0.059, skinC, knee, X, -0.024],
    [0.479, 0.0545, 0.0575, skinC, knee, X, -0.025],
    [0.482, 0.053, 0.056, skinC, leg, X, -0.026],
    [0.487, 0.05, 0.051, skinC, leg, X, -0.028],
    [0.491, 0.049, 0.05, skinC, leg, X, -0.03],
    [0.495, 0.048, 0.0505, skinC, leg, X, -0.032],
    [0.499, 0.048, 0.051, skinC, leg, X, -0.034],
    [0.505, 0.048, 0.053, skinC, leg, X, -0.035],
    [0.511, 0.049, 0.0535, skinC, leg, X, -0.035],
    [0.518, 0.05, 0.054, skinC, leg, X, -0.035],
    [0.528, 0.051, 0.0545, skinC, leg, X, -0.033],
    [0.543, 0.052, 0.055, skinC, leg, X, -0.031],
    [0.559, 0.0535, 0.0575, skinC, leg, X, -0.028],
    [0.574, 0.055, 0.06, skinC, leg, X, -0.024],
    [0.621, 0.059, 0.065, skinC, leg, X, -0.017],
    [0.641, 0.06, 0.066, skinC, leg, X, -0.014],
    [0.677, 0.062, 0.067, skinC, leg, X, -0.012],
    [0.681, 0.0624, 0.0673, skinC, leg, X, -0.012],
    [0.685, 0.0628, 0.068, skinC, leg, X, -0.011],
    [0.699, 0.064, 0.07, skinC, leg, X, -0.009],
    [0.714, 0.066, 0.073, skinC, leg, X, -0.006],
    [0.75, 0.068, 0.077, skinC, leg, X, -0.003],
    [0.8, 0.076, 0.083, skinC, leg, X],
    [0.827, 0.074, 0.079, boot, leg, X],
    [0.89, 0.063, 0.073, navy, [leg, hip, 0.47], X * 0.94],
    [0.963, 0.056, 0.071, navy, hip, X * 0.73],
  ];
  const bootStart = J.length;
  loft(
    bootRows,
    (p, a, t, c, b) => {
      // Compute weights in fitted metres, not in the compressed row
      // coordinates of the drawing. Keep the clasp rigid on the shin.
      const height = mapBetween(p.y, legs);
      if (c !== skinC) {
        if (p.y >= 0.105 && p.y < 0.17)
          b = [shoe, knee, T.MathUtils.smoothstep(height, 0.105, 0.213)];
        const sheen = Math.exp(-(((cos(a) - s * 0.29) / 0.21) ** 2));
        return [
          p,
          c === boot
            ? mix(
                boot,
                0x657ba2,
                0.026 + 0.1 * sheen + 0.075 * max(0, -sin(a)) ** 4,
              )
            : c,
          b,
        ];
      }
      const y = p.y;
      // Soft patella, two tapered recesses beside the kneecap, and
      // warm occlusion just under the pointed hem in the reference.
      const front = max(0, -sin(a)),
        side = abs(cos(a));
      const h = height - origins[knee].y;
      // Give the back of the knee a longer transition than the kneecap.
      // The inside of a flexed leg compresses most at the centre.
      // Scale the blend width by the distance from the hinge. Otherwise
      // the back of the widening thigh overtakes the previous ring.
      const radius = max(0.078, 0.042 + 1.94 * (p.z * 0.914 - origins[knee].z));
      const along = T.MathUtils.clamp(h / radius, -1, 1);
      b = [knee, leg, 0.5 + 0.5 * along];
      const cavity = (side - 0.51 - 3.25 * h) / 0.116;
      const recess = Math.exp(-(cavity * cavity + (h / 0.027) ** 2)) * front;
      const warmth =
        0.043 * Math.exp(-((h / 0.041) ** 2)) +
        0.046 * side ** 3 +
        0.42 * recess +
        0.22 *
          max(0, sin(a)) *
          Math.exp(-(((side - 0.43) / 0.105) ** 2 + (h / 0.026) ** 2));
      // Carry the hem silhouette on a closely spaced ring, never over
      // the long quad to the patella. Keep the patella highlight intact.
      if (y >= 0.677 && y <= 0.685)
        p.y +=
          0.025 * ((abs(Math.asin(sin(2 * a + 0.46 * s))) * 2) / PI - 0.54);
      const under = T.MathUtils.smoothstep(y, 0.677, 0.685);
      p.z += 0.00024 * recess;
      const color = mix(0xffeae3, 0xd67168, warmth * (1 - 0.37 * front ** 14));
      return [p, mix(color, 0xbf7583, under * 0.51), b, [0.05, 0.32]];
    },
    44,
  );
  // Replace equal parts of each side of the blend. The smooth envelope
  // goes to zero before the boot and does not affect the stationary leg.
  const calfIndex = joints.indexOf(knee);
  const flexIndex = joints.indexOf("flex" + s);
  for (let k = bootStart; k < J.length; k += 4) {
    if (J[k] !== calfIndex || J[k + 1] !== joints.indexOf(leg)) continue;
    const amount = 0.64 * (4 * W[k] * W[k + 1]) ** 1.3;
    if (!amount) continue;
    J[k + 2] = flexIndex;
    W[k] -= amount / 2;
    W[k + 1] -= amount / 2;
    W[k + 2] = amount;
    if (min(W[k], W[k + 1]) < 0) throw Error("Negative knee influence");
  }
  // A scalloped cuff, with matching blue leather and turned gold edges,
  // follows the centre of the shin. Avoid straight bands across the clasp.
  const cuff = [
    [0.389, 0.065, 0x794626],
    [0.391, 0.067, gold],
    [0.398, 0.067, lightGold],
    [0.4, 0.066, 0x82522e],
    [0.402, 0.065, 0x10365e],
    [0.426, 0.066, 0x125281],
    [0.451, 0.067, 0x1e6f96],
    [0.453, 0.068, 0x81502f],
    [0.455, 0.069, gold],
    [0.462, 0.069, lightGold],
    [0.464, 0.068, 0x9f6a36],
    [0.464, 0.056, trim],
  ];
  patch(48, cuff.length - 1, (t, a, i) => {
    const [y, r, c] = cuff[i],
      front = max(0, -sin(a));
    const gather = front ** 13;
    const d =
      y +
      0.004 * sin(a) +
      (0.427 - y) * 0.52 * gather -
      0.004 * abs(cos(a)) ** 3;
    const shine = max(0, cos(a + 1.04)) ** 22;
    return [
      new V(X + r * cos(a), d, -0.015 + (r + 0.0055) * sin(a)),
      mix(c, i > 3 && i < 7 ? 0x5a9fc5 : 0xffefb6, shine * 0.45),
      knee,
    ];
  });
  setting(knee, X, 0.42, -0.085, 0.029, 0.045);
  for (const dir of [-1, 1])
    setting(knee, X + dir * 0.025, 0.42, -0.082, 0.006, 0.007, 0.31 * dir);
  // Faceted metal collar. The side stones are larger than the centre studs.
  const ankle = knee;
  loft(
    [
      [0.152, 0.048, 0.053, 0x835234, ankle, X],
      [0.154, 0.05, 0.055, gold, ankle, X],
      [0.157, 0.05, 0.055, lightGold, ankle, X],
      [0.18, 0.05, 0.055, 0xe4a058, ankle, X],
      [0.183, 0.05, 0.055, lightGold, ankle, X],
      [0.185, 0.048, 0.053, 0x976439, ankle, X],
    ],
    (p, a, t, c, b) => [
      p,
      mix(c, 0xffedb7, 0.86 * max(0, cos(3 * a - 1.15)) ** 3),
      b,
    ],
    24,
  );
  for (const d of [-1, 1]) {
    setting(ankle, X, 0.169, d * 0.055, 0.006, 0.006, d === 1 ? PI : 0);
    setting(ankle, X + d * 0.048, 0.169, 0, 0.019, 0.021, d * PI * 0.5);
  }
  // Match the gold piping to the cross-section of the toe box. Both
  // ends follow the leather down into the welt, even in side view.
  const toe = (theta, y) => {
    const i = bootRows.findIndex((row) => row[0] >= y),
      a = bootRows[i - 1],
      b = bootRows[i];
    const lerp = (k) =>
      T.MathUtils.lerp(a[k], b[k], (y - a[0]) / (b[0] - a[0]));
    return [
      X + (lerp(1) + 0.001) * sin(theta),
      y,
      lerp(6) - (lerp(2) + 0.001) * cos(theta),
    ];
  };
  for (const side of [-1, 1]) {
    const rim = Array.from({ length: 10 }, (_, j) =>
      toe(side * j * 0.159, 0.066 - 0.04 * (j / 9) ** 0.88),
    );
    fillet(shoe, rim, 0.0033, gold);
    fillet(
      shoe,
      Array.from({ length: 10 }, (_, j) => toe(side * j * 0.217, 0.013)),
      0.0017,
      0x5d5473,
    );
    fillet(
      shoe,
      [
        [X + side * 0.055, 0.04, -0.124],
        [X + side * 0.055, 0.033, -0.119],
        [X + side * 0.054, 0.021, -0.115],
      ],
      0.0037,
      gold,
    );
    fillet(
      shoe,
      [
        toe(side * 0.43, 0.057),
        toe(side * 0.61, 0.06),
        toe(side * 0.88, 0.042),
      ],
      0.0025,
      lightGold,
    );
  }
  // Leaf-shaped toe guards turn into the side of the welt.
  for (const dir of [-1, 1]) {
    const edge = [
      [0.73, 0.048],
      [1.01, 0.05],
      [1.24, 0.057],
      [1.18, 0.042],
      [1.4, 0.023],
    ];
    fillet(
      shoe,
      edge.map(([theta, y]) => toe(theta * dir, y)),
      0.004,
      gold,
    );
    fillet(
      shoe,
      [
        [0.95, 0.045],
        [1.09, 0.032],
        [1.17, 0.021],
      ].map(([theta, y]) => toe(theta * dir, y)),
      0.0031,
      lightGold,
    );
  }
  for (let k = legStart; k < P.length; k += 3) {
    const y = P[k + 1],
      u = T.MathUtils.smoothstep(y, 0.518, 0.752);
    P[k] = s * legAxis(y) + (P[k] - X) * (0.96 + 0.065 * u);
    P[k + 2] *= 0.914;
  }
  fitRange(legStart, "leg", s);
  const sleeveStart = P.length;
  // Upper-arm bands, exposed shoulder, articulated balloon sleeve, two cuffs.
  loft(
    [
      [0.854, 0.022, 0.025, glove, hand, s * 0.314, -0.035],
      [0.865, 0.032, 0.032, glove, [hand, fore, 0.6], s * 0.314, -0.033],
      [0.89, 0.038, 0.038, glove, fore, s * 0.314, -0.03],
      [0.917, 0.045, 0.043, silk, fore, s * 0.31, -0.025],
      [0.948, 0.076, 0.071, 0xa0c5de, fore, s * 0.308, -0.016],
      [0.987, 0.084, 0.076, silk, fore, s * 0.306, -0.009],
      [1.045, 0.064, 0.061, silk, fore, s * 0.297, 0.007],
      [1.081, 0.047, 0.05, shade, [fore, arm, 0.36], s * 0.287, 0.016],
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
      [1.403, 0.008, 0.009, skinC, body, s * 0.15],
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
    [fore, 0.901, 0.312, -0.028, 0.05, 0.025],
  ]) {
    band(b, s * x, y, z, r, size, r, b === fore ? trim : deep);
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
  // Gold gussets, raised drop ornaments and pearl seams.
  for (let j = 0; j < 7; j++) {
    const a = (j * 2 * PI) / 7;
    const at = (x, y, z, r) => [s * x + r * cos(a), y, z + r * sin(a)];
    fillet(
      arm,
      [
        at(0.224, 1.27, 0.002, 0.052),
        at(0.248, 1.208, 0.007, 0.056),
        at(0.277, 1.143, 0.011, 0.072),
        at(0.284, 1.107, 0.016, 0.06),
      ],
      0.0016,
      0xf4d9a2,
    );
    fillet(
      fore,
      [
        at(0.287, 1.074, 0.016, 0.056),
        at(0.296, 1.019, 0.005, 0.076),
        at(0.306, 0.988, -0.009, 0.088),
        at(0.309, 0.946, -0.016, 0.077),
        at(0.312, 0.918, -0.025, 0.049),
      ],
      0.0017,
      0xe7c18d,
    );
  }
  jewel(arm, s * 0.23, 1.28, -0.052, 0.014, 0.025);
  fillet(
    arm,
    [
      [s * 0.218, 1.284, -0.058],
      [s * 0.243, 1.251, -0.044],
      [s * 0.252, 1.22, -0.049],
    ],
    0.002,
  );
  jewel(fore, s * 0.318, 0.901, -0.081, 0.014, 0.019);
  for (const side of [-1, 1]) {
    fillet(
      fore,
      [
        [s * 0.314, 0.925, -0.079],
        [s * (0.308 + side * 0.032), 0.949, -0.084],
        [s * (0.306 + side * 0.053), 0.966, -0.071],
      ],
      0.003,
      deep,
    );
  }
  for (let k = sleeveStart; k < P.length; k += 3) {
    const t = T.MathUtils.smoothstep(P[k + 1], 0.872, 1.399);
    const x = 0.318 - 0.132 * t;
    P[k] = s * (x - 0.032 * t) + (0.85 + 0.1 * (1 - t)) * (P[k] - s * x);
    P[k + 2] *= 0.896;
  }
  fitRange(sleeveStart, "arm", s);
  const handStart = P.length;
  // Thin wrist, broad metacarpals and an arched row of finger roots.
  // Blend into the palm gradually to keep the cuff and glove continuous.
  const { palm, digits } = hands.get(s);
  const palmSkin = (t) => [hand, palm, T.MathUtils.smoothstep(t, 0.09, 0.86)];
  const palmRows = [
    [0.775, 0.008, 0.029, 0.32, -0.051],
    [0.781, 0.012, 0.035, 0.32, -0.05],
    [0.791, 0.014, 0.036, 0.319, -0.049],
    [0.807, 0.016, 0.0345, 0.317, -0.046],
    [0.819, 0.017, 0.031, 0.316, -0.042],
    [0.832, 0.018, 0.027, 0.315, -0.04],
    [0.847, 0.019, 0.024, 0.314, -0.036],
    [0.865, 0.024, 0.026, 0.314, -0.033],
    [0.88, 0.028, 0.029, 0.314, -0.032],
  ];
  loft(
    palmRows.map(([y, w, d, x, z]) => [
      y,
      w,
      d,
      glove,
      palmSkin((0.85 - y) / 0.07),
      s * x,
      z,
    ]),
    (p, a, t, c, b) => {
      const u = sin(a),
        round = T.MathUtils.smoothstep(0.803 - p.y, 0.003, 0.027);
      p.y += round * (0.0045 * u + 0.004 * u * u);
      return [p, mix(0x112037, 0x283955, 0.49 + 0.37 * cos(a * 2)), b];
    },
    28,
  );
  for (const [i, { names, path, thumb }] of digits.entries()) {
    const parent = thumb ? hand : palm;
    if (thumb) {
      bead(
        [hand, names[0], 0.65],
        glove,
        s * 0.309,
        0.822,
        -0.06,
        0.012,
        0.017,
        0.014,
      );
    }
    const curve = new T.CatmullRomCurve3(path, false, "catmullrom", 0.22);
    const width = [0.00835, 0.00865, 0.00815, 0.0072, 0.0102][i];
    // Cross-sections are perpendicular to the shaft. Closely-spaced
    // rings on either side of both knuckles retain volume under flexion.
    const rows = [
      0, 0.13, 0.28, 0.42, 0.51, 0.56, 0.581, 0.601, 0.66, 0.82, 0.925, 1, 1.08,
      1.22, 1.45, 1.78, 1.93, 2, 2.08, 2.18, 2.36, 2.61, 2.75, 2.87, 2.95, 3,
    ];
    function digitSkin(u) {
      if (u < 0.34)
        return [parent, names[0], T.MathUtils.smoothstep(u, -0.11, 0.33)];
      const k = u < 1.5 ? 0 : 1;
      return [
        names[k],
        names[k + 1],
        T.MathUtils.smoothstep(u, k + 0.79, k + 1.21),
      ];
    }
    const ring = (u, a, extra = 0) => {
      const tangent = curve.getTangent(u / 3),
        side = tangent.clone().cross(mx).normalize(),
        normal = side.clone().cross(tangent);
      const bulb =
        1 +
        0.055 * Math.exp(-(((u - 1) / 0.16) ** 2)) +
        0.047 * Math.exp(-(((u - 2) / 0.13) ** 2));
      const cuff = thumb ? 1.26 : 0.59;
      const gloveEase = T.MathUtils.smoothstep(u, cuff - 0.05, cuff + 0.05);
      const tip = Math.sqrt(max(0, 1 - (max(0, u - 2.66) / 0.34) ** 2));
      const r =
        width * bulb * (1 - (0.17 * u) / 3 + 0.097 * (1 - gloveEase)) * tip +
        extra;
      return curve
        .getPoint(u / 3)
        .addScaledVector(side, r * cos(a))
        .addScaledVector(normal, 0.96 * r * sin(a));
    };
    patch(10, rows.length - 1, (t, a, j) => {
      const u = rows[j],
        edge = thumb ? 1.26 : 0.59;
      let c = u < edge ? glove : mix(0xffe8d8, 0xf79e94, 0.26 * max(0, u - 2));
      if (abs(u - edge) < 0.026) c = 0x415777;
      return [ring(u, a), c, digitSkin(u)];
    });
    // Low relief, almond-shaped nails on the dorsal side of each tip.
    patch(10, 3, (t, a) => {
      const u = 2.555 + 0.237 * cos(a) * (1 - t);
      return [
        ring(u, (s * PI) / 2 + 0.51 * sin(a) * (1 - t), 0.00027 + 0.00016 * t),
        mix(0xffb9af, 0xffe0d8, 0.5 + 0.5 * t),
        names[2],
      ];
    });
  }
  // A small four-point inlay sewn onto the back of each glove.
  for (const sign of [-1, 1]) {
    const design = [
      [0.806, -0.064],
      [0.805, -0.051],
      [0.819, -0.044],
      [0.804, -0.042],
      [0.801, -0.03],
    ];
    fillet(
      palmSkin(0.68),
      design.map(([y, z]) => [s * 0.335, 0.805 + sign * (y - 0.805), z]),
      0.00094,
      trim,
    );
  }
  fitRange(handStart, "hand", s);
  const trainStart = P.length;
  // Split brocade tails. Interpolate the piping and lozenges in the
  // same surface frame as the ribbon, so they turn with its joint.
  for (let k = 0; k < 2; k++) {
    const b = "ribbon" + s;
    const spine = new T.CatmullRomCurve3([
      new V(s * 0.113, 1.083, 0.058),
      new V(s * 0.16, 0.939, 0.125),
      new V(s * 0.194, 0.79, 0.176),
      new V(s * (0.224 - 0.03 * k), 0.65, 0.208),
      new V(s * (0.253 - 0.085 * k), 0.496 + 0.072 * k, 0.224),
    ]);
    const at = (t, u, h) => {
      const p = spine.getPoint(t);
      const w =
        (k ? 0.026 : 0.049) * (0.58 + 0.48 * sin(PI * t)) * (1 - t ** 6);
      return p.add(new V(s * u * w, 0, u * w * 0.67 + h));
    };
    patch(20, 22, (t, a) => {
      const u = cos(a);
      let c = mix(
        0x0d2a4d,
        k ? 0x78c9dc : 0x1aabbc,
        T.MathUtils.smoothstep(t, 0.28, 0.95),
      );
      if (abs(u) > 0.94) c = abs(u) > 0.99 ? trim : lightGold;
      return [at(t, u, sin(a) * 0.006 * (1 - t ** 6)), c, b];
    });
    if (!k)
      for (const d of [-1, 1])
        for (const face of [-1, 1]) {
          lock(
            b,
            gold,
            [
              [0.58, 0],
              [0.68, d * 0.32],
              [0.805, 0],
              [0.87, d * 0.42],
              [0.95, d * 0.76],
            ].map(([v, w]) => at(v, w, face * 0.007 * (1 - v ** 6)).toArray()),
            0.00195,
            0.7,
            [0, 0, 1],
            () => 1,
            5,
            12,
          );
        }
  }
  fitRange(trainStart, "train", s);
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
const radius = (t) => 0.062 * (1 - 0.78 * t);
lock(
  (t) => tailWeight(t * 5),
  (t, a) =>
    mix(
      0x479ccc,
      0xd2faff,
      0.23 + 0.46 * t + 0.2 * cos(a) + 0.052 * sin(6 * a),
    ),
  path,
  1,
  1,
  [0, 0, 1],
  radius,
  18,
  40,
);
// Staggered, overlapping nacre scales. Each tapered plate inherits
// the same blend as the axial point beneath it.
function scalePoint(t, a, height) {
  const d = arc.getTangent(t),
    u = d
      .clone()
      .cross(new V(0, 0, 1))
      .normalize();
  const v = u.clone().cross(d);
  return arc
    .getPoint(t)
    .addScaledVector(u, radius(t) * height * cos(a))
    .addScaledVector(v, radius(t) * height * sin(a));
}
for (let row = 0; row < 20; row++) {
  const trail = 0.141 + row * 0.035;
  for (let i = 0; i < 8; i++) {
    const mid = ((i + 0.5 * (row % 2)) * PI) / 4;
    const hue = 0.5 + 0.5 * sin(47.21 * row + 5.16 * i);
    patch(8, 3, (u, a) => {
      const r = 1 - u,
        t = trail + 0.024 * r * cos(a);
      const p = scalePoint(
        t,
        mid + 0.411 * r * sin(a) * (1 - 0.33 * cos(a)),
        0.996 + 0.068 * u + 0.048 * cos(a) * r,
      );
      const c = mix(
        0x489aca,
        0xe0ffff,
        0.16 +
          0.36 * trail +
          0.18 * cos(mid) +
          0.17 * hue +
          0.17 * cos(a) * r +
          0.15 * u,
      );
      return [p, mix(c, 0xbadcf8, 0.22), tailWeight(t * 5)];
    });
  }
}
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
  [0.398, 0.78, 0.633, 0.024],
  [0.595, 0.77, 0.528, 0.026],
  [0.466, 0.855, 0.574, 0.027],
]) {
  const vein = (t, a) =>
    mix(
      0x2c85c9,
      0xe5ffff,
      0.24 + 0.48 * t + 0.16 * cos(4 * a) + 0.12 * cos(a) + 0.08 * cos(8 * a),
    );
  lock(
    (t) => tailWeight(4.12 + 0.88 * t),
    vein,
    [
      [0.438, 0.552, 0.584],
      [0.476 + (x - 0.48) * 0.25, 0.641, 0.577 + (z - 0.57) * 0.43],
      [0.491 + (x - 0.48) * 0.56, y - 0.072, z + 0.011],
      [x, y, z],
    ],
    w,
    0.54,
    [0.39, 0, 1],
    (t) => (0.12 + 0.94 * sin(PI * t) ** 1.13) * (1 - t ** 10),
    18,
    20,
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
    [-0.203, 0.001, 0.001, gold],
    [-0.169, 0.036, 0.023, lightGold],
    [-0.137, 0.021, 0.019, gold],
    [-0.129, 0.016, 0.016, navy],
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
for (let j = 0; j < 6; j++) {
  const y = -0.119 + j * 0.037;
  profile(
    [
      [y, 0.0161, 0.0161, trim],
      [y + 0.004, 0.0164, 0.0164, lightGold],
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
  jewel("blade", ...bladePoint([0, -0.167, s * 0.018]), 0.029, 0.036, s);
}
const sheath = (v) =>
  v
    .applyAxisAngle(new V(0, 1, 0), Math.PI / 2)
    .applyAxisAngle(new V(1, 0, 0), 1.83)
    .add(new V(0.296, 0.938, -0.135));
profile(
  [
    [0.264, 0.039, 0.021, navy],
    [0.24, 0.039, 0.021, lightGold],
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
  "scabbard",
  sheath,
);
// A pair of piped leather hangers. The upper ends stay sewn to the
// belt while the lower eyelets follow the sliding mouth of the sheath.
for (const s of [-1,1]){
  const belt=new V(.127,1.028,s*.049);
  const eye=sheath(new V(0,.295+s*.039,-.024));
  bead("scabbard",gold,...eye.toArray(),.013,.018,.018);
  patch(12,1,(t,a)=>[
    belt.clone().lerp(eye,t).add(new V(.003*cos(a),.003*cos(a),.012*sin(a))),
    abs(sin(a))>.94?gold:navy,t?"scabbard":"pelvis"
  ]);
}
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
  for (const s of [-1, 1]) {
    const name = "flex" + s;
    const pivot = new V().fromArray(nodes[name].getTranslation());
    const helper = new T.Object3D();
    const keys = samples.map(({ rot }) => {
      fitKnee(helper, pivot, rot["calf" + s][0]);
      return {
        rotation: helper.quaternion.toArray(),
        scale: helper.scale.toArray(),
        translation: helper.position.toArray(),
      };
    });
    for (const path of ["rotation", "scale", "translation"])
      track(
        name,
        path,
        path === "rotation" ? "VEC4" : "VEC3",
        (t) => keys[Math.round(t * (keys.length - 1))][path],
      );
  }
  track("pelvis", "translation", "VEC3", (t) => [
    speed * 0.032 * sin(2 * PI * t),
    0.94 + pose(t).y,
    0,
  ]);
}
await write("public/liora.glb");
console.log(P.length / 3, joints.length, doc.getRoot().listAnimations().length);
