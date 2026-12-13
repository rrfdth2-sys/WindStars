// Versioned app shell. Do not cache user-selected packages or arbitrary requests.
import fs from "node:fs";
import { createHash } from "node:crypto";
const root = process.argv[2] ?? "dist";
const paths = fs
  .readdirSync(root, { recursive: true })
  .filter((p) => fs.statSync(root + "/" + p).isFile() && p !== "sw.js")
  .sort();
const digest = createHash("sha256").update("shell-v2-ignore-fragment");
for (const p of paths) digest.update(p).update(fs.readFileSync(root + "/" + p));
const files = paths.map((p) => p.replaceAll("\\", "/"));
const name = digest.digest("hex").slice(0, 16);
fs.writeFileSync(
  root + "/sw.js",
  `const prefix='windstars:'+self.registration.scope+':';
const version=prefix+'${name}';
const files=new Set(${JSON.stringify(files)}.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(Array.from(files,u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const n of await caches.keys())if(n.startsWith(prefix)&&n!==version)await caches.delete(n)
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 let url=e.request.url.split("#",1)[0]
 if(e.request.method!=='GET')return
 if(url===self.registration.scope)url+='index.html'
 if(!files.has(url))return
 e.respondWith(caches.open(version).then(cache=>cache.match(url)).then(c=>c||fetch(e.request)))
})
`,
);
console.log("Offline shell", name, files.length, "files");
