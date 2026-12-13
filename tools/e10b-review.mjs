import { createServer } from "node:http";
import { createReadStream, readFileSync, statSync, realpathSync } from "node:fs";
import { dirname, join, resolve, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const js="text/javascript; charset=utf-8";
const allowedSource=new Map([
 ["",["studio/e10b-review.html","text/html; charset=utf-8"]],
 ["/review.mjs",["studio/e10b-review.mjs",js]],
 ["/three/three.module.js",["node_modules/three/build/three.module.js",js]],
 ["/three/three.core.js",["node_modules/three/build/three.core.js",js]],
 ["/three/loaders/GLTFLoader.js",["node_modules/three/examples/jsm/loaders/GLTFLoader.js",js]],
 ["/three/utils/BufferGeometryUtils.js",["node_modules/three/examples/jsm/utils/BufferGeometryUtils.js",js]],
]);
const assetTypes={bin:"application/octet-stream",gltf:"model/gltf+json",png:"image/png",jpg:"image/jpeg",webp:"image/webp"};
function safeRead(root,name){
 const path=join(root,name), actual=realpathSync(path);
 if(path!==actual||!statSync(actual).isFile())throw Error("unavailable");
 return path;
}
function outsidePublic(folder){
 const p=realpathSync(folder);
 for(const x of ["public","src","dist","android",".git","studio"]){
  const d=relative(join(root,x),p);
  if(!isAbsolute(d)&&d!==".."&&!d.startsWith(".."+sep))throw Error("development stage must remain out of game source/pack");
 }
 return p;
}
export async function openReview(stageDir,imageDir,port=0){
 const stage=outsidePublic(stageDir);
 const thumbnails=imageDir ? outsidePublic(imageDir) : null;
 const index=safeRead(stage,"index.json");
 const assets=JSON.parse(readFileSync(index,"utf8"));
 if(assets.schema!=="windstars.e10b.stage.1"||assets.rows.length>2000)throw Error("not an E10-B development index");
 const media=new Set(), thumbs=new Set();
 for(const a of assets.rows){
  if(a.runtimeApproved!==false||!/^models\/[0-9a-f]{24}\.gltf$/.test(a.preview.path)||
    !Array.isArray(a.artifactObjects)||a.artifactObjects.some(x=>!/^[0-9a-f]{64}\.(bin|png|jpg)$/.test(x)))
   throw Error("invalid or runtime-labeled staging record");
  media.add(a.preview.path);
  thumbs.add(a.preview.path.slice(7,-5)+".webp");
  for(const x of a.artifactObjects)media.add("objects/"+x);
 }
 const srv=createServer((req,res)=>{
  function reject(){if(!res.headersSent)res.writeHead(404,{"Content-Type":"text/plain"});res.end("not found");}
  if(!["GET","HEAD"].includes(req.method)||!/^127\.0\.0\.1:\d+$/.test(req.headers.host??""))return reject();
  const key=new URL(req.url,"http://127.0.0.1").pathname;
  let pathname,fileType;
  try{
   if(key==="/index.json"){
    pathname=index;fileType="application/json; charset=utf-8";
   }else if(media.has(key.slice(7))&&key.startsWith("/stage/")){
    pathname=safeRead(stage,key.slice(7));fileType=assetTypes[pathname.split(".").at(-1)];
   }else if(key.startsWith("/thumb/")&&thumbnails&&thumbs.has(key.slice(7))){
    pathname=safeRead(thumbnails,key.slice(7));fileType="image/webp";
   }else if(allowedSource.has(key==="/"?"":key)){
    const [filename,type]=allowedSource.get(key==="/"?"":key);
    pathname=safeRead(root,filename);fileType=type;
   }else return reject();
   res.writeHead(200,{"Content-Type":fileType,"Content-Length":statSync(pathname).size,
    "Cache-Control":key.startsWith("/stage/objects/")?"private, max-age=86400":"no-cache",
    "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",
    "Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob: data:; object-src 'none'; frame-ancestors 'none'"});
   if(req.method==="HEAD")return res.end();
   const stream=createReadStream(pathname);
   stream.on("error",()=>res.destroy()); stream.pipe(res);
  }catch{reject();}
 });
 await new Promise((ok,no)=>{srv.once("error",no);srv.listen(port,"127.0.0.1",ok);});
 return {host:"http://127.0.0.1:"+srv.address().port,entries:assets.rows,close:()=>new Promise(r=>srv.close(r))};
}
if(import.meta.main){
 const [, , stage, thumb, port]=process.argv;
 if(!stage)throw Error("node tools/e10b-review.mjs <development stage folder> [thumbnail folder] [port]");
 const app=await openReview(stage,thumb,port===undefined?4179:Number(port));
 console.log(app.host+" 仅本机 · E10-B 素材审阅");
}
