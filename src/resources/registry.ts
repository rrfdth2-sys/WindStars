// The Studio and CLI share this read-only registry. Never import the catalog from game code.
import type { ApprovedArt } from "./e10b-approval";
import approvedSource from "./e10b-approved.json" with { type: "json" };
import sourceData from "./e09-data.json" with { type: "json" };
import thumbnails from "./e09-thumbnails.json" with { type: "json" };

export const categories = [
  "建筑",
  "植被",
  "岩石",
  "道路",
  "桥梁",
  "地下设施",
  "天空设施",
  "家具",
  "装饰",
  "音效",
  "遗迹",
  "矿物",
] as const;
type Pack = keyof typeof sourceData;
type Size = [number, number, number];
export type AssetFile = {
  path: string;
  sha256: string;
  bytes: number;
  pixels?: number[];
};
export type Asset = {
  id: string;
  name: string;
  title: string;
  category: (typeof categories)[number];
  tags: string[];
  source: string;
  sourcePack: Pack | "e10b";
  art?: ApprovedArt;
  license: string;
  archiveSha256: string;
  sha256: string;
  approved: boolean;
  triangles: number;
  size: Size;
  origin: Size;
  sourceSize: Size;
  materialCount: number;
  materials: string[];
  dependencies: AssetFile[];
  sourceBytes: number;
  collision: "none" | "trunk" | "box";
  thumbnail?: string;
  lod?: string;
  model?: string;
};
export type Query = {
  text?: string;
  category?: string;
  tags?: string[];
  approvedOnly?: boolean;
  sourcePack?: Pack | "e10b";
  coreOnly?: boolean;
  area?: string;
  terrain?: string;
  style?: string;
};
type Selection = Query & {
  seed: number;
  limit: number;
  maxTriangles?: number;
  maxBytes?: number;
  maxMaterials?: number;
};
const rules: [RegExp, Asset["category"], Asset["collision"], string][] = [
  [
    /^RockPath/,
    "道路",
    "none",
    "石板路 石径 小路 林间小径 矿区 村庄 山地 桥头",
  ],
  [/^Rock|^Pebble/, "岩石", "box", "岩石 石块 山石 山地 矿区 地下设施 洞穴"],
  [/^Pine/, "植被", "trunk", "松树 树木 林木 森林 山地 针叶林"],
  [/^CommonTree/, "植被", "trunk", "阔叶树 树木 林木 森林 村庄 草地"],
  [/^TwistedTree/, "植被", "trunk", "曲干树 树木 森林 山地 古树 天空花园"],
  [/^DeadTree/, "植被", "trunk", "枯树 树木 森林 矿区"],
  [/^Bush/, "植被", "none", "灌木 花丛 森林 花海 草地 村庄 天空花园"],
  [/^Fern/, "植被", "none", "蕨类 蕨草 森林 矿区 草地 山地"],
  [/^Flower|^Petal/, "植被", "none", "野花 花草 花海 草地 村庄 森林 天空花园"],
  [/^Mushroom/, "植被", "none", "蘑菇 森林 地下设施"],
  [/^Grass|^Clover|^Plant/, "植被", "none", "野草 草原 草地 森林 山地"],
  [/Vine/, "装饰", "none", "藤蔓 植被 爬藤 森林 村庄 古镇 天空花园"],
  [/Wagon/, "装饰", "box", "木车 马车 村庄 古镇 矿区"],
  [/Crate/, "家具", "box", "木箱 箱子 仓库 村庄 古镇 矿区 地下设施"],
  [/WoodenFence/, "建筑", "box", "木栅栏 围栏 篱笆 村庄 古镇 建筑群 牧场"],
  [/Fence/, "建筑", "box", "铁栅栏 围栏 村庄 古镇"],
  [/Balcony/, "建筑", "box", "阳台 露台 天空设施"],
  [/DoorFrame/, "建筑", "none", "门框 入口"],
  [/^Door/, "建筑", "none", "木门 门扇 入口"],
  [/^Floor/, "建筑", "box", "地板 楼板 地面"],
  [/Stair/, "建筑", "none", "楼梯 台阶 平台"],
  [/Window/, "建筑", "none", "窗户 窗框"],
  [/Roof/, "建筑", "box", "屋顶 屋瓦"],
  [/Wall|Brick/, "建筑", "box", "墙壁 砖墙 墙体"],
  [/Chimney/, "建筑", "box", "烟囱"],
  [/Support/, "建筑", "box", "支柱 支撑 桥梁 地下设施"],
  [/Corner/, "建筑", "box", "转角 墙角"],
  [/Overhang/, "建筑", "box", "挑檐 屋檐"],
  [/./, "建筑", "box", "村屋构件"],
];

