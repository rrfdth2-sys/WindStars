/** Protocol 1 is a flat JSON container, never an executable archive.
 * Each named file is its own UTF-8 string, hashed byte-for-byte. No extraction,
 * decompression, external URLs or type-based code loading is performed.
 * The same parser runs in the CLI, the browser and the Android WebView.
 */
export const WORLD = "windstars";
export const CORE = "0.4.0";
// Protocol 1 still describes the exact Build 10 base and has no new
// capabilities. This is ONE ABI, not (old range OR current app release).
export const CONTENT_ABI = "0.3.5";
export const API = 1;
export const BASE = WORLD + ".base";
export const MAX_BYTES = 8 * 1024 * 1024;
export const MAX_FILE = 512 * 1024;
export const MAX_REGIONS = 32;
export const MAX_PACKS = 24;
export const LAYERS = ["L-2", "L-1", "L0", "L+1", "L+2"] as const;
export type Layer = (typeof LAYERS)[number];
export type Requirement = { packId: string; versionRange: string };
export type Entry = { id: string; layer: Layer; entryId: string; data: string };
export type Manifest = {
  worldId: typeof WORLD;
  protocolVersion: typeof API;
  packId: string;
  version: string;
  name: string;
  requiresCore: string;
  requires: Requirement[];
  conflicts: string[];
  releaseNotes: string;
  overrides: never[];
  saveMigration: { mode: "additive"; id: string };
  regions: Entry[];
  files: { path: string; bytes: number; sha256: string }[];
};
export type SkyData = {
  kind: "sky-terrace";
  x: number;
  y: number;
  z: number;
  r: number;
  hall: boolean;
};
export type InnData = {
  kind: "timber-inn";
  plot: string;
  palette: "jade" | "indigo";
  letter: string;
};
export type Region = Entry & {
  name: string;
  packId: string;
  questId: string;
  body: SkyData | InnData;
};
export type Checked = {
  manifest: Manifest;
  regions: Region[];
  hash: string;
  size: number;
};
export type Loaded = Checked & { raw: string };
export const plots = new Map([
  ["windstars.base.quay.west", { x: 17, z: 90, y: 5.3 }],
  ["windstars.base.ridge.east", { x: 82, z: 108, y: 6.5 }],
]);
export const utf8 = new TextEncoder();
export function check(ok: unknown, msg = "数据格式不正确"): asserts ok {
  if (!ok) throw Error(msg);
}
export async function hash(input: string | Uint8Array) {
  check(globalThis.crypto?.subtle, "需要 HTTPS、localhost 或安卓离线客户端");
  const bytes =
    typeof input === "string" ? utf8.encode(input) : new Uint8Array(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export function fields(x: unknown, keys: string) {
  check(x && typeof x === "object" && !Array.isArray(x), "需要 JSON 对象");
  const wanted = keys.split(" ");
  check(
    Object.keys(x).length === wanted.length &&
      wanted.every((k) => Object.hasOwn(x, k)),
    "缺少字段或存在未知组件",
  );
}
export function text(x: unknown, limit = 100): asserts x is string {
  check(
    typeof x === "string" &&
      x.length > 0 &&
      x.length <= limit &&
      !/[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(x),
    "无效文字",
  );
}
export function identifier(x: unknown): asserts x is string {
  text(x, 128);
  check(/^[a-z][a-z0-9-]*(?:\.[a-z0-9][a-z0-9-]*)+$/.test(x), "无效 ID");
}
function version(s: string) {
  check(
    typeof s === "string" &&
      /^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/.test(s),
    "非法版本号",
  );
  return s.split(".").map(Number);
}
export function compare(a: string, b: string) {
  let x = version(a),
    y = version(b);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}
export function satisfies(v: string, range: string) {
  check(typeof range === "string" && range.length <= 48,"非法版本范围");
  if (range.startsWith("^")) {
    const base = range.slice(1),
      [x, y, z] = version(base);
    const upper = x ? [x + 1, 0, 0] : y ? [0, y + 1, 0] : [0, 0, z + 1];
    return compare(v, base) >= 0 && compare(v, upper.join(".")) < 0;
  }
  if (range.startsWith(">=")) {
    const parts = range.slice(2).split(" <");
    check(parts.length === 2, "无效版本范围");
    check(compare(parts[0], parts[1]) < 0, "无效版本范围");
    return compare(v, parts[0]) >= 0 && compare(v, parts[1]) < 0;
  }
  return compare(v, range) === 0;
}
export function checkRequirements(requires: Requirement[], self: string) {
  check(
    Array.isArray(requires) && requires.length <= MAX_PACKS,
    "依赖声明无效",
  );
  const deps = new Set();
  for (const dep of requires) {
    fields(dep, "packId versionRange");
    identifier(dep.packId);
    check(dep.packId !== self && !deps.has(dep.packId), "依赖重复或自引用");
    deps.add(dep.packId);
    satisfies(CONTENT_ABI, dep.versionRange); // syntax only; resolve add-ons in registry
  }
  check(deps.has(BASE), "未声明基座依赖");
}
/** Call only after checkRequirements has validated and de-duplicated the list. */
export function acceptsBase(m: Pick<Manifest, "requiresCore" | "requires">) {
  return satisfies(CONTENT_ABI, m.requiresCore) &&
    m.requires.some(d=>d.packId === BASE && satisfies(CONTENT_ABI, d.versionRange));
}
function verifyHeader(m: Manifest) {
  fields(
    m,
    "worldId protocolVersion packId version name requiresCore requires conflicts releaseNotes overrides saveMigration regions files",
  );
  check(m.worldId === WORLD && m.protocolVersion === API, "世界或协议不兼容");
  identifier(m.packId);
  check(
    m.packId.startsWith(WORLD + ".") && !m.packId.startsWith(BASE),
    "不可替换基座",
  );
  version(m.version);
  text(m.name, 40);
  text(m.releaseNotes, 420);
  checkRequirements(m.requires, m.packId);
  check(acceptsBase(m), "核心版本不兼容");
  check(
    Array.isArray(m.conflicts) && m.conflicts.length <= MAX_PACKS,
    "冲突列表无效",
  );
  m.conflicts.forEach(identifier);
  check(
    Array.isArray(m.overrides) && m.overrides.length === 0,
    "此核心未开放覆盖",
  );
  fields(m.saveMigration, "mode id");
  identifier(m.saveMigration.id);
  check(
    m.saveMigration.mode === "additive" &&
      m.saveMigration.id.startsWith(m.packId + "."),
    "只支持命名空间内的增量迁移",
  );
  check(
    Array.isArray(m.regions) &&
      m.regions.length > 0 &&
      m.regions.length <= MAX_REGIONS,
    "区域数量超限",
  );
  check(
    Array.isArray(m.files) && m.files.length === m.regions.length,
    "文件数量不一致",
  );
}
export async function inspect(raw: string): Promise<Loaded> {
  check(typeof raw === "string" && raw.length <= MAX_BYTES, "文件过大");
  const size = utf8.encode(raw).length;
  check(size <= MAX_BYTES, "超过单包上限 8 MiB");
  const archive = JSON.parse(raw);
  check(
    archive &&
      typeof archive === "object" &&
      !Array.isArray(archive) &&
      Object.hasOwn(archive, "manifest.json"),
    "缺少 manifest.json",
  );
  const m: Manifest = archive["manifest.json"];
  verifyHeader(m);
  check(Object.keys(archive).length === m.files.length + 1, "含未声明文件");
  const paths = new Set<string>(),
    ids = new Set<string>();
  for (const f of m.files) {
    fields(f, "path bytes sha256");
    check(
      typeof f.path === "string" &&
        /^regions\/[a-z][a-z0-9-]{0,58}\.json$/.test(f.path) &&
        !paths.has(f.path),
      "不安全或重复的文件路径",
    );
    paths.add(f.path);
    const file = archive[f.path];
    check(
      Object.hasOwn(archive, f.path) && typeof file === "string",
      "只接受内嵌区域数据",
    );
    check(
      f.bytes === utf8.encode(file).length && f.bytes <= MAX_FILE,
      "文件长度不符",
    );
    check(f.sha256 === (await hash(file)), "内容校验失败 · SHA-256");
  }
  const regions: Region[] = [];
  for (const entry of m.regions) {
    fields(entry, "id layer entryId data");
    identifier(entry.id);
    check(
      entry.id.startsWith(m.packId + ".") &&
        entry.entryId === entry.id + ".entry" &&
        paths.delete(entry.data),
      "入口或引用无效",
    );
    const region = JSON.parse(archive[entry.data]);
    fields(region, "id name questId body");
    const { id, name, questId, body } = region;
    text(name, 40);
    identifier(questId);
    check(id === entry.id && questId === id + ".beacon", "区域或任务 ID 错误");
    for (const k of [id, entry.entryId, questId]) {
      check(!ids.has(k), "稳定 ID 冲突");
      ids.add(k);
    }
    switch (body?.kind) {
      case "sky-terrace":
        fields(body, "kind x y z r hall");
        check(
          entry.layer === "L+2" &&
            [body.x, body.y, body.z, body.r].every(Number.isFinite) &&
            typeof body.hall === "boolean" &&
            Math.abs(body.x) <= 180 &&
            Math.abs(body.z) <= 180 &&
            body.y >= 95 &&
            body.y <= 130 &&
            body.r >= 8 &&
            body.r <= 16,
          "浮岛超出天空层",
        );
        break;
      case "timber-inn":
        fields(body, "kind plot palette letter");
        text(body.letter, 180);
        check(
          entry.layer === "L0" &&
            plots.has(body.plot) &&
            ["jade", "indigo"].includes(body.palette),
          "地块或样式无效",
        );
        break;
      default:
        throw Error("不支持的区域类型");
    }
    regions.push({ ...entry, name, questId, packId: m.packId, body });
  }
  return { raw, manifest: m, regions, hash: await hash(raw), size };
}
/** Topological registration. Only explicitly additive, disjoint components are legal. */
export function registry(all: Checked[]) {
  check(all.length <= MAX_PACKS, "启用包数超限");
  const packs = new Map(all.map((p) => [p.manifest.packId, p]));
  check(packs.size === all.length, "同一包存在多个活动版本");
  const visiting = new Set<string>(),
    done = new Set<string>(),
    ordered: Checked[] = [];
  const used = new Set<string>(),
    occupied = new Set<string>(),
    sky: SkyData[] = [];
  const visit = (p: Checked) => {
    const m = p.manifest;
    if (done.has(m.packId)) return;
    check(!visiting.has(m.packId), "循环依赖");
    visiting.add(m.packId);
    for (const d of m.requires) {
      const other = packs.get(d.packId);
      const v = d.packId === BASE ? CONTENT_ABI : other?.manifest.version;
      check(
        v && satisfies(v, d.versionRange),
        "依赖不满足 · " + d.packId + " " + d.versionRange,
      );
      if (other) visit(other);
    }
    for (const id of m.conflicts)
      check(id !== BASE && !packs.has(id), "扩展冲突 · " + id);
    for (const region of p.regions) {
      for (const k of [region.id, region.entryId, region.questId]) {
        check(!used.has(k), "区域 ID 冲突");
        used.add(k);
      }
      const a = region.body;
      if (a.kind === "timber-inn") {
        check(!occupied.has(a.plot), "地块已被占用");
        occupied.add(a.plot);
      } else {
        check(
          !sky.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r + 2),
          "浮岛位置冲突",
        );
        sky.push(a);
      }
    }
    visiting.delete(m.packId);
    done.add(m.packId);
    ordered.push(p);
  };
  all.forEach(visit);
  check(
    ordered.flatMap((a) => a.regions).length <= MAX_REGIONS,
    "区域总量超限",
  );
  return ordered;
}
