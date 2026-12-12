// Reproduce authored models and copy the matching Three.js decoder for offline use.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/basis", { recursive: true });
for (const ext of ["js", "wasm"]) {
  const file = "basis_transcoder." + ext;
  copyFileSync("node_modules/three/examples/jsm/libs/basis/" + file, "public/basis/" + file);
}
await import("./rig.mjs");
await import("./house.mjs");
