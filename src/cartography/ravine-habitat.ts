// Dry hillsides share the existing ground field, vertex colours and scenery
// instancer. These are measured *habitats*, not plant or terrain overrides.
type Ground = (x: number, z: number) => number;
type CanGrow = (x: number, z: number, pad: number) => boolean;
type Footprint = readonly [x: number, z: number, radius: number, ...rest: number[]];

const habitats = [
  // x, z, feather radius (m), sunny (>0) or shaded bias, maximum crest trim (m).
  [154, 31, 7.7, 0.7, 0.54],
  [163, 22, 7.0, 0.9, 0.88],
  [166, 38, 9.0, 0.46, 0.54],
  [173, 22, 7.8, -0.46, 0.52],
  [183, 12, 7.1, -0.15, 0.82],
  [186, 25, 10.4, 0.82, 0.82],
  [186, 36, 8.0, 0.63, 0.62],
  [195, 29, 7.6, -0.35, 0.46],
  [204, -17, 8.5, -0.7, 0.6],
  [208, 42, 8.1, 0.6, 0.76],
  [229, 36, 8.4, -0.3, 0.65],
  [253, 51, 8.0, 0.4, 0.68],
  [264, 43, 8.7, -0.5, 0.82],
] as const;

const unit = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (v: number) => {
  const t = unit(v);
  return t * t * (3 - 2 * t);
};

export const slope = (h: Ground, x: number, z: number, d = 0.5) =>
  Math.hypot(h(x + d, z) - h(x - d, z), h(x, z + d) - h(x, z - d)) /
  (2 * d);

// Root to the real triangle between terrain vertices, including on old
// analytic ground where sampling a smooth height function would float roots.
export function terrainSurface(h: Ground, x: number, z: number) {
  const a = Math.floor(x), b = Math.floor(z), u=x-a, v=z-b;
  if (u === 0 && v === 0) return h(a,b);
  const east=h(a+1,b), south=h(a,b+1);
  return u+v<=1
    ? (1-u-v)*h(a,b)+east*u+south*v
    : (u+v-1)*h(a+1,b+1)+east*(1-v)+south*(1-u);
}
export function sampleFoot(h: Ground, x: number, z: number, radius: number) {
  const y = h(x, z);
  let range = 0, grade = 0, lo = y, hi = y;
  for (let i = 0; i < 8; i++) {
    const t = Math.PI * i / 4;
    const u = x + radius * Math.cos(t), v = z + radius * Math.sin(t);
    const p = h(u, v);
    range = Math.max(range, Math.abs(p - y));
    grade = Math.max(grade, slope(h, u, v, 0.22));
    lo = Math.min(lo, p);
    hi = Math.max(hi, p);
  }
  return { y, grade, range, relief: hi - lo };
}

export function dryHabitat(base: Ground) {
  const sites = habitats.map(([x, z, radius, sun, maxCut]) => ({
    x, z, radius, sun, maxCut,
    h: base(x, z),
    gx: (base(x + 1, z) - base(x - 1, z)) / 2,
    gz: (base(x, z + 1) - base(x, z - 1)) / 2,
  }));
  const trim = (x: number, z: number, y: number) => {
    const convexity = y - (base(x + 1.5, z) + base(x - 1.5, z) +
      base(x, z + 1.5) + base(x, z - 1.5)) / 4;
    if (convexity < -0.07) return y; // Keep crevices and drainage steps.
    let cut = 0;
    for (const o of sites) {
      const dx = x - o.x, dz = z - o.z;
      const r = Math.hypot(dx * 0.93, dz * 1.05);
      if (r > o.radius * 0.72) continue;
      const plane = o.h - 0.42 + 0.29 * (o.gx * dx + o.gz * dz);
      cut = Math.max(cut, Math.min(o.maxCut, Math.max(0, y - plane)) *
        smooth((o.radius * 0.72 - r) / (o.radius * 0.45)) *
        smooth((convexity + 0.07) / 0.25));
    }
    return y - cut; // Small chamfers only: no fill or flattening of the canyon.
  };
  const habitat = (
    h: Ground,
    available: CanGrow,
    x: number,
    z: number,
  ) => {
    if (x < 144 || x > 275 || z < -27 || z > 61) return;
    let fraction = 0, sun = 0;
    for (const o of sites) {
      const r = Math.hypot(x - o.x, (z - o.z) * 1.06);
      const d = smooth((o.radius + 1.4 - r) / (o.radius * 0.63));
      if (d > fraction) {
        fraction = d;
        sun = o.sun;
      }
    }
    if (fraction <= 0 || !available(x, z, 0.68)) return;
    const grade = slope(h, x, z);
    if (grade >= 0.87) return;
    // Patchy soil (slope, facing, and height), not tint on vertical rock.
    const aspect = unit(0.5 + 0.16 * (h(x + 0.7, z - 0.7) - h(x - 0.7, z + 0.7)));
    const knit = 0.76 + 0.16 * Math.sin(x * 0.88 + z * 0.52) +
      0.08 * Math.cos(x * 1.37 - z * 0.65);
    return {
      grade,
      sun: unit(0.48 + sun * 0.34 + (aspect - 0.5) * 0.36),
      soil: fraction * knit * smooth((0.86 - grade) / 0.36),
    };
  };
  return {sites, trim, habitat, hasRelief: (x: number, z: number) => sites.some(o =>
    Math.hypot((x - o.x) * 0.93, (z - o.z) * 1.05) < o.radius * 0.72)};
}

