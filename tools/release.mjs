// Node >=22.18. Offline, reproducible data pack builder. Never runs content as code.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createPrivateKey, createPublicKey, sign } from "node:crypto";
import { join } from "node:path";
import {
  WORLD,
  API,
  BASE,
  inspect,
  registry,
  hash,
  compare,
  utf8,
} from "../src/core/protocol.ts";
export async function build(config) {
  const { id: packId, version, name, notes: releaseNotes } = config;
  const manifest = {
    worldId: WORLD,
    protocolVersion: API,
    packId,
    version,
    name,
    releaseNotes,
    requiresCore: config.requiresCore ?? ">=0.3.0 <0.4.0",
    requires: [
      { packId: BASE, versionRange: "^" + (config.baseVersion ?? "0.3.0") },
      ...(config.requires ?? []),
    ],
    conflicts: config.conflicts ?? [],
    overrides: [],
    saveMigration: { mode: "additive", id: packId + ".v1" },
    regions: [],
    files: [],
  };
  const archive = { "manifest.json": manifest };
  for (const source of config.regions) {
    const id = packId + "." + source.id,
      path = "regions/" + source.id + ".json";
    const data = JSON.stringify({
      id,
      name: source.name,
      questId: id + ".beacon",
      body: source.body,
    });
    archive[path] = data;
    manifest.regions.push({
      id,
      entryId: id + ".entry",
      layer: source.body.kind === "sky-terrace" ? "L+2" : "L0",
      data: path,
    });
    manifest.files.push({
      path,
      bytes: utf8.encode(data).length,
      sha256: await hash(data),
    });
  }
  return inspect(JSON.stringify(archive, null, 2) + "\n");
}
export function read(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}
function save(path, p) {
  writeFileSync(path, JSON.stringify(p, null, 2) + "\n");
}
async function release(dir, configs) {
  mkdirSync(dir, { recursive: true });
  const catalog = { worldId: WORLD, protocolVersion: API, releases: [] };
  const latest = new Map();
  for (const path of configs) {
    const p = await build(read(path));
    const {
      packId,
      version,
      name,
      releaseNotes,
      requiresCore,
      requires,
      conflicts,
    } = p.manifest;
    const url = packId + "-" + version + ".wind.json";
    if (catalog.releases.some((r) => r.url === url))
      throw Error("Repeated package " + url);
    writeFileSync(join(dir, url), p.raw);
    save(join(dir, url.replace(".wind.", ".manifest.")), p.manifest);
    catalog.releases.push({
      packId,
      version,
      name,
      releaseNotes,
      requiresCore,
      requires,
      conflicts,
      url,
      bytes: p.size,
      sha256: p.hash,
    });
    if (
      !latest.has(packId) ||
      compare(version, latest.get(packId).manifest.version) > 0
    )
      latest.set(packId, p);
    console.log(url, p.size, p.hash);
  }
  registry([...latest.values()]);
  let signature = null;
  if (process.env.WINDSTARS_SIGNING_KEY) {
    const key = createPrivateKey(
      readFileSync(process.env.WINDSTARS_SIGNING_KEY),
    );
    if (key.asymmetricKeyDetails?.namedCurve !== "prime256v1")
      throw Error("Expected ECDSA P-256 key");
    signature = sign("sha256", Buffer.from(JSON.stringify(catalog)), {
      key,
      dsaEncoding: "ieee-p1363",
    }).toString("base64");
    console.log(
      "VITE_WINDSTARS_PUBLIC_KEY=" +
        createPublicKey(key)
          .export({ type: "spki", format: "der" })
          .toString("base64"),
    );
  }
  save(join(dir, "index.json"), { catalog, signature });
}
if (import.meta.main) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === "check") {
    if (!args.length) throw Error("Provide package files");
    const files = await Promise.all(
      args.map((path) => inspect(readFileSync(path, "utf8"))),
    );
    console.log(
      "PASS",
      registry(files).map((p) => p.manifest.packId + "@" + p.manifest.version),
    );
  } else if (cmd === "build" && args.length >= 2)
    await release(args[0], args.slice(1));
  else
    throw Error(
      "node tools/release.mjs build <directory> <source.json>... | check <pack.wind.json>...",
    );
}