const freeze = <T>(value: T): T => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
  return value;
};
const derive = (pack: Pack): Asset[] => {
  const source = sourceData[pack];
  const files: Record<string, Omit<AssetFile, "path">> = source.files;
  return source.models.map((m) => {
    const name = m.name;
    const [, category, collision, words] = rules.find(([match]) =>
      match.test(name),
    )!;
    const tags = [
      ...new Set([
        ...words.split(" "),
        category,
        "风格化",
        "手绘",
        "低多边形",
        "幻想",
        "Quaternius",
        ...(pack === "nature"
          ? ["自然", "地表"]
          : ["中世纪", "村庄", "古镇", "建筑群", "地表"]),
        ...(/Garden|Vine|Flower|TwistedTree/.test(name)
          ? ["天空设施", "高空"]
          : []),
        ...(/Fence|Wagon|Crate/.test(name) ? ["木质"] : []),
        ...(/RockPath/.test(name) ? ["石材"] : []),
      ]),
    ];
    const id = "qtn:" + pack + ":" + name;
    const dependencies = [name + ".gltf", ...m.dependencies].map((path) => ({
      path,
      ...files[path],
    }));
    const suffix = name.match(/\d+$/)?.[0];
    const lod =
      name === "CommonTree_1"
        ? "CommonTree_5"
        : name === "Pine_2"
          ? "Pine_5"
          : undefined;
    return {
      id,
      name,
      title: tags[0] + (suffix ? " " + suffix : ""),
      category,
      tags,
      approved: m.approved,
      ...(m.approved ? { model: name } : {}),
      ...(lod ? { lod } : {}),
      triangles: m.triangles,
      size: m.size as Size,
      origin: m.origin as Size,
      sourceSize: ("sourceSize" in m ? m.sourceSize : m.size) as Size,
      source: source.pin.url,
      sourcePack: pack,
      license: source.license,
      archiveSha256: source.pin.sha256,
      sha256: dependencies[0].sha256,
      dependencies,
      sourceBytes: dependencies.reduce((s, f) => s + f.bytes, 0),
      materialCount: m.materials.length,
      materials: m.materials,
      collision,
      thumbnail: (thumbnails as Record<string, string>)[id],
    };
  });
};
const extension = (approvedSource.rows as unknown as ApprovedArt[]).map((r): Asset => ({
  id: r.id, name: r.id, title: r.title,
  model: r.id, category: r.category as Asset["category"],
  tags: [r.style, r.category, "已生产", "风格化", ...(r.style === "人工矿道" || r.style === "废弃矿区" ? ["矿区"] : [])],
  source: r.source.publisher, sourcePack: "e10b", art: r,
  license: r.source.license, archiveSha256: r.source.archiveSha256, sha256: r.model.path.split(".")[0],
  approved: true, triangles: r.triangles, size: r.dimensions.size, origin: [0,0,0],
  sourceSize: r.dimensions.size, materialCount: r.materials.length, materials: r.materials,
  dependencies: r.dependencies.map(f=>({path:f.path,bytes:f.bytes,sha256:f.path.split(".")[0]})),
  sourceBytes: r.dependencies.reduce((sum,f)=>sum+f.bytes,0),
  collision: r.colliders.length ? "box" : "none",
}));
// Keep the E09 source catalog intact for existing archive/audit consumers.
export const catalog: Asset[] = freeze([...derive("nature"),...derive("village")]);
const crossed = new Set(extension.map(r=>r.id));
export const productionCatalog: Asset[] = freeze([...catalog.filter(a=>!crossed.has(a.id)),...extension]);
const ids = new Map(productionCatalog.map((a) => [a.id, a]));
const names = new Map(
  productionCatalog.filter((a) => a.approved).map((a) => [a.name, a]),
);
export const assetById = (id: string) => ids.get(id);
export const assetByModel = (name: string) => names.get(name);
const norm = (s: string) => s.trim().normalize("NFKC").toLowerCase();
export function queryAssets(q: Query = {}): Asset[] {
  const parts = norm(q.text ?? "")
    .split(/[\s,，]+/)
    .filter(Boolean);
  const filters = [...(q.tags ?? []), q.terrain, q.style, q.area]
    .filter((v): v is string => !!v)
    .map(norm);
  return productionCatalog
    .filter((a) => {
      if (
        (q.approvedOnly && !a.approved) ||
        (q.coreOnly && a.art !== undefined) ||
        (q.sourcePack && q.sourcePack !== a.sourcePack) ||
        (q.category && q.category !== a.category)
      )
        return false;
      const tags = a.tags.map(norm);
      const hay = norm(
        [a.id, a.name, a.title, a.art?.source.author, ...a.tags, ...a.materials, a.license].join(" "),
      );
      return (
        parts.every((p) => hay.includes(p)) &&
        filters.every((t) => tags.includes(t))
      );
    })
    .sort((a, b) => Number(b.approved) - Number(a.approved));
}