export type HabitatPlant = {
  x: number; z: number; root: number; scale: number; yaw: number;
  model: "CommonTree_5" | "Pine_5" | "Fern_1" | "Bush_Common_Flowers";
  tint: number;
  kind: "tree" | "bush" | "crevice";
};
export function habitatPlants(
  sites: ReturnType<typeof dryHabitat>["sites"],
  h: Ground,
  available: CanGrow,
  soilAt: (x: number, z: number) => ReturnType<ReturnType<typeof dryHabitat>["habitat"]>,
  occupied: readonly Footprint[],
) {
  const plants: HabitatPlant[] = [];
  const trees: HabitatPlant[] = [];
  const bushes: HabitatPlant[] = [];
  let state = 0x61ecb791;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Cover thin crests before the bush slots: start near each crest, then
  // explore the wider productive shoulder with the same deterministic seed.
  for (const i of [1, 2, 3, 4, 5])
    for (const site of sites) {
      const kind = i === 1 ? "tree" : i <= 3 ? "bush" : "crevice";
      if (kind === "tree" ? trees.length >= 10 : bushes.length >= 36) continue;
      const span = kind === "tree" ? 0.48 : kind === "bush" ? 0.29 : 0.19;
      for (let j = 0; j < (kind === "tree" ? 64 : 36); j++) {
        const yaw = random() * Math.PI * 2;
        const r = 0.45 + site.radius * (kind === "tree" && j < 36 ? 0.56 : 0.87) * Math.sqrt(random());
        const x = site.x + r * Math.cos(yaw), z = site.z + r * Math.sin(yaw);
        const soil = soilAt(x, z);
        if (!soil || soil.soil < (kind === "tree" ? 0.36 : 0.17)) continue;
        if (!available(x, z, kind === "tree" ? 3.2 : 1.38)) continue;
        const clearance = kind === "tree" ? 3.8 : 0.8;
        if (occupied.some(([a,b,foot]) => Math.hypot(a - x, b - z) < foot + clearance) ||
            plants.some(o=>Math.hypot(o.x - x, o.z - z)<(kind==="tree" || o.kind==="tree" ? 3.65 : 1.12))) continue;
        const foot = sampleFoot(h, x, z, span);
        // Needle and root geometry on shallow soil, small shrubs on a bank
        // step, ferns in sloped sheltered cracks but never an empty sheer wall.
        const limit = kind === "tree" ? 0.59 : kind === "bush" ? 0.66 : 0.8;
        if (foot.grade > limit || foot.range > span * limit) continue;
        if (kind === "crevice") {
          const shelter = (h(x + 0.55, z) + h(x - 0.55, z) +
            h(x, z + 0.55) + h(x, z - 0.55)) / 4 - foot.y;
          if (soil.sun > 0.59 && shelter < 0.012) continue;
        }
        const broad = kind === "tree" && soil.sun < 0.59 && trees.length % 3 !== 1;
        const plant: HabitatPlant = {
          kind,
          x, z,
          root: foot.y - (kind === "tree" ? 0.17 : 0.072),
          model: kind === "tree" ? (broad ? "CommonTree_5" : "Pine_5") :
            kind === "bush" ? "Bush_Common_Flowers" : "Fern_1",
          scale: kind === "tree" ? 0.77 + random() * 0.55 :
            kind === "bush" ? 0.50 + random() * 0.41 : 0.19 + random() * 0.17,
          yaw,
          tint: kind === "tree" ? broad ? 0xa2bd72 : 0x70a383 :
            soil.sun > 0.56 ? 0xe0e8b5 : 0xa7b8a4,
        };
        plants.push(plant);
        (kind === "tree" ? trees : bushes).push(plant);
        break;
      }
    }
  return {trees, bushes};
}
