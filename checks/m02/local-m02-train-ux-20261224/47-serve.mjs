// Serve only the private Web build at the single address allowed by the coach branch.
import {createServer} from "node:http";
import {createReadStream,lstatSync,realpathSync} from "node:fs";
import {join,sep,extname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
export const origin="http://127.0.0.1:4747";
const mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",
 ".wasm":"application/wasm",".glb":"model/gltf-binary",".gltf":"model/gltf+json",".ktx2":"image/ktx2",
 ".bin":"application/octet-stream",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml"};
export async function serve(root){
 const dir=realpathSync(root);
 for(const name of ["index.html","liora.glb","scenery.glb","v01f/ridge-tide-site.json"])
   if(!lstatSync(join(dir,name)).isFile())throw Error("Expected private coach Web output");
 const server=createServer((req,res)=>{
  try{
   if(req.headers.host!=="127.0.0.1:4747"||!["GET","HEAD"].includes(req.method))throw Error();
   const u=new URL(req.url,origin);
   if(u.origin!==origin)throw Error();
   const name=u.pathname==="/"?"index.html":decodeURIComponent(u.pathname.slice(1));
   const file=realpathSync(resolve(dir,name)),type=mime[extname(file).toLowerCase()];
   if(!file.startsWith(dir+sep)||!type)throw Error();
   const st=lstatSync(file);if(!st.isFile())throw Error();
   res.writeHead(200,{"Content-Type":type,"Content-Length":st.size,"Cache-Control":"no-store",
      "X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"});
   if(req.method==="HEAD")res.end();
   else createReadStream(file).on("error",()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise((ok,fail)=>{server.once("error",fail);server.listen(4747,"127.0.0.1",ok);});
 return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 await serve(process.argv[2]);console.log("银岭换乘站 · "+origin+"/   Ctrl+C 退出");
}
