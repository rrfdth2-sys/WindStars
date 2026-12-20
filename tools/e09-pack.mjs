// Developer-only, hash-addressed subsets. This is NOT an executable .wind.json extension.
import { createHash } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  statSync,
} from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, dirname, join, relative, sep } from "node:path";
import * as T from "three";
import {
  catalog,
  requireApproved,
  auditSelection,
} from "../src/resources/registry.ts";
import snapshot from "../src/resources/e09-inspection.json" with { type: "json" };

const root = fileURLToPath(new URL("../", import.meta.url));
const scenery = join(root, "public/scenery.glb");
const pinned = snapshot.items.find((x) => x.id === "core:scenery.glb").sha256;
const format = "windstars.scenery.development.1";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const check = (ok, message) => {
  if (!ok) throw Error(message);
};
const encode = (value) => JSON.stringify(value);
const stable = (values) => [...new Set(values)].sort();
function file(dir, name) {
  const p = join(dir, name);
  check(
    lstatSync(p).isFile() && !lstatSync(p).isSymbolicLink(),
    "普通文件缺失: " + name,
  );
  return p;
}
function json(path) {
  check(statSync(path).size < 32 * 1024 * 1024, "输入文件过大");
  return JSON.parse(readFileSync(path, "utf8"));
}
function outsideGame(destination) {
  const parent = realpathSync(dirname(resolve(destination)));
  for (const name of ["public", "dist", "android", "src", "studio"]) {
    const blocked = join(root, name);
    check(
      parent !== blocked &&
        !parent.startsWith(blocked + sep) &&
        resolve(destination) !== blocked,
      "不能覆盖核心或游戏资源",
    );
  }
  check(!existsSync(destination), "请使用新输出路径");
}
function core() {
  const data = readFileSync(scenery);
  check(
    sha(data) === pinned,
    "核心模型哈希变更；请先复核已适配资源并更新审查快照。",
  );
  const len = data.readUInt32LE(12);
  const doc = JSON.parse(data.subarray(20, 20 + len).toString("utf8"));
  const bin = data.subarray(28 + len);
  check(
    doc.nodes.length === catalog.filter((a) => a.approved).length &&
      bin.length === doc.buffers[0].byteLength,
    "核心表不一致",
  );
  return { doc, bin, bytes: data.length };
}

// Convert a placement frame to the existing Y-up metre convention (including Z-up DCC input).
// A change of authoring basis rotates the candidate's local frame, never the existing terrain.
export function adaptPlacement(
  name,
  {
    at = [0, 0, 0],
    up = "Y",
    metersPerUnit = 1,
    scale = 1,
    yaw = 0,
    tint = 0xffffff,
    solid,
  } = {},
) {
  const a = requireApproved(name);
  check(
    ["X", "Y", "Z"].includes(up) &&
      Array.isArray(at) &&
      at.length >= 3 &&
      at.slice(0, 3).every(Number.isFinite) &&
      [metersPerUnit, scale, yaw].every(Number.isFinite) &&
      scale > 0 &&
      scale <= 1000 &&
      metersPerUnit > 0 &&
      metersPerUnit <= 1000 &&
      Math.abs(yaw) <= 36000 &&
      Number.isInteger(tint) &&
      tint >= 0 &&
      tint <= 0xffffff &&
      (solid === undefined || typeof solid === "boolean"),
    "无效的缩放、坐标轴、颜色、朝向或碰撞配置",
  );
  const y = new T.Vector3(0, 1, 0);
  const axis = new T.Quaternion().setFromUnitVectors(
    { X: new T.Vector3(1, 0, 0), Y: y, Z: new T.Vector3(0, 0, 1) }[up],
    y,
  );
  const rotation = new T.Quaternion()
    .setFromAxisAngle(y, T.MathUtils.degToRad(yaw))
    .multiply(axis);
  const sizeFactor = scale * metersPerUnit;
  const position = new T.Vector3(...at.slice(0, 3));
  const matrix = new T.Matrix4().compose(
    position,
    rotation,
    new T.Vector3().setScalar(sizeFactor),
  );
  const dims = new T.Vector3(...a.size).multiplyScalar(sizeFactor);
  const mid = new T.Vector3(...a.origin)
    .multiplyScalar(sizeFactor)
    .addScaledVector(dims, 0.5)
    .applyQuaternion(rotation)
    .add(position);
  const type =
    (solid ?? a.collision !== "none")
      ? a.collision === "trunk"
        ? "trunk"
        : "box"
      : "none";
  const collider =
    type === "trunk"
      ? {
          type,
          center: position
            .clone()
            .add(new T.Vector3(0, dims.y * 0.35, 0).applyQuaternion(rotation))
            .toArray(),
          radius: 0.35 * sizeFactor,
          halfHeight: dims.y * 0.35,
          rotation: rotation.toArray(),
        }
      : type === "box"
        ? {
            type,
            center: mid.toArray(),
            size: dims.toArray(),
            rotation: rotation.toArray(),
          }
        : { type };
  return {
    id: a.id,
    model: a.name,
    transform: matrix.toArray(),
    tintLinear: new T.Color(tint).toArray(),
    collider,
    lod: a.lod,
    materials: a.materials,
  };
}

