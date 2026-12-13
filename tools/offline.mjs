// Versioned local shell. Never store user-selected packages or arbitrary requests.
import fs from "node:fs";
import { createHash } from "node:crypto";
const root = process.argv[2] ?? "dist";
const paths = fs
  .readdirSync(root, { recursive: true })
  .filter((p) => fs.statSync(root + "/" + p).isFile() && p !== "sw.js")
  .sort();
const digest = createHash("sha256").update("shell-v2-approved-art-lazy");
const lazy = [], files = [];
for (const p of paths) {
  const path=p.replaceAll("\\","/"), bytes=fs.readFileSync(root+"/"+p);
  digest.update(p).update(bytes);
  if (path.startsWith("e10b-assets/")) {
    const m=path.match(/^e10b-assets\/objects\/([a-f0-9]{64})\.(gltf|bin|jpg|png)$/);
    if(!m || createHash("sha256").update(bytes).digest("hex")!==m[1])
      throw Error("Not an exact approved SW blob: "+path);
    lazy.push([path,bytes.length,m[1]]);
  } else files.push(path);
}
const name = digest.digest("hex").slice(0, 16);
const script=[
"const prefix='windstars:'+self.registration.scope+':';",
"const version=prefix+'"+name+"';",
"const files=new Set("+JSON.stringify(files)+".map(p=>new URL(p,self.registration.scope).href));",
"const lazy=new Map("+JSON.stringify(lazy)+".map(([p,n,h])=>[new URL(p,self.registration.scope).href,[n,h]]));",
"self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(Array.from(files,u=>new Request(u,{cache:'reload'}))))));",
"self.addEventListener('activate',e=>e.waitUntil((async()=>{",
" for(const n of await caches.keys())if(n.startsWith(prefix)&&n!==version)await caches.delete(n)",
" await self.clients.claim()",
"})()));",
"self.addEventListener('fetch',e=>{",
" let url=e.request.url.split('#',1)[0]",
" if(e.request.method!=='GET')return",
" if(url===self.registration.scope)url+='index.html'",
" if(files.has(url)){ e.respondWith(caches.open(version).then(cache=>cache.match(url)).then(c=>c||fetch(e.request))); return }",
" const known=lazy.get(url)",
" if(!known)return",
" e.respondWith((async()=>{",
"  const cache=await caches.open(version),cached=await cache.match(url)",
"  if(cached)return cached",
"  const response=await fetch(e.request); if(!response.ok||!response.body)return response",
"  const length=+response.headers.get('Content-Length');",
"  if(!Number.isSafeInteger(length)||length!==known[0])return response",
"  const bytes=await response.clone().arrayBuffer()",
"  const digest=await crypto.subtle.digest('SHA-256',bytes)",
"  if(bytes.byteLength===known[0]&&Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')===known[1])await cache.put(url,response.clone()).catch(()=>{})",
"  return response",
" })())",
"})",
""].join("\n");
fs.writeFileSync(root + "/sw.js", script);
console.log("Offline shell", name, files.length, "files ·",lazy.length,"art objects on first use");
