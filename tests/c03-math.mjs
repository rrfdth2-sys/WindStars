// Reuse Vite's installed TS transformer for Node's test runner, without
// importing the browser-only renderer or creating another game runtime.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
for (const entry of ["traversal-math", "c03-water", "c03-rig"]) {
  const result = await build({
    entryPoints: ["tests/" + entry + ".ts"],
    bundle: true,
    platform: "node",
    format: "esm",
    // The rig imports terrain via the motion helpers. Use the same public
    // build constants as vite.config.ts when running it directly in Node.
    define: {
      __WS_PRIVATE_CREEK__: "false",
      __WS_PRIVATE_FACADES__: "false",
      "import.meta.env": JSON.stringify({ DEV: false, PROD: true }),
    },
    write: false,
  });
  execFileSync(process.execPath, ["--input-type=module"], {
    input: result.outputFiles[0].contents,
    stdio: ["pipe", "inherit", "inherit"],
  });
}
