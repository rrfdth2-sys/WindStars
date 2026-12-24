import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import manifest from "./src/resources/e10b-approved.json";
const allowed=new Set(manifest.rows.flatMap(row=>row.dependencies.map(d=>d.path)));
const approvedRoot=new URL("./studio/approved-west/objects/",import.meta.url);
const prefix="/e10b-assets/objects/";
const media:Record<string,string>={bin:"application/octet-stream",gltf:"model/gltf+json",png:"image/png",jpg:"image/jpeg"};
export default defineConfig({
  base: "./",
  define: { __WS_PRIVATE_CREEK__: "false", __WS_PRIVATE_FACADES__: "false",
    // M04-C needs an explicit compile-time zero. An absent env key can
    // leave an unreachable dynamic chunk in the otherwise stock Web output.
    "import.meta.env.VITE_WS_PRIVATE_M04_C": JSON.stringify(
      process.env.VITE_WS_PRIVATE_M04_C==="1" && process.env.WS_M02_UNIFIED==="1" &&
      process.env.WS_RECOVERY_SEALED_FORGE==="1" && !process.env.WS_ANDROID_RAIL_PREVIEW ? "1" : "0")
  },
  plugins:[{
    name:"windstars-exact-e10b-development-cache",
    apply:"serve",
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const path=req.url?.split("?")[0];
        if(!path?.startsWith(prefix))return next();
        const name=path.slice(prefix.length);
        if(!allowed.has(name)){res.statusCode=404;res.end();return;}
        try{
          const bytes=readFileSync(new URL(name,approvedRoot));
          res.setHeader("Content-Type",media[name.split(".").at(-1)!]);
          res.setHeader("Content-Length",bytes.length);
          res.end(bytes);
        }catch{res.statusCode=404;res.end();}
      });
    },
  }],
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("@dimforge")) return "rapier-wasm";
          if (id.includes("/three/")) return "three";
        },
      },
    },
  },
});