function uses(input) {
  const districts = Array.isArray(input) ? input : [input];
  check(
    districts.length > 0 && districts.every((d) => Array.isArray(d?.features)),
    "请提供编译后的 District[] 或含 features 的地图",
  );
  const seen = new Set(),
    features = [];
  for (const d of districts) {
    for (const f of d.features) {
      if (f?.kind !== "model") continue;
      check(
        typeof f.id === "string" &&
          /^[a-z][a-z0-9-]{0,60}$/.test(f.id) &&
          !seen.has(f.id),
        "重复或无效实例 ID",
      );
      seen.add(f.id);
      const a = requireApproved(f.model),
        p = f.points?.[0];
      check(
        f.points?.length === 1 &&
          Array.isArray(p) &&
          p.length === 4 &&
          /^L(0|[+-][12])$/.test(p[3]),
        "模型缺少有效单点和楼层",
      );
      const transform = adaptPlacement(a.name, {
        at: p,
        scale: f.scale,
        yaw: f.yaw,
        tint: f.tint,
        solid: f.solid ?? false,
      });
      const cell = [
        a.name,
        ...p.slice(0, 3).map((v) => Math.floor(v / 48)),
      ].join("/");
      features.push({
        feature: f.id,
        id: a.id,
        model: a.name,
        point: p,
        scale: f.scale ?? 1,
        yaw: f.yaw ?? 0,
        tint: f.tint ?? 0xffffff,
        collision: transform.collider.type,
        cell,
      });
    }
  }
  check(
    features.length > 0 && features.length <= 50000,
    "区域无可导出模型或超过开发工具限制",
  );
  return features;
}

