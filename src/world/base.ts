// Permanent V0.2 anchors. Legacy numbers belong to this adapter only.
// Names may be translated. Never recycle an ID or a legacy number.
export const worldId = "windstars";
export const baseId = "windstars.base";
export const coreVersion = "0.3.0";
export const baseVersion = "0.3.0";
export const protocolVersion = 1;
export const worldLimit = 248;
export const trail = (z: number) =>
  0.55 * (z - 115) + 3 * Math.sin((z - 115) * 0.15);
export const river = (x: number) =>
  8 + 12 * Math.sin((x - 68) * 0.043) + 5 * Math.sin(x * 0.094);

export const layers = ["L-2", "L-1", "L0", "L+1", "L+2"] as const;
export type Layer = (typeof layers)[number];
type Anchor = { legacy: number; id: string; x: number; z: number; y?: number };
type Site = Anchor & { name: string; layer: Layer };

export const baseSites: readonly Site[] = [
  { legacy: 0, id: "base.meadow", name: "风语草原", x: 0, z: 115, layer: "L0" },
  { legacy: 1, id: "base.lake", name: "镜月湖泊", x: -15, z: 72, layer: "L0" },
  {
    legacy: 2,
    id: "base.ruins",
    name: "浮空遗迹",
    x: 34,
    z: -10,
    y: 36,
    layer: "L+2",
  },
  {
    legacy: 3,
    id: "base.peak",
    name: "星落山峰",
    x: 130,
    z: -142,
    layer: "L+1",
  },
  {
    legacy: 4,
    id: "base.forest",
    name: "银月森林",
    x: -144,
    z: -12,
    layer: "L0",
  },
  { legacy: 5, id: "base.town", name: "流灯古镇", x: 38, z: 86, layer: "L0" },
  {
    legacy: 6,
    id: "base.pass",
    name: "碧峡栈道",
    x: 107,
    z: river(107) + 18,
    layer: "L0",
  },
];

const star = (
  legacy: number,
  slug: string,
  x: number,
  z: number,
  y?: number,
): Anchor => ({ legacy, id: "base.star." + slug, x, z, y });
export const baseStars: readonly Anchor[] = [
  star(0, "trail", trail(106), 106),
  ...Array.from({ length: 15 }, (_, k) => {
    // The radial slot is defined in the original map, independent of load order.
    const slot = k + 1,
      angle = (slot * Math.PI) / 8;
    return star(
      slot,
      "shore-" + slot,
      89 * Math.cos(angle),
      87 * Math.sin(angle),
    );
  }),
  star(16, "mill", -27, 83),
  star(17, "blossom", 20, 108),
  star(18, "hills", 72, 117),
  star(19, "gate", -124, -17),
  star(20, "grove", -153, 1),
  star(21, "western-road", -182, 18),
  star(22, "crag", 108, -109),
  star(23, "summit", 128, -134),
  star(24, "snow", 145, -155),
  star(25, "ruins-west", 28, -9, 36),
  star(26, "ruins-east", 39, -15, 36),
  star(27, "spire", 67, -34, 48),
  star(28, "spring", 12, 1, 28),
  star(29, "high-garden", -72, -86, 40),
];

export const baseIslands = [
  { id: "base.isle.ruins", x: 34, z: -10, y: 36, r: 15 },
  { id: "base.isle.spire", x: 67, z: -34, y: 48, r: 8 },
  { id: "base.isle.spring", x: 12, z: 1, y: 28, r: 5 },
  { id: "base.isle.shard", x: 49, z: -5, y: 22, r: 3 },
  { id: "base.isle.garden", x: -72, z: -86, y: 40, r: 9 },
  { id: "base.isle.bud", x: -90, z: -70, y: 34, r: 3 },
];
