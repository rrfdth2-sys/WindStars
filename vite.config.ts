import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import manifest from "./src/resources/e10b-approved.json";
const allowed=new Set(manifest.rows.flatMap(row=>row.dependencies.map(d=>d.path)));
const approvedRoot=new URL("./studio/approved-west/objects/",import.meta.url);
const prefix="/e10b-assets/objects/";
const media:Record<string,string>={bin:"application/octet-stream",gltf:"model/gltf+json",png:"image/png",jpg:"image/jpeg"};
export default defineConfig({
  base: "./",
  define: { __WS_PRIVATE_CREEK__: "false", __WS_PRIVATE_FACADES__: "false" },
  plugins:[{
    name:"windstars-court-startup",
    apply:"build",
    transformIndexHtml(html,ctx){
      if(ctx.server || process.env.VITE_C03_COURT!=="1")return html;
      // Classic inline script runs before deferred imports. A module-load
      // failure would otherwise leave the startup screen visible forever.
      return {html:html.replace("正在唤醒星海　·　五境潮汐","云上演武场　·　正在启动"),
        tags:[{tag:"script",injectTo:"head-prepend",children:readFileSync(new URL("./src/practice/boot.js",import.meta.url),"utf8")}]};
    }
  },{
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
