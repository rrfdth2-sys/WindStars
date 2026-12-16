import {createServer} from "vite";
import {fileURLToPath} from "node:url";
const wasm=fileURLToPath(import.meta.resolve("@dimforge/rapier3d-compat/rapier.es.js"));
const s=await createServer({configFile:false,logLevel:"error",appType:"custom",
 optimizeDeps:{noDiscovery:true,include:[]},
 resolve:{alias:[{find:/^@dimforge\/rapier3d-compat$/,replacement:wasm}]},
 server:{middlewareMode:true,hmr:false,watch:null}});
try{console.log(JSON.stringify(await (await s.ssrLoadModule("/tests/m02-long-shaft-native.ts")).proof(),null,2));}
finally{await s.close();}
