import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { execFile as run } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, open, mkdtemp, realpath, rm } from "node:fs/promises";
import { dirname, join, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
const execFile=promisify(run);
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const MAX=128*1024*1024;
function exactOrigin(input){
 const u=new URL(input);
 if(u.protocol!=="http:"||!["127.0.0.1","localhost"].includes(u.hostname)||!u.port||
  input!==u.origin||u.username||u.password)throw Error("must supply the exact local Studio V2 origin");
 return u.origin;
}
function assertDevHome(workspace){
 for(const n of ["public","src","dist","android","studio",".git","node_modules"]){
  const d=relative(join(root,n),workspace);
  if(!isAbsolute(d)&&d!==".."&&!d.startsWith(".."+sep))throw Error("choose data outside the game and repository source");
 }
}
export async function startBridge(destination, option={}){
 const origin=exactOrigin(option.origin??"http://127.0.0.1:5173");
 const workspace=resolve(destination);
 assertDevHome(workspace);
 await mkdir(workspace,{recursive:true,mode:0o700});
 if(await realpath(workspace)!==workspace)throw Error("development workspace cannot be an alias");
 const session=randomBytes(32).toString("base64url");
 const expected=Buffer.from(session);
 let busy=false;
 const server=createServer(async(req,res)=>{
  const reply=(code,body)=>{res.writeHead(code,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"});res.end(JSON.stringify(body));};
  const host=req.headers.host;
  if(typeof host!=="string"||!/^127\.0\.0\.1:\d+$/.test(host)||req.headers.origin!==origin)
   return reply(403,{error:"requires the authorized local Studio origin"});
  if(!["/status","/import"].includes(req.url))return reply(404,{error:"unknown route"});
  res.setHeader("Access-Control-Allow-Origin",origin);
  res.setHeader("Vary","Origin");
  if(req.method==="OPTIONS"){
   res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");
   res.setHeader("Access-Control-Allow-Headers","Content-Type, X-WindStars-Token, X-WindStars-Profile, X-WindStars-Source, X-WindStars-Policy");
   res.writeHead(204);res.end();return;
  }
  if(req.url==="/status"&&req.method==="GET")
   return reply(200,{schema:"windstars.e10b.bridge.1",token:session,maxBytes:MAX});
  if(req.url!=="/import"||req.method!=="POST")return reply(405,{error:"method not allowed"});
  const has=Buffer.from(String(req.headers["x-windstars-token"]??""));
  if(has.length!==expected.length||!timingSafeEqual(has,expected))return reply(403,{error:"invalid local session"});
  const profile=req.headers["x-windstars-profile"]??"review";
  if(!["review","low","custom"].includes(profile)||req.headers["content-type"]!=="application/zip")
   return reply(415,{error:"only ZIP application/zip with a known technical profile"});
  const policy=req.headers["x-windstars-policy"];
  let policyJSON;
  if(profile==="custom"){
   if(typeof policy!=="string"||policy.length>640||!/^[-_A-Za-z0-9]+$/.test(policy))
    return reply(422,{error:"structured technical budget is required"});
   try{policyJSON=Buffer.from(policy,"base64url").toString("utf8");JSON.parse(policyJSON);}
   catch{return reply(422,{error:"invalid structured technical budget"});}
  } else if(policy!==undefined)return reply(422,{error:"policy fields require custom mode"});
  const source=req.headers["x-windstars-source"];
  let provenance;
  if(source!==undefined){
   if(typeof source!=="string"||source.length>2200||!/^[-_A-Za-z0-9]+$/.test(source))
    return reply(422,{error:"invalid source descriptor"});
   try{provenance=Buffer.from(source,"base64url").toString("utf8");JSON.parse(provenance);}
   catch{return reply(422,{error:"invalid source descriptor"});}
  }
  const contentLength=Number(req.headers["content-length"]??0);
  if(!Number.isSafeInteger(contentLength)||contentLength<0||contentLength>MAX)
   return reply(413,{error:"ZIP size exceeds 128 MiB"});
  if(busy)return reply(409,{error:"one import is already running"});
  busy=true;
  let tmp;
  try{
   tmp=await mkdtemp(join(workspace,".incoming-"));
   const local=join(tmp,"user-selected.zip");
   const f=await open(local,"wx",0o600);
   let sum=0;
   try{
    for await(const chunk of req){
     sum+=chunk.length;if(sum>MAX)throw Error("ZIP size exceeds 128 MiB");
     await f.write(chunk);
    }
   }finally{await f.close();}
   let text, status=0;
   try{
    ({stdout:text}=await execFile(process.env.PYTHON??"python3",[
     "-B",join(root,"tools/e10b-incremental.py"),"import",local,workspace,"--profile",profile,...(provenance===undefined?[]:["--source-json",provenance]),
     ...(policyJSON===undefined?[]:["--policy-json",policyJSON]),
    ],{maxBuffer:4*1024*1024,timeout:150000}));
   }catch(e){text=e.stdout;status=e.code; if(![2,3].includes(status))throw Error("local import execution failed");}
   const report=JSON.parse(text);
   reply(status===2?207:status===3?422:200,report);
  }catch(e){if(!res.headersSent)reply(e.message.includes("128 MiB")?413:422,{error:e.message});}
  finally{
   if(tmp)await rm(tmp,{recursive:true});
   busy=false;
  }
 });
 server.requestTimeout=120000;
 await new Promise((ok,no)=>{server.once("error",no);server.listen(option.port??4181,"127.0.0.1",ok)});
 return {host:"http://127.0.0.1:"+server.address().port,port:server.address().port,close:()=>new Promise(r=>server.close(r))};
}
if(import.meta.main){
 const [, , output, origin, port]=process.argv;
 if(!output)throw Error("node tools/e10b-bridge.mjs <developer workspace> [Studio origin] [bridge port]");
 const b=await startBridge(output,{origin,port:port===undefined?4181:Number(port)});
 console.log("E10-B local only | "+b.host+" | Studio "+(origin??"http://127.0.0.1:5173"));
}
