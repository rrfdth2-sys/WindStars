// Offline review experiment only. It never replaces scenery.glb or changes game loader permissions.
import { NodeIO } from "@gltf-transform/core";
import { KHRTextureBasisu } from "@gltf-transform/extensions";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  copyFileSync,
  realpathSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildPack, restorePack } from "./e09-pack.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const hash = (data) => createHash("sha256").update(data).digest("hex");
const basis = join(
  root,
  "node_modules/basisu/bin",
  process.platform === "win32" ? "win" : process.platform,
  process.arch,
  process.platform === "win32" ? "basisu.exe" : "basisu",
);
function convert(texture, role, tmp, index) {
  const png = texture.getImage();
  const [width, height] = texture.getSize();
  const row = {
    name: texture.getName(),
    role,
    width,
    height,
    pngBytes: png.length,
    sourceHash: hash(png),
  };
  if (!role || role === "mixed")
    return { ...row, action: "preserve-unknown-semantic" };
  if (width % 4 || height % 4)
    return { ...row, action: "preserve-off-grid-dimensions" };
  if (role === "mask") return { ...row, action: "preserve-cutout" };
  const path = join(tmp, index + ".png"),
    output = join(tmp, index + ".ktx2");
  writeFileSync(path, png);
  const profile =
    role === "color"
      ? ["-q", "190"]
      : [
          "-uastc",
          "-uastc_level",
          "1",
          role === "normal" ? "-normal_map" : "-linear",
        ];
  const options = {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    timeout: 180000,
    cwd: tmp,
  };
  execFileSync(
    basis,
    [
      "-ktx2",
      "-mipmap",
      "-no_multithreading",
      ...profile,
      "-file",
      path,
      "-output_file",
      output,
    ],
    options,
  );
  execFileSync(basis, ["-validate", "-file", output], options);
  const compressed = readFileSync(output);
  if (
    !compressed
      .subarray(0, 12)
      .equals(Buffer.from("ab4b5458203230bb0d0a1a0a", "hex")) ||
    compressed.readUInt32LE(20) !== width ||
    compressed.readUInt32LE(24) !== height ||
    compressed.readUInt32LE(40) !==
      1 + Math.floor(Math.log2(Math.max(width, height)))
  )
    throw Error("KTX2 dimensions or mip chain mismatch");
  const details = {
    ...row,
    ktx2Bytes: compressed.length,
    ktx2Hash: hash(compressed),
  };
  if (compressed.length >= png.length)
    return { ...details, action: "preserve-smaller-png" };
  texture
    .setImage(compressed)
    .setMimeType("image/ktx2")
    .setName(texture.getName().replace(/\.png$/i, ".ktx2"));
  return { ...details, action: "review-ktx2" };
}
export async function compressCandidate(districts, destination) {
  const parent = realpathSync(dirname(resolve(destination)));
  if (
    existsSync(destination) ||
    ["public", "dist", "android", "src", "studio"].some((folder) => {
      const path = join(root, folder);
      return (
        parent === path ||
        parent.startsWith(path + sep) ||
        resolve(destination) === path
      );
    })
  )
    throw Error("请指定全新、非游戏输出目录");
  if (!existsSync(basis))
    throw Error("当前平台缺少项目锁定的 Basis Universal 编码器；保留原包。");
  const temp = mkdtempSync(join(tmpdir(), "windstars-e09-basis-"));
  try {
    const sourceDir = join(temp, "source");
    const subset = join(temp, "baseline.glb");
    const report = buildPack(districts, sourceDir);
    restorePack(sourceDir, subset);
    const io = new NodeIO().registerExtensions([KHRTextureBasisu]);
    const doc = await io.read(subset);
    const metadata = new Map();
    function flag(texture, role) {
      if (texture)
        metadata.set(
          texture,
          metadata.has(texture) && metadata.get(texture) !== role
            ? "mixed"
            : role,
        );
    }
    for (const m of doc.getRoot().listMaterials()) {
      flag(
        m.getBaseColorTexture(),
        m.getAlphaMode() === "OPAQUE" ? "color" : "mask",
      );
      flag(m.getNormalTexture(), "normal");
      flag(m.getMetallicRoughnessTexture(), "linear");
    }
    const details = doc
      .getRoot()
      .listTextures()
      .map((t, i) => convert(t, metadata.get(t), temp, i));
    const changed = details.filter((t) => t.action === "review-ktx2").length;
    if (changed) doc.createExtension(KHRTextureBasisu).setRequired(true);
    const bytes = changed ? await io.writeBinary(doc) : readFileSync(subset);
    const restored = await io.readBinary(bytes);
    if (
      restored.getRoot().listNodes().length !== report.meshes ||
      restored
        .getRoot()
        .listTextures()
        .filter((t) => t.getMimeType() === "image/ktx2").length !== changed
    )
      throw Error("模型或贴图回读不一致");
    const profile = {
      status: "review-only",
      requires: changed ? ["KHR_texture_basisu", "KTX2Loader"] : [],
      inputSha256: report.inputSha256,
      sourceSha256: report.artifactSha256,
      candidateSha256: hash(bytes),
      sourceBytes: report.artifactBytes,
      candidateBytes: bytes.length,
      changed,
      details,
    };
    mkdirSync(destination);
    writeFileSync(join(destination, "review.glb"), bytes, { flag: "wx" });
    writeFileSync(
      join(destination, "review.json"),
      JSON.stringify(profile, null, 2) + "\n",
      { flag: "wx" },
    );
    for (const name of [
      "Quaternius-Nature.txt",
      "Quaternius-Medieval_Village.txt",
    ])
      if (existsSync(join(sourceDir, name)))
        copyFileSync(join(sourceDir, name), join(destination, name));
    return profile;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    const [path, dest] = process.argv.slice(2);
    if (!path || !dest)
      throw Error(
        "用法: node tools/e09-textures.mjs <districts.json> <新的离线审核目录>",
      );
    const result = await compressCandidate(
      JSON.parse(readFileSync(path, "utf8")),
      dest,
    );
    console.log(
      result.changed,
      "textures in review;",
      result.sourceBytes,
      "->",
      result.candidateBytes,
      "bytes",
      result.candidateSha256,
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
