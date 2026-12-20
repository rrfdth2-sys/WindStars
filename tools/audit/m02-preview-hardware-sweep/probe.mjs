import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,readdirSync,statSync} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const mode=process.argv[2],web=resolve("audit/"+mode+"-instrumented"),seed=read("../perf-preview/evidence/"+mode+"-seed.json","utf8");
const hash=b=>createHash("sha256").update(b).digest("hex");
const inv=readdirSync(web,{recursive:true}).sort().flatMap(n=>{const p=join(web,n),s=statSync(p);return s.isFile()?[{name:n,bytes:s.size,sha256:hash(read(p))}]:[]});
const pin=JSON.parse(read(web+".receipt.json")).result.sha256;
assert.equal(hash(JSON.stringify(inv)),pin);
const browser=await chromium.launch({executablePath:"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
const ctx=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.42,isMobile:true,hasTouch:true,serviceWorkers:"block"});
const origin="https://appassets.androidplatform.net";
await ctx.addInitScript(({origin,seed})=>{if(location.origin===origin)localStorage.setItem("windstars.save.2",seed);},{origin,seed});
let replaced=0, liftHook=0;
await ctx.route("**/*",route=>{
 const u=new URL(route.request().url());
 if(u.origin!==origin)return route.abort();
 const f=join(web,decodeURIComponent(u.pathname));
 if(!f.startsWith(web+"/"))return route.abort();
 let body;try{body=read(f)}catch{return route.fulfill({status:404})}
 if(/^\/assets\/index-.*\.js$/.test(u.pathname)){
   const s=body.toString(),needle=/shapeParams:([^,()]+)\(([a-zA-Z]+)\.shape\),enabled:/g;
   const matches=[...s.matchAll(needle)];assert.equal(matches.length,1);
   body=s.replace(needle,(_,fn,v)=>`shapeParams:${fn}(${v}.shape),vertices:${v}.shapeType()===6?Array.from(${v}.vertices()):null,enabled:`);
   replaced++;
 }
 if(/^\/assets\/m02-shaft-entry-.*\.js$/.test(u.pathname)){
   const s=body.toString(), needle=/(const [a-zA-Z0-9]+)=([a-zA-Z0-9]+)\.auditExternalStroke\(\);/g;
   assert.equal([...s.matchAll(needle)].length,1);
   body=s.replace(needle,(m,_,device)=>m+`Object.defineProperty(window,"__verifyPreviewLoadedStroke",{value:()=>${device}.auditExternalStroke()});`);
   liftHook++;
 }
 return route.fulfill({body,contentType:{".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png"}[extname(f)]??"application/octet-stream"});
});
const page=await ctx.newPage();
await page.goto(origin+"/index.html",{waitUntil:"domcontentloaded"});
await page.waitForFunction(()=>document.body.dataset.ready==="1"||document.querySelector("#loading")?.textContent.includes("加载失败"),null,{timeout:240000});
assert.equal(await page.locator("body").getAttribute("data-ready"),"1");
const data=await page.evaluate(()=>{
 const q=window.__previewEnvelopeAudit();
 const groups=q.bodies.filter(x=>x.shapes.length===3&&x.shapes.every(s=>s.vertices?.length>0));
 return {groups,forge:q.forge,former:q.dataset.m02JadeMirror,actor:q.actor,lift:window.__verifyPreviewLoadedStroke(),tide:JSON.parse(q.dataset.m02TideShaft),yard:q.dataset.m02UnifiedYard};
});
assert.equal(replaced,1);assert.equal(liftHook,1);data.pin=pin;
assert.equal(data.groups.length,4);
assert.equal(data.forge.length,52211);
write("swing-proof/"+mode+"-post-install.json",JSON.stringify(data));
console.log(JSON.stringify({mode,groups:data.groups.map(x=>[x.source,x.p,x.q,x.shapes.map(y=>y.vertices.length/3)]),caps:data.forge.filter(x=>x.at(-1)).length,lift:data.lift}));
}finally{await browser.close()}