function rank(id: string, seed: number) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < id.length; i++)
    h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}
export function selectAssets(q: Selection): Asset[] {
  if (
    !Number.isSafeInteger(q.seed) ||
    ![q.limit, q.maxTriangles ?? 0, q.maxBytes ?? 0, q.maxMaterials ?? 0].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    )
  )
    throw Error("种子或素材预算无效");
  const ordered = queryAssets({ ...q, approvedOnly: true }).sort(
    (a, b) => rank(a.id, q.seed) - rank(b.id, q.seed),
  );
  const chosen: Asset[] = [];
  const hashes = new Set<string>();
  let triangles = 0,
    bytes = 0,
    materials = 0;
  for (const a of ordered) {
    if (chosen.length >= q.limit) break;
    const delta = new Map(
      a.dependencies
        .filter((f) => !hashes.has(f.sha256))
        .map((f) => [f.sha256, f.bytes]),
    );
    const cost = [...delta.values()].reduce((s, v) => s + v, 0);
    if (
      triangles + a.triangles > (q.maxTriangles ?? Infinity) ||
      bytes + cost > (q.maxBytes ?? Infinity) ||
      materials + a.materialCount > (q.maxMaterials ?? Infinity)
    )
      continue;
    chosen.push(a);
    for (const hash of delta.keys()) hashes.add(hash);
    triangles += a.triangles;
    bytes += cost;
    materials += a.materialCount;
  }
  return chosen;
}

export function requireApproved(key: string): Asset {
  const a = assetById(key) ?? assetByModel(key);
  if (!a?.approved) throw Error("素材未审核或无可用模型: " + key);
  return a;
}
export function auditSelection(keys: string[], previous: string[] = []) {
  const selected = keys.map(requireApproved);
  const previousHashes = new Set(
    previous
      .map(requireApproved)
      .flatMap((a) => a.dependencies.map((f) => f.sha256)),
  );
  const unique = [...new Set(selected)];
  const files = new Map(
    unique.flatMap((a) => a.dependencies.map((f) => [f.sha256, f] as const)),
  );
  const objects = [...files.values()];
  const sourceBytes = objects.reduce((s, f) => s + f.bytes, 0);
  const added = objects.filter((f) => !previousHashes.has(f.sha256));
  const records = unique.map((a) => ({
    id: a.id,
    model: a.name,
    license: a.license,
    sourcePack: a.sourcePack,
    sha256: a.sha256,
    triangles: a.triangles,
    instances: selected.filter((t) => t === a).length,
    collision: a.collision,
    dependencies: a.dependencies.map((f) => f.sha256),
  }));
  return {
    instances: keys.length,
    distinct: unique.length,
    records,
    sourceBytes,
    sourceFiles: files.size,
    sourceDeltaBytes: added.reduce((s, f) => s + f.bytes, 0),
    sourceDeltaFiles: added.length,
    sourceBytesSaved:
      selected.reduce((s, a) => s + a.sourceBytes, 0) - sourceBytes,
    triangles: selected.reduce((s, a) => s + a.triangles, 0),
    unused: catalog.filter((a) => !unique.includes(a)).map((a) => a.id),
    unapproved: catalog.filter((a) => !a.approved).length,
  };
}
