// Reproduce authored models and copy the matching Three.js decoder for offline use.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  existsSync,
  openSync,
  closeSync,
  readSync,
} from "node:fs";
// The source archive includes the finished subset. A fresh Git checkout can
// rebuild it from the two pinned releases. Avoid using stale, pre-sculpt GLBs.
function currentScenery() {
  const path = "public/scenery.glb";
  if (!existsSync(path)) return false;
  const fd = openSync(path, "r");
  try {
    const bytes = Buffer.alloc(20);
    if (readSync(fd, bytes) !== 20 || bytes.toString("ascii", 0, 4) !== "glTF")
      return false;
    const length = bytes.readUInt32LE(12);
    if (length > 1000000) return false;
    const json = Buffer.alloc(length);
    if (readSync(fd, json) !== length) return false;
    return (
      JSON.parse(json.toString("utf8")).asset.generator ===
      "WindStars 0.3.1 adapted canopy and village"
    );
  } catch {
    return false;
  } finally {
    closeSync(fd);
  }
}
if (!currentScenery())
  execFileSync(
    process.platform === "win32" ? "python" : "python3",
    ["tools/scenery.py", "--fetch"],
    { stdio: "inherit" },
  );
mkdirSync("public/basis", { recursive: true });
for (const ext of ["js", "wasm"]) {
  const file = "basis_transcoder." + ext;
  copyFileSync(
    "node_modules/three/examples/jsm/libs/basis/" + file,
    "public/basis/" + file,
  );
}
await import("./rig.mjs");
await import("./house.mjs");