function makeSubset(names) {
  const { doc, bin, bytes } = core();
  const fullNames = stable(
    names.flatMap((name) => {
      const a = requireApproved(name);
      return a.lod ? [a.name, requireApproved(a.lod).name] : [a.name];
    }),
  );
  check(fullNames.length > 0, "空导出");
  const wanted = new Set(fullNames);
  const gltf = {
    asset: { ...doc.asset, generator: "WindStars E09 developer subset" },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [],
    textures: [],
    images: [],
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  const maps = {},
    blocks = [],
    unique = new Map(),
    keys = new Map();
  let offset = 0,
    rawViews = 0;
  function reuse(type, old, map) {
    const cache = (maps[type] ??= new Map());
    if (cache.has(old)) return cache.get(old);
    const val = map(structuredClone(doc[type][old]));
    // Deduplicate by full semantics; e.g. different buffer view targets must not be conflated.
    const key = type + ":" + encode(val);
    if (!keys.has(key)) keys.set(key, gltf[type].push(val) - 1);
    const index = keys.get(key);
    cache.set(old, index);
    return index;
  }
  const view = (i) =>
    reuse("bufferViews", i, (v) => {
      const start = v.byteOffset ?? 0;
      const slice = bin.subarray(start, start + v.byteLength);
      check(slice.length === v.byteLength, "视图越界");
      rawViews += slice.length;
      const hash = sha(slice);
      if (!unique.has(hash)) {
        unique.set(hash, offset);
        const padded = Buffer.concat([
          slice,
          Buffer.alloc((4 - (slice.length % 4)) % 4),
        ]);
        blocks.push(padded);
        offset += padded.length;
      }
      v.byteOffset = unique.get(hash);
      return v;
    });
  const accessor = (i) =>
    reuse("accessors", i, (a) => ({ ...a, bufferView: view(a.bufferView) }));
  const image = (i) =>
    reuse("images", i, (img) => ({ ...img, bufferView: view(img.bufferView) }));
  const texture = (i) =>
    reuse("textures", i, (t) => ({ ...t, source: image(t.source) }));
  const material = (i) =>
    reuse("materials", i, (m) => {
      for (const block of [m, m.pbrMetallicRoughness ?? {}])
        for (const [k, v] of Object.entries(block))
          if (k.endsWith("Texture")) v.index = texture(v.index);
      return m;
    });
  for (const node of doc.nodes) {
    if (!wanted.has(node.name)) continue;
    const mesh = structuredClone(doc.meshes[node.mesh]);
    for (const p of mesh.primitives) {
      p.indices = accessor(p.indices);
      for (const key of Object.keys(p.attributes))
        p.attributes[key] = accessor(p.attributes[key]);
      p.material = material(p.material);
    }
    gltf.scenes[0].nodes.push(gltf.nodes.length);
    gltf.nodes.push({ ...node, mesh: gltf.meshes.push(mesh) - 1 });
  }
  check(gltf.nodes.length === fullNames.length, "模型依赖未找到");
  gltf.buffers.push({ byteLength: offset });
  const jsonBytes = Buffer.from(encode(gltf));
  const size = (jsonBytes.length + 3) & ~3;
  const header = Buffer.alloc(28 + size, 32);
  header.write("glTF", 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(header.length + offset, 8);
  header.writeUInt32LE(size, 12);
  header.writeUInt32LE(0x4e4f534a, 16);
  jsonBytes.copy(header, 20);
  header.writeUInt32LE(offset, 20 + size);
  header.writeUInt32LE(0x004e4942, 24 + size);
  const chunks = [header, ...blocks];
  const expected = Buffer.concat(chunks);
  const parts = chunks.map((b) => ({ sha256: sha(b), bytes: b.length }));
  return {
    chunks,
    parts,
    profile: {
      format,
      sourceSha256: pinned,
      models: stable(names),
      withLod: fullNames,
      artifactSha256: sha(expected),
      artifactBytes: expected.length,
    },
    metrics: {
      fullSceneryBytes: bytes,
      sceneryBytesAvoided: bytes - expected.length,
      embeddedImages: gltf.images.length,
      uniqueMaterials: gltf.materials.length,
      meshes: gltf.meshes.length,
      uniqueBufferChunks: blocks.length,
      sourceViewBytes: rawViews,
      paddedBinaryBytes: offset,
    },
  };
}
function readPart(folder, part) {
  const sub = join(folder, "blobs");
  check(
    lstatSync(sub).isDirectory() && !lstatSync(sub).isSymbolicLink(),
    "无效缓存目录",
  );
  // Only locally derived SHA-256 strings ever become paths.
  const p = file(sub, part.sha256);
  check(statSync(p).size === part.bytes, "资源块尺寸不匹配");
  const bytes = readFileSync(p);
  check(sha(bytes) === part.sha256, "资源块校验失败");
  return bytes;
}
function includesPart(base, p) {
  if (!base || !existsSync(join(base, "blobs", p.sha256))) return false;
  readPart(base, p);
  return true;
}
export function buildPack(input, destination, base) {
  const instances = uses(input);
  const keys = instances.map((f) => f.model);
  const selected = auditSelection(keys);
  const { chunks, parts, profile, metrics } = makeSubset(stable(keys));
  const uniqueParts = new Map(parts.map((p, i) => [p.sha256, { p, i }]));
  const added = [...uniqueParts.values()].filter(
    ({ p }) => !includesPart(base, p),
  );
  const cellModels = stable(instances.map((a) => a.cell)).map((s) =>
    requireApproved(s.split("/")[0]),
  );
  const report = {
    inputSha256: sha(encode(input)),
    ...profile,
    ...metrics,
    physicalScope:
      "developer-only; never install this subset over the permanent map",
    instances: selected.instances,
    records: selected.records,
    sourceFileCount: selected.sourceFiles,
    sourceBytes: selected.sourceBytes,
    keptForLod: profile.withLod.filter((n) => !profile.models.includes(n)),
    unreferenced: catalog
      .filter((a) => !profile.withLod.includes(a.name))
      .map((a) => a.id),
    excludedCandidates: selected.unapproved,
    nearTriangles: selected.triangles,
    farTriangles: keys.reduce(
      (s, n) => s + requireApproved(requireApproved(n).lod ?? n).triangles,
      0,
    ),
    spatialBatches: cellModels.length,
    nearPrimitiveBatches: cellModels.reduce((s, a) => s + a.materialCount, 0),
    colliderCounts: Object.fromEntries(
      ["trunk", "box", "none"].map((k) => [
        k,
        instances.filter((f) => f.collision === k).length,
      ]),
    ),
    uniqueChunks: uniqueParts.size,
    deltaChunks: added.length,
    deltaBytes: added.reduce((s, { p }) => s + p.bytes, 0),
  };
  outsideGame(destination);
  mkdirSync(destination);
  mkdirSync(join(destination, "blobs"));
  for (const { p, i } of added)
    writeFileSync(join(destination, "blobs", p.sha256), chunks[i], {
      flag: "wx",
    });
  // No raw asset archive, project code, scripts, URLs or unrestricted paths are serialized into this manifest.
  writeFileSync(
    join(destination, "manifest.json"),
    encode({ ...profile, parts }) + "\n",
    { flag: "wx" },
  );
  writeFileSync(
    join(destination, "report.json"),
    JSON.stringify(report, null, 2) + "\n",
    { flag: "wx" },
  );
  writeFileSync(
    join(destination, "placements.json"),
    encode(instances) + "\n",
    { flag: "wx" },
  );
  for (const pack of stable(
    profile.withLod.map((k) => requireApproved(k).sourcePack),
  )) {
    const name =
      "Quaternius-" +
      (pack === "nature" ? "Nature" : "Medieval_Village") +
      ".txt";
    writeFileSync(
      join(destination, name),
      readFileSync(join(root, "public/licenses", name)),
      { flag: "wx" },
    );
  }
  return report;
}

export function restorePack(directory, destination, base) {
  const manifest = json(file(directory, "manifest.json"));
  check(
    manifest.format === format &&
      Array.isArray(manifest.models) &&
      manifest.models.length <= 15 &&
      manifest.models.every(
        (name) =>
          typeof name === "string" && requireApproved(name).name === name,
      ),
    "未知开发包或非法模型引用",
  );
  const { profile, parts } = makeSubset(manifest.models);
  // Rebuild an independent expected recipe from the trusted source before reading any blob.
  check(encode(manifest) === encode({ ...profile, parts }), "开发包清单被篡改");
  const data = Buffer.concat(
    parts.map((p) =>
      readPart(
        existsSync(join(directory, "blobs", p.sha256))
          ? directory
          : (base ?? directory),
        p,
      ),
    ),
  );
  check(
    sha(data) === profile.artifactSha256 &&
      data.length === profile.artifactBytes,
    "重建数据不符",
  );
  outsideGame(destination);
  writeFileSync(destination, data, { flag: "wx" });
  return profile;
}

export function auditCore(dir,certified={}) {
  const approvedMap=new Map(JSON.parse(readFileSync("src/resources/e10b-approved.json","utf8")).rows.flatMap(r=>r.dependencies.map(d=>["e10b-assets/objects/"+d.path,d.path.split(".")[0]])));
  for(const [key,sha] of Object.entries(certified))check(approvedMap.get(key)===sha,"Not an approved E10-B dependency: "+key);
  const included = [];
  // The current game keeps exactly these five original binary art assets.
  // Additional model, texture or audio payloads must be reviewed before the pinned inventory changes.
  const art = new Map(
    snapshot.items
      .filter(
        (item) => item.status === "reference" && item.id.startsWith("core:"),
      )
      .map((row) => [row.title, row.sha256]),
  );
  const verified = new Set();
  function inspect(base) {
    for (const item of readdirSync(base, { withFileTypes: true })) {
      const path = join(base, item.name);
      const key = relative(dir, path).split(sep).join("/");
      check(
        !item.isSymbolicLink() &&
          (!/(^|\/)(studio([./-]|$)|e09-|asset-cache|candidates)|\.(zip|gltf)$/i.test(key) || Object.hasOwn(certified,key)),
        "发行包包含开发资源: " + key,
      );
      if (item.isDirectory()) {
        inspect(path);
        continue;
      }
      included.push(key);
      if (
        /\.(glb|gltf|fbx|obj|bin|ktx2|basis|webp|png|jpeg|jpg|ogg|wav|mp3|m4a|flac|aac|7z|zip|mtl|anim)$/i.test(
          key,
        )
      ) {
        check(art.has(key)||Object.hasOwn(certified,key), "发行包含未登记二进制素材: " + key);
        check(
          sha(readFileSync(path)) === (art.get(key)??certified[key]),
          "发行素材哈希不一致: " + key,
        );
        if(art.has(key))verified.add(key);
      }
      if (/\.(m?js|html|json)$/.test(key)) {
        const text = readFileSync(path, "utf8");
        check(
          ![
            "qtn:nature:",
            "WindStars_Quaternius_Nature_CC0",
            "Roof_Dormer_RoundTile",
            "e09-library",
          ].some((s) => text.includes(s)),
          "发行文件嵌入开发库: " + key,
        );
      }
    }
  }
  inspect(dir);
  check(
    verified.size === art.size && art.has("scenery.glb"),
    "核心美术清单不完整",
  );
  return {
    verifiedBaselineSha256: pinned,
    verifiedArt: [...verified].sort(),
    fileCount: included.length,
    sceneryBytes: statSync(join(dir, "scenery.glb")).size,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    const [command, src, out, base] = process.argv.slice(2);
    if (command === "build") {
      const { artifactSha256, artifactBytes, deltaBytes, withLod } = buildPack(
        json(src),
        out,
        base,
      );
      console.log({ artifactSha256, artifactBytes, deltaBytes, withLod });
    } else if (command === "restore") console.log(restorePack(src, out, base));
    else if (command === "audit-core") console.log(auditCore(src));
    else if (command === "adapt")
      console.log(
        JSON.stringify(adaptPlacement(src, JSON.parse(out ?? "{}")), null, 2),
      );
    else
      throw Error(
        "用法: build <districts.json> <新目录> [完整基包目录] | restore <目录> <新.glb> [完整基包目录] | audit-core <dist> | adapt <模型> [JSON]",
      );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
