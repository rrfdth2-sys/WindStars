// Liyue's wind wings. A shoulder yoke, swept spars, a crown of coverts
// and a slotted fan. Coordinates in metres in the original -Z bind frame.
import { Color, CubicBezierCurve, MathUtils, Vector2, Vector3 } from "three";

const { sin, cos, PI, abs, pow } = Math;
const { smoothstep } = MathUtils;
const lerp = (a, b, w) =>
  new Color(a).lerp(new Color(b), MathUtils.clamp(w, 0, 1));
const y0 = 1.31;
// position across the span, height above shoulder, dorsal depth, blend radius
const pivots = [
  ["wingElbow", 0.535, 0.26, 0.278, 0.192],
  ["wingWrist", 1.022, 0.312, 0.309, 0.22],
  ["wingTip", 1.566, 0.447, 0.294, 0.264],
];
export function windJoints(bone) {
  for (const s of [-1, 1]) {
    let parent = "wing" + s;
    for (const [name, x, y, z] of pivots) {
      bone(name + s, s * x, y0 + y, z, parent);
      parent = name + s;
    }
  }
}

export function windWing(s, patch) {
  // Use span position rather than curve parameter so adjacent plumes,
  // filigree and spar edges deform together where they overlap.
  const skin = (x) => {
    let last = "wing" + s;
    for (const [name, pivot, , , blend] of pivots) {
      if (x < pivot - blend) return last;
      if (x < pivot + blend)
        return [last, name + s, smoothstep(x, pivot - blend, pivot + blend)];
      last = name + s;
    }
    return last;
  };
  // A shallow, cambered airfoil. Curve the trailing edge back into the
  // slipstream and turn the long primaries up near the point.
  const depth = (x, y) =>
    0.117 +
    0.192 * smoothstep(x, 0.076, 0.62) -
    0.064 * (x - 1) ** 2 * smoothstep(x, 1, 1.85) +
    0.112 * smoothstep(x, 1.72, 2.28) -
    0.133 * (y - 0.3) ** 2;
  const vertex = (x, y, offset, col, light = 0) => [
    new Vector3(s * x, y0 + y, depth(x, y) + offset),
    col,
    skin(x),
    [0.05 + light * 0.04, 0.64],
  ];
  const curve = (xy) =>
    new CubicBezierCurve(...xy.map(([x, y]) => new Vector2(x, y)));
  // Closed sections with a bevel on both faces, including the underside.
  // Mirroring winding along with X keeps the inverted-hull outline outside.
  function plume(path, width, layer, thick, paint, rings, sides = 10, shape) {
    const line = curve(path);
    const p = new Vector2(),
      tangent = new Vector2();
    patch(sides, rings, (t, a) => {
      if (a === 0) {
        line.getPoint(t, p);
        line.getTangent(t, tangent);
      }
      const r = shape ? shape(t) : pow(sin(PI * t), 0.74) * (1.26 - 0.54 * t);
      const u = s * cos(a),
        h = sin(a);
      const x = p.x + tangent.y * width * u * r;
      const y = p.y - tangent.x * width * u * r;
      const [col, light] = paint(t, u, h);
      return vertex(x, y, layer + thick * r * h, col, light);
    });
  }
  const gold = (t, u) => [
    lerp(0xbb702e, 0xffe4a1, 0.39 + 0.28 * cos(t * PI * 5) - 0.38 * u),
    0.25,
  ];
  const pearl = (t, u, h) => {
    const shaft = Math.max(0, abs(h) * 4 - 3);
    const band = smoothstep(t, 0.08, 0.64);
    const silk = lerp(0x258eb6, 0xe7faff, band);
    const plume = lerp(silk, 0x49d5f1, smoothstep(t, 0.62, 0.995) * 0.85);
    const edge = smoothstep(abs(u), 0.53, 0.995);
    const shade = lerp(plume, u < 0 ? 0x9eecff : 0x0678ae, edge * 0.89);
    return [
      lerp(shade, 0xffffff, 0.56 * shaft),
      0.15 + 0.54 * band + 0.21 * shaft,
    ];
  };
  // Primary and secondary endpoints deliberately diverge. Short, swept
  // inner feathers leave the scabbard, trailing hair and tail a clear channel.
  const fan = [
    [[0.64, 0.31], [1.08, 0.42], [1.76, 0.34], [2.22, 0.956], 0.127],
    [[0.63, 0.32], [1.18, 0.21], [1.68, 0.17], [2.285, 0.591], 0.139],
    [[0.62, 0.33], [1.06, 0.15], [1.56, -0.046], [2.17, 0.262], 0.148],
    [[0.57, 0.32], [1.03, 0.085], [1.39, -0.202], [2.012, -0.03], 0.145],
    [[0.53, 0.31], [0.974, 0.022], [1.22, -0.337], [1.806, -0.261], 0.139],
    [[0.49, 0.283], [0.88, -0.014], [1.06, -0.456], [1.562, -0.447], 0.128],
    [[0.44, 0.249], [0.79, -0.06], [0.9, -0.488], [1.318, -0.566], 0.122],
    [[0.38, 0.214], [0.692, -0.054], [0.743, -0.49], [1.074, -0.669], 0.114],
    [[0.32, 0.175], [0.592, -0.024], [0.574, -0.51], [0.854, -0.731], 0.102],
    [[0.25, 0.138], [0.484, -0.03], [0.41, -0.384], [0.627, -0.625], 0.088],
  ];
  for (const [i, [a, b, c, d, width]] of fan.entries())
    plume(
      [a, b, c, d],
      width,
      0.016 - i * 0.004,
      0.026,
      pearl,
      i < 6 ? 11 : 9,
      10,
    );

  // A small second row on both sides of the fan. Its tapered lap sits over
  // the feather roots without extending to the open slots of the primaries.
  const coverts = [
    [[0.62, 0.343], [1.08, 0.4], [1.35, 0.37], [1.767, 0.484], 0.09],
    [[0.54, 0.294], [0.9, 0.302], [1.231, 0.124], [1.509, 0.197], 0.103],
    [[0.47, 0.243], [0.864, 0.22], [0.997, 0.006], [1.309, -0.014], 0.096],
    [[0.422, 0.212], [0.75, 0.179], [0.861, -0.103], [1.106, -0.164], 0.094],
    [[0.382, 0.19], [0.636, 0.08], [0.731, -0.149], [0.895, -0.287], 0.087],
    [[0.3, 0.118], [0.522, 0.014], [0.579, -0.184], [0.673, -0.323], 0.076],
  ];
  const azure = (t, u, h) => [
    lerp(
      lerp(0x123057, 0x06a6c3, smoothstep(t, 0.14, 0.72)),
      0x99faff,
      (1 - u * u) * (0.11 + 0.74 * t) + 0.08 * abs(h),
    ),
    0.09 + t * 0.68,
  ];
  for (const face of [-1, 1]) {
    for (const [i, [a, b, c, d, width]] of coverts.entries())
      plume(
        [a, b, c, d],
        width,
        face * (0.045 - 0.002 * i),
        0.016,
        azure,
        7,
        8,
      );
  }

  // Ridged dark enamel leading edge, two sunlit bevels and a raised quill.
  const ridge = [
    [0.078, 0],
    [0.444, 0.27],
    [0.57, 0.551],
    [1.519, 0.5],
  ];
  const shoulder = (t) => (0.39 + 0.66 * sin(PI * t)) * (1 - t ** 5);
  plume(
    ridge,
    0.14,
    0,
    0.105,
    (t, u, h) => {
      if (abs(u) > 0.911) return gold(t, u);
      return [
        lerp(
          0x102443,
          0x0da7bf,
          0.32 + 0.35 * abs(h) - 0.36 * u + 0.21 * sin(t * PI * 3),
        ),
        0.22,
      ];
    },
    21,
    16,
    shoulder,
  );
  const crest = [
    [0.639, 0.43],
    [0.979, 0.735],
    [1.623, 0.39],
    [2.145, 1.031],
  ];
  plume(
    crest,
    0.081,
    0,
    0.063,
    (t, u, h) =>
      abs(u) > 0.91 || t > 0.9
        ? gold(t, u)
        : [
            lerp(0x047697, 0xc8fcff, 0.1 + 0.61 * t + 0.22 * abs(h)),
            0.39 + 0.4 * t,
          ],
    17,
    12,
  );

  const jewel = (face, x, y, halfW, halfH, z, thickness, paint) => {
    patch(4, 2, (t, a) => {
      const scale = 1 - abs(2 * t - 1);
      const u = s * cos(a),
        v = sin(a);
      return vertex(
        x + halfW * scale * (u + 0.31 * v),
        y - halfH * scale * v,
        face * (z + (1 - 2 * t) * thickness),
        ...paint(t, u, v),
      );
    });
  };
  for (const face of [-1, 1]) {
    const wire = (path, width, height, paint = gold) =>
      plume(path, width, face * height, 0.009, paint, 8, 6);
    // Gold crest follows the shoulder joint and traces a split star around
    // the cabochon. The two tips echo the horn and the fork of the tail.
    wire(
      [
        [0.123, 0.061],
        [0.421, 0.258],
        [0.63, 0.557],
        [1.475, 0.509],
      ],
      0.018,
      0.103,
    );
    wire(
      [
        [0.333, 0.134],
        [0.562, 0.215],
        [0.61, 0.28],
        [0.863, 0.3],
      ],
      0.017,
      0.095,
    );
    wire(
      [
        [0.722, 0.281],
        [0.946, 0.279],
        [1.082, 0.253],
        [1.31, 0.239],
      ],
      0.013,
      0.077,
    );
    wire(
      [
        [0.714, 0.281],
        [0.866, 0.196],
        [0.917, 0.103],
        [1.083, 0.081],
      ],
      0.012,
      0.066,
    );
    wire(
      [
        [0.614, 0.245],
        [0.586, 0.145],
        [0.637, 0.055],
        [0.624, -0.065],
      ],
      0.017,
      0.063,
    );
    wire(
      [
        [0.62, 0.376],
        [0.667, 0.561],
        [0.779, 0.648],
        [0.917, 0.685],
      ],
      0.024,
      0.083,
    );
    wire(
      [
        [0.762, 0.395],
        [0.903, 0.485],
        [1.112, 0.471],
        [1.353, 0.485],
      ],
      0.026,
      0.107,
      azure,
    );
    jewel(face, 0.682, 0.318, 0.14, 0.227, 0.11, 0.042, gold);
    jewel(face, 0.682, 0.318, 0.107, 0.18, 0.145, 0.028, () => [
      0x0b3664, 0.13,
    ]);
    jewel(face, 0.682, 0.318, 0.084, 0.151, 0.167, 0.05, (t, u, v) => [
      t !== 0.5
        ? 0x5ffaff
        : v < -0.5
          ? 0x00659c
          : v > 0.5
            ? 0x84feff
            : u > 0
              ? 0x039ed4
              : 0x12cced,
      0.94,
    ]);
    jewel(face, 0.686, 0.381, 0.021, 0.036, 0.211, 0.011, () => [0xffffff, 1]);
    jewel(face, 1.107, 0.419, 0.038, 0.065, 0.1, 0.018, gold);
    jewel(face, 1.107, 0.419, 0.019, 0.039, 0.115, 0.01, () => [
      0x79faff, 0.94,
    ]);
  }
}
