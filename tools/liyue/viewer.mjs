import { build } from "vite";
import { join, resolve } from "node:path";
import { copyFileSync } from "node:fs";
const folder = resolve(process.argv[2] || "v03-shots/liyue");
const outDir = join(folder, "viewer");
await build({
  root: "tools/liyue/viewer",
  configFile: false,
  define: { __WS_PRIVATE_CREEK__: "false", __WS_PRIVATE_FACADES__: "false" },
  publicDir: false,
  base: "./",
  build: { outDir, emptyOutDir: false },
});
copyFileSync(
  join(folder, "Liyue-Figure.glb"),
  join(outDir, "Liyue-Figure.glb"),
);
copyFileSync("public/THREE-LICENSE.txt", join(outDir, "THREE-LICENSE.txt"));

copyFileSync(join(folder, "Liyue.glb"), join(outDir, "Liyue.glb"));
