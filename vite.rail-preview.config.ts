import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";

export default defineConfig(({command,mode})=>{
  if(command!=="build"||mode!=="windstars-rail-preview")
    throw Error("Standalone rail preview requires its explicit production mode.");
  return {base:"./",define:{__WINDSTARS_RAIL_QA__:"true"},build:{
    target:"es2022",copyPublicDir:false,emptyOutDir:false,sourcemap:false,
    rollupOptions:{input:fileURLToPath(new URL("./rail-preview.html",import.meta.url)),
      output:{manualChunks(id){
        if(id.includes("@dimforge"))return "rapier-wasm";
        if(id.includes("/three/"))return "three";
      }}}
  }};
});
