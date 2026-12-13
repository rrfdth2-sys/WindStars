// Reproduce authored models and copy the matching Three.js decoder for offline use.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, existsSync } from "node:fs";
if(!existsSync("public/scenery.glb"))execFileSync(process.platform==="win32"?"python":"python3",["tools/scenery.py","--fetch"],{stdio:"inherit"});
mkdirSync("public/basis", { recursive: true });
for (const ext of ["js", "wasm"]) {
  const file = "basis_transcoder." + ext;
  copyFileSync("node_modules/three/examples/jsm/libs/basis/" + file, "public/basis/" + file);
}
await import("./rig.mjs");
await import("./house.mjs");
